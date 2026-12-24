/**
 * @file settingsWindow.ts
 * @description 设置窗口：独立 BrowserWindow，按需创建、单例复用
 */

import { join } from 'node:path';

export interface SettingsWindowService {
  open(): void;
  close(): void;
  isOpen(): boolean;
  dispose(): void;
}

export interface WindowLike {
  loadFile(path: string): Promise<void>;
  loadURL(url: string): Promise<void>;
  show(): void;
  focus(): void;
  restore(): void;
  close(): void;
  destroy(): void;
  isDestroyed(): boolean;
  isMinimized(): boolean;
  isVisible(): boolean;
  once(event: 'ready-to-show', listener: () => void): void;
  on(event: 'closed', listener: () => void): void;
  webContents: {
    setWindowOpenHandler(handler: (detail: { url: string }) => { action: 'deny' | 'allow' }): void;
  };
}

export interface SettingsWindowHost {
  create(options: {
    width: number;
    height: number;
    minWidth: number;
    minHeight: number;
    title: string;
    backgroundColor: string;
    /** Windows 11 的 Mica 材质，把桌面壁纸透进窗口，视觉上融入系统 */
    backgroundMaterial?: 'mica' | 'acrylic' | 'tabbed' | 'none' | 'auto';
    /** 材质不可用时的半透明兜底，避免退化成纯色块 */
    transparent?: boolean;
    vibrancy?: 'under-window' | 'content' | 'window';
    autoHideMenuBar: boolean;
    show: boolean;
    webPreferences: {
      preload: string;
      contextIsolation: boolean;
      nodeIntegration: boolean;
      sandbox: boolean;
      spellcheck: boolean;
    };
  }): WindowLike;
  openExternal(url: string): void;
  onIpc(channel: string, listener: (event: unknown, url: string) => void): void;
  offIpc(channel: string): void;
}

export interface SettingsWindowOptions {
  host: SettingsWindowHost;
  preloadPath: string;
  rendererDirectory: string;
  rendererUrl?: string;
  width?: number;
  height?: number;
}

export function createSettingsWindow(options: SettingsWindowOptions): SettingsWindowService {
  let window: WindowLike | null = null;
  const width = options.width ?? 760;
  const height = options.height ?? 560;

  function spawn(): WindowLike {
    const next = options.host.create({
      width,
      height,
      minWidth: 620,
      minHeight: 420,
      title: 'WinIsland 设置',
      // Windows 11 的 Mica：把桌面壁纸透进窗口背景，视觉上融入系统
      backgroundMaterial: 'mica',
      // 非 Win11 或 Mica 不可用时，靠这层半透明底兜住，不会变纯黑
      backgroundColor: '#1f1f22f0',
      transparent: true,
      vibrancy: 'under-window',
      autoHideMenuBar: true,
      show: false,
      webPreferences: {
        preload: options.preloadPath,
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
        spellcheck: false,
      },
    });

    next.webContents.setWindowOpenHandler(({ url }) => {
      options.host.openExternal(url);
      return { action: 'deny' };
    });

    if (options.rendererUrl) {
      void next.loadURL(`${options.rendererUrl}/settings.html`);
    } else {
      void next.loadFile(join(options.rendererDirectory, 'settings.html'));
    }

    next.once('ready-to-show', () => next.show());
    next.on('closed', () => {
      window = null;
    });

    return next;
  }

  const navigationGuard = (_event: unknown, url: string): void => {
    if (!url.startsWith('file:') && !url.startsWith('devtools:')) {
      options.host.openExternal(url);
    }
  };
  options.host.onIpc('settings:navigate', navigationGuard);

  return {
    open(): void {
      if (window && !window.isDestroyed()) {
        if (window.isMinimized()) window.restore();
        window.focus();
        return;
      }
      window = spawn();
    },
    close(): void {
      if (window && !window.isDestroyed()) window.close();
      window = null;
    },
    isOpen: () => Boolean(window && !window.isDestroyed()),
    dispose(): void {
      options.host.offIpc('settings:navigate');
      if (window && !window.isDestroyed()) window.destroy();
      window = null;
    },
  };
}

export function createElectronSettingsWindowHost(): SettingsWindowHost {
  const { BrowserWindow, ipcMain, shell } = require('electron') as typeof import('electron');
  return {
    create: (options) =>
      new BrowserWindow({
        ...options,
        webPreferences: { ...options.webPreferences },
      }) as unknown as WindowLike,
    openExternal: (url) => {
      void shell.openExternal(url);
    },
    onIpc: (channel, listener) => {
      ipcMain.on(channel, listener as (event: unknown, ...args: unknown[]) => void);
    },
    offIpc: (channel) => {
      ipcMain.removeAllListeners(channel);
    },
  };
}
