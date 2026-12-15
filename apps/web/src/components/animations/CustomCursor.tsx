'use client';

import { motion, useMotionValue, useReducedMotion, useSpring } from 'framer-motion';
import { useEffect, useState } from 'react';

export function CustomCursor() {
  const prefersReduced = useReducedMotion();
  const [enabled, setEnabled] = useState(false);
  const [isHoveringInteractive, setIsHoveringInteractive] = useState(false);
  const [isVisible, setIsVisible] = useState(false);

  const cursorX = useMotionValue(-100);
  const cursorY = useMotionValue(-100);

  const springX = useSpring(cursorX, { stiffness: 420, damping: 32, mass: 0.4 });
  const springY = useSpring(cursorY, { stiffness: 420, damping: 32, mass: 0.4 });

  useEffect(() => {
    if (prefersReduced || typeof window === 'undefined') return;
    const finePointer = window.matchMedia('(pointer: fine)').matches;
    if (!finePointer) return;
    setEnabled(true);

    const onMove = (e: MouseEvent) => {
      cursorX.set(e.clientX);
      cursorY.set(e.clientY);
      setIsVisible(true);

      const target = e.target as HTMLElement | null;
      const interactive = Boolean(
        target?.closest('a, button, [role="button"], input, select, textarea, [data-cursor="interactive"]'),
      );
      setIsHoveringInteractive(interactive);
    };

    const onLeave = () => setIsVisible(false);

    window.addEventListener('mousemove', onMove, { passive: true });
    document.addEventListener('mouseleave', onLeave);

    return () => {
      window.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseleave', onLeave);
    };
  }, [prefersReduced, cursorX, cursorY]);

  if (!enabled || !isVisible) return null;

  return (
    <motion.div
      aria-hidden="true"
      className="pointer-events-none fixed left-0 top-0 z-[90] hidden md:block"
      style={{
        x: springX,
        y: springY,
      }}
    >
      <motion.div
        animate={{
          width: isHoveringInteractive ? 42 : 24,
          height: isHoveringInteractive ? 42 : 24,
          borderColor: isHoveringInteractive
            ? 'rgba(232, 212, 176, 0.75)'
            : 'rgba(201, 164, 106, 0.45)',
          backgroundColor: isHoveringInteractive
            ? 'rgba(201, 164, 106, 0.08)'
            : 'transparent',
        }}
        transition={{ duration: 0.18 }}
        className="-translate-x-1/2 -translate-y-1/2 rounded-full border backdrop-blur-[1px]"
      />
    </motion.div>
  );
}
