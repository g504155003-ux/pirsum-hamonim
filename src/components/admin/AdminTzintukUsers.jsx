import React, { useCallback, useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { PhoneCall, RefreshCw, Users, CheckCircle2, Clock } from 'lucide-react';
import { format } from 'date-fns';
import { he } from 'date-fns/locale';
import { hasTzintukPhone, isTzintukConnected } from '@/lib/tzintukStatus';

const asArray = (res) => res?.items ?? res ?? [];

export default function AdminTzintukUsers() {
    const [rows, setRows] = useState([]);
    const [loading, setLoading] = useState(true);

    const load = useCallback(async () => {
        setLoading(true);
        try {
            const [settingsRes, usersRes, assignmentsRes] = await Promise.all([
                base44.entities.TzintukSettings.list({ limit: 500 }).catch(() => []),
                base44.entities.User.list({ limit: 200 }).catch(() => []),
                base44.entities.TzintukListAssignment.list({ limit: 500 }).catch(() => []),
            ]);
            const usersById = {};
            const usersByEmail = {};
            asArray(usersRes).forEach((u) => {
                usersById[u.id] = u;
                if (u.email) usersByEmail[u.email.toLowerCase()] = u;
            });
            const listByUser = {};
            asArray(assignmentsRes).forEach((a) => { listByUser[a.user_id] = a; });

            const list = asArray(settingsRes)
                .filter(hasTzintukPhone)
                .map((s) => {
                    const user = usersById[s.user_id] || usersByEmail[(s.user_email || '').toLowerCase()];
                    const assignment = listByUser[s.user_id];
                    return {
                        ...s,
                        full_name: user?.full_name || '',
                        email: user?.email || s.user_email || '',
                        yemot_list: assignment?.yemot_list || '',
                        connected: isTzintukConnected(s),
                    };
                })
                .sort((a, b) => new Date(b.updated_date || b.created_date) - new Date(a.updated_date || a.created_date));

            setRows(list);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { load(); }, [load]);

    const connectedCount = rows.filter((r) => r.connected).length;
    const pendingCount = rows.length - connectedCount;

    return (
        <Card className="border-0 shadow-sm bg-white rounded-3xl overflow-hidden">
            <CardHeader className="border-b border-slate-100 pb-4 bg-slate-50/50">
                <div className="flex items-center justify-between gap-3 flex-wrap">
                    <CardTitle className="flex items-center gap-2 text-slate-900 text-xl font-bold">
                        <div className="bg-teal-50 p-2 rounded-lg"><PhoneCall className="w-5 h-5 text-teal-600" /></div>
                        משתמשים שהגדירו צינתוקים
                    </CardTitle>
                    <Button variant="outline" size="sm" onClick={load} disabled={loading} className="rounded-lg">
                        <RefreshCw className={`w-4 h-4 ml-2 ${loading ? 'animate-spin' : ''}`} />
                        רענון
                    </Button>
                </div>
            </CardHeader>
            <CardContent className="p-6">
                <div className="grid sm:grid-cols-3 gap-4 mb-6">
                    <div className="rounded-2xl border border-teal-100 bg-teal-50/60 p-4">
                        <div className="flex items-center gap-2 text-teal-700 text-sm font-semibold mb-1">
                            <CheckCircle2 className="w-4 h-4" /> מחוברים בפועל
                        </div>
                        <p className="text-3xl font-black text-teal-800">{connectedCount}</p>
                        <p className="text-xs text-teal-700/80 mt-1">שירות פעיל, טלפון מאומת ורשימה מאומתת</p>
                    </div>
                    <div className="rounded-2xl border border-amber-100 bg-amber-50/60 p-4">
                        <div className="flex items-center gap-2 text-amber-700 text-sm font-semibold mb-1">
                            <Clock className="w-4 h-4" /> טרם הושלמו
                        </div>
                        <p className="text-3xl font-black text-amber-800">{pendingCount}</p>
                        <p className="text-xs text-amber-700/80 mt-1">הזינו טלפון אך האימות או השירות אינם פעילים</p>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                        <div className="flex items-center gap-2 text-slate-600 text-sm font-semibold mb-1">
                            <Users className="w-4 h-4" /> סה"כ הגדירו טלפון
                        </div>
                        <p className="text-3xl font-black text-slate-800">{rows.length}</p>
                        <p className="text-xs text-slate-500 mt-1">נפתחו דרך עמוד היומן החודשי</p>
                    </div>
                </div>

                {loading ? (
                    <div className="flex justify-center py-10">
                        <div className="w-8 h-8 border-4 border-slate-200 border-t-teal-600 rounded-full animate-spin" />
                    </div>
                ) : rows.length === 0 ? (
                    <p className="text-slate-500 text-center py-8">עדיין אין משתמשים שהגדירו מספר טלפון לצינתוקים</p>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-right">
                            <thead>
                                <tr className="text-xs text-slate-500 border-b border-slate-100">
                                    <th className="py-2 px-2 font-semibold">משתמש</th>
                                    <th className="py-2 px-2 font-semibold">טלפון</th>
                                    <th className="py-2 px-2 font-semibold">רשימה</th>
                                    <th className="py-2 px-2 font-semibold">שירות</th>
                                    <th className="py-2 px-2 font-semibold">טלפון מאומת</th>
                                    <th className="py-2 px-2 font-semibold">רשימה מאומתת</th>
                                    <th className="py-2 px-2 font-semibold">עודכן</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {rows.map((r) => (
                                    <tr key={r.id} className="hover:bg-slate-50/60">
                                        <td className="py-3 px-2">
                                            <div className="font-semibold text-slate-900">{r.full_name || '—'}</div>
                                            <div className="text-xs text-slate-500" dir="ltr">{r.email}</div>
                                        </td>
                                        <td className="py-3 px-2 font-medium text-slate-700" dir="ltr">{r.phone}</td>
                                        <td className="py-3 px-2 text-slate-600">{r.yemot_list || <span className="text-slate-400">לא שויך</span>}</td>
                                        <td className="py-3 px-2">
                                            {r.connected ? (
                                                <Badge className="bg-teal-100 text-teal-800 border-teal-200">פעיל</Badge>
                                            ) : (
                                                <Badge className="bg-slate-100 text-slate-600 border-slate-200">לא פעיל</Badge>
                                            )}
                                        </td>
                                        <td className="py-3 px-2">{r.phone_verified ? '✅' : '—'}</td>
                                        <td className="py-3 px-2">{r.list_membership_verified ? '✅' : '—'}</td>
                                        <td className="py-3 px-2 text-xs text-slate-500">
                                            {r.updated_date || r.created_date
                                                ? format(new Date(r.updated_date || r.created_date), 'd בMMM yyyy HH:mm', { locale: he })
                                                : '—'}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}