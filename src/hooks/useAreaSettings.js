import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { getGmailPromotionSetting } from '@/functions/getGmailPromotionSetting';

export default function useAreaSettings() {
    return useQuery({
        queryKey: ['allSystemSettings'],
        queryFn: async () => {
            const keys = ['enable_ai_onboarding', 'enable_payment_plan', 'enable_free_without_emails'];
            const results = await Promise.all(keys.map(key => base44.entities.SystemSetting.filter({ key }).catch(() => [])));
            // use_gmail_for_promotion נקרא דרך backend function (עוקף RLS) כדי שכל משתמש יקבל תשובה זהה למנהל
            let gmailPromotionEnabled = false;
            try {
                const res = await getGmailPromotionSetting({});
                gmailPromotionEnabled = res?.data?.is_enabled === true;
            } catch (_) { gmailPromotionEnabled = false; }
            return {
                ai_onboarding: results[0]?.[0],
                payment_plan: results[1]?.[0],
                gmail_promotion: { is_enabled: gmailPromotionEnabled },
                free_without_emails: results[2]?.[0],
            };
        },
        staleTime: 1000 * 60 * 5,
        refetchOnWindowFocus: true,
    });
}
