import { useMemo, type ComponentProps } from 'react';
import { Line as DreiLine } from '@react-three/drei';

/** Drei 9 disposes a line's material whenever the points array changes identity.
 * Keep equal coordinates stable across UI ticks and cached-stage activation. */
export function Line({points,vertexColors,...props}:ComponentProps<typeof DreiLine>) {
  const coordinates=JSON.stringify(points),colors=JSON.stringify(vertexColors);
  // Values, rather than freshly allocated JSX arrays, define geometry identity.
  const stablePoints=useMemo(()=>points,[coordinates]);
  const stableColors=useMemo(()=>vertexColors,[colors]);
  return <DreiLine {...props} points={stablePoints} vertexColors={stableColors} />;
}
