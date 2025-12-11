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
        let style = "flex items-center justify-between p-3 rounded-lg border transition-all ";
        if (isUserBusiness) style += "bg-blue-50 border-blue-200 ring-2 ring-blue-300 ";
        else style += "bg-gray-50 hover:bg-gray-100 ";

        return (
             <div className={style}>
                <div className="flex items-center gap-3">
                    <div className="flex items-center gap-2">
                        {getRankIcon(rank)}
                        <span className={`font-bold ${rank <= 3 ? 'text-lg' : 'text-base'}`}>
                            #{rank}
                        </span>
                    </div>
                    <div className="flex-grow">
                        <div className="font-semibold text-gray-800">{business.name}</div>
                        <div className="text-sm text-gray-500">{(business.locations || []).join(', ')}</div>
                    </div>
                </div>
                <Badge variant={business.total_recipients_sent > 0 ? "default" : "outline"} className="flex-shrink-0">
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
        <Card className="w-full">
            <CardHeader className="text-right">
                <CardTitle className="flex items-center gap-2 justify-end">
                    לוח דירוגים
                    <Trophy className="w-6 h-6 text-yellow-500" />
                </CardTitle>
                <CardDescription className="text-right" dir="rtl">
                    עסקים פעילים מדורגים לפי כמות הפרסומים שביצעו. פרסם יותר כדי לעלות בדירוג!
                </CardDescription>
            </CardHeader>
            <CardContent>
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