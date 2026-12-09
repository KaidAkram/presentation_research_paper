import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';

export interface TimelineClockState {
  slideTime: number;
  proofTime: number;
  totalTime: number;
  isPlaying: boolean;
  proofOpen: boolean;
  replayGen: number;
  slideId: number;
}

interface TimelineContextValue {
  clockRef: React.MutableRefObject<TimelineClockState>;
  tickFrame: (rawDelta: number) => number;
}

const DEFAULT_CLOCK: TimelineClockState = {
  slideTime: 0,
  proofTime: 0,
  totalTime: 0,
  isPlaying: true,
  proofOpen: false,
  replayGen: 0,
  slideId: 1,
};

const TimelineContext = createContext<TimelineContextValue | null>(null);

export const PresentationTimelineProvider: React.FC<{
  slideId: number;
  isPlaying: boolean;
  proofOpen: boolean;
  replayGen: number;
  onUiBeatTick?: (slideTime: number, totalTime: number) => void;
  children: React.ReactNode;
}> = ({ slideId, isPlaying, proofOpen, replayGen, onUiBeatTick, children }) => {
  const clockRef = useRef<TimelineClockState>({ ...DEFAULT_CLOCK });
  const lastUiSyncRef = useRef<number>(0);

  // Reset slide-local time cleanly whenever slideId or replayGen changes
  useEffect(() => {
    clockRef.current.slideId = slideId;
    clockRef.current.slideTime = 0;
    clockRef.current.proofTime = 0;
    clockRef.current.replayGen = replayGen;
    lastUiSyncRef.current = 0;
    onUiBeatTick?.(0, clockRef.current.totalTime);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slideId, replayGen]);

  // Reset proof-local timeline when opening proof
  useEffect(() => {
    clockRef.current.proofOpen = proofOpen;
    if (proofOpen) {
      clockRef.current.proofTime = 0;
    }
  }, [proofOpen]);

  useEffect(() => {
    clockRef.current.isPlaying = isPlaying;
  }, [isPlaying]);

  // Pause-safe DOM body attribute so CSS animations freeze cleanly when paused
  useEffect(() => {
    document.body.dataset.presentationPaused = isPlaying ? 'false' : 'true';
    return () => {
      delete document.body.dataset.presentationPaused;
    };
  }, [isPlaying]);

  // Clamp frame delta if browser tab loses visibility and later resumes
  const hiddenGapRef = useRef<boolean>(false);
  useEffect(() => {
    const onVis = () => {
      if (document.hidden) {
        hiddenGapRef.current = true;
      }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  const tickFrame = useCallback(
    (rawDelta: number): number => {
      const clampedDelta = hiddenGapRef.current ? 0 : Math.min(rawDelta, 0.05);
      hiddenGapRef.current = false;

      const c = clockRef.current;
      // Proof camera choreography continues advancing proofTime cleanly even when background slide is paused,
      // while slide-local animations strictly honor isPlaying when not in proof mode (or freeze if paused while not proof-flying).
      if (c.proofOpen) {
        c.proofTime += clampedDelta;
      }
      if (c.isPlaying) {
        c.slideTime += clampedDelta;
        c.totalTime += clampedDelta;
        if (c.slideTime - lastUiSyncRef.current >= 0.095 || c.slideTime < lastUiSyncRef.current) {
          lastUiSyncRef.current = c.slideTime;
          onUiBeatTick?.(c.slideTime, c.totalTime);
        }
      }
      return c.isPlaying ? clampedDelta : 0;
    },
    [onUiBeatTick]
  );

  // Fallback rAF ticker in case WebGL Canvas is unmounted (2.5D fallback mode!)
  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();
    const step = (now: number) => {
      const hasWebglCanvas = document.querySelector('canvas[data-r3f-stage="true"]');
      const dt = Math.max(0, (now - lastTs) / 1000);
      lastTs = now;
      if (!hasWebglCanvas) {
        tickFrame(dt);
      }
      rafId = requestAnimationFrame(step);
    };
    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [tickFrame]);

  const value=useMemo(()=>({clockRef,tickFrame}),[tickFrame]);
  return (
    <TimelineContext.Provider value={value}>
      {children}
    </TimelineContext.Provider>
  );
};

/** Single authoritative Canvas clock driver placed once inside R3F <Canvas>. */
export const CanvasTimelineDriver: React.FC = () => {
  const ctx = useContext(TimelineContext);
  useFrame((_, delta) => {
    ctx?.tickFrame(delta);
  });
  return null;
};

/** Read shared presentation time & playing state inside any 3D component without React re-renders. */
export function usePresentationClock() {
  const ctx = useContext(TimelineContext);
  const fallbackRef = useRef<TimelineClockState>({ ...DEFAULT_CLOCK });
  return ctx ? ctx.clockRef : fallbackRef;
}

/** Smooth framerate-independent damping scalar: 1 - exp(-lambda * dt). */
export function dampFactor(lambda: number, deltaSec: number): number {
  if (deltaSec <= 0) return 0;
  return 1 - Math.exp(-lambda * Math.min(deltaSec, 0.1));
}
