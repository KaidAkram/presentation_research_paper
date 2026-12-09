import { createContext, useContext, useMemo, useRef } from 'react';
import { useFrame, type RenderCallback } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import type { ReactNode, ComponentProps } from 'react';

const Activity = createContext({ active: true, current: true });

export function SceneActivity({ active, children }: { active: boolean; children: ReactNode }) {
  const parent = useContext(Activity);
  const enabled = parent.active && active;
  const value = useMemo(() => ({ active: enabled, current: enabled }), [enabled]);
  return <Activity.Provider value={value}>{children}</Activity.Provider>;
}

export function useSceneActive() {
  return useContext(Activity).active;
}

/** Hidden mounted stages retain GPU resources while their frame callbacks sleep. */
export function useSceneFrame(callback: RenderCallback, priority?: number) {
  const activity = useContext(Activity);
  const current = useRef(activity);
  current.current = activity;
  useFrame((state, delta, frame) => {
    if (current.current.active) callback(state, delta, frame);
  }, priority);
}

/** Drei HTML lives outside the WebGL scene and needs explicit stage visibility. */
export function SceneHtml({ style, ...props }: ComponentProps<typeof Html>) {
  const active = useSceneActive();
  return active ? <Html {...props} style={style} /> : null;
}
