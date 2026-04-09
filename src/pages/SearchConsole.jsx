import React, { useState, useEffect } from "react";
import { getSearchConsoleData } from "@/functions/getSearchConsoleData";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Search, Globe, AlertCircle, CheckCircle2, TrendingUp, FileText, RefreshCw, ExternalLink, Map } from "lucide-react";

const formatNum = (n) => n >= 1000 ? (n / 1000).toFixed(1) + 'K' : (n || 0).toString();
const formatPct = (n) => ((n || 0) * 100).toFixed(1) + '%';

export default function SearchConsole() {
  const [activeTab, setActiveTab] = useState("indexing");
  const [indexingData, setIndexingData] = useState(null);
  const [perfData, setPerfData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState("");
  const [inspectUrl, setInspectUrl] = useState("");
  const [inspectResult, setInspectResult] = useState(null);
  const [inspecting, setInspecting] = useState(false);
  const [days, setDays] = useState(28);

  const fetchData = async (tab = activeTab) => {
    setLoading(true);
    setError(null);
    try {
      if (tab === "indexing") {
        const res = await getSearchConsoleData({ type: "indexing", days: 90 });
        setIndexingData(res.data);
      } else if (tab === "performance") {
        const res = await getSearchConsoleData({ type: "performance", days });
        setPerfData(res.data);
      }
    } catch (e) {
      setError(e.message || "שגיאה בטעינת נתונים");
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchData(activeTab);
  }, [activeTab]);

  const handleInspect = async () => {
    if (!inspectUrl) return;
    setInspecting(true);
    setInspectResult(null);
    try {
      const res = await getSearchConsoleData({ type: "inspect", inspectUrl });
      setInspectResult(res.data?.result);
    } catch (e) {
      setError(e.message);
    }
    setInspecting(false);
  };

  const filteredPages = (indexingData?.indexedPages || []).filter(p =>
    !search || p.url.toLowerCase().includes(search.toLowerCase())
  );

  const sortedPerf = (perfData?.rows || [])
    .sort((a, b) => b.clicks - a.clicks)
    .filter(r => !search || r.keys[0].toLowerCase().includes(search.toLowerCase()));

  const inspectVerdict = inspectResult?.inspectionResult?.indexStatusResult?.verdict;
  const verdictColor = {
    PASS: "bg-green-100 text-green-800",
    FAIL: "bg-red-100 text-red-800",
    NEUTRAL: "bg-yellow-100 text-yellow-800",
  }[inspectVerdict] || "bg-gray-100 text-gray-800";

  return (
    <div dir="rtl" className="min-h-screen bg-slate-50 p-4 md:p-8 font-assistant">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
              <Globe className="w-6 h-6 text-teal-600" />
              Google Search Console
            </h1>
            {indexingData?.site && (
              <p className="text-sm text-slate-500 mt-1">{indexingData.site}</p>
            )}
          </div>
          <Button onClick={() => fetchData()} disabled={loading} variant="outline" size="sm">
            <RefreshCw className={`w-4 h-4 ml-1 ${loading ? "animate-spin" : ""}`} />
            רענן
          </Button>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4 flex items-center gap-2 text-red-700">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            {error}
          </div>
        )}

        <Tabs value={activeTab} onValueChange={(v) => { setActiveTab(v); setSearch(""); }}>
          <TabsList className="mb-6">
            <TabsTrigger value="indexing">אינדוקס וסריקה</TabsTrigger>
            <TabsTrigger value="performance">ביצועי חיפוש</TabsTrigger>
            <TabsTrigger value="inspect">בדיקת URL</TabsTrigger>
            <TabsTrigger value="sitemaps">Sitemaps</TabsTrigger>
          </TabsList>

          {/* === אינדוקס === */}
          <TabsContent value="indexing">
            {loading ? <LoadingState /> : (
              <>
                {indexingData && (
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-6">
                    <StatCard title="דפים באינדקס" value={indexingData.totalIndexedPages} icon={<CheckCircle2 className="w-5 h-5 text-green-600" />} color="green" />
                    <StatCard title="Sitemaps" value={indexingData.sitemaps?.length || 0} icon={<Map className="w-5 h-5 text-blue-600" />} color="blue" />
                    <StatCard title="שגיאות Sitemap" value={indexingData.sitemaps?.reduce((s, sm) => s + (sm.errors || 0), 0)} icon={<AlertCircle className="w-5 h-5 text-red-600" />} color="red" />
                  </div>
                )}

                <div className="mb-4">
                  <Input
                    placeholder="חפש URL..."
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    className="max-w-md"
                    dir="ltr"
                  />
                </div>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">דפים שנסרקו ונמצאים בגוגל (90 יום אחרונים)</CardTitle>
                  </CardHeader>
                  <CardContent className="p-0">
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead className="bg-slate-50 border-b">
                          <tr>
                            <th className="text-right p-3 font-medium text-slate-600">URL</th>
                            <th className="text-center p-3 font-medium text-slate-600">קליקים</th>
                            <th className="text-center p-3 font-medium text-slate-600">חשיפות</th>
                            <th className="text-center p-3 font-medium text-slate-600">CTR</th>
                            <th className="text-center p-3 font-medium text-slate-600">מיקום</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredPages.slice(0, 100).map((page, i) => (
                            <tr key={i} className="border-b hover:bg-slate-50">
                              <td className="p-3 max-w-xs">
                                <a href={page.url} target="_blank" rel="noopener noreferrer"
                                  className="text-teal-600 hover:underline flex items-center gap-1 text-xs truncate">
                                  <ExternalLink className="w-3 h-3 flex-shrink-0" />
                                  <span className="truncate">{page.url}</span>
                                </a>
                              </td>
                              <td className="p-3 text-center font-medium">{formatNum(page.clicks)}</td>
                              <td className="p-3 text-center text-slate-600">{formatNum(page.impressions)}</td>
                              <td className="p-3 text-center text-slate-600">{formatPct(page.ctr)}</td>
                              <td className="p-3 text-center">
                                <Badge variant="outline" className="text-xs">
                                  {(page.position || 0).toFixed(1)}
                                </Badge>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      {filteredPages.length === 0 && !loading && (
                        <p className="text-center text-slate-400 py-8">אין נתונים</p>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </>
            )}
          </TabsContent>

          {/* === ביצועים === */}
          <TabsContent value="performance">
            <div className="flex items-center gap-3 mb-4">
              <Input placeholder="חפש URL..." value={search} onChange={e => setSearch(e.target.value)} className="max-w-md" dir="ltr" />
              <select
                value={days}
                onChange={e => { setDays(Number(e.target.value)); }}
                className="border rounded-md px-3 py-2 text-sm bg-white"
              >
                <option value={7}>7 ימים</option>
                <option value={28}>28 ימים</option>
                <option value={90}>90 ימים</option>
              </select>
              <Button size="sm" onClick={() => fetchData("performance")} disabled={loading}>
                <RefreshCw className={`w-4 h-4 ml-1 ${loading ? "animate-spin" : ""}`} />
                טען
              </Button>
            </div>

            {loading ? <LoadingState /> : (
              <Card>
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-slate-50 border-b">
                        <tr>
                          <th className="text-right p-3 font-medium text-slate-600">דף</th>
                          <th className="text-center p-3 font-medium text-slate-600">קליקים</th>
                          <th className="text-center p-3 font-medium text-slate-600">חשיפות</th>
                          <th className="text-center p-3 font-medium text-slate-600">CTR</th>
                          <th className="text-center p-3 font-medium text-slate-600">מיקום</th>
                        </tr>
                      </thead>
                      <tbody>
                        {sortedPerf.slice(0, 200).map((row, i) => (
                          <tr key={i} className="border-b hover:bg-slate-50">
                            <td className="p-3 max-w-xs">
                              <a href={row.keys[0]} target="_blank" rel="noopener noreferrer"
                                className="text-teal-600 hover:underline flex items-center gap-1 text-xs truncate">
                                <ExternalLink className="w-3 h-3 flex-shrink-0" />
                                <span className="truncate">{row.keys[0]}</span>
                              </a>
                            </td>
                            <td className="p-3 text-center font-bold">{formatNum(row.clicks)}</td>
                            <td className="p-3 text-center text-slate-600">{formatNum(row.impressions)}</td>
                            <td className="p-3 text-center">{formatPct(row.ctr)}</td>
                            <td className="p-3 text-center">
                              <Badge variant={row.position <= 3 ? "default" : "outline"} className="text-xs">
                                {(row.position || 0).toFixed(1)}
                              </Badge>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {sortedPerf.length === 0 && !loading && (
                      <p className="text-center text-slate-400 py-8">אין נתונים</p>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* === בדיקת URL === */}
          <TabsContent value="inspect">
            <Card className="mb-4">
              <CardContent className="pt-4">
                <div className="flex gap-2">
                  <Input
                    placeholder="https://pirsum-hamonim.com/..."
                    value={inspectUrl}
                    onChange={e => setInspectUrl(e.target.value)}
                    dir="ltr"
                    className="flex-1"
                  />
                  <Button onClick={handleInspect} disabled={inspecting || !inspectUrl}>
                    {inspecting ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                    בדוק
                  </Button>
                </div>
                <p className="text-xs text-slate-500 mt-2">הזן URL מלא לבדיקת סטטוס האינדוקס שלו בגוגל</p>
              </CardContent>
            </Card>

            {inspectResult && (
              <Card>
                <CardContent className="pt-4 space-y-4">
                  <div className="flex items-center gap-3">
                    <span className={`px-3 py-1 rounded-full text-sm font-medium ${verdictColor}`}>
                      {inspectVerdict === 'PASS' ? '✓ מאונדקס' : inspectVerdict === 'FAIL' ? '✗ לא מאונדקס' : '⚠ לא ברור'}
                    </span>
                    <span className="text-slate-600 text-sm">{inspectUrl}</span>
                  </div>

                  {inspectResult.inspectionResult?.indexStatusResult && (
                    <div className="grid grid-cols-2 gap-3 text-sm">
                      {[
                        ['סטטוס', inspectResult.inspectionResult.indexStatusResult.coverageState],
                        ['Robots', inspectResult.inspectionResult.indexStatusResult.robotsTxtState],
                        ['נסרק לאחרונה', inspectResult.inspectionResult.indexStatusResult.lastCrawlTime?.split('T')[0]],
                        ['Canonical', inspectResult.inspectionResult.indexStatusResult.googleCanonical],
                      ].map(([label, val]) => val && (
                        <div key={label} className="bg-slate-50 rounded-lg p-3">
                          <p className="text-slate-500 text-xs mb-1">{label}</p>
                          <p className="font-medium break-all">{val}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  <details className="text-xs">
                    <summary className="cursor-pointer text-slate-500">תגובה מלאה</summary>
                    <pre className="bg-slate-100 rounded p-3 mt-2 overflow-auto max-h-64 text-left">
                      {JSON.stringify(inspectResult, null, 2)}
                    </pre>
                  </details>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* === Sitemaps === */}
          <TabsContent value="sitemaps">
            {loading ? <LoadingState /> : (
              <div className="space-y-3">
                {(indexingData?.sitemaps || []).map((sm, i) => (
                  <Card key={i}>
                    <CardContent className="pt-4">
                      <div className="flex items-start justify-between mb-3">
                        <a href={sm.path} target="_blank" rel="noopener noreferrer"
                          className="text-teal-600 hover:underline text-sm flex items-center gap-1">
                          <FileText className="w-4 h-4" />
                          {sm.path}
                        </a>
                        <div className="flex gap-2">
                          {sm.errors > 0 && <Badge className="bg-red-100 text-red-700">{sm.errors} שגיאות</Badge>}
                          {sm.warnings > 0 && <Badge className="bg-yellow-100 text-yellow-700">{sm.warnings} אזהרות</Badge>}
                          {!sm.errors && !sm.warnings && <Badge className="bg-green-100 text-green-700">תקין</Badge>}
                        </div>
                      </div>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs text-slate-600">
                        <div><span className="text-slate-400">הוגש:</span> {sm.lastSubmitted?.split('T')[0] || '-'}</div>
                        <div><span className="text-slate-400">הורד:</span> {sm.lastDownloaded?.split('T')[0] || '-'}</div>
                        {sm.contents?.map((c, ci) => (
                          <div key={ci}><span className="text-slate-400">{c.type}:</span> {c.submitted} הוגשו, {c.indexed} אונדקסו</div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                ))}
                {!indexingData?.sitemaps?.length && (
                  <p className="text-center text-slate-400 py-8">אין Sitemaps רשומים</p>
                )}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon, color }) {
  const colors = {
    green: "bg-green-50 border-green-100",
    blue: "bg-blue-50 border-blue-100",
    red: "bg-red-50 border-red-100",
  };
  return (
    <Card className={`border ${colors[color] || ""}`}>
      <CardContent className="pt-4 flex items-center gap-3">
        {icon}
        <div>
          <p className="text-2xl font-bold">{value ?? '-'}</p>
          <p className="text-xs text-slate-500">{title}</p>
        </div>
      </CardContent>
    </Card>
  );
}

function LoadingState() {
  return (
    <div className="flex items-center justify-center py-16">
      <RefreshCw className="w-6 h-6 animate-spin text-teal-600" />
      <span className="mr-2 text-slate-500">טוען נתונים...</span>
    </div>
  );
}