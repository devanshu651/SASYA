import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  ArrowDown,
  ArrowUpRight,
  RotateCcw,
  MoveHorizontal,
  X,
  Box,
  Thermometer,
  Wind,
  Layers3,
  Radio,
  Crosshair,
  ChevronRight,
} from 'lucide-react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { LandingNavbar } from './components/LandingNavbar';
import { ProductWalkthrough } from './components/ProductWalkthrough';
import WarehouseViewer from './warehouse/WarehouseViewer';
import { systems, type SystemId, type ViewerState } from './data';
import './styles/landing.css';
const symbols = [Thermometer, Wind, Layers3, Radio];
export default function LandingPage() {
  const [expanded, setExpanded] = useState(false),
    [active, setActive] = useState<SystemId | null>(null),
    [reset, setReset] = useState(0),
    [state, setState] = useState<ViewerState>('loading');
  const scroll = useRef(0),
    host = useRef<HTMLElement>(null),
    stage = useRef<HTMLDivElement>(null),
    lastFocus = useRef<HTMLElement | null>(null),
    closeRef = useRef<HTMLButtonElement>(null);
  const reduced = Boolean(useReducedMotion());
  const selection = systems.find((s) => s.id === active);
  const openSystem = useCallback((id: SystemId) => {
    lastFocus.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    setActive(id);
    setExpanded(true);
  }, []);
  const close = useCallback(() => {
    setActive(null);
    lastFocus.current?.focus({ preventScroll: true });
  }, []);
  useEffect(() => {
    if (active) closeRef.current?.focus({ preventScroll: true });
  }, [active]);
  useEffect(() => {
    if (!active) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [active, close]);
  useEffect(() => {
    const prev = document.title;
    if (window.location.hash === '#walkthrough') {
      document.getElementById('walkthrough')?.scrollIntoView?.();
    }
    document.title = 'SASYA — Smart agricultural storage';
    return () => {
      document.title = prev;
    };
  }, []);
  useEffect(() => {
    if (!host.current || reduced) return;
    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      const trigger = {
        trigger: host.current,
        start: 'clamp(top 80px)',
        end: 'clamp(+=160)',
        scrub: true,
      };
      gsap.to(scroll, { current: 1, ease: 'none', scrollTrigger: trigger });
      gsap.to('.hero-description', {
        y: -5,
        opacity: 0.82,
        ease: 'none',
        scrollTrigger: trigger,
      });
    }, host);
    return () => {
      ctx.revert();
      scroll.current = 0;
    };
  }, [reduced]);
  function explore() {
    if (state === 'static') {
      openSystem('01');
      return;
    }
    setActive(null);
    setExpanded((x) => !x);
    stage.current
      ?.querySelector<HTMLElement>('.warehouse-interactive')
      ?.focus({ preventScroll: true });
  }
  function jumpToScene() {
    stage.current?.scrollIntoView?.({
      behavior: reduced ? 'instant' : 'smooth',
      block: 'center',
    });
  }
  const entrance = (delay: number) =>
    reduced
      ? {}
      : {
          initial: { opacity: 0, y: 9 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.42, delay },
        };
  return (
    <div className="landing">
      <a className="landing-skip" href="#platform">
        Skip to warehouse
      </a>
      <LandingNavbar
        technology={() => {
          openSystem('04');
          jumpToScene();
        }}
      />
      <main ref={host} id="platform" className="landing-main">
        <section className="hero-layout" aria-labelledby="storage-headline">
          <div className="hero-left">
            <div className="hero-text">
              <motion.p {...entrance(0)} className="landing-kicker">
                <i />
                01 <span>/</span> SMART STORAGE
              </motion.p>
              <h1 id="storage-headline">
                {['Inside a', 'smarter', 'warehouse.'].map((line, i) => (
                  <motion.span {...entrance(0.04 + i * 0.045)} key={line}>
                    {line}
                    {i < 2 ? ' ' : ''}
                  </motion.span>
                ))}
              </h1>
              <motion.p {...entrance(0.16)} className="hero-description">
                Protect your harvest, monitor storage conditions and make
                smarter selling decisions with SASYA.
              </motion.p>
            </div>
            <div className="hero-actions">
              <button
                className="explore-cta"
                aria-pressed={state === 'static' ? undefined : expanded}
                onClick={explore}
              >
                <Box size={17} strokeWidth={1.6} />
                {state === 'static'
                  ? 'Explore the cutaway'
                  : expanded
                    ? 'Lower the roof'
                    : 'Explore in 3D'}
                <ArrowUpRight size={17} />
              </button>
              <a className="scroll-hint" href="#system-index">
                Scroll to explore <ArrowDown size={14} />
              </a>
            </div>
          </div>
          <div ref={stage} className="model-stage" data-state={state}>
            <div className="figure-title">
              <span className="mono">
                <i />
                FIG. 01
              </span>
              <span>Warehouse cutaway</span>
            </div>
            <span className="stage-cross cross-top" aria-hidden="true" />
            <span className="stage-cross cross-bottom" aria-hidden="true" />
            <div className="model-window">
              {state !== 'interactive' && (
                <div className="still-model">
                  <img
                    src="/warehouse-cutaway.webp"
                    alt="Isometric cutaway showing warehouse roof, pallets, sacks and produce crates"
                  />
                  {state === 'loading' && (
                    <small role="status">Preparing 3D model…</small>
                  )}
                </div>
              )}
              {state !== 'static' && (
                <WarehouseViewer
                  expanded={expanded}
                  reset={reset}
                  active={active}
                  onSelect={openSystem}
                  onState={setState}
                  scroll={scroll}
                />
              )}
            </div>
            <div className="model-tools">
              <span className="model-instruction">
                {state === 'static' ? (
                  <Box size={14} />
                ) : (
                  <MoveHorizontal size={15} />
                )}{' '}
                {state === 'static' ? 'Static cutaway' : 'Drag to rotate'}
              </span>
              {state === 'interactive' && (
                <button
                  aria-label="Reset warehouse view"
                  title="Reset view"
                  onClick={() => {
                    setExpanded(false);
                    setActive(null);
                    setReset((n) => n + 1);
                  }}
                >
                  <RotateCcw size={14} />
                </button>
              )}
            </div>
            {selection && (
              <aside className="system-note" aria-labelledby="part-heading">
                <div className="note-meta">
                  <span className="mono">COMPONENT / {selection.id}</span>
                  <button
                    ref={closeRef}
                    aria-label="Close component details"
                    onClick={close}
                  >
                    <X size={15} />
                  </button>
                </div>
                <h2 id="part-heading">{selection.title}</h2>
                <p>{selection.text}</p>
              </aside>
            )}
          </div>
        </section>
        <section
          className="system-index"
          id="system-index"
          aria-labelledby="index-heading"
        >
          <div className="index-caption">
            <h2 id="index-heading">
              <Crosshair size={14} /> System index
            </h2>
            <span className="model-disclosure">Illustrative model</span>
          </div>
          <div className="system-grid">
            {systems.map((s, i) => {
              const Icon = symbols[i] ?? Box;
              return (
                <button
                  key={s.id}
                  onClick={() => {
                    openSystem(s.id);
                    jumpToScene();
                  }}
                  aria-pressed={active === s.id}
                >
                  <span className="system-number">{s.id}</span>
                  <Icon size={19} strokeWidth={1.5} />
                  <span>{s.label}</span>
                  <ChevronRight size={14} />
                </button>
              );
            })}
          </div>
        </section>
        <ProductWalkthrough />
        <div className="landing-foot">
          <span>
            SASYA <i>/</i> Smart storage
          </span>
          <a href="#platform">Back to top ↑</a>
        </div>
      </main>
    </div>
  );
}
