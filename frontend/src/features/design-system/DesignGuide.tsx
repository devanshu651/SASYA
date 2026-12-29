import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import {
  ArrowUpRight,
  BookOpen,
  ChevronDown,
  Grid2X2,
  PanelLeftClose,
  PanelLeftOpen,
  ScanLine,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useEntrance } from '@/app/motion';
import { SasyaLogo } from '@/components/brand/Brand';
import { Breadcrumbs, ThemeToggle } from '@/components/ui/Navigation';
import { Toast, type ToastMessage } from '@/components/ui/Feedback';
import { groups, sections } from './sections';
import { TerrainPlate } from './TerrainPlate';
import { Identity, Palette, Typography, Spacing } from './Foundations';
import {
  ButtonsDemo,
  FormsDemo,
  MetricsDemo,
  StatusDemo,
  TableDemo,
  FeedbackDemo,
  StatesDemo,
  ThemeDemo,
  ResponsiveDemo,
  OverviewAction,
} from './ComponentExamples';
import { WarehouseDemo } from './WarehouseDemo';
import './preview.css';

const descriptions = [
  'A temporary wordmark and compact mark for SASYA across surfaces and scales.',
  'Forest tones, warm neutrals and a single high-visibility accent. Select a swatch to copy its value.',
  'Manrope sets the hierarchy. Inter carries interface labels, body copy and tabular data.',
  'An eight-point rhythm with four-pixel steps for controls and tighter groups.',
  'Compare action hierarchy, sizes, loading behaviour and keyboard focus.',
  'Labelled controls, validation and disabled states for collecting field observations.',
  'Illustrative inventory totals across six crops and three warehouses.',
  'Text and symbols communicate condition, even when colour is unavailable.',
  'Filter and sort a six-crop sample inventory.',
  'Inspect focus, dismissal and confirmation behaviour.',
  'Inspect a simulated device reading. Change connectivity and reading status independently.',
  'Compare the states a user sees before data arrives or when a request fails.',
  'Switch between light, dark and the operating system preference.',
  'Resize the viewport to inspect the adaptive grid and navigation.',
];
function Section({ index, children }: { index: number; children: ReactNode }) {
  const item = sections[index];
  if (!item) return null;
  const [id, title] = item;
  return (
    <section className="guide-section" id={id} aria-labelledby={id + '-title'}>
      <div className="section-heading">
        <span className="section-num">
          {String(index + 1).padStart(2, '0')}
        </span>
        <h2 id={id + '-title'}>{title}</h2>
      </div>
      <p className="section-intro">{descriptions[index]}</p>
      {children}
    </section>
  );
}
function Index({ active, close }: { active: string; close: () => void }) {
  return (
    <nav aria-label="Section index" className="guide-index">
      <a
        href="#overview"
        onClick={close}
        className={'overview-link ' + (active === 'overview' ? 'selected' : '')}
        aria-current={active === 'overview' ? 'location' : undefined}
      >
        <Grid2X2 size={16} />
        Overview
      </a>
      {groups.map((g) => (
        <div className="index-group" key={g.label}>
          <p className="micro">{g.label}</p>
          {g.items.map(([id, label]) => (
            <a
              key={id}
              href={'#' + id}
              onClick={close}
              className={active === id ? 'selected' : ''}
              aria-current={active === id ? 'location' : undefined}
            >
              <span>
                {String(sections.findIndex(([key]) => key === id) + 1).padStart(
                  2,
                  '0',
                )}
              </span>
              {label}
            </a>
          ))}
        </div>
      ))}
    </nav>
  );
}
export default function DesignGuide() {
  const [active, setActive] = useState('overview'),
    [open, setOpen] = useState(false),
    [compact, setCompact] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const dismiss = useCallback(() => setToast(null), []);
  const notify = useCallback(
    (text: string) => setToast((prev) => ({ id: (prev?.id ?? 0) + 1, text })),
    [],
  );
  const enter = useEntrance('reveal');
  useEffect(() => {
    document.title = 'Design system · SASYA';
    let frame = 0;
    const measure = () => {
      const cutoff = window.innerWidth <= 760 ? 142 : 94;
      let current = 'overview';
      for (const [id] of sections) {
        if (
          (document.getElementById(id)?.getBoundingClientRect().top ??
            Infinity) > cutoff
        )
          break;
        current = id;
      }
      if (
        Math.ceil(window.scrollY + window.innerHeight) >=
        document.documentElement.scrollHeight
      )
        current = 'responsive';
      setActive(current);
    };
    const scroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };
    const hash = location.hash.slice(1);
    if (hash)
      requestAnimationFrame(() =>
        document.getElementById(hash)?.scrollIntoView(),
      );
    scroll();
    window.addEventListener('scroll', scroll, { passive: true });
    window.addEventListener('resize', scroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', scroll);
      window.removeEventListener('resize', scroll);
      document.title = 'SASYA';
    };
  }, []);
  useEffect(() => {
    if (!open) return;
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        document.getElementById('index-toggle')?.focus();
      }
    };
    window.addEventListener('keydown', escape);
    return () => window.removeEventListener('keydown', escape);
  }, [open]);
  const demos = [
    <Identity />,
    <Palette notify={notify} />,
    <Typography />,
    <Spacing />,
    <ButtonsDemo notify={notify} />,
    <FormsDemo notify={notify} />,
    <MetricsDemo />,
    <StatusDemo />,
    <TableDemo />,
    <FeedbackDemo notify={notify} />,
    <WarehouseDemo />,
    <StatesDemo />,
    <ThemeDemo />,
    <ResponsiveDemo />,
  ];
  return (
    <div className={'guide ' + (compact ? 'guide-compact' : '')}>
      <a href="#guide-main" className="skip-link">
        Skip to content
      </a>
      <header className="guide-header">
        <div className="workspace-brand">
          <a href="#overview">
            <SasyaLogo />
          </a>
          <span className="header-rule" />
          <span className="workspace-name">Design workspace</span>
        </div>
        <div className="header-tools">
          <span className="environment-dot">Development</span>
          <ThemeToggle />
        </div>
      </header>
      <aside className="guide-rail">
        <div className="rail-title">
          <span className="micro">Documentation</span>
          <button
            aria-label={
              compact ? 'Expand section index' : 'Collapse section index'
            }
            onClick={() => setCompact(!compact)}
          >
            {compact ? (
              <PanelLeftOpen size={16} />
            ) : (
              <PanelLeftClose size={16} />
            )}
          </button>
        </div>
        {!compact && (
          <>
            <Index active={active} close={() => setOpen(false)} />
            <Link className="rail-foot" to="/dev/verification">
              <ScanLine size={16} />
              API verification
              <ArrowUpRight size={14} />
            </Link>
          </>
        )}
      </aside>
      <div className="mobile-index">
        <button
          id="index-toggle"
          aria-expanded={open}
          aria-controls="mobile-index-panel"
          onClick={() => setOpen(!open)}
        >
          <BookOpen size={16} />
          Section index
          <ChevronDown size={16} />
        </button>
        {open && (
          <div id="mobile-index-panel">
            <Index active={active} close={() => setOpen(false)} />
            <Link to="/dev/verification" className="rail-foot">
              API verification <ArrowUpRight size={14} />
            </Link>
          </div>
        )}
      </div>
      <main id="guide-main" tabIndex={-1} className="guide-content">
        <div className="content-limit">
          <div className="guide-crumb">
            <Breadcrumbs
              items={[
                { label: 'Workspace', href: '#overview' },
                { label: 'Design system' },
              ]}
            />
            <span className="edition">Edition 2A</span>
          </div>
          <motion.section
            {...enter}
            id="overview"
            className="overview-plate"
            aria-labelledby="guide-title"
          >
            <div className="plate-copy">
              <p className="plate-kicker">
                <i />
                Interface field guide
              </p>
              <h1 id="guide-title">Design system</h1>
              <p className="plate-desc">
                The visual foundations and components behind SASYA’s
                agricultural intelligence platform.
              </p>
            </div>
            <TerrainPlate />
          </motion.section>
          {demos.map((demo, i) => (
            <Section key={sections[i]?.[0]} index={i}>
              {demo}
            </Section>
          ))}
          <footer className="guide-footer">
            <SasyaLogo />
            <OverviewAction />
          </footer>
        </div>
      </main>
      <Toast message={toast} onDismiss={dismiss} />
    </div>
  );
}
