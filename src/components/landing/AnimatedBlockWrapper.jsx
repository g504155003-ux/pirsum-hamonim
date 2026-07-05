import React from 'react';
import { motion } from 'framer-motion';
import { ANIMATION_VARIANTS } from '@/lib/landingBlocks';

export default function AnimatedBlockWrapper({ animation, isEditing, children }) {
  const variants = ANIMATION_VARIANTS[animation];

  // No animation, or in edit mode we still show a subtle preview but without whileInView
  if (!variants) return <>{children}</>;

  if (isEditing) {
    // In editing mode, just render visible state to avoid layout jitter
    return <motion.div initial="visible" animate="visible" variants={variants}>{children}</motion.div>;
  }

  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.15 }}
      variants={variants}
      transition={{ duration: 0.6, ease: 'easeOut' }}
    >
      {children}
    </motion.div>
  );
}