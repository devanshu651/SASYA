import { useState, type CSSProperties } from 'react';
import { Copy, Check } from 'lucide-react';
import { SasyaWordmark, BrandMark } from '@/components/brand/Brand';
import { Card } from '@/components/ui/Data';
export function Identity() {
  return (
    <div className="brand-specimens">
      {[
        ['base', 'Primary wordmark'],
        ['reverse', 'Reversed wordmark'],
        ['compact', 'Compact mark'],
      ].map(([variant, label]) => (
        <figure key={variant}>
          <div className={'specimen ' + variant}>
            <span aria-hidden="true" className="registration tl" />
            <span aria-hidden="true" className="registration br" />
            {variant === 'compact' ? <BrandMark /> : <SasyaWordmark />}
          </div>
          <figcaption>{label}</figcaption>
        </figure>
      ))}
    </div>
  );
}
const palette = [
  ['Forest', 'forest', '#123D32'],
  ['Deep forest', 'deep', '#0B2921'],
  ['Emerald', 'emerald', '#287A58'],
  ['Natural', 'natural', '#44966B'],
  ['Fresh lime', 'lime', '#C5F277'],
  ['Soft sage', 'sage', '#DDEADA'],
  ['Warm ivory', 'ivory', '#F8F9F5'],
  ['White', 'white', '#FFFFFF'],
  ['Primary text', 'ink', '#17251F'],
  ['Secondary text', 'secondary-ink', '#596860'],
  ['Subtle border', 'line', '#E2E8E3'],
  ['Dark background', 'night', '#0C1713'],
  ['Dark surface', 'night-surface', '#14241D'],
  ['Dark elevated', 'night-elevated', '#1B3026'],
] as const;
export function Palette({ notify }: { notify: (message: string) => void }) {
  const [more, setMore] = useState(false),
    [copied, setCopied] = useState('');
  async function copy(label: string, hex: string) {
    try {
      await navigator.clipboard.writeText(hex);
      setCopied(hex);
      notify(label + ' copied · ' + hex);
    } catch {
      notify('Colour value: ' + hex);
    }
  }
  return (
    <>
      <div className="swatches">
        {palette
          .slice(0, more ? palette.length : 7)
          .map(([label, token, hex]) => (
            <button
              className="swatch"
              key={token}
              aria-label={'Copy ' + label + ' ' + hex}
              onClick={() => void copy(label, hex)}
            >
              <span
                className="swatch-chip"
                style={{ background: 'var(--' + token + ')' }}
              >
                {copied === hex ? <Check size={14} /> : <Copy size={14} />}
              </span>
              <strong>{label}</strong>
              <small>{hex}</small>
            </button>
          ))}
      </div>
      <button
        className="text-action"
        aria-expanded={more}
        onClick={() => setMore(!more)}
      >
        {more ? 'Show core palette' : 'Show all 14 colours'}
      </button>
    </>
  );
}
export function Typography() {
  return (
    <div className="type-list">
      {[
        ['Display', 'Manrope', 'Display', '64–76'],
        ['Heading 1', 'Manrope', 'Agricultural intelligence', '48–56'],
        ['Heading 2', 'Manrope', 'Storage overview', '36–44'],
        ['Heading 3', 'Manrope', 'Warehouse inventory', '24–32'],
        ['Heading 4', 'Manrope', 'Crop assessment', '20–24'],
        ['Body', 'Inter', 'Inspect a batch before dispatch.', '16'],
        ['Small body', 'Inter', 'Warehouse observation', '14'],
        ['Caption', 'Inter', 'LOT-001 · 08:00 UTC', '12'],
      ].map(([name, font, value, size], i) => (
        <div key={name}>
          <div className="type-meta">
            <strong>{name}</strong>
            <small>
              {font} · {size} px
            </small>
          </div>
          <span className={'type-sample type-' + i}>{value}</span>
        </div>
      ))}
    </div>
  );
}
export function Spacing() {
  return (
    <Card>
      <div className="spacing-scale">
        {[4, 8, 16, 24, 32, 48, 64].map((n) => (
          <div key={n}>
            <i style={{ '--length': n + 'px' } as CSSProperties} />
            <small>{n} px</small>
          </div>
        ))}
      </div>
    </Card>
  );
}
