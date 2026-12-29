import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type RefObject,
} from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrthographicCamera } from '@react-three/drei/core/OrthographicCamera.js';
import { useReducedMotion } from 'motion/react';
import * as T from 'three';
import { buildWarehouse } from './model';
import { systems, type ViewControls } from '../data';

type Aim = { yaw: number; pitch: number; parallax: number; manual: boolean };
const startYaw = 0.66,
  startPitch = 0.5;
const restingAim = (): Aim => ({
  yaw: startYaw,
  pitch: startPitch,
  parallax: 0,
  manual: false,
});
type RigProps = ViewControls & {
  aimRef: RefObject<Aim>;
  stageRef: RefObject<HTMLDivElement | null>;
  pins: RefObject<(HTMLButtonElement | null)[]>;
  visible: boolean;
  reduced: boolean;
};
function Rig({
  aimRef,
  stageRef,
  pins,
  visible,
  reduced,
  expanded,
  reset,
  scroll,
  onState,
}: RigProps) {
  const { gl, size, invalidate, setDpr } = useThree();
  const entry = useRef(0),
    shadowHeight = useRef(-10),
    lastResetScroll = useRef<number | null>(null);
  const values = useRef({
    yaw: startYaw + 0.06,
    pitch: startPitch + 0.02,
    roof: 0,
    slow: 0,
  });
  const model = useRef<ReturnType<typeof buildWarehouse> | null>(null),
    holder = useRef<T.Group>(null);
  const anchors = useMemo(
    () => systems.map((s) => new T.Vector3(...s.anchor)),
    [],
  );
  const screenPoint = useMemo(() => new T.Vector3(), []);
  useLayoutEffect(() => {
    const host = holder.current;
    if (!host) return;
    const built = buildWarehouse();
    model.current = built;
    host.add(built.root);
    entry.current = 0;
    invalidate();
    return () => {
      host.remove(built.root);
      built.dispose();
      model.current = null;
    };
  }, [invalidate]);
  useEffect(() => {
    const canvas = gl.domElement;
    const lost = (e: Event) => {
      e.preventDefault();
      onState('static');
    };
    canvas.addEventListener('webglcontextlost', lost);
    return () => canvas.removeEventListener('webglcontextlost', lost);
  }, [gl, onState]);
  useEffect(() => {
    if (!visible) return;
    invalidate();
    if (reduced) return;
    const timer = window.setInterval(invalidate, 1000 / 30);
    return () => clearInterval(timer);
  }, [visible, reduced, invalidate]);
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const moved = () => invalidate();
    el.addEventListener('pointermove', moved);
    el.addEventListener('keydown', moved);
    window.addEventListener('scroll', moved, { passive: true });
    return () => {
      el.removeEventListener('pointermove', moved);
      el.removeEventListener('keydown', moved);
      window.removeEventListener('scroll', moved);
    };
  }, [stageRef, invalidate]);
  useEffect(() => {
    aimRef.current = restingAim();
    lastResetScroll.current = reset ? scroll.current : null;
    invalidate();
  }, [reset, aimRef, scroll, invalidate]);
  useEffect(() => {
    invalidate();
  }, [expanded, invalidate]);
  const ready = useRef(false);
  const sample = useRef({ frames: 0, seconds: 0 });
  useFrame(({ camera, gl: renderer }, delta) => {
    if (!model.current || !visible || !(camera instanceof T.OrthographicCamera))
      return;
    const dt = Math.min(delta, 0.1);
    entry.current += dt;
    const v = values.current;
    if (delta > 0.067 && delta < 1 && entry.current > 1) {
      v.slow++;
      if (v.slow === 15)
        setDpr(Math.max(0.8, Math.min(1, window.devicePixelRatio * 0.8)));
    } else v.slow = Math.max(0, v.slow - 1);
    const control = aimRef.current;
    const t = reduced ? 1 : 1 - Math.exp(-dt * 6.2);
    if (
      lastResetScroll.current !== null &&
      Math.abs(scroll.current - lastResetScroll.current) > 0.015
    )
      lastResetScroll.current = null;
    const progress =
      reduced || lastResetScroll.current !== null ? 0 : scroll.current;
    const targetLift = expanded ? 2.75 : 1.28 + progress * 1.43;
    v.roof = T.MathUtils.lerp(v.roof, targetLift, t);
    model.current.roof.position.y = v.roof;
    const guide = model.current.guides;
    guide.scale.y = v.roof;
    guide.position.y = 3.18 * (1 - v.roof);
    guide.visible = v.roof > 0.05;
    if (!reduced) model.current.fan.rotation.z -= dt * 1.8;
    v.yaw = T.MathUtils.lerp(
      v.yaw,
      control.yaw + (control.manual || reduced ? 0 : control.parallax * 0.022),
      t,
    );
    v.pitch = T.MathUtils.lerp(
      v.pitch,
      control.pitch + (control.manual ? 0 : progress * 0.045),
      t,
    );
    const aspect = size.width / Math.max(size.height, 1),
      viewHeight = Math.max(
        10.45 + v.roof * 0.37 + Math.max(0, v.pitch - 0.5) * 2.2,
        16.65 / aspect,
      );
    camera.top = viewHeight / 2;
    camera.bottom = -camera.top;
    camera.right = camera.top * aspect;
    camera.left = -camera.right;
    const targetY = 1.84 + v.roof * 0.26;
    camera.position.set(
      22 * Math.sin(v.yaw) * Math.cos(v.pitch),
      targetY + 22 * Math.sin(v.pitch),
      22 * Math.cos(v.yaw) * Math.cos(v.pitch),
    );
    camera.lookAt(0, targetY, 0);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    if (Math.abs(shadowHeight.current - v.roof) > 0.09) {
      renderer.shadowMap.needsUpdate = true;
      shadowHeight.current = v.roof;
    }
    anchors.forEach((p, i) => {
      const button = pins.current[i];
      if (!button) return;
      screenPoint.copy(p).project(camera);
      button.style.left = (screenPoint.x * 0.5 + 0.5) * 100 + '%';
      button.style.top = (-screenPoint.y * 0.5 + 0.5) * 100 + '%';
    });
    if (stageRef.current) {
      stageRef.current.dataset.roof = v.roof.toFixed(2);
      stageRef.current.dataset.angle = v.yaw.toFixed(3);
    }
    if (import.meta.env.DEV && stageRef.current) {
      const measurement = sample.current;
      measurement.frames++;
      measurement.seconds += delta;
      if (measurement.seconds >= 1.5) {
        stageRef.current.dataset.renderFps = (
          measurement.frames / measurement.seconds
        ).toFixed(1);
        stageRef.current.dataset.drawCalls = String(renderer.info.render.calls);
        stageRef.current.dataset.triangles = String(
          renderer.info.render.triangles,
        );
        measurement.frames = 0;
        measurement.seconds = 0;
      }
    }
    if (!ready.current) {
      ready.current = true;
      onState('interactive');
    }
  });
  return <group ref={holder} />;
}

export default function WarehouseScene(props: ViewControls) {
  const aimRef = useRef(restingAim()),
    stageRef = useRef<HTMLDivElement>(null),
    pins = useRef<(HTMLButtonElement | null)[]>([]);
  const reduced = Boolean(useReducedMotion()),
    [visible, setVisible] = useState(true);
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    let inView = true;
    const update = () => setVisible(inView && !document.hidden);
    const obs = new IntersectionObserver((e) => {
      inView = e[0]?.isIntersecting ?? true;
      update();
    });
    obs.observe(el);
    document.addEventListener('visibilitychange', update);
    return () => {
      obs.disconnect();
      document.removeEventListener('visibilitychange', update);
    };
  }, []);
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    let drag: { id: number; x: number; y: number; start: Aim } | null = null;
    const down = (e: PointerEvent) => {
      if (e.button !== 0 || (e.target as Element).closest('button')) return;
      drag = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        start: { ...aimRef.current },
      };
      el.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      aimRef.current.parallax = (e.clientX - rect.left) / rect.width - 0.5;
      if (!drag || drag.id !== e.pointerId) return;
      aimRef.current.manual = true;
      aimRef.current.yaw = T.MathUtils.clamp(
        drag.start.yaw - (e.clientX - drag.x) * 0.005,
        -0.59,
        1.26,
      );
      aimRef.current.pitch = T.MathUtils.clamp(
        drag.start.pitch + (e.clientY - drag.y) * 0.003,
        0.28,
        0.73,
      );
    };
    const end = () => {
      drag = null;
    };
    const key = (e: KeyboardEvent) => {
      if (e.target !== el) return;
      const horizontal =
          Number(e.key === 'ArrowLeft') - Number(e.key === 'ArrowRight'),
        vertical = Number(e.key === 'ArrowUp') - Number(e.key === 'ArrowDown');
      if (!horizontal && !vertical) return;
      e.preventDefault();
      aimRef.current.manual = true;
      aimRef.current.yaw = T.MathUtils.clamp(
        aimRef.current.yaw + horizontal * 0.12,
        -0.59,
        1.26,
      );
      aimRef.current.pitch = T.MathUtils.clamp(
        aimRef.current.pitch + vertical * 0.07,
        0.28,
        0.73,
      );
    };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
    el.addEventListener('lostpointercapture', end);
    el.addEventListener('keydown', key);
    return () => {
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', end);
      el.removeEventListener('pointercancel', end);
      el.removeEventListener('lostpointercapture', end);
      el.removeEventListener('keydown', key);
    };
  }, []);
  return (
    <div
      className="warehouse-interactive"
      ref={stageRef}
      tabIndex={0}
      role="group"
      aria-label="Warehouse model. Drag or use arrow keys to rotate."
    >
      <Canvas
        frameloop="demand"
        dpr={[1, 1.65]}
        shadows={{ type: T.PCFShadowMap, autoUpdate: false, needsUpdate: true }}
        gl={{
          alpha: true,
          antialias: true,
          powerPreference: 'low-power',
          toneMapping: T.ACESFilmicToneMapping,
          toneMappingExposure: 1.04,
        }}
        style={{ pointerEvents: 'none' }}
      >
        <OrthographicCamera makeDefault manual near={0.1} far={80} />
        <hemisphereLight args={['#fff8e9', '#9b9683', 1.7]} />
        <directionalLight
          position={[-5, 11, 7]}
          intensity={2.65}
          color="#fff3d9"
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
          shadow-camera-left={-9}
          shadow-camera-right={9}
          shadow-camera-top={9}
          shadow-camera-bottom={-9}
          shadow-bias={-0.0003}
          shadow-normalBias={0.025}
        />
        <directionalLight
          position={[8, 6, -4]}
          intensity={1.35}
          color="#edf1e8"
        />

        <Rig
          {...props}
          stageRef={stageRef}
          pins={pins}
          aimRef={aimRef}
          reduced={reduced}
          visible={visible}
        />
      </Canvas>
      {systems.map((s, i) => (
        <button
          key={s.id}
          ref={(b) => {
            pins.current[i] = b;
          }}
          className={'model-pin pin-' + s.id}
          aria-label={s.id + ' ' + s.title}
          aria-pressed={props.active === s.id}
          onClick={() => props.onSelect(s.id)}
        >
          <span>{s.id}</span>
        </button>
      ))}
    </div>
  );
}
