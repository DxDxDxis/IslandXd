/**
 * @file index.ts
 * @description IPC 处理器装配：将领域服务与类型化通道绑定
 */

import { app, dialog } from 'electron';
import { shell } from 'electron';
import { registerHandlers, type HandlerRegistry } from './registry';
import type { IslandWindowService } from '../window/islandWindow';
import { registerSmtcBridge, type SmtcService } from '../music/smtcService';
import type { LyricsService } from '../music/lyricsService';
import { registerNotificationBridge, type NotificationService } from '../notification/notificationService';
import type { SettingsStore } from '../config/store';
import type { WeatherService } from '../weather/weatherService';
import type { TimerService } from '../timer/timerService';
import type { StopwatchService } from '../timer/stopwatchService';
import type { SoftBusServiceLike } from '../softbus/handlers';
import type { ClipboardService } from '../clipboard/clipboardService';
import type { SystemControlService } from '../systemcontrol/systemControlService';
import { applyPatch } from '../../shared/settings';
import type { IslandMorphState, IslandPanel } from '../../shared/island-state';
import { LOG_DIRECTORY } from '../constants';

export interface RegisterIpcOptions {
  island: IslandWindowService;
  music: SmtcService;
  lyrics: LyricsService;
  notifications: NotificationService;
  weather: WeatherService;
  timer: TimerService;
  stopwatch: StopwatchService;
  softbus: SoftBusServiceLike;
  clipboard: ClipboardService;
  systemControl: SystemControlService;
  settings: SettingsStore;
}

export function registerIpcHandlers(options: RegisterIpcOptions): () => void {
  const {
    island,
    music,
    lyrics,
    notifications,
    weather,
    timer,
    stopwatch,
    softbus,
    clipboard,
    systemControl,
    settings,
  } =
    options;
  const unregisterNotificationBridge = registerNotificationBridge(notifications);
  const unregisterMusicBridge = registerSmtcBridge((command) => music.command(command));

  const registry: HandlerRegistry = {
    'island:snapshot': () => island.snapshot(),
    'island:morph': (_event, next: IslandMorphState) => island.morph(next),
    'island:panel': (_event, panel: IslandPanel) => {
      island.setPanel(panel);
      return island.snapshot().panel;
    },
    'island:layout:get': () => settings.get().appearance.layout,
    'island:layout:patch': (_event, patch) => {
      const next = settings.patch({
        appearance: { layout: { ...settings.get().appearance.layout, ...patch } },
      });
      island.setLayout(next.appearance.layout);
      return next.appearance.layout;
    },
    'island:activate': () => island.activate(),
    'island:cycle': (_event, delta: number) => island.cyclePanel(delta),
    'island:passthrough:set': (_event, enabled: boolean) => {
      island.setPassthrough(enabled);
      return island.snapshot().passthrough;
    },

    'music:session': () => music.session(),
    'music:command': (_event, command) => music.command(command),
    'lyrics:current': () => lyrics.current(),
    'lyrics:reload': () => lyrics.reload(),

    'notification:recent': () => notifications.recent(),
    'notification:dismiss': (_event, id: string) => notifications.dismiss(id),

    'weather:report': () => weather.report(),
    'weather:location:set': (_event, location) => weather.setLocation(location),
    'weather:refresh': () => weather.refresh(),

    'timer:state': () => timer.state(),
    'timer:start': (_event, request) => timer.start(request.kind, request.minutes),
    'timer:pause': () => timer.pause(),
    'timer:resume': () => timer.resume(),
    'timer:reset': () => timer.reset(),
    'timer:skip': () => timer.skip(),
    'timer:config:patch': (_event, patch) => timer.patchConfig(patch),
    'softbus:snapshot': () => softbus.snapshot(),
    'softbus:announce': () => {
      softbus.announce();
    },
    'softbus:pair:request': (_event, deviceId: string) => softbus.requestPair(deviceId),
    'softbus:pair:confirm': (_event, request) => softbus.confirmPair(request.deviceId, request.pin),
    'softbus:unpair': (_event, deviceId: string) => softbus.unpair(deviceId),
    'softbus:send': (_event, request) => softbus.send(request.deviceId, request.kind, request.payload),
    'softbus:send-file': async (_event, deviceId: string) => {
      const picked = await dialog.showOpenDialog({ properties: ['openFile', 'multiSelections'] });
      if (picked.canceled || picked.filePaths.length === 0) return false;
      for (const filePath of picked.filePaths) {
        softbus.send(deviceId, 'file', { path: filePath });
      }
      return true;
    },
    'softbus:pick-file': async () => {
      const picked = await dialog.showOpenDialog({ properties: ['openFile', 'multiSelections'] });
      return !picked.canceled && picked.filePaths.length > 0;
    },
    'stopwatch:state': () => stopwatch.state(),
    'stopwatch:start': () => stopwatch.start(),
    'stopwatch:toggle': () => stopwatch.toggle(),
    'stopwatch:lap': () => stopwatch.lap(),
    'stopwatch:reset': () => stopwatch.reset(),

    'clipboard:recent': () => clipboard.recent(),
    'clipboard:write': (_event, content: string) => clipboard.write(content),
    'clipboard:pin': (_event, id: string) => clipboard.pin(id),
    'clipboard:remove': (_event, id: string) => clipboard.remove(id),
    'clipboard:clear': () => clipboard.clear(),

    'system:state': () => systemControl.state(),
    'system:volume:set': (_event, level: number) => systemControl.setVolume(level),
    'system:mute:toggle': () => systemControl.toggleMute(),
    'system:brightness:set': (_event, level: number) => systemControl.setBrightness(level),
    'system:performance': () => systemControl.performance(),

    'settings:get': () => settings.get(),
    'settings:patch': (_event, patch) => settings.patch(applyPatch(settings.get(), patch)),
    'settings:reset': () => settings.reset(),

    'app:version': () => app.getVersion(),
    'app:displays': () => island.displays(),
    'app:open-log-dir': () => {
      shell.openPath(LOG_DIRECTORY);
      return true;
    },
  };

  const unregister = registerHandlers(registry);
  return () => {
    unregister();
    unregisterNotificationBridge();
    unregisterMusicBridge();
  };
}
