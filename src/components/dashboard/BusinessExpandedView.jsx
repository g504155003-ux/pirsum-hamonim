import React from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import PendingPanel from './PendingPanel';
import { Activity } from 'lucide-react';
import RecipientsHistory from '@/components/RecipientsHistory';
import PromotionStatusCard from '@/components/dashboard/PromotionStatusCard';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import { requestBusinessDeletion } from '@/functions/requestBusinessDeletion';
import { toast } from 'sonner';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger } from
"@/components/ui/alert-dialog";

export default function BusinessExpandedView({ businessId, initialData }) {
  const queryClient = useQueryClient();

  const { data: currentUser } = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => base44.auth.me(),
    staleTime: 60000
  });

  const { data: business, isLoading } = useQuery({
    queryKey: ['business', businessId],
    queryFn: async () => {
      const results = await base44.entities.Business.filter({ id: businessId });
      return results[0];
    },
    initialData: initialData,
    staleTime: 0, // תמיד טען מחדש מהשרת — מבטיח שינויים של מנהל יופיעו מיידית
    refetchOnWindowFocus: true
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
      if (currentUser?.role === 'admin') {
        await base44.entities.Business.delete(businessId);
        queryClient.invalidateQueries(['userBusinesses']);
        toast.success("העסק נמחק בהצלחה");
      } else {
        const res = await requestBusinessDeletion({ business_id: businessId });
        if (res?.data?.alreadyRequested) {
          toast.info("בקשת מחיקה כבר הוגשה וממתינה לאישור המנהל.");
        } else {
          toast.success("הבקשה הועברה למנהל ותטופל בהקדם. העסק סומן כבלתי-פעיל בינתיים.");
        }
        queryClient.invalidateQueries(['userBusinesses']);
        queryClient.invalidateQueries(['business', businessId]);
      }
    } catch (error) {
      console.error("Failed to delete business:", error);
      toast.error(error?.response?.data?.error || "שגיאה במחיקת העסק.");
    }
  };

  if (isLoading) {
    return <div className="p-8 flex justify-center"><LoadingSpinner /></div>;
  }

  if (!business) return null;

  return (
    <div className="border-t border-slate-100 bg-slate-50/30 p-6 md:p-8 animate-in slide-in-from-top-2 duration-200">
            <PendingPanel business={business} />

            <div id="sec-status" className="scroll-mt-[calc(var(--area-side-top,5rem)+3.5rem)] md:scroll-mt-[var(--area-side-top,5rem)]"><PromotionStatusCard business={business} /></div>

            <div id="sec-history" className="scroll-mt-[calc(var(--area-side-top,5rem)+3.5rem)] md:scroll-mt-[var(--area-side-top,5rem)] bg-white border border-slate-100 rounded-xl p-6 mb-8">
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
        </div>);

}