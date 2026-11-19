import React from 'react';
import { Bookmark } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { bumpFavoriteCount, invalidateFavoriteCount } from '@/hooks/useFavoriteCount';

export default function FavoriteButton({ businessId, className }) {
    const queryClient = useQueryClient();

    const { data: user } = useQuery({
        queryKey: ['user-me'],
        queryFn: () => base44.auth.me(),
        staleTime: Infinity,
        retry: false
    });

    // Optimized: Fetch ALL favorites for this user once
    const { data: userFavorites = [], isLoading: isFetchingFavorites } = useQuery({
        queryKey: ['userFavorites', user?.email],
        queryFn: async () => {
            if (!user?.email) return [];
            return await base44.entities.Favorite.filter({ user_email: user.email }, undefined, 1000);
        },
        enabled: !!user?.email,
        staleTime: 1000 * 60 * 5, // 5 minutes cache
    });

    const favoriteRecord = userFavorites.find(f => f.business_id === businessId);
    const isFavorite = !!favoriteRecord;

    // Favorites are a private bookmark (blue); the public count lives on the yellow like heart (BusinessLikeButton)
    const showActive = isFavorite;

    const toggleMutation = useMutation({
        mutationFn: async () => {
            if (!user) throw new Error('NOT_LOGGED_IN');
            
            if (isFavorite) {
                if (favoriteRecord) {
                    await base44.entities.Favorite.delete(favoriteRecord.id);
                    return { type: 'remove', id: favoriteRecord.id };
                }
            } else {
                const newFav = await base44.entities.Favorite.create({
                    user_email: user.email,
                    business_id: businessId
                });
                return { type: 'add', data: newFav };
            }
        },
        onMutate: async () => {
            // Optimistic Update
            await queryClient.cancelQueries(['userFavorites', user?.email]);
            const previousFavorites = queryClient.getQueryData(['userFavorites', user?.email]);
            
            queryClient.setQueryData(['userFavorites', user?.email], (old = []) => {
                if (isFavorite) {
                    return old.filter(f => f.business_id !== businessId);
                } else {
                    return [...old, { id: 'temp-' + Date.now(), business_id: businessId, user_email: user.email }];
                }
            });
            
            return { previousFavorites };
        },
        onSuccess: (result) => {
            if (result?.type === 'remove') {
                toast.success('הוסר מהמועדפים');
            } else if (result?.type === 'add') {
                toast.success('נוסף למועדפים');
            }
            queryClient.invalidateQueries(['userFavorites', user?.email]);
            if (result?.type === 'add') bumpFavoriteCount(queryClient, businessId, 1);
            else if (result?.type === 'remove') bumpFavoriteCount(queryClient, businessId, -1);
            invalidateFavoriteCount(queryClient, businessId);
        },
        onError: (err, variables, context) => {
            if (context?.previousFavorites) {
                queryClient.setQueryData(['userFavorites', user?.email], context.previousFavorites);
            }
            if (err.message === 'NOT_LOGGED_IN') {
                toast.error('עליך להתחבר כדי לשמור למועדפים');
            } else {
                toast.error('שגיאה בשמירה');
            }
        }
    });

    return (
        <TooltipProvider>
            <Tooltip>
                <TooltipTrigger asChild>
                    <button
                        onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            toggleMutation.mutate();
                        }}
                        disabled={isFetchingFavorites || toggleMutation.isPending}
                        aria-label={isFavorite ? 'הסרה מהמועדפים' : 'שמירה למועדפים'}
                        className={cn(
                            "relative p-2 rounded-full transition-all duration-300 hover:scale-110",
                            showActive
                                ? "bg-[#11457a] text-white shadow-sm"
                                : "bg-white/80 backdrop-blur-sm text-slate-500 hover:text-[#11457a]",
                            className
                        )}
                    >
                        <Bookmark className={cn("w-5 h-5", showActive && "fill-current")} />
                    </button>
                </TooltipTrigger>
                <TooltipContent>
                    <p>{isFavorite ? 'הסר מהמועדפים' : 'הוסף למועדפים'}</p>
                </TooltipContent>
            </Tooltip>
        </TooltipProvider>
    );
}