/**
 * @file settingsWindow.test.ts
 * @description 设置窗口测试：单例复用、安全配置、外链拦截与生命周期
 */

import assert from 'node:assert/strict';
import { after, describe, it } from 'node:test';

import {
  createSettingsWindow,
  type SettingsWindowHost,
  type SettingsWindowService,
  type WindowLike,
} from '../settingsWindow';

const services: SettingsWindowService[] = [];

interface FakeWindow extends WindowLike {
  readyListener?: (() => void) | undefined;
  closedListener?: (() => void) | undefined;
  options?: unknown;
  loaded: string | null;
  shown: boolean;
  focused: boolean;
  closed: boolean;
  destroyed: boolean;
  minimized: boolean;
  visible: boolean;
  ready(): void;
  emitClosed(): void;
  openHandler: ((detail: { url: string }) => { action: 'deny' | 'allow' }) | null;
}

function fakeWindow(): FakeWindow {
  const win: FakeWindow = {
    loaded: null,
    shown: false,
    focused: false,
    closed: false,
    destroyed: false,
    minimized: false,
    visible: false,
    openHandler: null,
    listeners: {} as never,
    async loadFile(path) {
      win.loaded = `file:${path}`;
    },
    async loadURL(url) {
      win.loaded = `url:${url}`;
    },
    show() {
      win.shown = true;
      win.visible = true;
    },
    focus() {
      win.focused = true;
    },
    restore() {
      win.minimized = false;
    },
    close() {
      win.closed = true;
      win.visible = false;
    },
    destroy() {
      win.destroyed = true;
      win.visible = false;
    },
    isDestroyed: () => win.destroyed,
    isMinimized: () => win.minimized,
    isVisible: () => win.visible,
    once(event, listener) {
      if (event === 'ready-to-show') win.readyListener = listener;
    },
    on(event, listener) {
      if (event === 'closed') win.closedListener = listener;
    },
    ready() {
      win.readyListener?.();
    },
    emitClosed() {
      win.closedListener?.();
    },
    webContents: {
      setWindowOpenHandler(handler) {
        win.openHandler = handler;
      },
    },
  } as FakeWindow;
  return win;
}

function host(): { host: SettingsWindowHost; created: FakeWindow[]; external: string[]; ipc: Map<string, (e: unknown, u: string) => void> } {
  const created: FakeWindow[] = [];
  const external: string[] = [];
  const ipc = new Map<string, (e: unknown, u: string) => void>();
  return {
    created,
    external,
    ipc,
    host: {
      create(options: unknown) {
        const win = fakeWindow();
        win.options = options;
        created.push(win);
        return win;
      },
      openExternal: (url: string) => external.push(url),
      onIpc: (channel: string, listener: (event: unknown, url: string) => void) => ipc.set(channel, listener),
      offIpc: (channel: string) => ipc.delete(channel),
    } as unknown as SettingsWindowHost,
  };
}

after(() => {
  for (const service of services) service.dispose();
});

function make(overrides: Partial<Parameters<typeof createSettingsWindow>[0]> = {}): {
  service: SettingsWindowService;
  harness: ReturnType<typeof host>;
} {
  const harness = host();
  const service = createSettingsWindow({
    host: harness.host,
    preloadPath: '/preload/index.js',
    rendererDirectory: '/app/renderer',
    ...overrides,
  });
  services.push(service);
  return { service, harness };
}

describe('settings window lifecycle', () => {
  it('does not create a window until opened', () => {
    const { harness } = make();
    assert.equal(harness.created.length, 0);
  });

  it('creates one window on first open', () => {
    const { service, harness } = make();
    service.open();
    assert.equal(harness.created.length, 1);
  });

  it('reuses the same window on repeated opens', () => {
    const { service, harness } = make();
    service.open();
    service.open();
    service.open();
    assert.equal(harness.created.length, 1);
  });

  it('reports open state', () => {
    const { service } = make();
    assert.equal(service.isOpen(), false);
    service.open();
    assert.equal(service.isOpen(), true);
  });

  it('closes and clears the reference', () => {
    const { service, harness } = make();
    service.open();
    const win = harness.created[0];
    service.close();
    assert.ok(win?.closed);
    assert.equal(service.isOpen(), false);
  });

  it('recreates after the window is closed externally', () => {
    const { service, harness } = make();
    service.open();
    harness.created[0]?.emitClosed();
    assert.equal(service.isOpen(), false);
    service.open();
    assert.equal(harness.created.length, 2);
  });
});

describe('settings window loading', () => {
  it('loads the settings page from disk in packaged mode', () => {
    const { service, harness } = make();
    service.open();
    const win = harness.created[0];
    assert.ok(win?.loaded?.startsWith('file:'));
    assert.ok(win?.loaded?.includes('settings.html'));
  });

  it('loads from the dev server when a url is provided', () => {
    const { service, harness } = make({ rendererUrl: 'http://localhost:5173' });
    service.open();
    const win = harness.created[0];
    assert.equal(win?.loaded, 'url:http://localhost:5173/settings.html');
  });

  it('shows only once ready', () => {
    const { service, harness } = make();
    service.open();
    const win = harness.created[0];
    assert.equal(win?.shown, false);
    win?.ready();
    assert.equal(win?.shown, true);
  });
});

describe('settings window hardening', () => {
  it('applies the locked down web preferences', () => {
    const { service, harness } = make();
    service.open();
    const created = harness.created[0];
    assert.ok(created);
    const prefs = (created.options as { webPreferences?: Record<string, unknown> } | undefined)?.webPreferences;
    assert.ok(prefs);
    assert.equal(prefs.contextIsolation, true);
    assert.equal(prefs.nodeIntegration, false);
    assert.equal(prefs.sandbox, true);
    assert.equal(prefs.spellcheck, false);
  });

  it('denies new windows and routes them to the browser', () => {
    const { service, harness } = make();
    service.open();
    const win = harness.created[0];
    const decision = win?.openHandler?.({ url: 'https://example.com' });
    assert.deepEqual(decision, { action: 'deny' });
    assert.deepEqual(harness.external, ['https://example.com']);
  });

  it('opens external urls from the navigation guard', () => {
    const { service, harness } = make();
    service.open();
    const guard = harness.ipc.get('settings:navigate');
    assert.ok(guard);
    guard({}, 'https://evil.test');
    assert.deepEqual(harness.external, ['https://evil.test']);
  });

  it('keeps file urls inside the app', () => {
    const { service, harness } = make();
    service.open();
    harness.ipc.get('settings:navigate')?.({}, 'file:///app/settings.html');
    assert.equal(harness.external.length, 0);
  });

  it('removes its ipc listener on dispose', () => {
    const { service, harness } = make();
    service.open();
    assert.equal(harness.ipc.has('settings:navigate'), true);
    service.dispose();
    assert.equal(harness.ipc.has('settings:navigate'), false);
  });
});
