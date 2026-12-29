import {
  Component,
  lazy,
  Suspense,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import type { ViewControls } from '../data';
const Scene = lazy(() => import('./WarehouseScene'));
class SceneBoundary extends Component<
  { children: ReactNode; onFailure: () => void },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onFailure();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}
export default function WarehouseViewer(props: ViewControls) {
  const [supported, setSupported] = useState<boolean | null>(null);
  const { onState } = props;
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      let okay = false;
      if (typeof WebGL2RenderingContext !== 'undefined') {
        try {
          const probe = document.createElement('canvas').getContext('webgl2');
          okay = !!probe;
          probe?.getExtension('WEBGL_lose_context')?.loseContext();
        } catch {
          /* A static cutaway remains usable when GPU access is restricted. */
        }
      }
      setSupported(okay);
      if (!okay) onState('static');
    });
    return () => cancelAnimationFrame(frame);
  }, [onState]);
  if (!supported) return null;
  return (
    <SceneBoundary onFailure={() => props.onState('static')}>
      <Suspense fallback={null}>
        <Scene {...props} />
      </Suspense>
    </SceneBoundary>
  );
}
