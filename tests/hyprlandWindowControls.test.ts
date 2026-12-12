import { HyprlandWindowControls, type ExecPort } from '../electron/hyprlandWindowControls'

function harness(options: { omarchy?: boolean; dispatchReply?: string } = {}) {
  const calls: string[][] = []
  const exec: ExecPort = async (file: string, args: readonly string[]) => {
    calls.push([file, ...args])
    if (file === 'hyprctl' && args[0] === 'clients') {
      return JSON.stringify([
        { address: '0xother', pid: 1 },
        { address: '0xabc', pid: 4242 },
      ])
    }
    if (file === 'omarchy-hyprland-window-minimize') {
      if (!options.omarchy) throw Object.assign(new Error('not found'), { code: 'ENOENT' })
      return ''
    }
    return options.dispatchReply ?? 'ok'
  }
  return { calls, controls: new HyprlandWindowControls(exec, 4242) }
}

describe('HyprlandWindowControls', () => {
  it('toggles maximize on its own window by address', async () => {
    const test = harness()
    await expect(test.controls.toggleMaximize()).resolves.toBe(true)
    expect(test.calls).toContainEqual([
      'hyprctl',
      'dispatch',
      'hl.dsp.window.fullscreen({ mode = "maximized", action = "toggle", window = "address:0xabc" })',
    ])
  })

  it('falls back to the classic dispatcher on Hyprland without the Lua API', async () => {
    const test = harness({ dispatchReply: 'Invalid dispatcher' })
    await test.controls.toggleMaximize()
    expect(test.calls).toContainEqual(['hyprctl', 'dispatch', 'fullscreen', '1'])
  })

  it("minimizes through Omarchy's dock script when present", async () => {
    const test = harness({ omarchy: true })
    await expect(test.controls.minimize()).resolves.toBe(true)
    expect(test.calls).toContainEqual(['omarchy-hyprland-window-minimize', '0xabc'])
  })

  it('parks the window on a special workspace on plain Hyprland', async () => {
    const test = harness()
    await test.controls.minimize()
    expect(test.calls).toContainEqual([
      'hyprctl',
      'dispatch',
      'hl.dsp.window.move({ workspace = "special:minimized", follow = false, window = "address:0xabc" })',
    ])
  })

  it('reports false when its window is not found', async () => {
    const exec: ExecPort = async () => '[]'
    const controls = new HyprlandWindowControls(exec, 4242)
    await expect(controls.toggleMaximize()).resolves.toBe(false)
    await expect(controls.minimize()).resolves.toBe(false)
  })
})
