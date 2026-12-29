import { useReducedMotion, type MotionProps } from 'motion/react';
const presets = {
  fade: { opacity: 0 },
  reveal: { opacity: 0, y: 8 },
  dialog: { opacity: 0, y: 6, scale: 0.99 },
  dropdown: { opacity: 0, y: -3 },
  toast: { opacity: 0, y: 8 },
  loading: { opacity: 0.5 },
  status: { opacity: 0.55 },
};
export function useEntrance(name: keyof typeof presets): MotionProps {
  const reduced = useReducedMotion();
  if (reduced) return { initial: false, transition: { duration: 0 } };
  return {
    initial: presets[name],
    animate: { opacity: 1, y: 0, scale: 1 },
    exit: presets[name],
    transition: {
      duration: name === 'reveal' ? 0.4 : name === 'dropdown' ? 0.15 : 0.22,
      ease: 'easeOut',
    },
  };
}
export function useButtonMotion(): MotionProps {
  const reduced = useReducedMotion();
  return reduced
    ? {}
    : { whileTap: { scale: 0.98 }, transition: { duration: 0.14 } };
}
