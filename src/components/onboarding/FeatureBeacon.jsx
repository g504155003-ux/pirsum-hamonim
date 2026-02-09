import React, { useState } from 'react';
import { useOnboarding } from './OnboardingContext';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { motion } from 'framer-motion';

export default function FeatureBeacon({ featureId, title, content, children, side = "top" }) {
    const { seenFeatures, markAsSeen } = useOnboarding();
    const [open, setOpen] = useState(false);

    if (seenFeatures.includes(featureId)) {
        return children;
    }

    return (
        <Popover open={open} onOpenChange={(isOpen) => {
            setOpen(isOpen);
            if (isOpen) {
                // Mark as seen when opened? Or wait for explicit close?
                // Let's mark as seen when opened so it doesn't annoy the user
                markAsSeen(featureId);
            }
        }}>
            <PopoverTrigger asChild>
                <div className="relative inline-flex">
                    {children}
                    <span className="absolute -top-1 -right-1 flex h-3 w-3">
                        <motion.span 
                            animate={{ scale: [1, 1.5, 1], opacity: [1, 0.5, 1] }}
                            transition={{ duration: 2, repeat: Infinity }}
                            className="absolute inline-flex h-full w-full rounded-full bg-teal-400 opacity-75"
                        >
                        </motion.span>
                        <span className="relative inline-flex rounded-full h-3 w-3 bg-teal-500"></span>
                    </span>
                </div>
            </PopoverTrigger>
            <PopoverContent side={side} className="w-64 z-50 bg-white" dir="rtl">
                <div className="grid gap-2">
                    <div className="space-y-1">
                        <h4 className="font-medium leading-none text-teal-700">{title}</h4>
                        <p className="text-sm text-muted-foreground">
                            {content}
                        </p>
                    </div>
                </div>
            </PopoverContent>
        </Popover>
    );
}