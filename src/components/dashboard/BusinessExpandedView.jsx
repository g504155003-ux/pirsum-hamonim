import React from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Send, Edit, Activity, Trash2 } from 'lucide-react';
import RecipientsHistory from '@/components/RecipientsHistory';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

export default function BusinessExpandedView({ businessId, initialData, onEdit, onPromote }) {
    const queryClient = useQueryClient();

    const { data: business, isLoading } = useQuery({
        queryKey: ['business', businessId],
        queryFn: async () => {
            const results = await base44.entities.Business.filter({ id: businessId });
            return results[0];
        },
        initialData: initialData,
        // Removed staleTime to ensure we always fetch full data (including recipients_history)
        // because initialData might be the "light" version from the list.
    });

    const handleDeactivateBusiness = async () => {
        try {
            await base44.entities.Business.update(businessId, { is_active: false, current_month_start_date: null });
            queryClient.invalidateQueries(['userBusinesses']);
            queryClient.invalidateQueries(['business', businessId]);
        } catch (error) {
            console.error("Failed to deactivate business:", error);
            alert("שגיאה בהסרת העסק מהפרסום.");
        }
    };

    const handleDeleteBusiness = async () => {
        try {
            await base44.entities.Business.delete(businessId);
            queryClient.invalidateQueries(['userBusinesses']);
        } catch (error) {
            console.error("Failed to delete business:", error);
            alert("שגיאה במחיקת העסק.");
        }
    };

    if (isLoading) {
        return <div className="p-8 flex justify-center"><LoadingSpinner /></div>;
    }

    if (!business) return null;

    return (
        <div className="border-t border-slate-100 bg-slate-50/30 p-6 md:p-8 animate-in slide-in-from-top-2 duration-200">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
                <Button
                    onClick={() => onPromote(business)}
                    className="h-auto py-6 px-6 bg-slate-900 hover:bg-slate-800 text-white rounded-lg shadow-none flex items-center justify-center gap-3 transition-all hover:-translate-y-0.5"
                >
                    <Send className="w-5 h-5" />
                    <div className="text-right">
                        <div className="font-bold">שליחת פרסום</div>
                        <div className="text-xs text-slate-400 font-normal">צבור נקודות וקדם את העסק</div>
                    </div>
                </Button>

                <Button
                    onClick={() => onEdit(business)}
                    variant="outline"
                    className="h-auto py-6 px-6 bg-white hover:bg-white border border-slate-200 hover:border-teal-500 text-slate-700 hover:text-teal-600 rounded-lg shadow-none flex items-center justify-center gap-3 transition-all hover:-translate-y-0.5"
                >
                    <Edit className="w-5 h-5" />
                    <div className="text-right">
                        <div className="font-bold">עריכת פרטים</div>
                        <div className="text-xs text-slate-400 font-normal">עדכן תמונות, תיאור ופרטי קשר</div>
                    </div>
                </Button>
            </div>

            <div className="bg-white border border-slate-100 rounded-xl p-6 mb-8">
                <h4 className="text-sm font-bold text-slate-900 mb-4 flex items-center gap-2">
                    <Activity className="w-4 h-4 text-teal-500" />
                    פעילות והיסטוריה
                </h4>
                <RecipientsHistory business={business} />
            </div>

            <div className="flex justify-end pt-4 border-t border-slate-200/50">
                <div className="flex gap-3">
                    <AlertDialog>
                        <AlertDialogTrigger asChild>
                            <Button variant="outline" size="sm" className="text-orange-600 border-orange-200 hover:bg-orange-50 hover:border-orange-300 text-xs font-medium">
                                הסר זמנית
                            </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent dir="rtl">
                            <AlertDialogHeader>
                                <AlertDialogTitle>הסרת עסק מהפרסום</AlertDialogTitle>
                                <AlertDialogDescription>
                                    העסק יוסר זמנית מהאתר. הנתונים יישמרו.
                                </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                                <AlertDialogCancel>ביטול</AlertDialogCancel>
                                <AlertDialogAction onClick={handleDeactivateBusiness} className="bg-orange-600">
                                    הסר
                                </AlertDialogAction>
                            </AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>

                    <AlertDialog>
                        <AlertDialogTrigger asChild>
                            <Button variant="outline" size="sm" className="text-red-600 border-red-200 hover:bg-red-50 hover:border-red-300 text-xs font-medium">
                                מחק לצמיתות
                            </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent dir="rtl">
                            <AlertDialogHeader>
                                <AlertDialogTitle>מחיקת עסק</AlertDialogTitle>
                                <AlertDialogDescription>
                                    פעולה זו תמחק את העסק ואת כל הנתונים שלו לצמיתות.
                                </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                                <AlertDialogCancel>ביטול</AlertDialogCancel>
                                <AlertDialogAction onClick={handleDeleteBusiness} className="bg-red-600">
                                    מחק
                                </AlertDialogAction>
                            </AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>
                </div>
            </div>
        </div>
    );
}