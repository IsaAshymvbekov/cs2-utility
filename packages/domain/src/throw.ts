import { z } from 'zod';

export const throwInput = z.enum([
  'forward', 'back', 'left', 'right', 'jump', 'crouch', 'walk', 'primary_attack', 'secondary_attack',
]);
export const throwAction = z.object({
  id: z.uuid(),
  beat: z.number().int(),
  sort_order: z.number().int(),
  input: throwInput,
  action: z.enum(['press', 'hold', 'release']),
  delay_ms: z.number().int().nullable(),
});

export type ThrowInput = z.infer<typeof throwInput>;
export type ThrowAction = z.infer<typeof throwAction>;
export type Beat = { beat: number; actions: ThrowAction[] };
export type KeyState = 'idle' | 'down' | 'released';

/** Actions with the same beat happen together; beats follow one another. */
export function toBeats(actions: ThrowAction[]): Beat[] {
  const beats = new Map<number, ThrowAction[]>();
  for (const action of actions) beats.set(action.beat, [...(beats.get(action.beat) ?? []), action]);
  return [...beats]
    .sort(([a], [b]) => a - b)
    .map(([beat, list]) => ({ beat, actions: list.sort((a, b) => a.sort_order - b.sort_order) }));
}

/** What one key in the diagram looks like while beat number `current` (0-based) is playing. */
export function keyState(beats: Beat[], beatIndex: number, action: ThrowAction, current: number | null): KeyState {
  if (current === null || current < beatIndex) return 'idle';
  if (action.action === 'press') return current === beatIndex ? 'down' : 'idle';
  if (action.action === 'release') return current === beatIndex ? 'released' : 'idle';
  const releasedAt = beats.findIndex(
    (b, i) => i > beatIndex && b.actions.some((a) => a.input === action.input && a.action === 'release'),
  );
  return releasedAt !== -1 && current >= releasedAt ? 'idle' : 'down';
}

export const keyboardInputs = ['forward', 'back', 'left', 'right', 'jump', 'crouch', 'walk'] as const;
export type KeyboardInput = (typeof keyboardInputs)[number];
export type KeyBindings = Partial<Record<KeyboardInput, string>>;

export const defaultBindings: Record<KeyboardInput, string> = {
  forward: 'W', back: 'S', left: 'A', right: 'D', jump: 'Space', crouch: 'Ctrl', walk: 'Shift',
};

export const keyName = z.string().trim().min(1).max(10);

export function isMouse(input: ThrowInput): input is 'primary_attack' | 'secondary_attack' {
  return input === 'primary_attack' || input === 'secondary_attack';
}

export function keyLabel(input: KeyboardInput, bindings: KeyBindings): string {
  return bindings[input] ?? defaultBindings[input];
}

/** Two actions on one key would make the instructions ambiguous. */
export function bindingConflict(input: KeyboardInput, key: string, bindings: KeyBindings): KeyboardInput | undefined {
  return keyboardInputs.find((other) => other !== input && keyLabel(other, bindings).toLowerCase() === key.toLowerCase());
}
