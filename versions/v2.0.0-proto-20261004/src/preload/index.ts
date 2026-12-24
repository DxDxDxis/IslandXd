/**
 * @file index.ts
 * @description preload 桥接层：仅暴露契约定义的能力，不泄漏 ipcRenderer 本身
 */

import { contextBridge, ipcRenderer } from 'electron';
import {
  IPC_CHANNELS,
  IPC_EVENT_CHANNELS,
  IPC_HOVER_CHANNEL,
  type IpcChannel,
  type IpcEventChannel,
  type IpcEventMap,
  type IpcRequest,
  type IpcResponse,
} from '../shared/ipc-contract';
import type { IslandPanel } from '../shared/island-state';
import type { PlaybackCommand } from '../shared/music';
import type { SettingsPatch } from '../shared/settings';
import type { TimerConfiguration, TimerKind } from '../shared/timer';
import type { WeatherLocation } from '../shared/weather';

const invoke = <C extends IpcChannel>(channel: C, request: IpcRequest<C>): Promise<IpcResponse<C>> =>
  ipcRenderer.invoke(channel, request) as Promise<IpcResponse<C>>;

const subscribe = <C extends IpcEventChannel>(
  channel: C,
  listener: (payload: IpcEventMap[C]) => void,
): (() => void) => {
  const wrapped = (_event: unknown, payload: IpcEventMap[C]): void => listener(payload);
  ipcRenderer.on(channel, wrapped);
  return () => ipcRenderer.removeListener(channel, wrapped);
};

const api = {
  channels: IPC_CHANNELS,
  eventChannels: IPC_EVENT_CHANNELS,

  island: {
    snapshot: () => invoke('island:snapshot', undefined),
    morph: (target: IpcRequest<'island:morph'>) => invoke('island:morph', target),
    panel: (panel: IslandPanel) => invoke('island:panel', panel),
    cycle: (delta: number) => invoke('island:cycle', delta),
    layout: () => invoke('island:layout:get', undefined),
    patchLayout: (patch: IpcRequest<'island:layout:patch'>) => invoke('island:layout:patch', patch),
    setPassthrough: (enabled: boolean) => invoke('island:passthrough:set', enabled),
    setHover: (hovered: boolean) => ipcRenderer.send(IPC_HOVER_CHANNEL, hovered),
    activate: () => invoke('island:activate', undefined),
  },

  music: {
    session: () => invoke('music:session', undefined),
    command: (command: PlaybackCommand) => invoke('music:command', command),
  },

  lyrics: {
    current: () => invoke('lyrics:current', undefined),
    reload: () => invoke('lyrics:reload', undefined),
  },

  notification: {
    recent: () => invoke('notification:recent', undefined),
    dismiss: (id: string) => invoke('notification:dismiss', id),
  },

  weather: {
    report: () => invoke('weather:report', undefined),
    setLocation: (location: WeatherLocation) => invoke('weather:location:set', location),
    refresh: () => invoke('weather:refresh', undefined),
  },

  timer: {
    state: () => invoke('timer:state', undefined),
    start: (kind: TimerKind, minutes: number) => invoke('timer:start', { kind, minutes }),
    pause: () => invoke('timer:pause', undefined),
    resume: () => invoke('timer:resume', undefined),
    reset: () => invoke('timer:reset', undefined),
    skip: () => invoke('timer:skip', undefined),
    patchConfig: (patch: Partial<TimerConfiguration>) => invoke('timer:config:patch', patch),
  },
  softbus: {
    snapshot: () => invoke('softbus:snapshot', undefined),
    announce: () => invoke('softbus:announce', undefined),
    requestPair: (deviceId: string) => invoke('softbus:pair:request', deviceId),
    confirmPair: (deviceId: string, pin: string) => invoke('softbus:pair:confirm', { deviceId, pin }),
    unpair: (deviceId: string) => invoke('softbus:unpair', deviceId),
    send: (deviceId: string, kind: string, payload: unknown) =>
      invoke('softbus:send', { deviceId, kind, payload }),
    sendFile: (deviceId: string) => invoke('softbus:send-file', deviceId),
    pickFile: () => invoke('softbus:pick-file', undefined),
  },
  stopwatch: {
    state: () => invoke('stopwatch:state', undefined),
    start: () => invoke('stopwatch:start', undefined),
    toggle: () => invoke('stopwatch:toggle', undefined),
    lap: () => invoke('stopwatch:lap', undefined),
    reset: () => invoke('stopwatch:reset', undefined),
  },

  clipboard: {
    recent: () => invoke('clipboard:recent', undefined),
    write: (content: string) => invoke('clipboard:write', content),
    pin: (id: string) => invoke('clipboard:pin', id),
    remove: (id: string) => invoke('clipboard:remove', id),
    clear: () => invoke('clipboard:clear', undefined),
  },

  system: {
    state: () => invoke('system:state', undefined),
    setVolume: (level: number) => invoke('system:volume:set', level),
    toggleMute: () => invoke('system:mute:toggle', undefined),
    setBrightness: (level: number) => invoke('system:brightness:set', level),
    performance: () => invoke('system:performance', undefined),
  },

  settings: {
    get: () => invoke('settings:get', undefined),
    patch: (patch: SettingsPatch) => invoke('settings:patch', patch),
    reset: () => invoke('settings:reset', undefined),
  },

  app: {
    version: () => invoke('app:version', undefined),
    openLogDirectory: () => invoke('app:open-log-dir', undefined),
    displays: () => invoke('app:displays', undefined),
  },

  on: {
    islandStateChanged: (listener: (payload: IpcEventMap['island:state-changed']) => void) =>
      subscribe('island:state-changed', listener),
    musicSessionChanged: (listener: (payload: IpcEventMap['music:session-changed']) => void) =>
      subscribe('music:session-changed', listener),
    lyricsChanged: (listener: (payload: IpcEventMap['lyrics:changed']) => void) =>
      subscribe('lyrics:changed', listener),
    notificationArrived: (listener: (payload: IpcEventMap['notification:arrived']) => void) =>
      subscribe('notification:arrived', listener),
    settingsChanged: (listener: (payload: IpcEventMap['settings:changed']) => void) =>
      subscribe('settings:changed', listener),
    weatherChanged: (listener: (payload: IpcEventMap['weather:changed']) => void) =>
      subscribe('weather:changed', listener),
    timerChanged: (listener: (payload: IpcEventMap['timer:changed']) => void) =>
      subscribe('timer:changed', listener),
    stopwatchChanged: (listener: (payload: IpcEventMap['stopwatch:changed']) => void) =>
      subscribe('stopwatch:changed', listener),
    clipboardChanged: (listener: (payload: IpcEventMap['clipboard:changed']) => void) =>
      subscribe('clipboard:changed', listener),
    systemChanged: (listener: (payload: IpcEventMap['system:changed']) => void) =>
      subscribe('system:changed', listener),
    performanceChanged: (listener: (payload: IpcEventMap['performance:changed']) => void) =>
      subscribe('performance:changed', listener),
    softbusChanged: (listener: (payload: IpcEventMap['softbus:changed']) => void) =>
      subscribe('softbus:changed', listener),
    softbusMessage: (listener: (payload: IpcEventMap['softbus:message']) => void) =>
      subscribe('softbus:message', listener),
  },
};

contextBridge.exposeInMainWorld('winisland', api);

export type WinIslandApi = typeof api;
