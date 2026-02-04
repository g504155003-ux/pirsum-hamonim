import React from 'react';
import { Heart } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

export default function FavoriteButton({ businessId, className }) {
    const queryClient = useQueryClient();

    const { data: user } = useQuery({
        queryKey: ['user-me'],
        queryFn: () => base44.auth.me(),
        staleTime: Infinity,
        retry: false
    });

    const { data: isFavorite, isLoading } = useQuery({
        queryKey: ['favorite', businessId, user?.email],
        queryFn: async () => {
            if (!user?.email) return false;
            const favs = await base44.entities.Favorite.filter({
                user_email: user.email,
                business_id: businessId
            });
            return favs.length > 0;
        },
        enabled: !!businessId && !!user?.email,
        staleTime: 1000 * 60 * 5, // 5 minutes cache
    });

    const toggleMutation = useMutation({
        mutationFn: async () => {
            if (!user) throw new Error('NOT_LOGGED_IN');
            
            if (isFavorite) {
                const favs = await base44.entities.Favorite.filter({
                    user_email: user.email,
                    business_id: businessId
                });
                if (favs.length > 0) {
                    await base44.entities.Favorite.delete(favs[0].id);
                }
                return false; // new state
            } else {
                await base44.entities.Favorite.create({
                    user_email: user.email,
                    business_id: businessId
                });
                return true; // new state
            }
        },
        onSuccess: (newState) => {
            queryClient.setQueryData(['favorite', businessId, user?.email], newState);
            toast.success(newState ? 'נוסף למועדפים' : 'הוסר מהמועדפים');
            queryClient.invalidateQueries(['favorites']); // Invalidate list if exists
        },
        onError: (err) => {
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
                        disabled={isLoading || toggleMutation.isPending}
                        className={cn(
                            "p-2 rounded-full transition-all duration-300 hover:scale-110",
                            isFavorite 
                                ? "bg-red-50 text-red-500" 
                                : "bg-white/80 backdrop-blur-sm text-slate-400 hover:text-red-500",
                            className
                        )}
                    >
                        <Heart 
                            className={cn("w-5 h-5", isFavorite && "fill-current")} 
                        />
                    </button>
                </TooltipTrigger>
                <TooltipContent>
                    <p>{isFavorite ? 'הסר מהמועדפים' : 'הוסף למועדפים'}</p>
                </TooltipContent>
            </Tooltip>
        </TooltipProvider>
    );
}