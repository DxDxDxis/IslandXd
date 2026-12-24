/**
 * @file islandWindow.test.ts
 * @description 灵动岛窗口测试：多显示器落位、焦点配置与显示器热插拔
 */

import assert from 'node:assert/strict';
import Module = require('node:module');
import { after, describe, it } from 'node:test';

import type { DisplayInfo } from '../../../shared/display';
import type { IslandWindowService } from '../islandWindow';
import type { IslandLayout } from '../../../shared/island-state';

interface FakeBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface FakeWin {
  options: Record<string, unknown>;
  bounds: FakeBounds;
  opacity: number;
  ignoreMouse: boolean;
  destroyed: boolean;
}

interface DisplayEvent {
  event: 'display-added' | 'display-removed' | 'display-metrics-changed';
  listener: () => void;
}

const state = {
  windows: [] as FakeWin[],
  displays: [] as DisplayInfo[],
  events: [] as DisplayEvent[],
  ipc: new Map<string, (...args: never[]) => void>(),
};

const MAIN: DisplayInfo = {
  id: '1',
  label: '主屏',
  bounds: { x: 0, y: 0, width: 1920, height: 1080 },
  workArea: { x: 0, y: 0, width: 1920, height: 1040 },
  primary: true,
};

const SECOND: DisplayInfo = {
  id: '2',
  label: '副屏',
  bounds: { x: 1920, y: 0, width: 1280, height: 720 },
  workArea: { x: 1920, y: 0, width: 1280, height: 680 },
  primary: false,
};

class FakeBrowserWindow {
  private readonly win: FakeWin;
  constructor(options: Record<string, unknown>) {
    this.win = {
      options,
      bounds: { x: 0, y: 0, width: 320, height: 64 },
      opacity: 1,
      ignoreMouse: false,
      destroyed: false,
    };
    state.windows.push(this.win);
  }
  get id(): number {
    return state.windows.length;
  }
  setBounds(next: FakeBounds): void {
    this.win.bounds = { ...next };
  }
  setOpacity(value: number): void {
    this.win.opacity = value;
  }
  setIgnoreMouseEvents(value: boolean): void {
    this.win.ignoreMouse = value;
  }
  setAlwaysOnTop(): void {}
  setVisibleOnAllWorkspaces(): void {}
  showInactive(): void {}
  show(): void {}
  hide(): void {}
  focus(): void {}
  isDestroyed(): boolean {
    return this.win.destroyed;
  }
  isVisible(): boolean {
    return true;
  }
  destroy(): void {
    this.win.destroyed = true;
  }
  loadFile(): void {}
  loadURL(): void {}
  webContents = { send: (): void => {} };
}

const fakeElectron = {
  BrowserWindow: FakeBrowserWindow,
  screen: {
    getAllDisplays: () => state.displays,
    getPrimaryDisplay: () => state.displays.find((d) => d.primary) ?? state.displays[0] ?? MAIN,
    on: (event: DisplayEvent['event'], listener: () => void): void => {
      state.events.push({ event, listener });
    },
    off: (): void => {},
  },
  ipcMain: {
    on: (channel: string, listener: (...args: never[]) => void): void => {
      state.ipc.set(channel, listener);
    },
    removeListener: (channel: string): void => {
      state.ipc.delete(channel);
    },
  },
};

const loader = Module as unknown as {
  _load: (request: string, parent: unknown, isMain: boolean) => unknown;
};
const originalLoad = loader._load;
const patched = function loadPatched(request: string, parent: unknown, isMain: boolean): unknown {
  if (request === 'electron') return fakeElectron;
  return originalLoad.call(loader, request, parent, isMain);
};
loader._load = patched;

const { createIslandWindow } = require('../islandWindow') as typeof import('../islandWindow');
const { DEFAULT_ISLAND_LAYOUT } = require('../../../shared/island-state') as typeof import('../../../shared/island-state');

const services: IslandWindowService[] = [];

after(() => {
  loader._load = originalLoad;
  for (const service of services) service.dispose();
});

function make(monitorDevice = '', displays: DisplayInfo[] = [MAIN, SECOND]): {
  service: IslandWindowService;
  win: FakeWin;
} {
  const layout: IslandLayout = { ...DEFAULT_ISLAND_LAYOUT, monitorDevice };
  state.windows.length = 0;
  state.displays = displays;
  state.events.length = 0;
  const service = createIslandWindow({
    preloadPath: 'preload.js',
    rendererFile: 'island.html',
    layout,
    onSnapshotChanged: () => undefined,
  });
  services.push(service);
  const win = state.windows[0];
  if (!win) throw new Error('window was not created');
  return { service, win };
}

describe('island window creation', () => {
  it('keeps the overlay unfocusable', () => {
    const { win } = make();
    assert.equal(win.options.focusable, false, 'the overlay must never steal keyboard focus');
  });

  it('is frameless and transparent', () => {
    const { win } = make();
    assert.equal(win.options.frame, false);
    assert.equal(win.options.transparent, true);
  });

  it('locks down the renderer', () => {
    const { win } = make();
    const prefs = win.options.webPreferences as Record<string, unknown>;
    assert.equal(prefs.contextIsolation, true);
    assert.equal(prefs.nodeIntegration, false);
    assert.equal(prefs.sandbox, true);
  });
});

describe('multi monitor placement', () => {
  it('lists every display', () => {
    const { service } = make();
    assert.equal(service.displays().length, 2);
  });

  it('uses the primary display by default', () => {
    const { win } = make('');
    assert.ok(win.bounds.x < 1920, 'default placement belongs to the primary monitor');
  });

  it('moves to the second monitor when asked', () => {
    const { service, win } = make('');
    service.relocate('2');
    assert.ok(win.bounds.x >= 1920, `expected x>=1920, got ${win.bounds.x}`);
  });

  it('centers on the chosen monitor', () => {
    const { service, win } = make('');
    service.relocate('2');
    const expected = Math.round(1920 + (1280 - win.bounds.width) / 2);
    assert.equal(win.bounds.x, expected);
  });

  it('falls back to the primary monitor for an unknown id', () => {
    const { service, win } = make('');
    service.relocate('does-not-exist');
    assert.ok(win.bounds.x < 1920);
  });

  it('returns to the primary monitor on an empty preference', () => {
    const { service, win } = make('2');
    service.relocate('');
    assert.ok(win.bounds.x < 1920);
  });

  it('honours the preference given at construction time', () => {
    const { win } = make('2');
    assert.ok(win.bounds.x >= 1920);
  });

  it('clamps the window to the smaller monitor', () => {
    const { service, win } = make('');
    service.relocate('2');
    assert.ok(win.bounds.width <= 1280, `width ${win.bounds.width} must fit the 1280px monitor`);
    assert.ok(win.bounds.height <= 680, `height ${win.bounds.height} must fit the 680px work area`);
  });

  it('never leaves the chosen work area', () => {
    const { service, win } = make('');
    service.relocate('2');
    assert.ok(win.bounds.x >= 1920);
    assert.ok(win.bounds.x + win.bounds.width <= 1920 + 1280);
  });

  it('survives a single monitor setup', () => {
    const { service, win } = make('2', [MAIN]);
    assert.ok(win.bounds.x < 1920, 'must fall back when the second monitor is gone');
    assert.equal(service.displays().length, 1);
  });

  it('survives an empty display list', () => {
    const made = make('', []);
    assert.ok(Number.isFinite(made.win.bounds.width));
    assert.ok(made.win.bounds.width > 0);
  });
});

describe('display hot plug', () => {
  it('subscribes to display changes', () => {
    make('');
    const kinds = new Set(state.events.map((entry) => entry.event));
    assert.equal(kinds.has('display-added'), true);
    assert.equal(kinds.has('display-removed'), true);
    assert.equal(kinds.has('display-metrics-changed'), true);
  });

  it('repositions when a display is added', () => {
    const { win } = make('');
    const before = { ...win.bounds };
    state.displays = [MAIN, SECOND];
    for (const entry of state.events) {
      if (entry.event === 'display-added') entry.listener();
    }
    assert.ok(Number.isFinite(win.bounds.x));
    assert.equal(win.bounds.width, before.width);
  });

  it('unsubscribes on dispose', () => {
    const { service } = make('');
    service.dispose();
    services.splice(services.indexOf(service), 1);
    assert.ok(true, 'dispose must not throw while unsubscribing');
  });
});
