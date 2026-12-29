import type { ReactNode } from 'react';
import * as Tab from '@radix-ui/react-tabs';
import * as Menu from '@radix-ui/react-dropdown-menu';
import { Sun, Moon, Monitor, ChevronRight } from 'lucide-react';
import { motion } from 'motion/react';
import { useEntrance } from '@/app/motion';
import { useTheme } from '@/app/theme';
import { Tooltip } from './Data';
export function ThemeToggle() {
  const { preference, setPreference } = useTheme();
  return (
    <div className="theme-toggle" role="group" aria-label="Theme preference">
      {(
        [
          ['light', Sun],
          ['dark', Moon],
          ['system', Monitor],
        ] as const
      ).map(([value, Icon]) => (
        <Tooltip label={value + ' theme'} key={value}>
          <button
            type="button"
            aria-label={value + ' theme'}
            aria-pressed={preference === value}
            onClick={() => setPreference(value)}
          >
            <Icon size={16} />
          </button>
        </Tooltip>
      ))}
    </div>
  );
}
export function Breadcrumbs({
  items,
}: {
  items: readonly { label: string; href?: string }[];
}) {
  return (
    <nav aria-label="Breadcrumb">
      <ol className="breadcrumbs">
        {items.map((item, i) => (
          <li key={item.label}>
            {i > 0 && <ChevronRight size={12} />}{' '}
            {item.href ? (
              <a href={item.href}>{item.label}</a>
            ) : (
              <span aria-current="page">{item.label}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
export function Tabs({
  label,
  items,
}: {
  label: string;
  items: readonly { id: string; label: string; content: ReactNode }[];
}) {
  return (
    <Tab.Root defaultValue={items[0]?.id ?? ''}>
      <Tab.List className="tabs" aria-label={label}>
        {items.map((item) => (
          <Tab.Trigger key={item.id} value={item.id}>
            {item.label}
          </Tab.Trigger>
        ))}
      </Tab.List>
      {items.map((item) => (
        <Tab.Content className="tab-content" key={item.id} value={item.id}>
          {item.content}
        </Tab.Content>
      ))}
    </Tab.Root>
  );
}
export function DropdownMenu({
  trigger,
  items,
}: {
  trigger: ReactNode;
  items: readonly { label: string; onSelect: () => void }[];
}) {
  const entrance = useEntrance('dropdown');
  return (
    <Menu.Root>
      <Menu.Trigger asChild>{trigger}</Menu.Trigger>
      <Menu.Portal>
        <Menu.Content asChild sideOffset={6} align="end">
          <motion.div {...entrance} className="menu-popup">
            {items.map((item) => (
              <Menu.Item key={item.label} onSelect={item.onSelect}>
                {item.label}
              </Menu.Item>
            ))}
          </motion.div>
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
}
