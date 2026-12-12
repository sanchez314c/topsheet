/**
 * App-drawn window resize, used where the app draws its own shadow (see
 * windowChrome.ts). There the real window edge sits in the transparent margin, so the
 * app turns off the system resize border and puts its own grab strips on the visible
 * panel edge.
 */
export type ResizeEdge =
  | 'top'
  | 'right'
  | 'bottom'
  | 'left'
  | 'top-left'
  | 'top-right'
  | 'bottom-left'
  | 'bottom-right'

export const RESIZE_EDGES: readonly ResizeEdge[] = [
  'top',
  'right',
  'bottom',
  'left',
  'top-left',
  'top-right',
  'bottom-left',
  'bottom-right',
]

export interface WindowBounds {
  x: number
  y: number
  width: number
  height: number
}

export interface MinimumSize {
  width: number
  height: number
}

/** New bounds after dragging `edge` by (dx, dy) screen pixels from `start`. */
export function resizedBounds(
  start: WindowBounds,
  edge: ResizeEdge,
  dx: number,
  dy: number,
  min: MinimumSize
): WindowBounds {
  let { x, y, width, height } = start
  if (edge.includes('right')) width = Math.max(min.width, start.width + dx)
  if (edge.includes('bottom')) height = Math.max(min.height, start.height + dy)
  if (edge.includes('left')) {
    width = Math.max(min.width, start.width - dx)
    x = start.x + start.width - width
  }
  if (edge.includes('top')) {
    height = Math.max(min.height, start.height - dy)
    y = start.y + start.height - height
  }
  return { x, y, width, height }
}

/** Validates bounds from the renderer; null when malformed. Clamps to the minimum size. */
export function sanitizeBounds(value: unknown, min: MinimumSize): WindowBounds | null {
  if (typeof value !== 'object' || value === null) return null
  const record = value as Record<string, unknown>
  const numbers = ['x', 'y', 'width', 'height'].map((key) => record[key])
  if (!numbers.every((n) => typeof n === 'number' && Number.isFinite(n))) return null
  const [x, y, width, height] = (numbers as number[]).map(Math.round)
  return { x, y, width: Math.max(min.width, width), height: Math.max(min.height, height) }
}
