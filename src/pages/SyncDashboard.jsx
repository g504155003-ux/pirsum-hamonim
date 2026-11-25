import { useState, useEffect, useRef } from "react";
import { getSyncDashboardData } from "@/functions/getSyncDashboardData";
import { recalcProductCounts } from "@/functions/recalcProductCounts";
import { syncAllShufersalPrices } from "@/functions/syncAllShufersalPrices";
import { base44 } from "@/api/base44Client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { RefreshCw, CheckCircle, XCircle, Clock, Zap } from "lucide-react";

const fmt = (iso) => {
  if (!iso) return null;
  const d = new Date(iso);
  return d.toLocaleString("he-IL", { day: "2-digit", month: "2-digit", year: "2-digit", hour: "2-digit", minute: "2-digit" });
};

const ageBadge = (iso) => {
  if (!iso) return <Badge variant="outline" className="text-gray-400">לא סונכרן</Badge>;
  const age = Date.now() - new Date(iso).getTime();
  const h = age / 3600000;
  if (h < 24) return <Badge className="bg-green-100 text-green-700 border-green-200">היום</Badge>;
  if (h < 72) return <Badge className="bg-yellow-100 text-yellow-700 border-yellow-200">{Math.floor(h / 24)} ימים</Badge>;
  return <Badge className="bg-red-100 text-red-700 border-red-200">{Math.floor(h / 24)} ימים</Badge>;
};

export default function SyncDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [subChainFilter, setSubChainFilter] = useState("all");
  const [sortBy, setSortBy] = useState("branch_id");
  const [syncing, setSyncing] = useState(false);
  const [resetMsg, setResetMsg] = useState(null);
  const [recalcMsg, setRecalcMsg] = useState(null);
  const [liveUpdates, setLiveUpdates] = useState([]); // עדכונים חיים
  const liveRef = useRef([]);

  const load = async () => {
    setLoading(true);
    const res = await getSyncDashboardData({});
    setData(res.data);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  // Real-time subscription — מאזין לעדכוני סניפים מהאוטומציה
  useEffect(() => {
    const unsubscribe = base44.entities.GroceryBranch.subscribe((event) => {
      if (event.type === 'update' && event.data?.last_price_file) {
        // חילוץ שדות קטנים בלבד — prices_data הוא string JSON ענק שיגרום ל-RangeError
        const { branch_id, name, city, sub_chain, product_count, last_price_file,
                last_price_update, last_daily_update, last_daily_created, last_daily_updated,
                price_file_count } = event.data;
        const entry = {
          id: Date.now(),
          branch_id, name, city, sub_chain, product_count,
          file: last_price_file,
          time: new Date().toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        };
        liveRef.current = [entry, ...liveRef.current].slice(0, 30);
        setLiveUpdates([...liveRef.current]);
        // עדכון שדות ספציפיים בלבד — לא spread של כל event.data
        setData(prev => {
          if (!prev) return prev;
          return {
            ...prev,
            branches: prev.branches.map(b =>
              b.branch_id === branch_id
                ? { ...b, last_price_file, last_price_update, last_daily_update,
                        last_daily_created, last_daily_updated, product_count, price_file_count }
                : b
            )
          };
        });
      }
    });
    return unsubscribe;
  }, []);

  const handleResetCursor = async () => {
    setSyncing(true);
    await syncAllShufersalPrices({ reset_cursor: true, batch_size: 0 });
    setResetMsg("Cursor אופס בהצלחה");
    setSyncing(false);
    setTimeout(() => setResetMsg(null), 3000);
    load();
  };

  const handleRecalc = async () => {
    setSyncing(true);
    setRecalcMsg("מחשב מחדש... זה עשוי לקחת כמה דקות");
    const res = await recalcProductCounts({});
    setRecalcMsg(`עודכנו ${res?.data?.updated || 0} סניפים מתוך ${res?.data?.total_branches || 0}`);
    setSyncing(false);
    setTimeout(() => setRecalcMsg(null), 6000);
    load();
  };

  const handleRunNow = async () => {
    setSyncing(true);
    try {
      await syncAllShufersalPrices({ batch_size: 1 });
    } catch (e) {
      // הפונקציה עשויה לרוץ בשרת גם אם החיבור נסגר
      console.warn('Sync may still be running server-side:', e.message);
    }
    setSyncing(false);
    setTimeout(() => load(), 3000);
  };

  if (loading) return (
    <div className="flex items-center justify-center min-h-screen">
      <RefreshCw className="w-6 h-6 animate-spin text-slate-400" />
    </div>
  );

  if (!data) return <div className="p-8 text-red-500">שגיאה בטעינת נתונים</div>;

  const { branches = [], stats = {}, cursor, cursor_idx, recent_logs = [] } = data;

  const subChains = ["all", ...new Set(branches.map(b => b.sub_chain).filter(Boolean))];

  const filtered = branches
    .filter(b => {
      const q = search.toLowerCase();
      return (!q || b.name?.toLowerCase().includes(q) || b.city?.toLowerCase().includes(q) || b.branch_id?.includes(q));
    })
    .filter(b => subChainFilter === "all" || b.sub_chain === subChainFilter)
    .sort((a, b) => {
      if (sortBy === "last_price_update") {
        return (new Date(b.last_price_update || 0)) - (new Date(a.last_price_update || 0));
      }
      if (sortBy === "product_count") return (b.product_count || 0) - (a.product_count || 0);
      return (a.branch_id || "").localeCompare(b.branch_id || "");
    });

  return (
    <div dir="rtl" className="min-h-screen bg-slate-50 p-4 sm:p-6 font-sans">
      <div className="max-w-7xl mx-auto space-y-6">

        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">דשבורד סנכרון שופרסל</h1>
            <p className="text-slate-500 text-sm mt-1">
              {cursor ? `Cursor נוכחי: סניף ${cursor} (${cursor_idx + 1}/${stats.total})` : "מחזור הושלם — cursor מאופס"}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={load} disabled={loading}>
              <RefreshCw className={`w-4 h-4 ml-1 ${loading ? "animate-spin" : ""}`} />
              רענן
            </Button>
            <Button variant="outline" size="sm" onClick={handleRecalc} disabled={syncing}>
              חשב מחדש מוצרים
            </Button>
            <Button variant="outline" size="sm" onClick={handleResetCursor} disabled={syncing}>
              אפס Cursor
            </Button>
            <Button size="sm" onClick={handleRunNow} disabled={syncing} className="bg-teal-600 hover:bg-teal-700 text-white">
              {syncing ? <RefreshCw className="w-4 h-4 animate-spin ml-1" /> : null}
              הרץ עכשיו (2 סניפים)
            </Button>
          </div>
        </div>

        {resetMsg && <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-2 rounded-lg text-sm">{resetMsg}</div>}
        {recalcMsg && <div className="bg-blue-50 border border-blue-200 text-blue-700 px-4 py-2 rounded-lg text-sm">{recalcMsg}</div>}

        {/* KPIs */}
        <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
          {[
            { label: "סה\"כ סניפים", value: stats.total, color: "text-slate-700" },
            { label: "סונכרנו היום", value: stats.synced_today, color: "text-green-600" },
            { label: "ישנים 3+ ימים", value: stats.stale_3days, color: "text-yellow-600" },
            { label: "ישנים 7+ ימים", value: stats.stale_7days, color: "text-red-600" },
            { label: "לא סונכרנו", value: stats.never_synced, color: "text-gray-500" },
            { label: "סה\"כ מוצרים", value: stats.total_products?.toLocaleString(), color: "text-teal-600" },
          ].map(({ label, value, color }) => (
            <div key={label} className="bg-white rounded-xl border border-slate-200 p-4 text-center shadow-sm">
              <div className={`text-2xl font-bold ${color}`}>{value}</div>
              <div className="text-xs text-slate-500 mt-1">{label}</div>
            </div>
          ))}
        </div>

        {/* Progress bar */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="flex justify-between text-sm text-slate-600 mb-2">
            <span>התקדמות המחזור הנוכחי</span>
            <span>{cursor_idx >= 0 ? cursor_idx : stats.total} / {stats.total}</span>
          </div>
          <div className="w-full bg-slate-100 rounded-full h-3">
            <div
              className="bg-teal-500 h-3 rounded-full transition-all"
              style={{ width: `${cursor_idx >= 0 ? (cursor_idx / stats.total) * 100 : 100}%` }}
            />
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-3 items-center">
          <Input
            placeholder="חיפוש לפי שם / עיר / מזהה..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-64 text-sm"
          />
          <select
            value={subChainFilter}
            onChange={e => setSubChainFilter(e.target.value)}
            className="border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white"
          >
            {subChains.map(s => <option key={s} value={s}>{s === "all" ? "כל תת-הרשתות" : s}</option>)}
          </select>
          <select
            value={sortBy}
            onChange={e => setSortBy(e.target.value)}
            className="border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white"
          >
            <option value="branch_id">מיון: מזהה</option>
            <option value="last_price_update">מיון: עדכון אחרון</option>
            <option value="product_count">מיון: מוצרים</option>
          </select>
          <span className="text-sm text-slate-500">{filtered.length} סניפים</span>
        </div>

        {/* Table */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="text-right px-4 py-3 text-slate-600 font-medium">מזהה</th>
                <th className="text-right px-4 py-3 text-slate-600 font-medium">שם סניף</th>
                <th className="text-right px-4 py-3 text-slate-600 font-medium">עיר</th>
                <th className="text-right px-4 py-3 text-slate-600 font-medium">תת-רשת</th>
                <th className="text-right px-4 py-3 text-slate-600 font-medium">עדכניות</th>
                <th className="text-right px-4 py-3 text-slate-600 font-medium">עדכון אחרון</th>
                <th className="text-right px-4 py-3 text-slate-600 font-medium">סה"כ מוצרים (PriceFull)</th>
                <th className="text-right px-4 py-3 text-slate-600 font-medium">עודכנו (Price יומי)</th>
                <th className="text-right px-4 py-3 text-slate-600 font-medium">מוצרים בעדכון אחרון</th>
                <th className="text-right px-4 py-3 text-slate-600 font-medium">תאריך עדכון יומי</th>
                <th className="text-right px-4 py-3 text-slate-600 font-medium">קובץ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map(branch => (
                <tr key={branch.id} className={`hover:bg-slate-50 ${cursor === branch.branch_id ? "bg-teal-50" : ""}`}>
                  <td className="px-4 py-3 font-mono text-xs text-slate-500">
                    {branch.branch_id}
                    {cursor === branch.branch_id && <span className="mr-1 text-teal-600 font-bold">◄</span>}
                  </td>
                  <td className="px-4 py-3 font-medium text-slate-800">{branch.name}</td>
                  <td className="px-4 py-3 text-slate-600">{branch.city || "—"}</td>
                  <td className="px-4 py-3 text-slate-500 text-xs">{branch.sub_chain || "—"}</td>
                  <td className="px-4 py-3">{ageBadge(branch.last_price_update)}</td>
                  <td className="px-4 py-3 text-slate-600 text-xs whitespace-nowrap">{fmt(branch.last_price_update) || "—"}</td>
                  <td className="px-4 py-3 text-slate-700 font-medium">{branch.product_count ? branch.product_count.toLocaleString() : "—"}</td>
                  <td className="px-4 py-3 text-teal-600 text-xs font-medium">{branch.price_file_count ? branch.price_file_count.toLocaleString() : "—"}</td>
                  <td className="px-4 py-3 text-xs">
                    {(branch.last_daily_created || branch.last_daily_updated) ? (
                      <div className="flex flex-col">
                        <span className="text-green-600 font-medium">+{(branch.last_daily_created || 0).toLocaleString()} חדשים</span>
                        <span className="text-blue-600 font-medium">~{(branch.last_daily_updated || 0).toLocaleString()} עודכנו</span>
                      </div>
                    ) : "—"}
                  </td>
                  <td className="px-4 py-3 text-slate-600 text-xs whitespace-nowrap">{fmt(branch.last_daily_update) || "—"}</td>
                  <td className="px-4 py-3">
                    {branch.last_price_file ? (
                      <span className="text-xs text-slate-400 font-mono truncate max-w-[120px] block">{branch.last_price_file}</span>
                    ) : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Live Activity Feed */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
          <div className="flex items-center gap-2 mb-3">
            <Zap className="w-4 h-4 text-teal-500" />
            <h2 className="font-semibold text-slate-800">עדכונים חיים מהאוטומציה</h2>
            {liveUpdates.length > 0 && (
              <Badge className="bg-teal-100 text-teal-700 border-teal-200 mr-auto">{liveUpdates.length} עדכונים</Badge>
            )}
          </div>
          {liveUpdates.length === 0 ? (
            <p className="text-slate-400 text-sm">ממתין לעדכונים... (האוטומציה רצה כל 5 דקות)</p>
          ) : (
            <div className="space-y-1 max-h-64 overflow-y-auto">
              {liveUpdates.map(u => (
                <div key={u.id} className="flex items-center gap-3 text-sm bg-teal-50 border border-teal-100 rounded-lg px-3 py-2 animate-pulse-once">
                  <CheckCircle className="w-4 h-4 text-teal-500 flex-shrink-0" />
                  <span className="text-slate-400 text-xs font-mono whitespace-nowrap">{u.time}</span>
                  <span className="font-medium text-slate-800">{u.name}</span>
                  <span className="text-slate-500 text-xs">{u.city}</span>
                  <span className="text-slate-400 text-xs">{u.sub_chain}</span>
                  <span className="mr-auto text-teal-600 text-xs font-medium">{u.product_count?.toLocaleString()} מוצרים</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent logs */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
          <h2 className="font-semibold text-slate-800 mb-3">ריצות אחרונות</h2>
          <div className="space-y-2">
            {recent_logs.length === 0 && <p className="text-slate-400 text-sm">אין לוגים</p>}
            {recent_logs.map(log => (
              <div key={log.id} className="flex items-center gap-3 text-sm border-b border-slate-50 pb-2">
                {log.status === "success" ? <CheckCircle className="w-4 h-4 text-green-500 flex-shrink-0" /> :
                 log.status === "error" ? <XCircle className="w-4 h-4 text-red-500 flex-shrink-0" /> :
                 <Clock className="w-4 h-4 text-yellow-500 flex-shrink-0" />}
                <span className="text-slate-500 text-xs whitespace-nowrap">{fmt(log.started_at)}</span>
                <span className="text-slate-700">{log.sync_type} — {log.records_processed || 0} רשומות</span>
                {log.error_message && <span className="text-red-500 text-xs truncate">{log.error_message}</span>}
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}