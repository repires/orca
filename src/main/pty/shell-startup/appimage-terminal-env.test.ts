import { delimiter } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { removeAppImageRuntimeEnv } from './appimage-terminal-env'

const APPDIR = '/tmp/.mount_OrcaAb12'
// removeAppImageRuntimeEnv uses node:path's delimiter, which stays ';' on Windows even when process.platform is mocked.
const itPosix = delimiter === ':' ? it : it.skip

// Values exported by electron-builder's AppRun (app-builder-lib generateAppRunScript).
function appRunEnv(host: { XDG_DATA_DIRS?: string; GSETTINGS_SCHEMA_DIR?: string }) {
  return {
    APPIMAGE: '/home/u/Orca.AppImage',
    APPDIR,
    ARGV0: 'Orca.AppImage',
    XDG_DATA_DIRS: `${APPDIR}/usr/share/${host.XDG_DATA_DIRS ? `:${host.XDG_DATA_DIRS}` : ''}:/usr/share/gnome:/usr/local/share/:/usr/share/`,
    GSETTINGS_SCHEMA_DIR: `${APPDIR}/usr/share/glib-2.0/schemas${host.GSETTINGS_SCHEMA_DIR ? `:${host.GSETTINGS_SCHEMA_DIR}` : ''}`
  }
}

describe('removeAppImageRuntimeEnv', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  itPosix.each([
    {},
    {
      XDG_DATA_DIRS: '/home/u/.local/share/flatpak/exports/share:/usr/share',
      GSETTINGS_SCHEMA_DIR: '/home/u/schemas'
    }
  ])('restores the host XDG data and GSettings schema dirs %#', (host) => {
    vi.spyOn(process, 'platform', 'get').mockReturnValue('linux')
    const env: NodeJS.ProcessEnv = appRunEnv(host)

    removeAppImageRuntimeEnv(env)

    expect(env).toEqual(host)
  })

  itPosix('keeps non-AppDir entries of an explicit XDG_DATA_DIRS override', () => {
    vi.spyOn(process, 'platform', 'get').mockReturnValue('linux')
    const env: NodeJS.ProcessEnv = {
      APPIMAGE: '/home/u/Orca.AppImage',
      APPDIR,
      ARGV0: 'Orca.AppImage',
      XDG_DATA_DIRS: `${APPDIR}/custom:/usr/share/gnome:/usr/local/share/:/usr/share/`
    }

    removeAppImageRuntimeEnv(env, { stripAppRunXdgDataDirsSuffix: false })

    expect(env).toEqual({
      XDG_DATA_DIRS: '/usr/share/gnome:/usr/local/share/:/usr/share/'
    })
  })
})
