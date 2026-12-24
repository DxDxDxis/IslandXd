/**
 * @file islandWindow.ts
 * @description 灵动岛窗口服务：无边框透明置顶窗口、形态驱动的尺寸迁移与鼠标穿透管理
 */

import { BrowserWindow, screen, ipcMain } from 'electron';
import {
  canMorph,
  expandPath,
  metricsFor,
  nextMorphOnActivate,
  nextPanel,
  type IslandLayout,
  type IslandMorphState,
  type IslandPanel,
  type IslandSnapshot,
} from '../../shared/island-state';
import { HOVER_INTENT_DELAY_MS } from '../constants';
import { IPC_HOVER_CHANNEL, type IpcEventChannel, type IpcEventMap } from '../../shared/ipc-contract';
import { placeInArea, selectDisplay, type DisplayInfo } from '../../shared/display';

export interface ScreenHost {
  list(): DisplayInfo[];
  on(event: 'display-added' | 'display-removed' | 'display-metrics-changed', listener: () => void): void;
  off(event: 'display-added' | 'display-removed' | 'display-metrics-changed', listener: () => void): void;
}

export function createElectronScreenHost(): ScreenHost {
  return {
    list(): DisplayInfo[] {
      return screen.getAllDisplays().map((display, index) => ({
        id: String(display.id),
        label: display.label || `显示器 ${index + 1}`,
        bounds: {
          x: display.bounds.x,
          y: display.bounds.y,
          width: display.bounds.width,
          height: display.bounds.height,
        },
        workArea: {
          x: display.workArea.x,
          y: display.workArea.y,
          width: display.workArea.width,
          height: display.workArea.height,
        },
        primary: display.id === screen.getPrimaryDisplay().id,
      }));
    },
    on(event, listener): void {
      if (event === 'display-added') screen.on('display-added', listener);
      else if (event === 'display-removed') screen.on('display-removed', listener);
      else screen.on('display-metrics-changed', listener);
    },
    off(event, listener): void {
      if (event === 'display-added') screen.off('display-added', listener);
      else if (event === 'display-removed') screen.off('display-removed', listener);
      else screen.off('display-metrics-changed', listener);
    },
  };
}

export interface IslandWindowService {
  readonly id: number;
  displays(): DisplayInfo[];
  relocate(monitorDevice: string): void;
  send(channel: IpcEventChannel, payload: IpcEventMap[IpcEventChannel]): void;
  show(): void;
  hide(): void;
  morph(next: IslandMorphState): IslandSnapshot;
  setPanel(panel: IslandPanel): void;
  activate(): IslandMorphState;
  cyclePanel(delta: number): IslandPanel;
  setPassthrough(enabled: boolean): void;
  setLayout(layout: IslandLayout): void;
  snapshot(): IslandSnapshot;
  dispose(): void;
}

export interface IslandWindowOptions {
  preloadPath: string;
  rendererUrl?: string;
  rendererFile?: string;
  layout: IslandLayout;
  onSnapshotChanged(snapshot: IslandSnapshot): void;
  screen?: ScreenHost;
}

export function createIslandWindow(options: IslandWindowOptions): IslandWindowService {
  let layout: IslandLayout = { ...options.layout };
  let morph: IslandMorphState = 'idle';
  let panel: IslandPanel = 'now';
  let hovered = false;
  let passthrough = false;
  let interactive = false;
  const screenHost: ScreenHost = options.screen ?? createElectronScreenHost();
  let revision = 0;
  let hoverTimer: NodeJS.Timeout | null = null;
  let frame = { width: 320, height: 64 };

  function activeDisplay(): DisplayInfo | null {
    return selectDisplay(screenHost.list(), layout.monitorDevice);
  }

  function metricsArgs(state: IslandMorphState, conf: IslandLayout, active: IslandPanel): [number, number] {
    const raw = metricsFor(state, conf, active);
    return [raw.width, raw.height];
  }

  const window = new BrowserWindow({
    width: 320,
    height: 64,
    transparent: true,
    frame: false,
    resizable: false,
    movable: false,
    hasShadow: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    focusable: false,
    roundedCorners: false,
    backgroundColor: '#00000000',
    title: 'WinIsland',
    webPreferences: {
      preload: options.preloadPath,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
      backgroundThrottling: false,
    },
  });

  window.setAlwaysOnTop(true, 'status');
  window.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  window.setIgnoreMouseEvents(true, { forward: true });

  function emit(): IslandSnapshot {
    revision += 1;
    const snapshot: IslandSnapshot = {
      morph,
      panel,
      hovered,
      passthrough,
      layout: { ...layout },
      width: frame.width,
      height: frame.height,
      radius: metricsFor(morph, layout, panel).radius,
      revision,
    };
    options.onSnapshotChanged(snapshot);
    return snapshot;
  }

  function applyInteraction(): void {
    if (window.isDestroyed()) return;
    const shouldCapture = morph === 'expanded' || interactive || hovered || !passthrough;
    if (shouldCapture) window.setIgnoreMouseEvents(false);
    else window.setIgnoreMouseEvents(true, { forward: true });
  }

  function applyBounds(animated: boolean): void {
    if (window.isDestroyed()) return;
    const display = activeDisplay();
    const [width, height] = metricsArgs(morph, layout, panel);
    const area = display?.workArea ?? { x: 0, y: 0, width: 1920, height: 1080 };
    frame = placeInArea(width, height, area, layout.topAttach);
    window.setBounds(frame, animated && !layout.reduceMotion);
    window.setOpacity(Math.min(1, Math.max(0.1, layout.opacity / 100)));
  }

  function load(): void {
    if (options.rendererUrl) {
      void window.loadURL(options.rendererUrl);
      return;
    }
    if (options.rendererFile) {
      void window.loadFile(options.rendererFile);
    }
  }

  const hoverHandler = (_event: Electron.IpcMainEvent, next: boolean): void => {
    if (hoverTimer) {
      clearTimeout(hoverTimer);
      hoverTimer = null;
    }
    if (next === hovered) return;
    if (!next) {
      hovered = false;
      applyInteraction();
      emit();
      return;
    }
    hoverTimer = setTimeout(() => {
      hovered = true;
      applyInteraction();
      emit();
    }, HOVER_INTENT_DELAY_MS);
  };
  ipcMain.on(IPC_HOVER_CHANNEL, hoverHandler);

  const displayListener = (): void => {
    if (window.isDestroyed()) return;
    applyBounds(false);
    emit();
  };
  screenHost.on('display-added', displayListener);
  screenHost.on('display-removed', displayListener);
  screenHost.on('display-metrics-changed', displayListener);

  load();
  applyBounds(false);

  return {
    id: window.id,
    displays: () => screenHost.list(),
    relocate(monitorDevice: string): void {
      layout = { ...layout, monitorDevice };
      applyBounds(false);
      emit();
    },
    send(channel: IpcEventChannel, payload: IpcEventMap[IpcEventChannel]): void {
      if (window.isDestroyed()) return;
      window.webContents.send(channel, payload);
    },
    show(): void {
      if (window.isDestroyed()) return;
      applyInteraction();
      applyBounds(false);
      if (!window.isVisible()) window.showInactive();
    },
    hide(): void {
      if (!window.isDestroyed() && window.isVisible()) window.hide();
    },
    morph(next: IslandMorphState): IslandSnapshot {
      if (!canMorph(morph, next)) return emit();
      morph = next;
      applyInteraction();
      applyBounds(true);
      return emit();
    },
    activate(): IslandMorphState {
      const target = nextMorphOnActivate(morph);
      if (canMorph(morph, target)) morph = target;
      else {
        for (const step of expandPath(morph)) {
          if (canMorph(morph, step)) morph = step;
        }
      }
      interactive = morph === 'expanded';
      applyInteraction();
      applyBounds(true);
      emit();
      return morph;
    },
    setPanel(next: IslandPanel): void {
      if (panel === next) return;
      panel = next;
      applyBounds(true);
      emit();
    },
    cyclePanel(delta: number): IslandPanel {
      panel = nextPanel(panel, delta);
      applyBounds(true);
      emit();
      return panel;
    },
    setPassthrough(enabled: boolean): void {
      passthrough = enabled;
      applyInteraction();
      emit();
    },
    setLayout(next: IslandLayout): void {
      layout = { ...next };
      applyBounds(false);
      emit();
    },
    snapshot(): IslandSnapshot {
      const raw = metricsFor(morph, layout, panel);
      return {
        morph,
        panel,
        hovered,
        passthrough,
        layout: { ...layout },
        width: frame.width,
        height: frame.height,
        radius: raw.radius,
        revision,
      };
    },
    dispose(): void {
      if (hoverTimer) clearTimeout(hoverTimer);
      ipcMain.removeListener(IPC_HOVER_CHANNEL, hoverHandler);
      screenHost.off('display-added', displayListener);
      screenHost.off('display-removed', displayListener);
      screenHost.off('display-metrics-changed', displayListener);
      if (!window.isDestroyed()) window.destroy();
    },
  };
}
