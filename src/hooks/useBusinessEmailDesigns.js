import { useQuery, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';

// טוען את כל העיצובים השמורים לעסק, ממופים לפי סוג מייל.
// מקור האמת היחיד לעיצובים השמורים — משמש את התצוגה המקדימה ואת שלב השליחה.
export function useBusinessEmailDesigns(businessId) {
  const queryClient = useQueryClient();
  const queryKey = ['businessEmailDesigns', businessId];

  const { data: designs = [], isLoading } = useQuery({
    queryKey,
    queryFn: async () => {
      if (!businessId) return [];
      const res = await base44.entities.BusinessEmailDesign.filter({ business_id: businessId });
      return Array.isArray(res) ? res : (res?.items ?? []);
    },
    enabled: !!businessId,
    staleTime: 0,
  });

  const byType = {};
  for (const d of designs) {
    if (d.email_type) byType[d.email_type] = d;
  }

  const invalidate = () => queryClient.invalidateQueries(queryKey);

  // שמירה (upsert) של עיצוב לעסק ולסוג מייל.
  const saveDesign = async ({ emailType, designJson, htmlContent, ownerEmail }) => {
    const existing = byType[emailType];
    const payload = {
      business_id: businessId,
      email_type: emailType,
      design_json: designJson,
      html_content: htmlContent,
      owner_email: ownerEmail,
    };
    let saved;
    if (existing?.id) {
      saved = await base44.entities.BusinessEmailDesign.update(existing.id, {
        design_json: designJson,
        html_content: htmlContent,
      });
    } else {
      saved = await base44.entities.BusinessEmailDesign.create(payload);
    }
    await invalidate();
    return saved;
  };

  // מחיקת העיצוב השמור ("שחזר עיצוב מקור") — מחזירה לברירת המחדל המובנית.
  const deleteDesign = async (emailType) => {
    const existing = byType[emailType];
    if (existing?.id) {
      await base44.entities.BusinessEmailDesign.delete(existing.id);
      await invalidate();
    }
  };

  return { byType, isLoading, saveDesign, deleteDesign, invalidate };
}