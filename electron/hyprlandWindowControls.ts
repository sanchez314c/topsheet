import { execFile } from 'child_process'

/**
 * Minimize and maximize on Hyprland.
 *
 * Electron's minimize()/maximize() do nothing there: Hyprland has no minimize, and
 * desktops such as Omarchy suppress app maximize requests. So the window buttons send
 * the same commands the desktop's own title bar uses, addressed to this window (matched
 * by the main process pid). Only used when windowChrome detection reports Hyprland.
 */
export type ExecPort = (file: string, args: readonly string[]) => Promise<string>

export const execFilePort: ExecPort = (file, args) =>
  new Promise((resolve, reject) => {
    execFile(file, [...args], { timeout: 5000 }, (error, stdout) =>
      error ? reject(error) : resolve(String(stdout))
    )
  })

export class HyprlandWindowControls {
  constructor(
    private readonly exec: ExecPort,
    private readonly pid: number
  ) {}

  async toggleMaximize(): Promise<boolean> {
    const address = await this.address()
    if (!address) return false
    const reply = await this.dispatch(
      `hl.dsp.window.fullscreen({ mode = "maximized", action = "toggle", window = "address:${address}" })`
    )
    if (reply === 'ok') return true
    // Hyprland before the Lua config API: focus the window, then the classic dispatcher.
    await this.exec('hyprctl', ['dispatch', 'focuswindow', `address:${address}`]).catch(() => '')
    return (
      (await this.exec('hyprctl', ['dispatch', 'fullscreen', '1']).catch(() => '')).trim() === 'ok'
    )
  }

  async minimize(): Promise<boolean> {
    const address = await this.address()
    if (!address) return false
    // Omarchy's own minimize parks the window where its dock can bring it back.
    try {
      await this.exec('omarchy-hyprland-window-minimize', [address])
      return true
    } catch {
      // Not Omarchy: park it on a special workspace (Hyprland's stand-in for minimize).
    }
    const reply = await this.dispatch(
      `hl.dsp.window.move({ workspace = "special:minimized", follow = false, window = "address:${address}" })`
    )
    if (reply === 'ok') return true
    return (
      (
        await this.exec('hyprctl', [
          'dispatch',
          'movetoworkspacesilent',
          `special:minimized,address:${address}`,
        ]).catch(() => '')
      ).trim() === 'ok'
    )
  }

  private async dispatch(command: string): Promise<string> {
    return (await this.exec('hyprctl', ['dispatch', command]).catch(() => '')).trim()
  }

  private async address(): Promise<string | null> {
    try {
      const clients = JSON.parse(await this.exec('hyprctl', ['clients', '-j'])) as Array<{
        address?: unknown
        pid?: unknown
      }>
      const own = clients.find(
        (client) => client.pid === this.pid && typeof client.address === 'string'
      )
      return (own?.address as string | undefined) ?? null
    } catch {
      return null
    }
  }
}
