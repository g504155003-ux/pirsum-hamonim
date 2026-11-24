import React, { useEffect, useRef, useState } from 'react';
import { useInView } from 'framer-motion';

/**
 * CountUpNumber — מטפס מ-0 עד לערך ברגע שהאזור נכנס למסך (פעם אחת).
 */
export default function CountUpNumber({ value = 0, duration = 1500, suffix = '+' }) {
    const ref = useRef(null);
    const hasRun = useRef(false);
    const inView = useInView(ref, { once: true, amount: 0.4 });
    const [current, setCurrent] = useState(0);

    useEffect(() => {
        if (!value) return;
        if (hasRun.current) {
            setCurrent(value);
            return;
        }
        if (!inView) return;

        hasRun.current = true;
        let frame;
        const start = performance.now();
        const tick = (now) => {
            const progress = Math.min((now - start) / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3);
            setCurrent(Math.round(value * eased));
            if (progress < 1) frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(frame);
    }, [inView, value, duration]);

    return (
        <span ref={ref}>
            {current}
            {suffix}
        </span>
    );
}