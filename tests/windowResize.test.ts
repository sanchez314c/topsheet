import { resizedBounds, sanitizeBounds } from '../src/shared/windowResize'

const start = { x: 100, y: 100, width: 1200, height: 800 }
const min = { width: 900, height: 600 }

describe('resizedBounds', () => {
  it('grows right and bottom edges without moving the window', () => {
    expect(resizedBounds(start, 'right', 50, 0, min)).toEqual({ ...start, width: 1250 })
    expect(resizedBounds(start, 'bottom', 0, 40, min)).toEqual({ ...start, height: 840 })
    expect(resizedBounds(start, 'bottom-right', 10, 20, min)).toEqual({
      ...start,
      width: 1210,
      height: 820,
    })
  })

  it('moves the origin when dragging left or top edges', () => {
    expect(resizedBounds(start, 'left', -30, 0, min)).toEqual({
      x: 70,
      y: 100,
      width: 1230,
      height: 800,
    })
    expect(resizedBounds(start, 'top', 0, 25, min)).toEqual({
      x: 100,
      y: 125,
      width: 1200,
      height: 775,
    })
    expect(resizedBounds(start, 'top-left', -10, -10, min)).toEqual({
      x: 90,
      y: 90,
      width: 1210,
      height: 810,
    })
    expect(resizedBounds(start, 'top-right', 10, -10, min)).toEqual({
      x: 100,
      y: 90,
      width: 1210,
      height: 810,
    })
    expect(resizedBounds(start, 'bottom-left', -10, 10, min)).toEqual({
      x: 90,
      y: 100,
      width: 1210,
      height: 810,
    })
  })

  it('stops at the minimum size and keeps the opposite edge anchored', () => {
    expect(resizedBounds(start, 'right', -900, 0, min).width).toBe(900)
    const left = resizedBounds(start, 'left', 900, 0, min)
    expect(left.width).toBe(900)
    expect(left.x + left.width).toBe(start.x + start.width)
    const top = resizedBounds(start, 'top', 0, 900, min)
    expect(top.height).toBe(600)
    expect(top.y + top.height).toBe(start.y + start.height)
  })
})

describe('sanitizeBounds', () => {
  it('accepts finite integer bounds and rounds them', () => {
    expect(sanitizeBounds({ x: 1.4, y: 2.6, width: 1000.2, height: 700 }, min)).toEqual({
      x: 1,
      y: 3,
      width: 1000,
      height: 700,
    })
  })

  it('rejects malformed input and clamps to the minimum', () => {
    expect(sanitizeBounds(null, min)).toBeNull()
    expect(sanitizeBounds({ x: 'a', y: 0, width: 1, height: 1 }, min)).toBeNull()
    expect(sanitizeBounds({ x: 0, y: 0, width: Infinity, height: 700 }, min)).toBeNull()
    expect(sanitizeBounds({ x: 0, y: 0, width: 10, height: 10 }, min)).toEqual({
      x: 0,
      y: 0,
      width: 900,
      height: 600,
    })
  })
})
