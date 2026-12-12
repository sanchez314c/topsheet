/**
 * Who draws the frameless window's edge and shadow.
 *
 * - 'app': the renderer draws a rounded shadow inside a transparent margin. Works on
 *   every desktop, but the resize grab sits on the true window edge, outside the
 *   visible panel.
 * - 'compositor': the window is exactly the panel; the compositor rounds it and draws
 *   the shadow, so resizing grabs the visible edge. Only safe where the compositor
 *   does this for frameless windows. Hyprland does (with a window rule); GNOME, KDE,
 *   macOS and Windows do not, so they stay on 'app'.
 */
export type WindowChrome = 'compositor' | 'app'

export function detectWindowChrome(
  platform: string,
  env: Readonly<Record<string, string | undefined>>
): WindowChrome {
  if (platform !== 'linux') return 'app'
  if (env.HYPRLAND_INSTANCE_SIGNATURE) return 'compositor'
  if (/\bhyprland\b/i.test(env.XDG_CURRENT_DESKTOP ?? '')) return 'compositor'
  return 'app'
}

/**
 * True when the app must draw its own resize grab on the visible panel edge: it draws
 * its own shadow (so the system border sits out in the margin) and the OS lets apps
 * move and resize their own windows. macOS keeps its native resize.
 */
export function usesAppDrawnResize(platform: string, chrome: WindowChrome): boolean {
  return chrome === 'app' && (platform === 'linux' || platform === 'win32')
}

/**
 * Native Wayland does not let apps move their own window, so left/top resize cannot
 * work. On Linux desktops that need app-drawn resize, run through XWayland (X11).
 */
export function needsX11ForAppResize(
  platform: string,
  env: Readonly<Record<string, string | undefined>>
): boolean {
  return platform === 'linux' && detectWindowChrome(platform, env) === 'app'
}

/**
 * The preload is bundled by Vite, so it cannot be trusted to see the main process's
 * process.env. Instead main passes the detected chrome via
 * webPreferences.additionalArguments and the preload reads it off process.argv here.
 */
export const WINDOW_CHROME_ARG = '--topsheet-window-chrome'

export function windowChromeFromArgv(argv: readonly string[]): WindowChrome | null {
  const prefix = `${WINDOW_CHROME_ARG}=`
  const match = argv.find((arg) => arg.startsWith(prefix))
  if (!match) return null
  return match.slice(prefix.length) === 'compositor' ? 'compositor' : 'app'
}
