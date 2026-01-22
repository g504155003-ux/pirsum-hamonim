import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Trophy, TrendingUp, Target, Crown, Medal, Award, Star } from 'lucide-react';
import { Loader2 } from 'lucide-react';
import { differenceInDays, addDays } from 'date-fns';

export default function BusinessRankingBoard() {
    const [rankings, setRankings] = useState([]);
    const [userBusinesses, setUserBusinesses] = useState([]);
    const [isLoading, setIsLoading] = useState(true);

    // פונקציה לבדוק אם עסק פעיל - זהה ללוגיקה של עמוד הבית
    const isBusinessActive = (business) => {
        if (!business.is_active) return false;
        
        // אם אין תאריך התחלה, בודקים אם המנהל הזין מיילים ידנית
        if (!business.current_month_start_date) {
            return (business.total_recipients_sent || 0) > 0;
        }

        const monthStart = new Date(business.current_month_start_date);
        const savedRecipients = business.saved_recipients_for_next_month || 0;
        const extraDays = Math.floor(savedRecipients / 7) * 30;
        const monthEnd = addDays(monthStart, 30 + extraDays);
        const daysRemaining = differenceInDays(monthEnd, new Date());

        return daysRemaining > 0;
    };

    useEffect(() => {
        const fetchRankings = async () => {
            setIsLoading(true);
            try {
                const [allBusinesses, currentUser] = await Promise.all([
                    base44.entities.Business.filter({ is_active: true }),
                    base44.auth.me().catch(() => null)
                ]);

                // סינון רק עסקים פעילים (לא פג תוקפם)
                const activeBusinesses = (Array.isArray(allBusinesses) ? allBusinesses : [])
                    .filter(isBusinessActive);

                const sortedBusinesses = activeBusinesses
                    .sort((a, b) => (b.total_recipients_sent || 0) - (a.total_recipients_sent || 0));
                
                setRankings(sortedBusinesses);
                
                if (currentUser) {
                    const currentUserBusinesses = sortedBusinesses
                        .map((b, index) => ({ ...b, rank: index + 1 }))
                        .filter(b => b.created_by === currentUser.email);
                    setUserBusinesses(currentUserBusinesses);
                }
                
            } catch (error) {
                console.error("Failed to fetch rankings:", error);
            } finally {
                setIsLoading(false);
            }
        };

        fetchRankings();
    }, []);

    const getRankIcon = (rank) => {
        switch (rank) {
            case 1: return <Crown className="w-5 h-5 text-yellow-500" />;
            case 2: return <Medal className="w-5 h-5 text-gray-400" />;
            case 3: return <Award className="w-5 h-5 text-orange-500" />;
            default: return <Star className="w-4 h-4 text-blue-500" />;
        }
    };

    const RankItem = ({ business, rank, isUserBusiness }) => {
        let style = "flex items-center justify-between p-4 rounded-2xl border transition-all duration-300 hover:-translate-y-0.5 ";
        if (isUserBusiness) style += "bg-teal-50/50 border-teal-200 shadow-sm ";
        else style += "bg-white border-slate-100 hover:border-slate-300 hover:shadow-sm ";

        return (
             <div className={style}>
                <div className="flex items-center gap-4">
                    <div className={`flex items-center justify-center w-8 h-8 rounded-full font-bold ${
                        rank <= 3 ? 'bg-yellow-100 text-yellow-700' : 'bg-slate-100 text-slate-600'
                    }`}>
                        {rank}
                    </div>
                    <div className="flex-grow">
                        <div className={`font-bold ${isUserBusiness ? 'text-teal-900' : 'text-slate-900'}`}>
                            {business.name} 
                            {isUserBusiness && <span className="text-xs font-normal text-teal-600 mr-2">(העסק שלך)</span>}
                        </div>
                        <div className="text-xs text-slate-500 flex items-center gap-1">
                            {getRankIcon(rank)}
                            {(business.locations || []).slice(0, 2).join(', ')}
                        </div>
                    </div>
                </div>
                <Badge className={`${business.total_recipients_sent > 0 ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-500"} border-0 px-3 py-1 rounded-lg`}>
                    <TrendingUp className="w-3 h-3 ml-1" />
                    {business.total_recipients_sent || 0}
                </Badge>
            </div>
        )
    };

    if (isLoading) {
        return (
            <Card>
                <CardContent className="flex justify-center items-center h-40">
                    <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
                </CardContent>
            </Card>
        );
    }

    // הכנת רשימת ה-10 הראשונים כולל העסק של המשתמש אם הוא לא בתוכם
    const userBusinessIds = new Set(userBusinesses.map(b => b.id));
    let displayedBusinesses = [...rankings];
    
    // אם יש עסקים של המשתמש שלא ב-10 הראשונים, נוסיף אותם
    const topRankings = rankings.slice(0, 10);
    const userBusinessesInTop = userBusinesses.filter(b => b.rank <= 10);
    const userBusinessesNotInTop = userBusinesses.filter(b => b.rank > 10);

    return (
        <Card className="w-full border-0 shadow-sm bg-white rounded-3xl overflow-hidden">
            <CardHeader className="border-b border-slate-100 pb-4 bg-slate-50/50">
                <div className="flex justify-between items-center">
                    <div className="bg-yellow-100 p-2 rounded-xl shadow-sm">
                        <Trophy className="w-6 h-6 text-yellow-600" />
                    </div>
                    <div className="text-right">
                        <CardTitle className="text-xl font-black text-slate-900 mb-1">
                            לוח המובילים
                        </CardTitle>
                        <CardDescription className="text-slate-500 text-sm font-medium">
                            העסקים הכי פעילים בקהילה החודש
                        </CardDescription>
                    </div>
                </div>
            </CardHeader>
            <CardContent className="p-6">
                {topRankings.length === 0 ? (
                    <div className="text-center py-8 text-gray-500">
                        אין עסקים פעילים בדירוג כרגע
                    </div>
                ) : (
                    <>
                        <div className="space-y-3 max-h-96 overflow-y-auto pr-2">
                            {topRankings.map((business, index) => {
                                const rank = index + 1;
                                const isUserBusiness = userBusinessIds.has(business.id);
                                return <RankItem key={business.id} business={business} rank={rank} isUserBusiness={isUserBusiness} />
                            })}
                        </div>
                        
                        {userBusinessesNotInTop.length > 0 && (
                            <div className="mt-4 pt-4 border-t">
                                 <h4 className="mb-2 font-semibold text-gray-700">הדירוג של העסקים שלך:</h4>
                                 <div className="space-y-3">
                                    {userBusinessesNotInTop.map(business => (
                                        <RankItem key={business.id} business={business} rank={business.rank} isUserBusiness={true} />
                                    ))}
                                </div>
                            </div>
                        )}
                    </>
                )}
            </CardContent>
        </Card>
    );
}