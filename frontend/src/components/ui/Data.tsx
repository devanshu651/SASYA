import type { ComponentProps, ReactNode } from 'react';
import * as Tip from '@radix-ui/react-tooltip';
import { motion } from 'motion/react';
import { Inbox } from 'lucide-react';
import { useEntrance } from '@/app/motion';
export type Tone = 'neutral' | 'success' | 'warning' | 'error' | 'info';
export function Card(props: ComponentProps<'div'>) {
  return <div {...props} className={`card ${props.className ?? ''}`} />;
}
export function Badge({
  children,
  tone = 'neutral',
}: {
  children: ReactNode;
  tone?: Tone;
}) {
  return <span className={`badge tone-${tone}`}>{children}</span>;
}
export function StatusIndicator({
  label,
  tone = 'neutral',
  icon,
}: {
  label: string;
  tone?: Tone;
  icon?: ReactNode;
}) {
  const enter = useEntrance('status');
  return (
    <motion.span key={label} {...enter} className={`status tone-${tone}`}>
      {icon ?? <i aria-hidden="true" />}
      {label}
    </motion.span>
  );
}
export function MetricCard({
  label,
  value,
  detail,
  icon,
}: {
  label: string;
  value: ReactNode;
  detail?: string;
  icon?: ReactNode;
}) {
  return (
    <Card className="metric">
      <div className="metric-label">
        {icon}
        {label}
      </div>
      <strong className="technical">{value}</strong>
      {detail && <small>{detail}</small>}
    </Card>
  );
}
export function ProgressBar({
  value,
  label,
}: {
  value: number;
  label: string;
}) {
  return (
    <div className="progress">
      <span>{label}</span>
      <b className="technical">{value}%</b>
      <progress value={value} max={100} aria-label={label} />
    </div>
  );
}
export function Table({
  caption,
  headings,
  children,
}: {
  caption: string;
  headings: readonly string[];
  children: ReactNode;
}) {
  return (
    <div className="table-wrap" role="region" aria-label={caption} tabIndex={0}>
      <table>
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            {headings.map((h) => (
              <th scope="col" key={h}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}
export function Avatar({ name }: { name: string }) {
  return (
    <span className="avatar" role="img" aria-label={name}>
      {name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((x) => x[0])
        .join('')
        .toUpperCase()}
    </span>
  );
}
export function Tooltip({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <Tip.Provider delayDuration={250}>
      <Tip.Root>
        <Tip.Trigger asChild>{children}</Tip.Trigger>
        <Tip.Portal>
          <Tip.Content className="tooltip" sideOffset={6}>
            {label}
          </Tip.Content>
        </Tip.Portal>
      </Tip.Root>
    </Tip.Provider>
  );
}
export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="empty-state">
      <Inbox size={24} />
      <strong>{title}</strong>
      <p>{description}</p>
      {action}
    </div>
  );
}
export function Skeleton({ label = 'Loading data' }: { label?: string }) {
  const animation = useEntrance('loading');
  return (
    <motion.div
      {...animation}
      role="status"
      aria-label={label}
      className="skeleton"
    >
      <i />
      <i />
      <i />
    </motion.div>
  );
}
