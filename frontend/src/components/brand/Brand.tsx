export function BrandMark() {
  return (
    <span className="brand-mark" role="img" aria-label="SASYA">
      <span aria-hidden="true">S</span>
    </span>
  );
}
export function SasyaWordmark() {
  return <span className="wordmark">SASYA</span>;
}
export function SasyaLogo({ compact = false }: { compact?: boolean }) {
  return compact ? (
    <BrandMark />
  ) : (
    <span className="brand-lockup">
      <span aria-hidden="true">
        <BrandMark />
      </span>
      <SasyaWordmark />
    </span>
  );
}
