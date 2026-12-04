import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/page-dialog';
import PlanSelectionStep from '@/components/PlanSelectionStep';
import TranzilaPayment from '@/components/TranzilaPayment';

export default function PlanPanel({ business, currentUser, freeWithoutEmailsEnabled, onDone }) {
  const queryClient = useQueryClient();
  const businessId = business.id;
  const [showPayment, setShowPayment] = useState(false);
  const [initialBanner, setInitialBanner] = useState('none');

  const { data: paymentSettings, isLoading } = useQuery({
    queryKey: ['systemSettings', 'enable_payment_plan'],
    queryFn: async () => {
      const settings = await base44.entities.SystemSetting.filter({ key: 'enable_payment_plan' });
      return settings && settings.length > 0 ? settings[0] : { is_enabled: false };
    },
    staleTime: 60000
  });
  const paymentEnabled = paymentSettings?.is_enabled === true;
  if (isLoading) return null;

  return (
    <Dialog open={true}>
                <DialogContent className="max-w-[1000px] max-h-[94vh] overflow-y-auto" dir="rtl">
                    <DialogHeader>
                        <DialogTitle>בחירת מסלול פרסום — {business?.name}</DialogTitle>
                    </DialogHeader>
                    {!showPayment ?
          <PlanSelectionStep
            paymentEnabled={paymentEnabled}
            freeWithoutEmails={freeWithoutEmailsEnabled}
            lockedToPremium={true}
            onSelectPlan={(plan, opts) => {
              if (plan === 'premium') {
                setInitialBanner(opts?.banner || 'none');
                setShowPayment(true);
              } else {
                // community — reset payment plan
                base44.entities.Business.update(businessId, { payment_plan: 'community', payment_status: null });
                queryClient.invalidateQueries(['userBusinesses']);
                queryClient.invalidateQueries(['business', businessId]);
                onDone();
              }
            }}
            onBack={() => onDone()} /> :


          <TranzilaPayment
            business={business}
            user={currentUser}
            initialBanner={initialBanner}
            onPaymentComplete={async ({ months, price }) => {
              const existingMonths = business.payment_months || 0;
              await base44.entities.Business.update(businessId, {
                payment_plan: 'premium',
                payment_months: existingMonths + months,
                payment_amount: price,
                payment_date: new Date().toISOString(),
                payment_status: 'paid'
              });
              queryClient.invalidateQueries(['userBusinesses']);
              queryClient.invalidateQueries(['business', businessId]);
            }}
            onCancel={() => setShowPayment(false)} />

          }
                </DialogContent>
            </Dialog>
  );
}
