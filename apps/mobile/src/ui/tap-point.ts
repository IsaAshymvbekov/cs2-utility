import type { GestureResponderEvent } from 'react-native';

/**
 * Where inside a pressed view the tap landed, as 0..1 of its size, or null if unknown.
 * Browsers report offsetX/offsetY, phones locationX/locationY.
 */
export function tapPoint(
  { nativeEvent }: GestureResponderEvent,
  size: { width: number; height: number },
): { x: number; y: number } | null {
  const e = nativeEvent as Partial<{ locationX: number; locationY: number; offsetX: number; offsetY: number }>;
  const x = (e.locationX ?? e.offsetX ?? NaN) / size.width;
  const y = (e.locationY ?? e.offsetY ?? NaN) / size.height;
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
  const clamp = (v: number) => Math.min(1, Math.max(0, Math.round(v * 1000) / 1000));
  return { x: clamp(x), y: clamp(y) };
}
