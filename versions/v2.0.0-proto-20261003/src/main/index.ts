/**
 * @file index.ts
 * @description Electron 主进程入口：装配窗口、领域服务、IPC 与托盘
 */

import { app, clipboard, shell } from 'electron';
import { join } from 'node:path';
import { existsSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { hostname } from 'node:os';

import { createSettingsStore } from './config/store';
import { createIslandWindow } from './window/islandWindow';
import { createElectronSettingsWindowHost, createSettingsWindow } from './window/settingsWindow';
import { createSmtcService, type SmtcBridge } from './music/smtcService';
import { createLyricsService } from './music/lyricsService';
import { createNotificationService } from './notification/notificationService';
import { createWeatherService } from './weather/weatherService';
import { createTimerService } from './timer/timerService';
import { createStopwatchService } from './timer/stopwatchService';
import { createSoftBusRuntime } from './softbus/handlers';
import { createClipboardService } from './clipboard/clipboardService';
import { createSystemControlService } from './systemcontrol/systemControlService';
import { createPluginHost } from './plugin/host';
import { registerIpcHandlers } from './ipc';
import { createTray } from './services/tray';
import { installRendererResilience, installResilience, logLine } from './resilience';
import {
  CACHE_DIRECTORY,
  DATA_ROOT,
  LOG_DIRECTORY,
  PLUGIN_DIRECTORY,
  SETTINGS_DIRECTORY,
} from './constants';
import type { IslandSnapshot } from '../shared/island-state';

let island: ReturnType<typeof createIslandWindow> | null = null;

const requireOptional = createRequire(__filename);

installResilience();

function resolveSmtcBridge(): SmtcBridge | null {
  try {
    const helper = requireOptional('@winisland/windows-smtc-helper') as SmtcBridge | undefined;
    return helper && typeof helper.read === 'function' ? helper : null;
  } catch {
    return null;
  }
}

function bootstrap(): void {
  for (const directory of [DATA_ROOT, SETTINGS_DIRECTORY, PLUGIN_DIRECTORY, LOG_DIRECTORY, CACHE_DIRECTORY]) {
    if (!existsSync(directory)) mkdirSync(directory, { recursive: true });
  }

  const store = createSettingsStore({ directory: SETTINGS_DIRECTORY });
  const initial = store.get();

  const devServerUrl = process.env.ELECTRON_RENDERER_URL;

  const window = createIslandWindow({
    preloadPath: join(__dirname, '../preload/index.js'),
    rendererFile: join(__dirname, '../renderer/island.html'),
    rendererUrl: devServerUrl ? `${devServerUrl}/island.html` : undefined,
    layout: initial.appearance.layout,
    onSnapshotChanged: (snapshot: IslandSnapshot) => {
      window.send('island:state-changed', snapshot);
    },
  });
  island = window;

  const music = createSmtcService({ target: window, bridge: resolveSmtcBridge() });

  const lyrics = createLyricsService({
    target: window,
    provider: initial.music.lyricProvider,
    apiBase: initial.music.lyricApiBase,
    translationEnabled: initial.music.showLyrics,
  });

  const notifications = createNotificationService({
    target: window,
    ttlMs: initial.notification.dwellSeconds * 1000,
    maxRetained: initial.notification.maxRetained,
  });

  const weather = createWeatherService({
    target: window,
    location: initial.weather.location,
    intervalMs: Math.max(5, initial.weather.autoRefreshMinutes) * 60_000,
  });

  const timer = createTimerService({
    target: window,
    configuration: initial.timer,
    onFinished: (state) => {
      notifications.publish({
        title: state.label === 'reminder' ? '该休息了' : '计时结束',
        body: state.label === 'reminder' ? '离开屏幕活动一下' : `${state.label} 已完成`,
        application: 'WinIsland',
        origin: 'synthetic',
      });
    },
  });

  const clipboardHistory = createClipboardService({
    target: window,
    maxEntries: initial.clipboard.maxEntries,
    reader: () => clipboard.readText(),
    writer: (content: string) => clipboard.writeText(content),
  });
  const systemControl = createSystemControlService({ target: window });

  const plugins = createPluginHost({
    directory: PLUGIN_DIRECTORY,
    settings: () => store.get(),
    subscribeSettings: (listener) => store.subscribe(listener),
    publishNotice: (input) => notifications.publish({ ...input, origin: 'plugin' }),
    mediaCommand: (command) => music.command(command),
    morph: (target) => {
      window.morph(target);
    },
  });

  const stopwatch = createStopwatchService({ target: window });

  const softbusRuntime = createSoftBusRuntime({
    target: window,
    deviceId: `win-${app.getName()}-${process.env.USERNAME ?? 'pc'}`.toLowerCase(),
    deviceName: hostname() || 'WinIsland PC',
    enabled: initial.softbus?.enabled ?? true,
  });
  const softbus = softbusRuntime.api;

  const disposeIpc = registerIpcHandlers({
    island: window,
    music,
    lyrics,
    notifications,
    weather,
    timer,
    stopwatch,
    softbus,
    clipboard: clipboardHistory,
    systemControl,
    settings: store,
  });

  async function bootstrapPlugins(): Promise<void> {
    const granted = initial.plugin.grantedCapabilities;
    for (const record of plugins.discovered()) {
      if (record.state === 'quarantined') {
        notifications.publish({
          title: '插件被隔离',
          body: `${record.manifest.id}：${record.error ?? '清单校验失败'}`,
          application: 'WinIsland',
          origin: 'synthetic',
        });
        continue;
      }
      const allow = granted[record.manifest.id] ?? record.manifest.capabilities;
      if (allow.length === 0) continue;
      plugins.grant(record.manifest.id, allow);
      const started = await plugins.start(record.manifest.id);
      if (!started) {
        notifications.publish({
          title: '插件启动失败',
          body: `${record.manifest.id}：${record.error ?? '未知错误'}`,
          application: 'WinIsland',
          origin: 'synthetic',
        });
      }
    }
  }

  music.onSessionChanged((session) => {
    lyrics.sync(session);
  });

  store.subscribe((next) => {
    island?.setLayout(next.appearance.layout);
    lyrics.configure(next.music.lyricProvider, next.music.lyricApiBase, next.music.showLyrics);
    timer.patchConfig(next.timer);
    window.send('settings:changed', next);
  });

  music.start();
  if (initial.weather.enabled) weather.start();
  if (initial.clipboard.enabled) clipboardHistory.start();
  systemControl.start();
  softbusRuntime.service.start();

  const settingsWindow = createSettingsWindow({
    host: createElectronSettingsWindowHost(),
    preloadPath: join(__dirname, '../preload/index.js'),
    rendererDirectory: join(__dirname, '../renderer'),
    rendererUrl: devServerUrl,
  });

  const tray = createTray({
    island: window,
    onOpenSettings: () => {
      settingsWindow.open();
    },
    onQuit: () => {
      app.quit();
    },
  });

  app.on('before-quit', () => {
    disposeIpc();
    void plugins.dispose();
    timer.dispose();
    stopwatch.dispose();
    softbusRuntime.dispose();
    systemControl.dispose();
    clipboardHistory.dispose();
    lyrics.dispose();
    weather.dispose();
    notifications.dispose();
    music.dispose();
    settingsWindow.dispose();
    tray.dispose();
    window.dispose();
  });

  void bootstrapPlugins();

  window.show();
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    island?.activate();
  });

  void app.whenReady().then(() => {
    app.setAppUserModelId('com.winisland.desktop');
    installRendererResilience(app);
    try {
      bootstrap();
    } catch (error) {
      logLine('error', `bootstrap failed: ${error instanceof Error ? (error.stack ?? error.message) : String(error)}`);
    }

    app.on('activate', () => {
      island?.show();
    });
  });

  app.on('window-all-closed', () => {
    island?.hide();
  });

  app.on('web-contents-created', (_event, contents) => {
    contents.setWindowOpenHandler(({ url }) => {
      void shell.openExternal(url);
      return { action: 'deny' };
    });
  });
}
