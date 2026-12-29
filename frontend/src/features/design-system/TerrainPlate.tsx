import { useEffect, useRef } from 'react';
// A procedural terrain study for the design guide. The mesh contains no field measurements.
export function TerrainPlate() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const draw = () => {
      const w = canvas.clientWidth,
        h = canvas.clientHeight;
      if (!w || !h) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.scale(dpr, dpr);
      const color = getComputedStyle(canvas);
      const lime = color.getPropertyValue('--lime').trim(),
        sage = color.getPropertyValue('--sage').trim();
      const scale = Math.min(w / 460, h / 235);
      ctx.translate(w * 0.5, h * 0.57);
      ctx.scale(scale, scale);
      const terrain = (u: number, v: number) => {
        const hill = (a: number, b: number, rx: number, ry: number) =>
          Math.exp(-((u - a) ** 2 / rx + (v - b) ** 2 / ry));
        const z =
          86 * hill(0.08, -0.05, 0.28, 0.32) +
          42 * hill(-0.6, 0.15, 0.2, 0.38) +
          28 * hill(0.65, -0.42, 0.24, 0.23);
        return [
          (u * 0.83 + v * 0.64) * 137,
          (v * 0.72 - u * 0.38) * 62 - z,
        ] as const;
      };
      const line = (fixed: number, cross: boolean) => {
        ctx.beginPath();
        for (let i = 0; i <= 110; i++) {
          const p = i / 55 - 1;
          const [x, y] = cross ? terrain(fixed, p) : terrain(p, fixed);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      };
      ctx.strokeStyle = lime;
      ctx.lineWidth = 0.85;
      ctx.globalAlpha = 0.85;
      for (let i = 0; i <= 48; i++) line(i / 24 - 1, false);
      ctx.strokeStyle = sage;
      ctx.lineWidth = 0.55;
      ctx.globalAlpha = 0.38;
      for (let i = 0; i <= 38; i++) line(i / 19 - 1, true);
      ctx.strokeStyle = lime;
      ctx.globalAlpha = 0.65;
      ctx.lineWidth = 0.75;
      line(-1, true);
      line(1, true);
      line(-1, false);
      line(1, false);
      for (const [u, v] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ] as const) {
        const [x, y] = terrain(u, v);
        ctx.fillStyle = lime;
        ctx.fillRect(x - 1.8, y - 1.8, 3.6, 3.6);
      }
    };
    draw();
    const obs = new ResizeObserver(draw);
    obs.observe(canvas);
    return () => obs.disconnect();
  }, []);
  return (
    <figure className="terrain">
      <canvas aria-hidden="true" ref={ref} />
      <figcaption>
        Fig. 01 <span>/</span> Terrain study
      </figcaption>
    </figure>
  );
}
