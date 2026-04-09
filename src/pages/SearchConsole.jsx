import React, { useState, useEffect } from "react";
import { getSearchConsoleData } from "@/functions/getSearchConsoleData";
import { getSearchConsoleCoverage } from "@/functions/getSearchConsoleCoverage";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Search, Globe, AlertCircle, CheckCircle2, RefreshCw, ExternalLink, FileText, XCircle, TrendingUp } from "lucide-react";

const formatNum = (n) => n >= 1000 ? (n / 1000).toFixed(1) + 'K' : (n || 0).toString();
const formatPct = (n) => ((n || 0) * 100).toFixed(1) + '%';

export default function SearchConsole() {
  const [activeTab, setActiveTab] = useState("coverage");
  const [coverageData, setCoverageData] = useState(null);
  const [perfData, setPerfData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState("");
  const [inspectUrl, setInspectUrl] = useState("");
  const [inspectResult, setInspectResult] = useState(null);
  const [inspecting, setInspecting] = useState(false);
  const [days, setDays] = useState(28);
  const [perfFilter, setPerfFilter] = useState("all");

  const fetchCoverage = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getSearchConsoleCoverage({});
      setCoverageData(res.data);
    } catch (e) {
      setError(e.message || "שגיאה בטעינת נתונים");
    }
    setLoading(false);
  };

  const fetchPerf = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getSearchConsoleData({ type: "performance", days });
      setPerfData(res.data);
    } catch (e) {
      setError(e.message || "שגיאה בטעינת נתונים");
    }
    setLoading(false);
  };

  useEffect(() => {
    if (activeTab === "coverage") fetchCoverage();
    else if (activeTab === "performance") fetchPerf();
  }, [activeTab]);

  const handleInspect = async () => {
    if (!inspectUrl) return;
    setInspecting(true);
    setInspectResult(null);
    try {
      const res = await getSearchConsoleCoverage({ inspectUrl });
      setInspectResult(res.data?.inspectResult);
    } catch (e) {
      setError(e.message);
    }
    setInspecting(false);
  };

  // דפים לטאב Coverage
  const allIndexed = coverageData?.indexedPages || [];
  const filteredIndexed = allIndexed.filter(p =>
    !search || p.url.toLowerCase().includes(search.toLowerCase())
  );

  // ביצועים
  const perfRows = (perfData?.rows || [])
    .sort((a, b) => b.impressions - a.impressions)
    .filter(r => !search || r.keys[0].toLowerCase().includes(search.toLowerCase()))
    .filter(r => {
      if (perfFilter === "no_clicks") return r.impressions > 0 && r.clicks === 0;
      if (perfFilter === "top") return r.clicks > 0;
      return true;
    });

  const summary = coverageData?.summary;
  const inspectVerdict = inspectResult?.inspectionResult?.indexStatusResult?.verdict;
  const verdictColor = { PASS: "bg-green-100 text-green-800", FAIL: "bg-red-100 text-red-800", NEUTRAL: "bg-yellow-100 text-yellow-800" }[inspectVerdict] || "bg-gray-100 text-gray-800";
  const verdictLabel = { PASS: "✓ מאונדקס", FAIL: "✗ לא מאונדקס", NEUTRAL: "⚠ לא ברור" }[inspectVerdict] || inspectVerdict;

  return (
    <div dir="rtl" className="min-h-screen bg-slate-50 p-4 md:p-8 font-assistant">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
              <Globe className="w-6 h-6 text-teal-600" />
              Google Search Console
            </h1>
            {summary?.site && <p className="text-sm text-slate-500 mt-1">{summary.site}</p>}
          </div>
          <Button onClick={() => activeTab === "coverage" ? fetchCoverage() : fetchPerf()} disabled={loading} variant="outline" size="sm">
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
            <TabsTrigger value="coverage">כיסוי אינדקס</TabsTrigger>
            <TabsTrigger value="performance">ביצועי חיפוש</TabsTrigger>
            <TabsTrigger value="sitemaps">Sitemaps</TabsTrigger>
            <TabsTrigger value="inspect">בדיקת URL</TabsTrigger>
          </TabsList>

          {/* ===== COVERAGE ===== */}
          <TabsContent value="coverage">
            {loading ? <LoadingState /> : (
              <>
                {summary && (
                  <>
                    {/* Alert אם יש פער גדול */}
                    {summary.coverageGap > 50 && (
                      <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 mb-4 flex items-start gap-3">
                        <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                        <div>
                          <p className="font-semibold text-amber-800">בעיית אינדוקס חמורה</p>
                          <p className="text-sm text-amber-700 mt-1">
                            הוגשו <strong>{summary.sitemapSubmitted.toLocaleString()}</strong> דפים ל-Sitemap, אך גוגל אינדקס רק <strong>{summary.sitemapIndexed.toLocaleString()}</strong> ({100 - summary.coverageGap}%).
                            כ-<strong>{summary.sitemapNotIndexed.toLocaleString()}</strong> דפים לא באינדקס ({summary.coverageGap}%).
                          </p>
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                      <StatCard title="נמצאו ע״י גוגל" value={summary.totalFoundByGoogle.toLocaleString()} icon={<CheckCircle2 className="w-5 h-5 text-green-600" />} color="green" />
                      <StatCard title="הוגשו בסיטמאפ" value={summary.sitemapSubmitted.toLocaleString()} icon={<FileText className="w-5 h-5 text-blue-600" />} color="blue" />
                      <StatCard title="אונדקסו מסיטמאפ" value={summary.sitemapIndexed.toLocaleString()} icon={<CheckCircle2 className="w-5 h-5 text-teal-600" />} color="teal" />
                      <StatCard title="לא אונדקסו" value={summary.sitemapNotIndexed.toLocaleString()} icon={<XCircle className="w-5 h-5 text-red-600" />} color="red" />
                    </div>
                  </>
                )}

                <div className="mb-4">
                  <Input placeholder="חפש URL..." value={search} onChange={e => setSearch(e.target.value)} className="max-w-md" dir="ltr" />
                </div>

                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-green-600" />
                      דפים שגוגל מצא (נמצאים בתוצאות חיפוש)
                      <Badge variant="outline">{filteredIndexed.length.toLocaleString()}</Badge>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-0">
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead className="bg-slate-50 border-b">
                          <tr>
                            <th className="text-right p-3 font-medium text-slate-600">URL</th>
                            <th className="text-center p-3 font-medium text-slate-600 whitespace-nowrap">קליקים</th>
                            <th className="text-center p-3 font-medium text-slate-600 whitespace-nowrap">חשיפות</th>
                            <th className="text-center p-3 font-medium text-slate-600 whitespace-nowrap">מיקום</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredIndexed.slice(0, 200).map((page, i) => (
                            <tr key={i} className="border-b hover:bg-slate-50">
                              <td className="p-3 max-w-sm">
                                <a href={page.url} target="_blank" rel="noopener noreferrer"
                                  className="text-teal-600 hover:underline flex items-center gap-1 text-xs">
                                  <ExternalLink className="w-3 h-3 flex-shrink-0" />
                                  <span className="truncate block max-w-xs">{page.url}</span>
                                </a>
                              </td>
                              <td className="p-3 text-center font-medium">{formatNum(page.clicks)}</td>
                              <td className="p-3 text-center text-slate-600">{formatNum(page.impressions)}</td>
                              <td className="p-3 text-center">
                                <Badge variant={page.position <= 10 ? "default" : "outline"} className="text-xs">
                                  {(page.position || 0).toFixed(1)}
                                </Badge>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      {filteredIndexed.length === 0 && <p className="text-center text-slate-400 py-8">אין נתונים</p>}
                      {filteredIndexed.length > 200 && (
                        <p className="text-center text-slate-400 text-xs py-3">מוצגים 200 מתוך {filteredIndexed.length} דפים</p>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </>
            )}
          </TabsContent>

          {/* ===== PERFORMANCE ===== */}
          <TabsContent value="performance">
            <div className="flex flex-wrap items-center gap-3 mb-4">
              <Input placeholder="חפש URL..." value={search} onChange={e => setSearch(e.target.value)} className="max-w-sm" dir="ltr" />
              <select value={days} onChange={e => setDays(Number(e.target.value))} className="border rounded-md px-3 py-2 text-sm bg-white">
                <option value={7}>7 ימים</option>
                <option value={28}>28 ימים</option>
                <option value={90}>90 ימים</option>
              </select>
              <select value={perfFilter} onChange={e => setPerfFilter(e.target.value)} className="border rounded-md px-3 py-2 text-sm bg-white">
                <option value="all">כל הדפים</option>
                <option value="top">רק עם קליקים</option>
                <option value="no_clicks">חשיפות בלי קליקים</option>
              </select>
              <Button size="sm" onClick={fetchPerf} disabled={loading}>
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
                        {perfRows.slice(0, 300).map((row, i) => (
                          <tr key={i} className="border-b hover:bg-slate-50">
                            <td className="p-3 max-w-sm">
                              <a href={row.keys[0]} target="_blank" rel="noopener noreferrer"
                                className="text-teal-600 hover:underline flex items-center gap-1 text-xs">
                                <ExternalLink className="w-3 h-3 flex-shrink-0" />
                                <span className="truncate block max-w-xs">{row.keys[0]}</span>
                              </a>
                            </td>
                            <td className="p-3 text-center font-bold">{formatNum(row.clicks)}</td>
                            <td className="p-3 text-center text-slate-600">{formatNum(row.impressions)}</td>
                            <td className="p-3 text-center">{formatPct(row.ctr)}</td>
                            <td className="p-3 text-center">
                              <Badge variant={row.position <= 10 ? "default" : "outline"} className="text-xs">
                                {(row.position || 0).toFixed(1)}
                              </Badge>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {perfRows.length === 0 && <p className="text-center text-slate-400 py-8">אין נתונים</p>}
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* ===== SITEMAPS ===== */}
          <TabsContent value="sitemaps">
            {loading ? <LoadingState /> : (
              <div className="space-y-3">
                {(coverageData?.sitemaps || []).map((sm, i) => (
                  <Card key={i}>
                    <CardContent className="pt-4">
                      <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
                        <a href={sm.path} target="_blank" rel="noopener noreferrer"
                          className="text-teal-600 hover:underline text-sm flex items-center gap-1">
                          <FileText className="w-4 h-4" />
                          {sm.path}
                        </a>
                        <div className="flex gap-2 flex-wrap">
                          {sm.errors > 0 && <Badge className="bg-red-100 text-red-700">{sm.errors} שגיאות</Badge>}
                          {sm.warnings > 0 && <Badge className="bg-yellow-100 text-yellow-700">{sm.warnings} אזהרות</Badge>}
                          {!sm.errors && !sm.warnings && <Badge className="bg-green-100 text-green-700">תקין</Badge>}
                        </div>
                      </div>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                        <InfoBox label="הוגשו" value={sm.submitted?.toLocaleString()} />
                        <InfoBox label="אונדקסו" value={sm.indexed?.toLocaleString()} highlight={sm.indexed === 0 && sm.submitted > 0 ? "red" : "green"} />
                        <InfoBox label="לא אונדקסו" value={sm.notIndexed?.toLocaleString()} highlight={sm.notIndexed > 0 ? "red" : "green"} />
                        <InfoBox label="עודכן לאחרונה" value={sm.lastDownloaded?.split('T')[0] || '-'} />
                      </div>
                      {sm.indexed === 0 && sm.submitted > 0 && (
                        <div className="mt-3 bg-red-50 border border-red-200 rounded p-3 text-sm text-red-700">
                          ⚠️ גוגל הורד את ה-Sitemap אך לא אינדקס אף דף ממנו. בדוק שה-Sitemap מחזיר URLs תקינים ושהדפים לא חסומים ב-robots.txt.
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))}
                {!coverageData?.sitemaps?.length && (
                  <p className="text-center text-slate-400 py-8">אין Sitemaps — לחץ על "רענן" לטעינה</p>
                )}
              </div>
            )}
          </TabsContent>

          {/* ===== INSPECT URL ===== */}
          <TabsContent value="inspect">
            <Card className="mb-4">
              <CardContent className="pt-4">
                <div className="flex gap-2">
                  <Input
                    placeholder="https://pirsum-hamonim.com/Business?slug=..."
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
                  <div className="flex items-center gap-3 flex-wrap">
                    <span className={`px-3 py-1 rounded-full text-sm font-medium ${verdictColor}`}>
                      {verdictLabel}
                    </span>
                    <span className="text-slate-600 text-xs break-all">{inspectUrl}</span>
                  </div>

                  {inspectResult.inspectionResult?.indexStatusResult && (() => {
                    const r = inspectResult.inspectionResult.indexStatusResult;
                    return (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                        {[
                          ['סטטוס כיסוי', r.coverageState],
                          ['Robots.txt', r.robotsTxtState],
                          ['נסרק לאחרונה', r.lastCrawlTime?.split('T')[0]],
                          ['Google Canonical', r.googleCanonical],
                          ['User Canonical', r.userCanonical],
                          ['Mobile Friendliness', r.mobileFriendliness],
                        ].filter(([, v]) => v).map(([label, val]) => (
                          <div key={label} className="bg-slate-50 rounded-lg p-3">
                            <p className="text-slate-400 text-xs mb-1">{label}</p>
                            <p className="font-medium text-xs break-all">{val}</p>
                          </div>
                        ))}
                      </div>
                    );
                  })()}

                  <details className="text-xs">
                    <summary className="cursor-pointer text-slate-500 hover:text-slate-700">פרטים מלאים</summary>
                    <pre className="bg-slate-100 rounded p-3 mt-2 overflow-auto max-h-64 text-left text-xs">
                      {JSON.stringify(inspectResult, null, 2)}
                    </pre>
                  </details>
                </CardContent>
              </Card>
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
    teal: "bg-teal-50 border-teal-100",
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

function InfoBox({ label, value, highlight }) {
  const colors = { red: "text-red-600", green: "text-green-600" };
  return (
    <div className="bg-slate-50 rounded-lg p-3 text-sm">
      <p className="text-slate-400 text-xs mb-1">{label}</p>
      <p className={`font-semibold ${colors[highlight] || ""}`}>{value ?? '-'}</p>
    </div>
  );
}

function LoadingState() {
  return (
    <div className="flex items-center justify-center py-16 gap-2">
      <RefreshCw className="w-5 h-5 animate-spin text-teal-600" />
      <span className="text-slate-500">טוען נתונים...</span>
    </div>
  );
}