import React, { useCallback, useRef } from 'react'

import { usesAppDrawnResize } from '../shared/windowChrome'
import {
  RESIZE_EDGES,
  resizedBounds,
  type ResizeEdge,
  type WindowBounds,
} from '../shared/windowResize'

/** Must match body padding (the shadow margin) in src/styles/globals.css. */
const PANEL_INSET = 40
const EDGE = 8
const CORNER = 18
const MIN_SIZE = { width: 900, height: 600 }

const CURSORS: Record<ResizeEdge, string> = {
  top: 'ns-resize',
  bottom: 'ns-resize',
  left: 'ew-resize',
  right: 'ew-resize',
  'top-left': 'nwse-resize',
  'bottom-right': 'nwse-resize',
  'top-right': 'nesw-resize',
  'bottom-left': 'nesw-resize',
}

function placement(edge: ResizeEdge): React.CSSProperties {
  const near = PANEL_INSET - EDGE / 2
  const cornerNear = PANEL_INSET - CORNER / 2
  switch (edge) {
    case 'top':
      return {
        top: near,
        left: PANEL_INSET + CORNER / 2,
        right: PANEL_INSET + CORNER / 2,
        height: EDGE,
      }
    case 'bottom':
      return {
        bottom: near,
        left: PANEL_INSET + CORNER / 2,
        right: PANEL_INSET + CORNER / 2,
        height: EDGE,
      }
    case 'left':
      return {
        left: near,
        top: PANEL_INSET + CORNER / 2,
        bottom: PANEL_INSET + CORNER / 2,
        width: EDGE,
      }
    case 'right':
      return {
        right: near,
        top: PANEL_INSET + CORNER / 2,
        bottom: PANEL_INSET + CORNER / 2,
        width: EDGE,
      }
    case 'top-left':
      return { top: cornerNear, left: cornerNear, width: CORNER, height: CORNER }
    case 'top-right':
      return { top: cornerNear, right: cornerNear, width: CORNER, height: CORNER }
    case 'bottom-left':
      return { bottom: cornerNear, left: cornerNear, width: CORNER, height: CORNER }
    case 'bottom-right':
      return { bottom: cornerNear, right: cornerNear, width: CORNER, height: CORNER }
  }
}

interface DragState {
  edge: ResizeEdge
  startX: number
  startY: number
  start: WindowBounds | null
  frame: number | null
  lastX: number
  lastY: number
}

/**
 * Resize grab strips on the visible rounded panel edge. Only rendered where the app
 * draws its own shadow and the system resize border is off (see shared/windowChrome.ts).
 */
export const ResizeHandles: React.FC = () => {
  const api = window.electronAPI
  const drag = useRef<DragState | null>(null)

  const onPointerDown = useCallback(
    (edge: ResizeEdge) => (event: React.PointerEvent<HTMLDivElement>) => {
      if (!api || event.button !== 0) return
      event.preventDefault()
      event.currentTarget.setPointerCapture(event.pointerId)
      const state: DragState = {
        edge,
        startX: event.screenX,
        startY: event.screenY,
        start: null,
        frame: null,
        lastX: event.screenX,
        lastY: event.screenY,
      }
      drag.current = state
      void api.windowGetBounds().then((bounds) => {
        if (drag.current === state) state.start = bounds
      })
    },
    [api]
  )

  const onPointerMove = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      const state = drag.current
      if (!api || !state) return
      state.lastX = event.screenX
      state.lastY = event.screenY
      if (state.frame !== null || !state.start) return
      state.frame = requestAnimationFrame(() => {
        state.frame = null
        if (!state.start) return
        const next = resizedBounds(
          state.start,
          state.edge,
          state.lastX - state.startX,
          state.lastY - state.startY,
          MIN_SIZE
        )
        void api.windowSetBounds(next)
      })
    },
    [api]
  )

  const onPointerUp = useCallback((event: React.PointerEvent<HTMLDivElement>) => {
    const state = drag.current
    if (state?.frame != null) cancelAnimationFrame(state.frame)
    drag.current = null
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
  }, [])

  if (!api || !usesAppDrawnResize(api.platform, api.windowChrome)) return null

  return (
    <>
      {RESIZE_EDGES.map((edge) => (
        <div
          key={edge}
          data-resize-edge={edge}
          onPointerDown={onPointerDown(edge)}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          style={
            {
              position: 'fixed',
              zIndex: 2147483647,
              cursor: CURSORS[edge],
              WebkitAppRegion: 'no-drag',
              ...placement(edge),
            } as React.CSSProperties
          }
        />
      ))}
    </>
  )
}
