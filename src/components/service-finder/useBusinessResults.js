import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';

export default function useBusinessResults(ids) {
    return useQuery({
        queryKey: ['service-finder-businesses', ...ids],
        enabled: ids.length > 0,
        staleTime: 60_000,
        retry: false,
        queryFn: async () => {
            const page = await base44.entities.Business.filter({
                id: { $in: ids },
                is_active: true,
                is_draft: { $ne: true },
                $or: [
                    { publishing_end_date: null },
                    { publishing_end_date: { $exists: false } },
                    { publishing_end_date: { $gt: new Date().toISOString() } },
                ],
            }, {
                limit: ids.length,
                fields: ['id', 'name', 'description', 'image_urls', 'locations', 'phone_numbers', 'active_promotion'],
            });
            const byId = new Map(page.items.map((business) => [business.id, business]));
            return ids.map((id) => byId.get(id)).filter(Boolean);
        },
    });
}