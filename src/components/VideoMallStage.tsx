import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Cuboid,
  Film,
  Play,
  RotateCcw,
} from 'lucide-react';
import {
  FIRST_PAUSE_TIME,
  MALL_VIDEO_SRC,
  STORES,
  VIDEO_END_BUFFER,
} from '../data/catalog';
import { useMall } from '../context/MallContext';
import { StoreId } from '../types/mall';

interface EdgePortalTriggerProps {
  storeId: StoreId;
  side: 'left' | 'right';
  isActiveSide: boolean;
  isOtherSide: boolean;
  isNear: boolean;
  isTouchDevice: boolean;
  gamingGlow?: boolean;
  onEnter: (id: StoreId) => void;
}

const EdgePortalTrigger: React.FC<EdgePortalTriggerProps> = ({
  storeId,
  side,
  isActiveSide,
  isOtherSide,
  isNear,
  isTouchDevice,
  gamingGlow = false,
  onEnter,
}) => {
  const store = STORES[storeId];
  const [isHovered, setIsHovered] = useState(false);

  const glowActive = !isTouchDevice && (isNear || isHovered);

  const targetOpacity = isTouchDevice
    ? 0.96
    : isActiveSide
    ? 1
    : isOtherSide
    ? 0.24
    : 0.45;

  const targetScale = isTouchDevice
    ? 1
    : glowActive
    ? 1.06
    : isActiveSide
    ? 1.03
    : isOtherSide
    ? 0.88
    : 0.92;

  const targetX = isTouchDevice
    ? 0
    : isActiveSide
    ? 0
    : side === 'left'
    ? -8
    : 8;

  return (
    <motion.button
      type="button"
      onClick={() => onEnter(storeId)}
      onPointerEnter={() => setIsHovered(true)}
      onPointerLeave={() => setIsHovered(false)}
      initial={{
        opacity: 0,
        x: side === 'left' ? -24 : 24,
        scale: 0.88,
      }}
      animate={{
        opacity: targetOpacity,
        x: targetX,
        scale: targetScale,
      }}
      exit={{
        opacity: 0,
        x: side === 'left' ? -24 : 24,
        scale: 0.88,
      }}
      whileHover={{ scale: 1.08, opacity: 1, x: 0 }}
      whileTap={{ scale: 0.96 }}
      transition={{ type: 'spring', stiffness: 320, damping: 26 }}
      className={`group pointer-events-auto fixed top-1/2 -translate-y-1/2 z-20 ${
        side === 'left' ? 'left-3 sm:left-5' : 'right-3 sm:right-5'
      } flex items-center gap-2.5 rounded-lg border px-3 py-2 text-left shadow-2xl cursor-pointer transition-colors overflow-visible ${
        gamingGlow
          ? glowActive
            ? 'border-[#c4b5fd] bg-[#0b0918]/95'
            : isActiveSide
            ? 'border-[#8b5cf6] bg-[#0b0918]/92'
            : 'border-[#8b5cf6]/45 bg-[#0b0918]/80 hover:border-[#60a5fa]'
          : glowActive
          ? 'border-[#f7dfb0] bg-[#0d0c09]/95'
          : isActiveSide
          ? 'border-[#e5be7a] bg-[#0d0c09]/92'
          : 'border-[#e5be7a]/35 bg-[#0d0c09]/80 hover:border-[#e5be7a]'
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
          gamingGlow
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
          gamingGlow
            ? 'shadow-[inset_0_0_14px_rgba(139,92,246,0.42)]'
            : 'shadow-[inset_0_0_14px_rgba(229,190,122,0.32)]'
        }`}
      />

      <div className="min-w-0 relative z-10">
        <div
          className={`text-[9px] font-medium tracking-[0.18em] uppercase ${
            gamingGlow ? 'text-[#a78bfa]' : 'text-[#e5be7a]'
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
          gamingGlow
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

export const VideoMallStage: React.FC = () => {
  const {
    mallState,
    setMallState,
    savedVideoTime,
    setSavedVideoTime,
    setMallCheckpointState,
    transitionTarget,
    enterStore,
    replayIntro,
    setAtriumMode,
  } = useMall();

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const panLayerRef = useRef<HTMLDivElement | null>(null);
  const targetTimeRef = useRef<number>(
    mallState === 'INTRO_PLAYING' ? 0 : Math.max(FIRST_PAUSE_TIME, savedVideoTime)
  );
  const velocityRef = useRef<number>(0);
  const touchStartYRef = useRef<number>(0);
  const restoredRef = useRef<boolean>(false);

  const targetPanNormRef = useRef<number>(0);
  const currentPanNormRef = useRef<number>(0);

  const [videoDuration, setVideoDuration] = useState<number>(10);
  const [isReady, setIsReady] = useState<boolean>(false);
  const [autoplayBlocked, setAutoplayBlocked] = useState<boolean>(false);
  const [walkProgress, setWalkProgress] = useState<number>(0);
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(false);
  const [edgeBias, setEdgeBias] = useState<'left' | 'center' | 'right'>('center');
  const [nearSide, setNearSide] = useState<'left' | 'right' | null>(null);
  const [isTouchDevice, setIsTouchDevice] = useState<boolean>(false);

  const maxWalkTime = Math.max(FIRST_PAUSE_TIME + 1, videoDuration - VIDEO_END_BUFFER);

  useEffect(() => {
    const mq = window.matchMedia('(pointer: coarse)');
    const updateTouch = () => setIsTouchDevice(mq.matches);
    updateTouch();
    mq.addEventListener('change', updateTouch);
    return () => mq.removeEventListener('change', updateTouch);
  }, []);

  const syncProgressAndState = useCallback(
    (t: number, endCap: number) => {
      const ratio = Math.max(
        0,
        Math.min(1, (t - FIRST_PAUSE_TIME) / Math.max(0.5, endCap - FIRST_PAUSE_TIME))
      );
      setWalkProgress(ratio);
      setSavedVideoTime(t);

      if (t >= endCap - 0.16) {
        setMallState('SECOND_STORES_VISIBLE');
        setMallCheckpointState('SECOND_STORES_VISIBLE');
      } else if (t <= FIRST_PAUSE_TIME + 0.12) {
        setMallState('FIRST_STORES_VISIBLE');
        setMallCheckpointState('FIRST_STORES_VISIBLE');
      } else {
        setMallState('MALL_RESUMED');
        setMallCheckpointState('MALL_RESUMED');
      }
    },
    [setMallCheckpointState, setMallState, setSavedVideoTime]
  );

  // Initialize or restore video timestamp on metadata load
  const handleLoadedMetadata = () => {
    const video = videoRef.current;
    if (!video) return;
    const dur = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 10;
    setVideoDuration(dur);
    setIsReady(true);

    const endCap = Math.max(FIRST_PAUSE_TIME + 1, dur - VIDEO_END_BUFFER);

    if (mallState === 'INTRO_PLAYING' && !restoredRef.current) {
      restoredRef.current = true;
      video.currentTime = 0;
      targetTimeRef.current = 0;
      const playAttempt = video.play();
      if (playAttempt && typeof playAttempt.catch === 'function') {
        playAttempt.catch(() => {
          setAutoplayBlocked(true);
        });
      }
    } else if (!restoredRef.current) {
      restoredRef.current = true;
      const restoreT =
        savedVideoTime > 0
          ? Math.min(Math.max(savedVideoTime, FIRST_PAUSE_TIME), endCap)
          : FIRST_PAUSE_TIME;
      video.pause();
      video.currentTime = restoreT;
      targetTimeRef.current = restoreT;
      syncProgressAndState(restoreT, endCap);
    }
  };

  // Handle explicit intro replay
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !isReady) return;
    if (mallState === 'INTRO_PLAYING' && savedVideoTime === 0 && video.currentTime > 0.35) {
      video.currentTime = 0;
      targetTimeRef.current = 0;
      setWalkProgress(0);
      setAutoplayBlocked(false);
      video.play().catch(() => setAutoplayBlocked(true));
    }
  }, [isReady, mallState, savedVideoTime]);

  // Monitor 0s -> 4s intro playback pause
  const handleTimeUpdate = () => {
    const video = videoRef.current;
    if (!video) return;
    if (mallState === 'INTRO_PLAYING' && video.currentTime >= FIRST_PAUSE_TIME) {
      video.pause();
      video.currentTime = FIRST_PAUSE_TIME;
      targetTimeRef.current = FIRST_PAUSE_TIME;
      setSavedVideoTime(FIRST_PAUSE_TIME);
      setWalkProgress(0);
      setMallState('FIRST_STORES_VISIBLE');
      setMallCheckpointState('FIRST_STORES_VISIBLE');
    }
  };

  // Cursor-X horizontal panning & button proximity listener
  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const w = window.innerWidth || 1;
      const h = window.innerHeight || 1;
      const normX = Math.max(-1, Math.min(1, (e.clientX / w) * 2 - 1));
      // Moving cursor left (normX < 0) shifts video right (+pan) to reveal the left wing
      targetPanNormRef.current = -normX;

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
    };

    const onPointerLeave = () => {
      targetPanNormRef.current = 0;
      setEdgeBias('center');
      setNearSide(null);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('mouseleave', onPointerLeave);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('mouseleave', onPointerLeave);
    };
  }, []);

  // Velocity-damped smooth scroll-to-video + 60fps cursor pan RAF loop
  useEffect(() => {
    let rafId = 0;
    let prevTs = performance.now();

    const step = () => {
      const now = performance.now();
      const dt = Math.min((now - prevTs) / 1000, 0.05);
      prevTs = now;

      // Damped horizontal cursor pan
      const panAlpha = 1 - Math.exp(-5.8 * dt);
      currentPanNormRef.current +=
        (targetPanNormRef.current - currentPanNormRef.current) * panAlpha;

      const panLayer = panLayerRef.current;
      if (panLayer) {
        const maxPanPx = Math.min(82, (window.innerWidth || 1280) * 0.052);
        const panPx = currentPanNormRef.current * maxPanPx;
        panLayer.style.transform = `translate3d(${panPx.toFixed(2)}px, 0, 0) scale(1.11)`;
      }

      const video = videoRef.current;
      if (video && isReady && mallState !== 'INTRO_PLAYING') {
        if (Math.abs(velocityRef.current) > 0.002) {
          const nextTarget = Math.min(
            Math.max(targetTimeRef.current + velocityRef.current * dt, FIRST_PAUSE_TIME),
            maxWalkTime
          );
          targetTimeRef.current = nextTarget;
          velocityRef.current *= Math.exp(-7.5 * dt);
          syncProgressAndState(nextTarget, maxWalkTime);
        }

        const diff = targetTimeRef.current - video.currentTime;
        if (Math.abs(diff) > 0.018 && !video.seeking) {
          const alpha = 1 - Math.exp(-14 * dt);
          video.currentTime = video.currentTime + diff * alpha;
        }
      }

      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [isReady, mallState, maxWalkTime, syncProgressAndState]);

  // Wheel, Touch, and Keyboard Scrub Controls
  useEffect(() => {
    const nudgeVideo = (deltaSec: number) => {
      const video = videoRef.current;
      if (!video) return;

      if (mallState === 'INTRO_PLAYING') {
        video.pause();
        video.currentTime = FIRST_PAUSE_TIME;
        targetTimeRef.current = FIRST_PAUSE_TIME;
        setMallState('FIRST_STORES_VISIBLE');
      }

      velocityRef.current = Math.max(-6, Math.min(6, velocityRef.current + deltaSec * 6.2));
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      nudgeVideo(e.deltaY * 0.0022);
    };

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 1) {
        touchStartYRef.current = e.touches[0].clientY;
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 1) {
        const dy = touchStartYRef.current - e.touches[0].clientY;
        touchStartYRef.current = e.touches[0].clientY;
        if (Math.abs(dy) > 1) {
          e.preventDefault();
          nudgeVideo(dy * 0.0085);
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
        nudgeVideo(0.55);
      } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
        e.preventDefault();
        nudgeVideo(-0.55);
      } else if (e.key.toLowerCase() === 'h') {
        setDockCollapsed((v) => !v);
      }
    };

    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: false });
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mallState, setMallState]);

  const jumpToCheckpoint = (targetSeconds: number) => {
    const video = videoRef.current;
    if (!video) return;
    video.pause();
    const clamped = Math.min(Math.max(targetSeconds, FIRST_PAUSE_TIME), maxWalkTime);
    velocityRef.current = 0;
    targetTimeRef.current = clamped;
    video.currentTime = clamped;
    syncProgressAndState(clamped, maxWalkTime);
  };

  const handlePortalEnter = (storeId: StoreId) => {
    const currentT = videoRef.current?.currentTime ?? targetTimeRef.current;
    enterStore(storeId, currentT);
  };

  const isFirstStores = mallState === 'FIRST_STORES_VISIBLE';
  const isSecondStores = mallState === 'SECOND_STORES_VISIBLE';

  const isTransitionLeft =
    transitionTarget === 'thread-theory' || transitionTarget === 'form-fable';
  const isTransitionRight =
    transitionTarget === 'sole-district' || transitionTarget === 'level-up';
  const isTransitionGaming = transitionTarget === 'level-up';

  return (
    <div className="relative w-screen h-[100dvh] overflow-hidden bg-[#0b0b0e] select-none">
      {/* Cursor-Panned & Store-Zoom Wrapper around Original Mall Video */}
      <div
        ref={panLayerRef}
        className="absolute inset-0 w-full h-full will-change-transform"
        style={{ transform: 'translate3d(0px, 0, 0) scale(1.11)' }}
      >
        <video
          ref={videoRef}
          src={MALL_VIDEO_SRC}
          muted
          playsInline
          preload="auto"
          onLoadedMetadata={handleLoadedMetadata}
          onTimeUpdate={handleTimeUpdate}
          className={`w-full h-full object-cover transition-transform duration-500 ease-out ${
            isTransitionLeft
              ? 'origin-left scale-[1.22]'
              : isTransitionRight
              ? 'origin-right scale-[1.22]'
              : 'origin-center scale-100'
          }`}
        />
      </div>

      {/* Measured Golden-Charcoal Scrims for Legibility */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/50 via-transparent to-black/65" />

      {/* Initial Loading Indicator */}
      {!isReady && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-[#0b0b0e] text-[#f5f2eb]">
          <div className="text-xs font-medium tracking-[0.22em] uppercase text-[#e5be7a]">
            Loading MALLVERSE Walkthrough
          </div>
          <div className="mt-3 w-40 h-0.5 rounded-full bg-white/15 overflow-hidden">
            <div className="h-full w-2/3 bg-[#e5be7a]" />
          </div>
        </div>
      )}

      {/* Browser Autoplay Fallback Button */}
      {autoplayBlocked && mallState === 'INTRO_PLAYING' && (
        <div className="absolute inset-x-0 bottom-28 z-20 flex justify-center px-4">
          <button
            type="button"
            onClick={() => {
              setAutoplayBlocked(false);
              videoRef.current?.play().catch(() => {
                jumpToCheckpoint(FIRST_PAUSE_TIME);
              });
            }}
            className="inline-flex items-center gap-2.5 rounded-lg bg-[#e5be7a] hover:bg-[#f0cf91] text-[#0b0b0e] px-5 py-2.5 text-xs font-semibold tracking-[0.14em] uppercase shadow-2xl cursor-pointer"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            Enter MALLVERSE Walkthrough
          </button>
        </div>
      )}

      {/* Top-Left Minimal Location Caption */}
      <div className="pointer-events-none absolute top-18 left-4 sm:left-8 z-10 max-w-md">
        <div className="text-[11px] font-medium tracking-[0.2em] uppercase text-[#e5be7a]">
          {mallState === 'INTRO_PLAYING'
            ? 'MALLVERSE · Grand Entrance'
            : isSecondStores
            ? 'Level 02 · Mezzanine Overlook'
            : mallState === 'MALL_RESUMED'
            ? 'Central Atrium · Ascending Escalators'
            : 'Level 01 · Promenade'}
        </div>
        <h1 className="mt-1 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#f5f2eb] [text-wrap:balance]">
          {isSecondStores
            ? 'Interiors & Gaming Mezzanine'
            : isFirstStores
            ? 'Fashion & Footwear Promenade'
            : 'Shop Beyond Reality'}
        </h1>
        {(isFirstStores || isSecondStores) && !isTouchDevice && (
          <p className="mt-1 text-xs text-zinc-300/90">
            Glide cursor left or right to pan wings and reveal store entrances
          </p>
        )}
      </div>

      {/* SMALL FAR-EDGE STORE PORTAL TRIGGERS — LEVEL 01 (~4s) */}
      <AnimatePresence>
        {isFirstStores && !transitionTarget && (
          <>
            <EdgePortalTrigger
              key="portal-thread-theory"
              storeId="thread-theory"
              side="left"
              isActiveSide={edgeBias === 'left'}
              isOtherSide={edgeBias === 'right'}
              isNear={nearSide === 'left'}
              isTouchDevice={isTouchDevice}
              onEnter={handlePortalEnter}
            />
            <EdgePortalTrigger
              key="portal-sole-district"
              storeId="sole-district"
              side="right"
              isActiveSide={edgeBias === 'right'}
              isOtherSide={edgeBias === 'left'}
              isNear={nearSide === 'right'}
              isTouchDevice={isTouchDevice}
              onEnter={handlePortalEnter}
            />
          </>
        )}
      </AnimatePresence>

      {/* SMALL FAR-EDGE STORE PORTAL TRIGGERS — LEVEL 02 (Video Ending) */}
      <AnimatePresence>
        {isSecondStores && !transitionTarget && (
          <>
            <EdgePortalTrigger
              key="portal-form-fable"
              storeId="form-fable"
              side="left"
              isActiveSide={edgeBias === 'left'}
              isOtherSide={edgeBias === 'right'}
              isNear={nearSide === 'left'}
              isTouchDevice={isTouchDevice}
              onEnter={handlePortalEnter}
            />
            <EdgePortalTrigger
              key="portal-level-up"
              storeId="level-up"
              side="right"
              isActiveSide={edgeBias === 'right'}
              isOtherSide={edgeBias === 'left'}
              isNear={nearSide === 'right'}
              isTouchDevice={isTouchDevice}
              gamingGlow
              onEnter={handlePortalEnter}
            />
          </>
        )}
      </AnimatePresence>

      {/* Collapsible Bottom Control Dock */}
      <div className="pointer-events-none fixed bottom-4 left-1/2 -translate-x-1/2 z-20 w-full max-w-[min(940px,94vw)] flex flex-col items-center">
        <button
          type="button"
          onClick={() => setDockCollapsed((v) => !v)}
          className="pointer-events-auto mb-1.5 inline-flex items-center gap-1.5 rounded-t-lg border border-b-0 border-[#e5be7a]/35 bg-[#0d0c0a]/95 px-3.5 py-1 text-[10px] font-semibold tracking-[0.14em] uppercase text-[#e5be7a] hover:text-[#f5f2eb] transition-colors cursor-pointer"
        >
          {dockCollapsed ? (
            <>
              <ChevronUp className="w-3.5 h-3.5" />
              Show Mall Controls
            </>
          ) : (
            <>
              <ChevronDown className="w-3.5 h-3.5" />
              Hide Controls
            </>
          )}
        </button>

        {!dockCollapsed && (
          <div className="pointer-events-auto w-full rounded-xl border border-[#e5be7a]/30 bg-[#0d0c0a]/94 p-3 sm:p-3.5 shadow-2xl space-y-2.5">
            {/* Walk Progress Bar */}
            <div className="flex items-center gap-3">
              <span className="text-[11px] font-mono-tabular text-[#e5be7a] whitespace-nowrap">
                {Math.round(walkProgress * 100)}%
              </span>
              <div className="flex-1 h-1.5 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full bg-[#e5be7a] transition-[width] duration-75"
                  style={{ width: `${Math.round(walkProgress * 100)}%` }}
                />
              </div>
              <span className="hidden sm:inline text-[11px] text-zinc-400 whitespace-nowrap">
                Scroll to ascend escalators
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2.5">
              {/* Video vs 3D Golden Dome Mode Switcher */}
              <div className="flex items-center gap-1 p-1 rounded-lg bg-[#171512] border border-white/10">
                <button
                  type="button"
                  onClick={() => setAtriumMode('video')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold bg-[#e5be7a] text-[#0b0b0e] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Film className="w-3.5 h-3.5" />
                  Walkthrough Video
                </button>
                <button
                  type="button"
                  onClick={() => setAtriumMode('3d')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium text-zinc-300 hover:text-[#f5f2eb] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Cuboid className="w-3.5 h-3.5 text-[#e5be7a]" />
                  3D Golden Atrium
                </button>
              </div>

              {/* Floor Checkpoints & Replay */}
              <div className="flex items-center gap-1.5 overflow-x-auto">
                <button
                  type="button"
                  onClick={() => jumpToCheckpoint(FIRST_PAUSE_TIME)}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isFirstStores
                      ? 'border-[#e5be7a] bg-[#e5be7a]/15 text-[#f5f2eb]'
                      : 'border-white/10 bg-[#171512] text-zinc-300 hover:border-[#e5be7a]/50'
                  }`}
                >
                  Level 01 · Fashion & Footwear
                </button>
                <button
                  type="button"
                  onClick={() => jumpToCheckpoint(maxWalkTime)}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isSecondStores
                      ? 'border-[#e5be7a] bg-[#e5be7a]/15 text-[#f5f2eb]'
                      : 'border-white/10 bg-[#171512] text-zinc-300 hover:border-[#e5be7a]/50'
                  }`}
                >
                  Level 02 · Interiors & Gaming
                </button>
                <button
                  type="button"
                  onClick={replayIntro}
                  title="Replay Entrance"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-white/10 bg-[#171512] hover:border-[#e5be7a]/50 text-xs text-zinc-300 hover:text-[#f5f2eb] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-[#e5be7a]" />
                  Replay
                </button>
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
            {/* Expanding Architectural Portal Gate from the clicked wing */}
            <motion.div
              initial={{
                scale: 0.22,
                x: isTransitionLeft ? '-38vw' : '38vw',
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
                  ? 'border-[#8b5cf6] bg-[#070611]/95 shadow-[inset_0_0_90px_rgba(139,92,246,0.28)]'
                  : 'border-[#e5be7a] bg-[#0b0b0e]/95 shadow-[inset_0_0_90px_rgba(229,190,122,0.22)]'
              }`}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.92 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.08, duration: 0.3 }}
                className="text-center px-6"
              >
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
                <div className="mt-2 text-xs text-zinc-400 tracking-wide">
                  {STORES[transitionTarget].tagline}
                </div>
              </motion.div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
