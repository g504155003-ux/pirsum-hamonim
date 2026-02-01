import React, { useState, useEffect } from 'react';
import { Heart } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

export default function FavoriteButton({ businessId, className }) {
    const [isFavorite, setIsFavorite] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [user, setUser] = useState(null);

    useEffect(() => {
        checkStatus();
    }, [businessId]);

    const checkStatus = async () => {
        try {
            const currentUser = await base44.auth.me();
            setUser(currentUser);
            if (currentUser) {
                const favs = await base44.entities.Favorite.filter({
                    user_email: currentUser.email,
                    business_id: businessId
                });
                setIsFavorite(favs.length > 0);
            }
        } catch (e) {
            // Not logged in or error
        }
    };

    const toggleFavorite = async (e) => {
        e.preventDefault();
        e.stopPropagation();

        if (!user) {
            toast.error('עליך להתחבר כדי לשמור למועדפים');
            return;
        }

        setIsLoading(true);
        try {
            if (isFavorite) {
                const favs = await base44.entities.Favorite.filter({
                    user_email: user.email,
                    business_id: businessId
                });
                if (favs.length > 0) {
                    await base44.entities.Favorite.delete(favs[0].id);
                    setIsFavorite(false);
                    toast.success('הוסר מהמועדפים');
                }
            } else {
                await base44.entities.Favorite.create({
                    user_email: user.email,
                    business_id: businessId
                });
                setIsFavorite(true);
                toast.success('נוסף למועדפים');
            }
        } catch (error) {
            toast.error('שגיאה בשמירה');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <TooltipProvider>
            <Tooltip>
                <TooltipTrigger asChild>
                    <button
                        onClick={toggleFavorite}
                        disabled={isLoading}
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