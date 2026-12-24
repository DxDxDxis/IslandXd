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

export interface IslandWindowService {
  readonly id: number;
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
}

function clampToDisplay(width: number, height: number): { width: number; height: number } {
  const display = screen.getPrimaryDisplay();
  const area = display.workArea;
  return {
    width: Math.min(width, area.width),
    height: Math.min(height, area.height),
  };
}

export function createIslandWindow(options: IslandWindowOptions): IslandWindowService {
  let layout: IslandLayout = { ...options.layout };
  let morph: IslandMorphState = 'idle';
  let panel: IslandPanel = 'now';
  let hovered = false;
  let passthrough = false;
  let interactive = false;
  let revision = 0;
  let hoverTimer: NodeJS.Timeout | null = null;
  let frame = clampToDisplay(...metricsArgs(morph, layout, panel));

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
    frame = clampToDisplay(...metricsArgs(morph, layout, panel));
    const bounds = frame;
    const display = screen.getPrimaryDisplay();
    const topOffset = layout.topAttach ? 4 : Math.round((display.workArea.height - bounds.height) / 2);
    const centeredX = Math.round(display.workArea.x + (display.workArea.width - bounds.width) / 2);

    window.setBounds(
      { x: centeredX, y: display.workArea.y + topOffset, width: bounds.width, height: bounds.height },
      animated && !layout.reduceMotion,
    );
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

  load();
  applyBounds(false);

  return {
    id: window.id,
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
      if (!window.isDestroyed()) window.destroy();
    },
  };
}
