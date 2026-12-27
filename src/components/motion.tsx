"use client";
import { animate, motion, useInView, useReducedMotion, type Variants } from "motion/react";
import { useEffect, useRef, useState } from "react";

const ease = [0.22, 1, 0.36, 1] as const;

export function Reveal({ children, delay = 0, y = 24, className }: { children: React.ReactNode; delay?: number; y?: number; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.7, delay, ease }}
    >
      {children}
    </motion.div>
  );
}

const parent: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.07 } } };
export const child: Variants = { hidden: { opacity: 0, y: 18 }, show: { opacity: 1, y: 0, transition: { duration: 0.6, ease } } };

export function Stagger({ children, className, as = "div" }: { children: React.ReactNode; className?: string; as?: "div" | "ul" }) {
  const C = as === "ul" ? motion.ul : motion.div;
  return (
    <C className={className} variants={parent} initial="hidden" whileInView="show" viewport={{ once: true, margin: "-40px" }}>
      {children}
    </C>
  );
}
export function StaggerItem({ children, className, as = "div" }: { children: React.ReactNode; className?: string; as?: "div" | "li" }) {
  const C = as === "li" ? motion.li : motion.div;
  return <C className={className} variants={child}>{children}</C>;
}

export function CountUp({ value, decimals = 0, duration = 1.4, className }: { value: number; decimals?: number; duration?: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const [shown, setShown] = useState(0);
  const prev = useRef(0);
  useEffect(() => {
    if (!inView) return;
    const c = animate(prev.current, value, { duration, ease, onUpdate: (v) => setShown(v) });
    prev.current = value;
    return () => c.stop();
  }, [inView, value, duration]);
  return <span ref={ref} className={className}>{shown.toFixed(decimals)}</span>;
}

export function Bar({ pct, className = "bg-pine-600", delay = 0 }: { pct: number; className?: string; delay?: number }) {
  return (
    <div className="h-2 overflow-hidden rounded-full bg-stone-100">
      <motion.div className={`h-full rounded-full ${className}`} initial={{ width: 0 }} whileInView={{ width: `${pct}%` }} viewport={{ once: true }} transition={{ duration: 1.1, delay, ease }} />
    </div>
  );
}
