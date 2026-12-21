import { describe, it, expect } from 'vitest'
import {
  attachZoomShortcuts,
  nextZoomLevel,
  registerZoomShortcuts,
  ZOOM_MAX,
  ZOOM_MIN,
  type ZoomKeyInput,
} from '../electron/zoomShortcuts'

const key = (overrides: Partial<ZoomKeyInput> = {}): ZoomKeyInput => ({
  type: 'keyDown',
  key: '-',
  control: true,
  meta: false,
  shift: false,
  alt: false,
  ...overrides,
})

describe('nextZoomLevel', () => {
  it('zooms out on every key code a Linux layout may report for Ctrl+-', () => {
    for (const code of ['-', '_', 'Subtract']) {
      expect(nextZoomLevel(key({ key: code }), 1, 'linux')).toBe(0.5)
    }
  })

  it('zooms in on =, + and the keypad Add key', () => {
    for (const code of ['=', '+', 'Add']) {
      expect(nextZoomLevel(key({ key: code }), 1, 'linux')).toBe(1.5)
    }
  })

  it('resets on Ctrl+0', () => {
    expect(nextZoomLevel(key({ key: '0' }), 2, 'linux')).toBe(0)
  })

  it('clamps at the bounds', () => {
    expect(nextZoomLevel(key({ key: '-' }), ZOOM_MIN, 'linux')).toBe(ZOOM_MIN)
    expect(nextZoomLevel(key({ key: '=' }), ZOOM_MAX, 'linux')).toBe(ZOOM_MAX)
  })

  it('uses Cmd on macOS and Ctrl elsewhere, and nothing else', () => {
    expect(nextZoomLevel(key({ control: false, meta: true }), 0, 'darwin')).toBe(-0.5)
    expect(nextZoomLevel(key({ control: false, meta: true }), 0, 'linux')).toBeNull()
    expect(nextZoomLevel(key({ control: false }), 0, 'win32')).toBeNull()
  })

  it('ignores key-up events, plain keys and alt-modified keys', () => {
    expect(nextZoomLevel(key({ type: 'keyUp' }), 0, 'linux')).toBeNull()
    expect(nextZoomLevel(key({ key: 'x', control: false }), 0, 'linux')).toBeNull()
    expect(nextZoomLevel(key({ key: '-', alt: true }), 0, 'linux')).toBeNull()
  })
})

describe('attachZoomShortcuts', () => {
  function harness(platform = 'linux') {
    const applied: number[] = []
    const persisted: number[] = []
    let prevented = 0
    const listeners: Array<(event: { preventDefault(): void }, input: ZoomKeyInput) => void> = []
    const contents = {
      getZoomLevel: () => applied.at(-1) ?? 1,
      setZoomLevel: (level: number) => applied.push(level),
      on: (_event: 'before-input-event', listener: (typeof listeners)[number]) => {
        listeners.push(listener)
      },
    }
    attachZoomShortcuts(contents, platform, (level) => persisted.push(level))
    const press = (input: ReturnType<typeof key>) =>
      listeners.forEach((listener) =>
        listener(
          {
            preventDefault: () => {
              prevented++
            },
          },
          input
        )
      )
    return { applied, persisted, press, get prevented() { return prevented } }
  }

  it('sets, persists and prevents default on zoom keys', () => {
    const test = harness()
    test.press(key({ key: '=' }))
    test.press(key({ key: '_' }))
    test.press(key({ key: '0' }))
    expect(test.applied).toEqual([1.5, 1, 0])
    expect(test.persisted).toEqual([1.5, 1, 0])
    expect(test.prevented).toBe(3)
  })

  it('leaves non-zoom keys alone', () => {
    const test = harness()
    test.press(key({ key: 'x', control: false }))
    expect(test.applied).toEqual([])
    expect(test.persisted).toEqual([])
    expect(test.prevented).toBe(0)
  })
})

describe('registerZoomShortcuts', () => {
  // Fake Electron: an app that records web-contents-created listeners, plus a
  // factory for fake webContents that can be "created" after registration.
  type InputListener = (
    event: { preventDefault(): void },
    input: ZoomKeyInput
  ) => void
  type FakeContents = ReturnType<typeof makeContents>['contents']
  type Listener = (_event: unknown, contents: FakeContents) => void

  function makeContents(type: string, startLevel = 1) {
    let level = startLevel
    const inputListeners: InputListener[] = []
    let prevented = 0
    return {
      type,
      get level() {
        return level
      },
      get prevented() {
        return prevented
      },
      get inputListenerCount() {
        return inputListeners.length
      },
      press(input: ZoomKeyInput) {
        inputListeners.forEach((listener) =>
          listener(
            {
              preventDefault: () => {
                prevented++
              },
            },
            input
          )
        )
      },
      contents: {
        getType: () => type,
        getZoomLevel: () => level,
        setZoomLevel: (next: number) => {
          level = next
        },
        on: (_event: 'before-input-event', listener: InputListener) => {
          inputListeners.push(listener)
        },
      },
    }
  }

  function harness(platform = 'linux') {
    const created: Listener[] = []
    const persisted: number[] = []
    const app = {
      on: (_event: 'web-contents-created', listener: Listener) => {
        created.push(listener)
      },
    }
    registerZoomShortcuts(app, platform, (level) => persisted.push(level))
    const create = (type: string, startLevel = 1) => {
      const fake = makeContents(type, startLevel)
      created.forEach((listener) => listener({}, fake.contents))
      return fake
    }
    return { create, persisted }
  }

  it('attaches to every zoomable surface type (window, browserView, webview)', () => {
    const test = harness()
    for (const type of ['window', 'browserView', 'webview']) {
      const surface = test.create(type)
      expect(surface.inputListenerCount).toBe(1)
      surface.press(key({ key: '=' }))
      expect(surface.level).toBe(1.5)
      expect(surface.prevented).toBe(1)
    }
    expect(test.persisted).toEqual([1.5, 1.5, 1.5])
  })

  it('ignores webContents that are not zoomable surfaces', () => {
    const test = harness()
    for (const type of ['backgroundPage', 'serviceWorker', 'remote']) {
      const surface = test.create(type)
      expect(surface.inputListenerCount).toBe(0)
      surface.press(key({ key: '=' }))
      expect(surface.level).toBe(1)
      expect(surface.prevented).toBe(0)
    }
    expect(test.persisted).toEqual([])
  })

  it('surfaces created before registration arrive later, and each keeps its own zoom', () => {
    const test = harness()
    const win = test.create('window', 2)
    const view = test.create('browserView', 2)
    win.press(key({ key: '-' }))   // 2 -> 1.5
    view.press(key({ key: '=' }))  // 2 -> 2.5 (view zooms from its own level, not the window's)
    expect(win.level).toBe(1.5)
    expect(view.level).toBe(2.5)
    expect(test.persisted).toEqual([1.5, 2.5])
  })
})
