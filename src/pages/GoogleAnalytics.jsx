import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { getAnalyticsData } from '@/functions/getAnalyticsData';
import { getAnalyticsProperties } from '@/functions/getAnalyticsProperties';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, Users, Eye, TrendingUp, Clock, MousePointer, RefreshCw, AlertCircle, BarChart2, ChevronDown } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import { format } from 'date-fns';
import { he } from 'date-fns/locale';

const DATE_RANGES = [
    { label: '7 ימים אחרונים', value: '7daysAgo' },
    { label: '30 ימים אחרונים', value: '30daysAgo' },
    { label: '90 ימים אחרונים', value: '90daysAgo' },
];

const METRIC_LABELS = {
    sessions: 'סשנים',
    activeUsers: 'משתמשים פעילים',
    newUsers: 'משתמשים חדשים',
    screenPageViews: 'צפיות בעמודים',
    bounceRate: 'שיעור נטישה',
    averageSessionDuration: 'משך סשן ממוצע',
};

function StatCard({ icon: Icon, label, value, color }) {
    return (
        <Card className="border-0 shadow-sm">
            <CardContent className="p-5">
                <div className="flex items-center gap-3">
                    <div className={`p-2.5 rounded-xl ${color}`}>
                        <Icon className="w-5 h-5 text-white" />
                    </div>
                    <div>
                        <p className="text-sm text-slate-500">{label}</p>
                        <p className="text-2xl font-black text-slate-900">{value}</p>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}

function formatValue(metricName, value) {
    if (!value) return '0';
    const num = parseFloat(value);
    if (metricName === 'bounceRate') return (num * 100).toFixed(1) + '%';
    if (metricName === 'averageSessionDuration') {
        const mins = Math.floor(num / 60);
        const secs = Math.floor(num % 60);
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    }
    return Math.round(num).toLocaleString('he-IL');
}

export default function GoogleAnalyticsPage() {
    const [user, setUser] = useState(null);
    const [isLoadingAuth, setIsLoadingAuth] = useState(true);
    const [properties, setProperties] = useState([]);
    const [selectedProperty, setSelectedProperty] = useState('');
    const [savedPropertyId, setSavedPropertyId] = useState('');
    const [dateRange, setDateRange] = useState('30daysAgo');
    const [reportData, setReportData] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const [isLoadingProperties, setIsLoadingProperties] = useState(false);

    useEffect(() => {
        base44.auth.me()
            .then(u => setUser(u))
            .catch(() => setUser(null))
            .finally(() => setIsLoadingAuth(false));

        // Load saved property ID
        const saved = localStorage.getItem('ga_property_id');
        if (saved) setSavedPropertyId(saved);
    }, []);

    useEffect(() => {
        if (user?.role === 'admin') {
            loadProperties();
        }
    }, [user]);

    const loadProperties = async () => {
        setIsLoadingProperties(true);
        try {
            const res = await getAnalyticsProperties({});
            const accounts = res?.data?.data?.accountSummaries || [];
            const props = [];
            accounts.forEach(account => {
                (account.propertySummaries || []).forEach(prop => {
                    props.push({
                        id: prop.property.replace('properties/', ''),
                        name: prop.displayName,
                        account: account.displayName,
                    });
                });
            });
            setProperties(props);

            // Auto-select saved property
            const saved = localStorage.getItem('ga_property_id');
            if (saved && props.find(p => p.id === saved)) {
                setSelectedProperty(saved);
            } else if (props.length > 0) {
                setSelectedProperty(props[0].id);
            }
        } catch (e) {
            setError('שגיאה בטעינת נכסי Google Analytics');
        } finally {
            setIsLoadingProperties(false);
        }
    };

    const fetchReport = async () => {
        if (!selectedProperty) return;
        setIsLoading(true);
        setError('');
        try {
            // Save property for next time
            localStorage.setItem('ga_property_id', selectedProperty);
            setSavedPropertyId(selectedProperty);

            const res = await getAnalyticsData({ propertyId: selectedProperty, startDate: dateRange, endDate: 'today' });
            setReportData(res?.data?.data || null);
        } catch (e) {
            setError('שגיאה בטעינת הנתונים: ' + (e.message || e));
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        if (selectedProperty) fetchReport();
    }, [selectedProperty, dateRange]);

    if (isLoadingAuth) {
        return <div className="flex justify-center items-center h-screen"><Loader2 className="w-8 h-8 animate-spin text-teal-600" /></div>;
    }

    if (!user || user.role !== 'admin') {
        return (
            <div className="container mx-auto py-20 text-center" dir="rtl">
                <AlertCircle className="h-12 w-12 mx-auto text-red-500 mb-4" />
                <p className="text-2xl font-bold text-gray-700">אין לך הרשאת גישה לעמוד זה.</p>
                <p className="text-slate-500 mt-2">דף זה מיועד למנהלי המערכת בלבד.</p>
            </div>
        );
    }

    // Parse report rows into chart data
    const chartData = [];
    const totals = {};
    const metricNames = reportData?.metricHeaders?.map(h => h.name) || [];
    const dimNames = reportData?.dimensionHeaders?.map(h => h.name) || [];

    (reportData?.rows || []).forEach(row => {
        const entry = {};
        dimNames.forEach((dim, i) => {
            entry[dim] = row.dimensionValues?.[i]?.value || '';
        });
        metricNames.forEach((metric, i) => {
            const val = parseFloat(row.metricValues?.[i]?.value || '0');
            entry[metric] = val;
            totals[metric] = (totals[metric] || 0) + val;
        });

        // Format date dimension
        if (entry.date && entry.date.length === 8) {
            entry.displayDate = `${entry.date.slice(6, 8)}/${entry.date.slice(4, 6)}`;
        } else {
            entry.displayDate = entry.date || '';
        }
        chartData.push(entry);
    });

    return (
        <div className="min-h-screen bg-[#F8F9FA]" dir="rtl">
            {/* Header */}
            <div className="bg-white border-b border-slate-100 mb-8">
                <div className="container mx-auto px-4 py-10">
                    <div className="flex items-center gap-4 mb-2">
                        <a href="/Admin" className="text-teal-600 hover:text-teal-700 text-sm font-medium">← חזור לניהול</a>
                    </div>
                    <h1 className="text-3xl font-black text-slate-900 flex items-center gap-3">
                        <div className="bg-orange-100 p-2.5 rounded-xl">
                            <BarChart2 className="w-7 h-7 text-orange-600" />
                        </div>
                        Google Analytics
                        <span className="text-orange-500 text-4xl">.</span>
                    </h1>
                    <p className="text-slate-500 mt-1">נתוני תנועה ומשתמשים מ-Google Analytics 4</p>
                </div>
            </div>

            <div className="container mx-auto px-4 pb-16 space-y-6">

                {/* Controls */}
                <Card className="border-0 shadow-sm">
                    <CardContent className="p-5">
                        <div className="flex flex-wrap gap-4 items-end">
                            <div className="flex-1 min-w-[200px]">
                                <label className="text-sm font-medium text-slate-700 mb-1.5 block">נכס (Property)</label>
                                {isLoadingProperties ? (
                                    <div className="flex items-center gap-2 text-slate-500 text-sm py-2"><Loader2 className="w-4 h-4 animate-spin" /> טוען נכסים...</div>
                                ) : (
                                    <Select value={selectedProperty} onValueChange={setSelectedProperty}>
                                        <SelectTrigger>
                                            <SelectValue placeholder="בחר נכס..." />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {properties.map(p => (
                                                <SelectItem key={p.id} value={p.id}>
                                                    {p.name} ({p.id})
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                )}
                                {properties.length === 0 && !isLoadingProperties && (
                                    <div className="mt-2">
                                        <label className="text-xs text-slate-500 block mb-1">הכנס מזהה property ידנית</label>
                                        <Input
                                            placeholder="e.g. 123456789"
                                            value={selectedProperty}
                                            onChange={e => setSelectedProperty(e.target.value)}
                                            className="max-w-[200px]"
                                        />
                                    </div>
                                )}
                            </div>
                            <div className="min-w-[180px]">
                                <label className="text-sm font-medium text-slate-700 mb-1.5 block">טווח תאריכים</label>
                                <Select value={dateRange} onValueChange={setDateRange}>
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {DATE_RANGES.map(r => (
                                            <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <Button onClick={fetchReport} disabled={isLoading || !selectedProperty} className="bg-teal-600 hover:bg-teal-700 text-white">
                                {isLoading ? <Loader2 className="w-4 h-4 animate-spin ml-2" /> : <RefreshCw className="w-4 h-4 ml-2" />}
                                רענן
                            </Button>
                        </div>
                    </CardContent>
                </Card>

                {error && (
                    <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-red-700 flex items-center gap-2">
                        <AlertCircle className="w-5 h-5 flex-shrink-0" />
                        {error}
                    </div>
                )}

                {isLoading && (
                    <div className="flex justify-center py-20">
                        <Loader2 className="w-10 h-10 animate-spin text-teal-600" />
                    </div>
                )}

                {!isLoading && reportData && (
                    <>
                        {/* KPI Cards */}
                        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                            <StatCard icon={Users} label="משתמשים פעילים" value={formatValue('activeUsers', totals.activeUsers)} color="bg-teal-500" />
                            <StatCard icon={TrendingUp} label="סשנים" value={formatValue('sessions', totals.sessions)} color="bg-blue-500" />
                            <StatCard icon={MousePointer} label="משתמשים חדשים" value={formatValue('newUsers', totals.newUsers)} color="bg-green-500" />
                            <StatCard icon={Eye} label="צפיות בעמודים" value={formatValue('screenPageViews', totals.screenPageViews)} color="bg-purple-500" />
                            <StatCard icon={ChevronDown} label="שיעור נטישה" value={formatValue('bounceRate', totals.bounceRate / Math.max(chartData.length, 1))} color="bg-orange-500" />
                            <StatCard icon={Clock} label="משך סשן ממוצע" value={formatValue('averageSessionDuration', totals.averageSessionDuration / Math.max(chartData.length, 1))} color="bg-rose-500" />
                        </div>

                        {/* Sessions Chart */}
                        <Card className="border-0 shadow-sm">
                            <CardHeader className="pb-2">
                                <CardTitle className="text-lg font-bold text-slate-900">סשנים לאורך זמן</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <ResponsiveContainer width="100%" height={280}>
                                    <LineChart data={chartData}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                                        <XAxis dataKey="displayDate" tick={{ fontSize: 11 }} />
                                        <YAxis tick={{ fontSize: 11 }} />
                                        <Tooltip
                                            formatter={(val, name) => [Math.round(val).toLocaleString('he-IL'), METRIC_LABELS[name] || name]}
                                            labelFormatter={l => `תאריך: ${l}`}
                                        />
                                        <Line type="monotone" dataKey="sessions" stroke="#0d9488" strokeWidth={2} dot={false} name="sessions" />
                                        <Line type="monotone" dataKey="activeUsers" stroke="#3b82f6" strokeWidth={2} dot={false} name="activeUsers" />
                                    </LineChart>
                                </ResponsiveContainer>
                            </CardContent>
                        </Card>

                        {/* Page Views Chart */}
                        <Card className="border-0 shadow-sm">
                            <CardHeader className="pb-2">
                                <CardTitle className="text-lg font-bold text-slate-900">צפיות בעמודים</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <ResponsiveContainer width="100%" height={220}>
                                    <BarChart data={chartData}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                                        <XAxis dataKey="displayDate" tick={{ fontSize: 11 }} />
                                        <YAxis tick={{ fontSize: 11 }} />
                                        <Tooltip
                                            formatter={(val) => [Math.round(val).toLocaleString('he-IL'), 'צפיות']}
                                            labelFormatter={l => `תאריך: ${l}`}
                                        />
                                        <Bar dataKey="screenPageViews" fill="#8b5cf6" radius={[3, 3, 0, 0]} name="screenPageViews" />
                                    </BarChart>
                                </ResponsiveContainer>
                            </CardContent>
                        </Card>
                    </>
                )}

                {!isLoading && !reportData && !error && (
                    <div className="text-center py-16 text-slate-400">
                        <BarChart2 className="w-12 h-12 mx-auto mb-3 opacity-30" />
                        <p>בחר נכס כדי להציג נתונים</p>
                    </div>
                )}
            </div>
        </div>
    );
}