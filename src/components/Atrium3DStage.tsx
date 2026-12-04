import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Cuboid,
  Film,
} from 'lucide-react';
import { STORES } from '../data/catalog';
import { useMall } from '../context/MallContext';
import { StoreId } from '../types/mall';
import { buildAtriumWorld, PavilionTarget } from '../three/AtriumBuilder';
import {
  applyStudioEnvironment,
  createConfiguredRenderer,
  detectSoftwareGl,
  disposeSceneResources,
  scheduleAfterDraw,
} from '../three/sceneUtils';

const _camPos = new THREE.Vector3();
const _lookPos = new THREE.Vector3();
const _mouseVec = new THREE.Vector2();

const CAMERA_SPLINE = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0, 2.5, 11.5),
  new THREE.Vector3(0, 2.35, 1.2),
  new THREE.Vector3(0, 3.85, -7.8),
  new THREE.Vector3(0, 6.2, -13.2),
]);

const LOOK_SPLINE = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0, 2.9, -6.0),
  new THREE.Vector3(0, 2.5, -8.5),
  new THREE.Vector3(0, 4.6, -15.5),
  new THREE.Vector3(0, 6.1, -22.0),
]);

const FLOOR_PRESETS = [
  { id: 'entrance', label: 'Grand Entrance', progress: 0.0 },
  { id: 'level1', label: 'Level 01 · Fashion & Footwear', progress: 0.38 },
  { id: 'level2', label: 'Level 02 · Interiors & Gaming', progress: 1.0 },
] as const;

export const Atrium3DStage: React.FC = () => {
  const {
    savedAtriumProgress,
    setSavedAtriumProgress,
    transitionTarget,
    enterStore,
    setAtriumMode,
  } = useMall();

  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const targetProgressRef = useRef<number>(
    savedAtriumProgress >= 0 && savedAtriumProgress <= 1
      ? savedAtriumProgress
      : 0.34
  );
  const currentProgressRef = useRef<number>(targetProgressRef.current);
  const lookOffsetRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const targetLookOffsetRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const flyTargetRef = useRef<PavilionTarget | null>(null);
  const hoveredStoreRef = useRef<StoreId | null>(null);

  const [hoveredStore, setHoveredStore] = useState<StoreId | null>(null);
  const [edgeBias, setEdgeBias] = useState<'left' | 'center' | 'right'>('center');
  const [nearSide, setNearSide] = useState<'left' | 'right' | null>(null);
  const [hoveredEdgeButton, setHoveredEdgeButton] = useState<StoreId | null>(null);
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [floorZone, setFloorZone] = useState<'entrance' | 'level1' | 'level2'>(
    targetProgressRef.current >= 0.72
      ? 'level2'
      : targetProgressRef.current >= 0.22
      ? 'level1'
      : 'entrance'
  );
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [contextLost, setContextLost] = useState(false);

  const enterStoreRef = useRef(enterStore);
  enterStoreRef.current = enterStore;

  const setSavedProgressRef = useRef(setSavedAtriumProgress);
  setSavedProgressRef.current = setSavedAtriumProgress;

  useEffect(() => {
    const mq = window.matchMedia('(pointer: coarse)');
    const syncTouch = () => setIsTouchDevice(mq.matches);
    syncTouch();
    mq.addEventListener('change', syncTouch);
    return () => mq.removeEventListener('change', syncTouch);
  }, []);

  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const isSoftwareGl = detectSoftwareGl();
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x14100b);
    scene.fog = new THREE.FogExp2(0x14100b, 0.019);

    const camera = new THREE.PerspectiveCamera(
      54,
      (mount.clientWidth || window.innerWidth) /
        (mount.clientHeight || window.innerHeight),
      0.1,
      120
    );

    const renderer = createConfiguredRenderer(mount, isSoftwareGl);
    const envTex = applyStudioEnvironment(renderer, scene);

    // Warm Golden Mall Dome Illumination
    const hemiLight = new THREE.HemisphereLight(0xffe7b8, 0x1b150e, 0.95);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffdfa0, 2.05);
    keyLight.position.set(8, 16, 10);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 45;
    keyLight.shadow.camera.left = -18;
    keyLight.shadow.camera.right = 18;
    keyLight.shadow.camera.top = 18;
    keyLight.shadow.camera.bottom = -18;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xe8bc72, 1.0);
    rimLight.position.set(-10, 12, -24);
    scene.add(rimLight);

    const domeGlow = new THREE.PointLight(0xffd78c, 34, 42, 1.45);
    domeGlow.position.set(0, 9.5, -13);
    scene.add(domeGlow);

    const { pavilions, hitMeshes, heroCrest, updateEscalators } =
      buildAtriumWorld(scene, renderer, isSoftwareGl);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);

    let lastRaycast = 0;
    let isDragging = false;
    let dragMoved = false;
    let dragStartX = 0;
    let dragStartY = 0;
    let touchStartY = 0;

    const updateMouseNDC = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      _mouseVec.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      _mouseVec.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      dragMoved = false;
      dragStartX = e.clientX;
      dragStartY = e.clientY;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (isDragging) {
        const dx = e.clientX - dragStartX;
        const dy = e.clientY - dragStartY;
        if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
          dragMoved = true;
        }
        targetLookOffsetRef.current.x = THREE.MathUtils.clamp(
          targetLookOffsetRef.current.x - dx * 0.012,
          -5.5,
          5.5
        );
        targetLookOffsetRef.current.y = THREE.MathUtils.clamp(
          targetLookOffsetRef.current.y + dy * 0.008,
          -2.2,
          2.8
        );
        dragStartX = e.clientX;
        dragStartY = e.clientY;
        return;
      }

      const w = window.innerWidth || 1;
      const h = window.innerHeight || 1;
      const normX = (e.clientX / w) * 2 - 1;
      const normY = (e.clientY / h) * 2 - 1;
      targetLookOffsetRef.current.x = normX * 2.5;
      targetLookOffsetRef.current.y = -normY * 0.75;

      const nextBias: 'left' | 'center' | 'right' =
        normX < -0.14 ? 'left' : normX > 0.14 ? 'right' : 'center';
      setEdgeBias((prev) => (prev === nextBias ? prev : nextBias));

      const distLeft = Math.hypot(e.clientX - 96, e.clientY - h * 0.5);
      const distRight = Math.hypot(e.clientX - (w - 96), e.clientY - h * 0.5);
      const radius = Math.min(310, w * 0.28);
      const nextNear: 'left' | 'right' | null =
        distLeft <= radius || normX <= -0.62
          ? 'left'
          : distRight <= radius || normX >= 0.62
          ? 'right'
          : null;
      setNearSide((prev) => (prev === nextNear ? prev : nextNear));

      const now = performance.now();
      if (now - lastRaycast < 45) return;
      lastRaycast = now;

      updateMouseNDC(e.clientX, e.clientY);
      raycaster.setFromCamera(_mouseVec, camera);
      const hits = raycaster.intersectObjects(hitMeshes, false);

      const nextHover =
        hits.length > 0 ? (hits[0].object.userData.storeId as StoreId) : null;
      if (nextHover !== hoveredStoreRef.current) {
        hoveredStoreRef.current = nextHover;
        setHoveredStore(nextHover);
        renderer.domElement.style.cursor = nextHover ? 'pointer' : 'grab';
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      const wasClick = !dragMoved;
      isDragging = false;
      if (!wasClick) return;

      updateMouseNDC(e.clientX, e.clientY);
      raycaster.setFromCamera(_mouseVec, camera);
      const hits = raycaster.intersectObjects(hitMeshes, false);
      if (hits.length > 0) {
        const sid = hits[0].object.userData.storeId as StoreId;
        const target = pavilions.find((p) => p.storeId === sid);
        if (target) {
          flyTargetRef.current = target;
          enterStoreRef.current(sid, currentProgressRef.current);
        }
      }
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      targetProgressRef.current = THREE.MathUtils.clamp(
        targetProgressRef.current + e.deltaY * 0.00055,
        0,
        1
      );
    };

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 1) {
        touchStartY = e.touches[0].clientY;
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 1) {
        const dy = touchStartY - e.touches[0].clientY;
        touchStartY = e.touches[0].clientY;
        if (Math.abs(dy) > 1) {
          e.preventDefault();
          targetProgressRef.current = THREE.MathUtils.clamp(
            targetProgressRef.current + dy * 0.0022,
            0,
            1
          );
        }
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (e.key === 'ArrowDown' || e.key === 'PageDown') {
        e.preventDefault();
        targetProgressRef.current = THREE.MathUtils.clamp(
          targetProgressRef.current + 0.14,
          0,
          1
        );
      } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
        e.preventDefault();
        targetProgressRef.current = THREE.MathUtils.clamp(
          targetProgressRef.current - 0.14,
          0,
          1
        );
      } else if (e.key.toLowerCase() === 'h') {
        setDockCollapsed((prev) => !prev);
      }
    };

    const onResize = () => {
      const w = mount.clientWidth || window.innerWidth;
      const h = mount.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };

    const onContextRestored = () => {
      setContextLost(false);
    };

    const dom = renderer.domElement;
    dom.style.cursor = 'grab';
    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('wheel', onWheel, { passive: false });
    dom.addEventListener('touchstart', onTouchStart, { passive: true });
    dom.addEventListener('touchmove', onTouchMove, { passive: false });
    dom.addEventListener('webglcontextlost', onContextLost);
    dom.addEventListener('webglcontextrestored', onContextRestored);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', onResize);

    let frameId = 0;
    const timerRef = { current: 0 };
    const startTime = performance.now();
    let prevTime = startTime;
    let lastFloorZone: 'entrance' | 'level1' | 'level2' = 'level1';

    const tick = () => {
      const now = performance.now();
      const dt = Math.min((now - prevTime) / 1000, 0.05);
      const elapsed = (now - startTime) / 1000;
      prevTime = now;

      updateEscalators(elapsed);
      heroCrest.rotation.y += dt * 0.28;

      for (const p of pavilions) {
        const isHovered = hoveredStoreRef.current === p.storeId;
        const targetGlow = isHovered ? 0.95 : 0.28;
        p.frameMaterial.emissiveIntensity = THREE.MathUtils.damp(
          p.frameMaterial.emissiveIntensity,
          targetGlow,
          8,
          dt
        );
      }

      if (flyTargetRef.current) {
        camera.position.x = THREE.MathUtils.damp(
          camera.position.x,
          flyTargetRef.current.flyToPosition.x,
          6.5,
          dt
        );
        camera.position.y = THREE.MathUtils.damp(
          camera.position.y,
          flyTargetRef.current.flyToPosition.y,
          6.5,
          dt
        );
        camera.position.z = THREE.MathUtils.damp(
          camera.position.z,
          flyTargetRef.current.flyToPosition.z,
          6.5,
          dt
        );
        camera.lookAt(flyTargetRef.current.flyToLookAt);
      } else {
        currentProgressRef.current = THREE.MathUtils.damp(
          currentProgressRef.current,
          targetProgressRef.current,
          6.2,
          dt
        );

        lookOffsetRef.current.x = THREE.MathUtils.damp(
          lookOffsetRef.current.x,
          targetLookOffsetRef.current.x,
          6.0,
          dt
        );
        lookOffsetRef.current.y = THREE.MathUtils.damp(
          lookOffsetRef.current.y,
          targetLookOffsetRef.current.y,
          6.0,
          dt
        );

        CAMERA_SPLINE.getPointAt(currentProgressRef.current, _camPos);
        LOOK_SPLINE.getPointAt(currentProgressRef.current, _lookPos);

        camera.position.copy(_camPos);
        _lookPos.x += lookOffsetRef.current.x;
        _lookPos.y += lookOffsetRef.current.y;
        camera.lookAt(_lookPos);

        setSavedProgressRef.current(currentProgressRef.current);

        const nextZone =
          currentProgressRef.current >= 0.72
            ? 'level2'
            : currentProgressRef.current >= 0.22
            ? 'level1'
            : 'entrance';
        if (nextZone !== lastFloorZone) {
          lastFloorZone = nextZone;
          setFloorZone(nextZone);
        }
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        scheduleAfterDraw(renderer, tick, timerRef);
      } else {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    if (isSoftwareGl) {
      scheduleAfterDraw(renderer, tick, timerRef);
    } else {
      frameId = window.requestAnimationFrame(tick);
    }

    return () => {
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(timerRef.current);
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('wheel', onWheel);
      dom.removeEventListener('touchstart', onTouchStart);
      dom.removeEventListener('touchmove', onTouchMove);
      dom.removeEventListener('webglcontextlost', onContextLost);
      dom.removeEventListener('webglcontextrestored', onContextRestored);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onResize);

      envTex.dispose();
      disposeSceneResources(scene);
      renderer.dispose();
      if (dom.parentNode === mount) {
        mount.removeChild(dom);
      }
    };
  }, []);

  const leftStoreId: StoreId =
    floorZone === 'level2' ? 'form-fable' : 'thread-theory';
  const rightStoreId: StoreId =
    floorZone === 'level2' ? 'level-up' : 'sole-district';

  const isTransitionLeft =
    transitionTarget === 'thread-theory' || transitionTarget === 'form-fable';
  const isTransitionGaming = transitionTarget === 'level-up';

  const renderEdgeButton = (storeId: StoreId, side: 'left' | 'right') => {
    const store = STORES[storeId];
    const isActiveSide =
      isTouchDevice || edgeBias === side || hoveredStore === storeId;
    const isOtherSide = !isTouchDevice && edgeBias !== 'center' && edgeBias !== side;
    const isGaming = storeId === 'level-up';
    const glowActive =
      !isTouchDevice &&
      (nearSide === side ||
        hoveredEdgeButton === storeId ||
        hoveredStore === storeId);

    return (
      <motion.button
        key={storeId}
        type="button"
        onClick={() => enterStore(storeId, currentProgressRef.current)}
        onPointerEnter={() => setHoveredEdgeButton(storeId)}
        onPointerLeave={() =>
          setHoveredEdgeButton((prev) => (prev === storeId ? null : prev))
        }
        initial={{ opacity: 0, x: side === 'left' ? -24 : 24, scale: 0.88 }}
        animate={{
          opacity: isActiveSide ? 1 : isOtherSide ? 0.24 : 0.48,
          scale: glowActive ? 1.06 : isActiveSide ? 1.03 : isOtherSide ? 0.88 : 0.92,
          x: isActiveSide ? 0 : side === 'left' ? -8 : 8,
        }}
        whileHover={{ scale: 1.08, opacity: 1, x: 0 }}
        whileTap={{ scale: 0.96 }}
        transition={{ type: 'spring', stiffness: 320, damping: 26 }}
        className={`group pointer-events-auto fixed top-1/2 -translate-y-1/2 z-20 ${
          side === 'left' ? 'left-3 sm:left-5' : 'right-3 sm:right-5'
        } flex items-center gap-2.5 rounded-lg border px-3 py-2 text-left shadow-2xl cursor-pointer transition-colors overflow-visible ${
          isGaming
            ? glowActive
              ? 'border-[#c4b5fd] bg-[#0b0918]/96'
              : isActiveSide
              ? 'border-[#8b5cf6] bg-[#0b0918]/94'
              : 'border-[#8b5cf6]/45 bg-[#0b0918]/86'
            : glowActive
            ? 'border-[#f7dfb0] bg-[#120f0b]/96'
            : isActiveSide
            ? 'border-[#e5be7a] bg-[#120f0b]/94'
            : 'border-[#e5be7a]/35 bg-[#120f0b]/86'
        }`}
      >
        {/* Backlit Outer Perimeter Pulse Halo */}
        <motion.span
          aria-hidden="true"
          initial={false}
          animate={
            glowActive
              ? {
                  opacity: [0.5, 1, 0.5],
                  scale: [1, 1.045, 1],
                }
              : {
                  opacity: 0,
                  scale: 0.96,
                }
          }
          transition={
            glowActive
              ? {
                  duration: 2.0,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }
              : { duration: 0.25 }
          }
          className={`pointer-events-none absolute -inset-[3px] -z-10 rounded-[11px] border ${
            isGaming
              ? 'border-[#a78bfa]/90 shadow-[0_0_20px_rgba(139,92,246,0.72),0_0_38px_rgba(59,130,246,0.42)]'
              : 'border-[#f3d499]/90 shadow-[0_0_18px_rgba(229,190,122,0.62),0_0_34px_rgba(229,190,122,0.3)]'
          }`}
        />

        {/* Inner Backlit Rim Spill */}
        <motion.span
          aria-hidden="true"
          initial={false}
          animate={{ opacity: glowActive ? 1 : 0 }}
          transition={{ duration: 0.25 }}
          className={`pointer-events-none absolute inset-0 rounded-lg ${
            isGaming
              ? 'shadow-[inset_0_0_14px_rgba(139,92,246,0.42)]'
              : 'shadow-[inset_0_0_14px_rgba(229,190,122,0.32)]'
          }`}
        />

        <div className="min-w-0 relative z-10">
          <div
            className={`text-[9px] font-medium tracking-[0.18em] uppercase ${
              isGaming ? 'text-[#a78bfa]' : 'text-[#e5be7a]'
            }`}
          >
            {side === 'left' ? 'West Wing' : 'East Wing'}
          </div>
          <div className="font-display text-xs sm:text-[13px] font-semibold tracking-wider text-[#f5f2eb] whitespace-nowrap">
            {store.name}
          </div>
        </div>

        <span
          className={`relative z-10 inline-flex items-center gap-1 rounded px-2 py-1 text-[10px] font-semibold tracking-[0.12em] uppercase whitespace-nowrap shrink-0 transition-colors ${
            isGaming
              ? 'bg-gradient-to-r from-[#7c3aed] to-[#2563eb] text-white'
              : 'bg-[#e5be7a] text-[#0b0b0e] group-hover:bg-[#f5f2eb]'
          }`}
        >
          Enter
          <ArrowRight className="w-3 h-3 transition-transform duration-200 group-hover:translate-x-0.5" />
        </span>
      </motion.button>
    );
  };

  return (
    <div className="relative w-screen h-[100dvh] overflow-hidden bg-[#14100b] select-none">
      <div ref={canvasMountRef} className="absolute inset-0 w-full h-full" />

      {contextLost && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-[#0b0b0e] text-[#f5f2eb] px-6 text-center">
          <p className="font-display text-2xl font-semibold">
            MALLVERSE 3D Atrium Paused
          </p>
          <p className="mt-2 text-sm text-zinc-400">
            Switch to Walkthrough Video below or enter any store from the header menu.
          </p>
        </div>
      )}

      {/* Minimal Top-Left Atrium Caption (no backdrop-filter over WebGL) */}
      <div className="pointer-events-none absolute top-18 left-4 sm:left-8 z-10 max-w-sm">
        <div className="text-[11px] font-medium tracking-[0.2em] uppercase text-[#e5be7a]">
          MALLVERSE · 3D Golden Dome Atrium
        </div>
        <h1 className="mt-1 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#f5f2eb] [text-wrap:balance]">
          Shop Beyond Reality
        </h1>
        <p className="mt-1 text-xs text-zinc-300">
          Glide cursor left or right to pan wings · Scroll to ride the escalators
        </p>
      </div>

      {/* Compact Far-Edge Store Triggers matching Video Walkthrough */}
      {!transitionTarget && (
        <>
          {renderEdgeButton(leftStoreId, 'left')}
          {renderEdgeButton(rightStoreId, 'right')}
        </>
      )}

      {/* Collapsible Bottom Control Dock */}
      <div className="pointer-events-none fixed bottom-4 left-1/2 -translate-x-1/2 z-20 w-full max-w-[min(860px,94vw)] flex flex-col items-center">
        <button
          type="button"
          onClick={() => setDockCollapsed((v) => !v)}
          className="pointer-events-auto mb-1.5 inline-flex items-center gap-1.5 rounded-t-lg border border-b-0 border-[#e5be7a]/35 bg-[#120f0b]/95 px-3.5 py-1 text-[10px] font-semibold tracking-wider uppercase text-[#e5be7a] hover:text-[#f5f2eb] transition-colors cursor-pointer"
        >
          {dockCollapsed ? (
            <>
              <ChevronUp className="w-3.5 h-3.5" />
              Show Atrium Controls
            </>
          ) : (
            <>
              <ChevronDown className="w-3.5 h-3.5" />
              Hide Controls
            </>
          )}
        </button>

        {!dockCollapsed && (
          <div className="pointer-events-auto w-full rounded-xl border border-[#e5be7a]/30 bg-[#120f0b]/94 p-3 shadow-2xl">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-1 p-1 rounded-lg bg-[#1c1712] border border-white/10">
                <button
                  type="button"
                  onClick={() => setAtriumMode('video')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium text-zinc-300 hover:text-[#f5f2eb] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Film className="w-3.5 h-3.5 text-[#e5be7a]" />
                  Walkthrough Video
                </button>
                <button
                  type="button"
                  onClick={() => setAtriumMode('3d')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold bg-[#e5be7a] text-[#0b0b0e] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Cuboid className="w-3.5 h-3.5" />
                  3D Golden Atrium
                </button>
              </div>

              <div className="flex items-center gap-1 p-1 rounded-lg bg-[#1c1712] border border-white/10 overflow-x-auto">
                {FLOOR_PRESETS.map((preset) => {
                  const isActive = floorZone === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        targetProgressRef.current = preset.progress;
                        setFloorZone(preset.id);
                      }}
                      className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        isActive
                          ? 'bg-[#e5be7a] text-[#0b0b0e] font-semibold'
                          : 'text-zinc-400 hover:text-[#f5f2eb]'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Directional Store Portal Entry Animation Overlay */}
      <AnimatePresence>
        {transitionTarget && (
          <motion.div
            key={transitionTarget}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="pointer-events-none fixed inset-0 z-40 flex items-center justify-center overflow-hidden bg-[#0b0b0e]/75"
          >
            <motion.div
              initial={{
                scale: 0.24,
                x: isTransitionLeft ? '-36vw' : '36vw',
                opacity: 0.5,
                borderRadius: '24px',
              }}
              animate={{
                scale: 1.05,
                x: 0,
                opacity: 1,
                borderRadius: '0px',
              }}
              transition={{ duration: 0.48, ease: [0.16, 1, 0.3, 1] }}
              className={`absolute inset-0 flex items-center justify-center border-2 ${
                isTransitionGaming
                  ? 'border-[#8b5cf6] bg-[#070611]/95'
                  : 'border-[#e5be7a] bg-[#0b0b0e]/95'
              }`}
            >
              <div className="text-center px-6">
                <div
                  className={`text-xs font-medium tracking-[0.26em] uppercase ${
                    isTransitionGaming ? 'text-[#a78bfa]' : 'text-[#e5be7a]'
                  }`}
                >
                  Entering Flagship
                </div>
                <div className="mt-2.5 font-display text-3xl sm:text-5xl font-semibold text-[#f5f2eb] tracking-tight">
                  {STORES[transitionTarget].name}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
