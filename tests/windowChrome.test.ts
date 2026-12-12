import {
  detectWindowChrome,
  needsX11ForAppResize,
  usesAppDrawnResize,
  windowChromeFromArgv,
} from '../src/shared/windowChrome'

describe('detectWindowChrome', () => {
  it('lets Hyprland own the window edge and shadow', () => {
    expect(detectWindowChrome('linux', { HYPRLAND_INSTANCE_SIGNATURE: 'abc_1_2' })).toBe(
      'compositor'
    )
    expect(detectWindowChrome('linux', { XDG_CURRENT_DESKTOP: 'Hyprland' })).toBe('compositor')
  })

  it('keeps the app-drawn shadow on desktops that do not shadow frameless windows', () => {
    expect(detectWindowChrome('linux', { XDG_CURRENT_DESKTOP: 'ubuntu:GNOME' })).toBe('app')
    expect(detectWindowChrome('linux', { XDG_CURRENT_DESKTOP: 'KDE' })).toBe('app')
    expect(detectWindowChrome('linux', {})).toBe('app')
  })

  it('never uses compositor chrome off Linux', () => {
    expect(detectWindowChrome('darwin', { HYPRLAND_INSTANCE_SIGNATURE: 'x' })).toBe('app')
    expect(detectWindowChrome('win32', {})).toBe('app')
  })
})

describe('usesAppDrawnResize', () => {
  it('draws its own resize on Linux and Windows with app chrome', () => {
    expect(usesAppDrawnResize('linux', 'app')).toBe(true)
    expect(usesAppDrawnResize('win32', 'app')).toBe(true)
  })

  it('keeps the system resize on Hyprland and macOS', () => {
    expect(usesAppDrawnResize('linux', 'compositor')).toBe(false)
    expect(usesAppDrawnResize('darwin', 'app')).toBe(false)
  })
})

describe('needsX11ForAppResize', () => {
  it('needs XWayland on non-Hyprland Linux only', () => {
    expect(needsX11ForAppResize('linux', { XDG_CURRENT_DESKTOP: 'ubuntu:GNOME' })).toBe(true)
    expect(needsX11ForAppResize('linux', { HYPRLAND_INSTANCE_SIGNATURE: 'x' })).toBe(false)
    expect(needsX11ForAppResize('darwin', {})).toBe(false)
  })
})

describe('windowChromeFromArgv', () => {
  it('reads the chrome main passed via additionalArguments', () => {
    expect(
      windowChromeFromArgv(['/opt/electron/electron', '--topsheet-window-chrome=compositor'])
    ).toBe('compositor')
    expect(windowChromeFromArgv(['electron', '--topsheet-window-chrome=app'])).toBe('app')
  })

  it('returns null when main did not pass the argument', () => {
    expect(windowChromeFromArgv(['electron', '--enable-foo'])).toBeNull()
    expect(windowChromeFromArgv([])).toBeNull()
  })
})
