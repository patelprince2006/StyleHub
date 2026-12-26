'use client';

import { motion, useMotionValue, useReducedMotion, useSpring } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';

const INTERACTIVE_SELECTOR =
  'a, button, [role="button"], input, select, textarea, [data-cursor="interactive"]';

export function CustomCursor() {
  const prefersReduced = useReducedMotion();
  const [enabled, setEnabled] = useState(false);
  const [isHoveringInteractive, setIsHoveringInteractive] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const hoveringRef = useRef(false);
  const visibleRef = useRef(false);

  const cursorX = useMotionValue(-100);
  const cursorY = useMotionValue(-100);

  // Tuned spring for smooth 60fps+ pointer tracking on GPU compositor transform
  const springX = useSpring(cursorX, { stiffness: 460, damping: 34, mass: 0.35 });
  const springY = useSpring(cursorY, { stiffness: 460, damping: 34, mass: 0.35 });

  useEffect(() => {
    if (prefersReduced || typeof window === 'undefined') return;
    const finePointer = window.matchMedia('(pointer: fine)').matches;
    if (!finePointer) return;
    setEnabled(true);

    const onMove = (e: MouseEvent) => {
      cursorX.set(e.clientX);
      cursorY.set(e.clientY);

      if (!visibleRef.current) {
        visibleRef.current = true;
        setIsVisible(true);
      }

      const target = e.target as HTMLElement | null;
      const interactive = Boolean(target?.closest(INTERACTIVE_SELECTOR));
      if (interactive !== hoveringRef.current) {
        hoveringRef.current = interactive;
        setIsHoveringInteractive(interactive);
      }
    };

    const onLeave = () => {
      if (visibleRef.current) {
        visibleRef.current = false;
        setIsVisible(false);
      }
    };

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
      className="pointer-events-none fixed left-0 top-0 z-[90] hidden will-change-transform md:block"
      style={{
        x: springX,
        y: springY,
      }}
    >
      <motion.div
        animate={{
          scale: isHoveringInteractive ? 1 : 0.57,
          borderColor: isHoveringInteractive
            ? 'rgba(232, 212, 176, 0.78)'
            : 'rgba(201, 164, 106, 0.45)',
          backgroundColor: isHoveringInteractive
            ? 'rgba(201, 164, 106, 0.1)'
            : 'rgba(201, 164, 106, 0)',
        }}
        transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
        className="h-[42px] w-[42px] -translate-x-1/2 -translate-y-1/2 transform-gpu rounded-full border will-change-transform"
      />
    </motion.div>
  );
}
