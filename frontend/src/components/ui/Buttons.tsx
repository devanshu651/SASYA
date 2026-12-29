import { motion, type HTMLMotionProps } from 'motion/react';
import type { ReactNode } from 'react';
import { LoaderCircle } from 'lucide-react';
import { useButtonMotion } from '@/app/motion';
type ButtonProps = Omit<HTMLMotionProps<'button'>, 'children'> & {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'destructive';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  children?: ReactNode;
};
export function LoadingSpinner({ label = 'Loading' }: { label?: string }) {
  return (
    <span role="status" aria-label={label} className="spinner">
      <LoaderCircle size={16} aria-hidden="true" />
    </span>
  );
}
export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  leftIcon,
  rightIcon,
  children,
  className = '',
  ...props
}: ButtonProps) {
  const press = useButtonMotion();
  return (
    <motion.button
      type="button"
      {...press}
      {...props}
      className={`btn btn-${variant} btn-${size} ${className}`}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
    >
      {loading ? <LoadingSpinner /> : leftIcon}
      {children}
      {rightIcon}
    </motion.button>
  );
}
export function IconButton({
  label,
  children,
  ...props
}: ButtonProps & { label: string }) {
  return (
    <Button
      {...props}
      aria-label={label}
      className={`icon-btn ${props.className ?? ''}`}
    >
      {children}
    </Button>
  );
}
