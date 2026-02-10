import React, { useEffect, useState, useRef } from 'react';
import { useOnboarding } from './OnboardingContext';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { X, ChevronLeft, ChevronRight, Check } from 'lucide-react';
import { createPortal } from 'react-dom';

export default function TourSpotlight() {
    const { activeTour, nextStep, prevStep, skipTour, completeTour } = useOnboarding();
    const [targetRect, setTargetRect] = useState(null);
    const [isCalculating, setIsCalculating] = useState(false);

    useEffect(() => {
        if (!activeTour) return;

        const updatePosition = () => {
            setIsCalculating(true);
            const step = activeTour.steps[activeTour.currentStepIndex];
            // Only query if target is provided and is a string
            const element = (step.target && typeof step.target === 'string') 
                ? document.querySelector(step.target) 
                : null;
            
            if (element) {
                // Scroll into view if needed
                element.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });
                
                // Wait a bit for scroll to finish/settle
                setTimeout(() => {
                    const rect = element.getBoundingClientRect();
                    const padding = step.padding !== undefined ? step.padding : 4;
                    const radius = step.radius !== undefined ? step.radius : 8;
                    
                    setTargetRect({
                        top: rect.top,
                        left: rect.left,
                        width: rect.width,
                        height: rect.height,
                        bottom: rect.bottom,
                        right: rect.right,
                        padding,
                        radius
                    });
                    setIsCalculating(false);
                }, 300);
            } else {
                // If element not found, maybe skip step or just center?
                // For now, let's just center on screen
                setTargetRect({
                    top: window.innerHeight / 2 - 50,
                    left: window.innerWidth / 2 - 50,
                    width: 100,
                    height: 100,
                    bottom: window.innerHeight / 2 + 50,
                    right: window.innerWidth / 2 + 50
                });
                setIsCalculating(false);
            }
        };

        updatePosition();
        window.addEventListener('resize', updatePosition);
        window.addEventListener('scroll', updatePosition);

        return () => {
            window.removeEventListener('resize', updatePosition);
            window.removeEventListener('scroll', updatePosition);
        };
    }, [activeTour?.currentStepIndex, activeTour?.id]);

    if (!activeTour) return null;

    const currentStep = activeTour.steps[activeTour.currentStepIndex];
    const isLastStep = activeTour.currentStepIndex === activeTour.steps.length - 1;

    // Create portal to render at root level
    return createPortal(
        <div className="fixed inset-0 z-[100] pointer-events-none" dir="rtl">
            <AnimatePresence>
                {targetRect && (
                    <>
                        {/* Backdrop with "hole" using clip-path is hard with rounding, using mix-blend-mode or just big borders is easier */}
                        {/* Alternative: SVG overlay */}
                        <svg className="absolute inset-0 w-full h-full pointer-events-auto">
                            <defs>
                                <mask id="spotlight-mask">
                                    <rect x="0" y="0" width="100%" height="100%" fill="white" />
                                    <rect 
                                        x={targetRect.left - targetRect.padding} 
                                        y={targetRect.top - targetRect.padding} 
                                        width={targetRect.width + (targetRect.padding * 2)} 
                                        height={targetRect.height + (targetRect.padding * 2)} 
                                        rx={targetRect.radius} 
                                        fill="black" 
                                    />
                                </mask>
                            </defs>
                            <rect 
                                x="0" 
                                y="0" 
                                width="100%" 
                                height="100%" 
                                fill="rgba(0, 0, 0, 0.6)" 
                                mask="url(#spotlight-mask)" 
                            />
                        </svg>

                        {/* Highlight Border */}
                        <motion.div
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ 
                                opacity: 1, 
                                scale: 1, 
                                top: targetRect.top - targetRect.padding, 
                                left: targetRect.left - targetRect.padding, 
                                width: targetRect.width + (targetRect.padding * 2), 
                                height: targetRect.height + (targetRect.padding * 2),
                                borderRadius: targetRect.radius
                            }}
                            transition={{ type: "spring", stiffness: 300, damping: 30 }}
                            className="absolute border-2 border-teal-500 pointer-events-none box-content shadow-[0_0_20px_rgba(20,184,166,0.5)]"
                        />

                        {/* Tooltip Card */}
                        <div 
                            className="absolute pointer-events-auto flex justify-center w-full"
                            style={{ 
                                top: !currentStep.target 
                                    ? '50%' 
                                    : (targetRect.bottom + 20 < window.innerHeight - 200 ? targetRect.bottom + 16 : targetRect.top - 200),
                                transform: !currentStep.target ? 'translateY(-50%)' : 'none',
                                // Simple positioning logic: prefer bottom, if not enough space flip to top
                                // For RTL, we want right alignment relative to the element usually, but center is safer for mobile
                            }}
                        >
                            <motion.div 
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -10 }}
                                className="bg-white rounded-xl shadow-2xl p-5 max-w-sm w-[90%] md:w-80 border border-slate-100"
                            >
                                <div className="flex justify-between items-start mb-2">
                                    <h3 className="font-bold text-lg text-slate-900">{currentStep.title}</h3>
                                    <button onClick={skipTour} className="text-slate-400 hover:text-slate-600 transition-colors">
                                        <X className="w-4 h-4" />
                                    </button>
                                </div>
                                <p className="text-slate-600 text-sm mb-4 leading-relaxed">
                                    {currentStep.content}
                                </p>
                                
                                <div className="flex justify-between items-center mt-2">
                                    <div className="flex gap-1">
                                        {activeTour.steps.map((_, idx) => (
                                            <div 
                                                key={idx} 
                                                className={`w-2 h-2 rounded-full transition-colors ${idx === activeTour.currentStepIndex ? 'bg-teal-600' : 'bg-slate-200'}`}
                                            />
                                        ))}
                                    </div>
                                    <div className="flex gap-2">
                                        {activeTour.currentStepIndex > 0 && (
                                            <Button variant="outline" size="sm" onClick={prevStep}>
                                                <ChevronRight className="w-4 h-4" />
                                            </Button>
                                        )}
                                        <Button 
                                            size="sm" 
                                            onClick={nextStep}
                                            className="bg-teal-600 hover:bg-teal-700 text-white"
                                        >
                                            {isLastStep ? 'סיים' : 'הבא'}
                                            {isLastStep ? <Check className="w-4 h-4 mr-1" /> : <ChevronLeft className="w-4 h-4 mr-1" />}
                                        </Button>
                                    </div>
                                </div>
                            </motion.div>
                        </div>
                    </>
                )}
            </AnimatePresence>
        </div>,
        document.body
    );
}