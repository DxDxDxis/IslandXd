/**
 * @file ipc-contract.ts
 * @description 主进程、preload 与渲染进程三方共享的 IPC 类型契约
 * @description 单一事实来源：所有通道名称、请求与响应类型在此定义，任一端改动都会在编译期暴露
 */

import type { IslandMorphState, IslandSnapshot, IslandLayout, IslandPanel } from './island-state';
import type { MusicSession, PlaybackCommand } from './music';
import type { LyricsDocument } from './lyrics';
import type { IslandNotice } from './notification';
import type { SettingsSchema, SettingsPatch } from './settings';
import type { WeatherReport, WeatherLocation } from './weather';
import type { StopwatchState, TimerState, TimerConfiguration, TimerKind } from './timer';
import type { ClipboardEntry } from './clipboard';
import type { SystemControlState, PerformanceSnapshot } from './systemcontrol';
import type { DisplayInfo } from './display';
import type { SoftBusSnapshot, SoftBusEnvelope } from './softbusView';

export interface IpcRequestMap {
  'island:snapshot': void;
  'island:morph': IslandMorphState;
  'island:layout:get': void;
  'island:layout:patch': Partial<IslandLayout>;
  'island:passthrough:set': boolean;
  'island:activate': void;
  'island:cycle': number;
  'island:panel': IslandPanel;

  'music:session': void;
  'music:command': PlaybackCommand;
  'lyrics:current': void;
  'lyrics:reload': void;

  'notification:recent': void;
  'notification:dismiss': string;

  'weather:report': void;
  'weather:location:set': WeatherLocation;
  'weather:refresh': void;

  'timer:state': void;
  'timer:start': { kind: TimerKind; minutes: number };
  'timer:pause': void;
  'timer:resume': void;
  'timer:reset': void;
  'softbus:snapshot': void;
  'softbus:announce': void;
  'softbus:pair:request': string;
  'softbus:pair:confirm': { deviceId: string; pin: string };
  'softbus:unpair': string;
  'softbus:send': { deviceId: string; kind: string; payload: unknown };
  'softbus:send-file': string;
  'softbus:pick-file': void;
  'stopwatch:state': void;
  'stopwatch:start': void;
  'stopwatch:toggle': void;
  'stopwatch:lap': void;
  'stopwatch:reset': void;
  'timer:skip': void;
  'timer:config:patch': Partial<TimerConfiguration>;

  'clipboard:recent': void;
  'clipboard:write': string;
  'clipboard:pin': string;
  'clipboard:remove': string;
  'clipboard:clear': void;

  'system:state': void;
  'system:volume:set': number;
  'system:mute:toggle': void;
  'system:brightness:set': number;
  'system:performance': void;

  'settings:get': void;
  'settings:patch': SettingsPatch;
  'settings:reset': void;

  'app:version': void;
  'app:displays': void;
  'app:open-log-dir': void;
}

export interface IpcResponseMap {
  'island:snapshot': IslandSnapshot;
  'island:morph': IslandSnapshot;
  'island:layout:get': IslandLayout;
  'island:layout:patch': IslandLayout;
  'island:passthrough:set': boolean;
  'island:activate': IslandMorphState;
  'island:cycle': IslandPanel;
  'island:panel': IslandPanel;

  'music:session': MusicSession | null;
  'music:command': boolean;
  'lyrics:current': LyricsDocument | null;
  'lyrics:reload': LyricsDocument | null;

  'notification:recent': IslandNotice[];
  'notification:dismiss': boolean;

  'weather:report': WeatherReport | null;
  'weather:location:set': WeatherReport | null;
  'weather:refresh': WeatherReport | null;

  'timer:state': TimerState;
  'timer:start': TimerState;
  'timer:pause': TimerState;
  'timer:resume': TimerState;
  'timer:reset': TimerState;
  'softbus:snapshot': SoftBusSnapshot;
  'softbus:send-file': boolean;
  'softbus:pick-file': boolean;
  'softbus:announce': void;
  'softbus:pair:request': { ok: true; pin: string } | { ok: false; detail: string };
  'softbus:pair:confirm': { ok: true } | { ok: false; detail: string };
  'softbus:unpair': boolean;
  'softbus:send': boolean;
  'stopwatch:state': StopwatchState;
  'stopwatch:start': StopwatchState;
  'stopwatch:toggle': StopwatchState;
  'stopwatch:lap': StopwatchState;
  'stopwatch:reset': StopwatchState;
  'timer:skip': TimerState;
  'timer:config:patch': TimerConfiguration;

  'clipboard:recent': ClipboardEntry[];
  'clipboard:write': boolean;
  'clipboard:pin': boolean;
  'clipboard:remove': boolean;
  'clipboard:clear': boolean;

  'system:state': SystemControlState;
  'system:volume:set': boolean;
  'system:mute:toggle': boolean;
  'system:brightness:set': boolean;
  'system:performance': PerformanceSnapshot;

  'settings:get': SettingsSchema;
  'settings:patch': SettingsSchema;
  'settings:reset': SettingsSchema;

  'app:version': string;
  'app:displays': DisplayInfo[];
  'app:open-log-dir': boolean;
}

export type IpcChannel = keyof IpcRequestMap;

export type IpcRequest<C extends IpcChannel> = IpcRequestMap[C];
export type IpcResponse<C extends IpcChannel> = IpcResponseMap[C];

export interface IpcEventMap {
  'island:state-changed': IslandSnapshot;
  'music:session-changed': MusicSession | null;
  'lyrics:changed': LyricsDocument | null;
  'notification:arrived': IslandNotice;
  'settings:changed': SettingsSchema;
  'weather:changed': WeatherReport | null;
  'timer:changed': TimerState;
  'stopwatch:changed': StopwatchState;
  'clipboard:changed': ClipboardEntry[];
  'system:changed': SystemControlState;
  'performance:changed': PerformanceSnapshot;
  'softbus:changed': SoftBusSnapshot;
  'softbus:message': SoftBusEnvelope;
}

export type IpcEventChannel = keyof IpcEventMap;

export const IPC_HOVER_CHANNEL = 'island:hover' as const;
export type HoverChannel = typeof IPC_HOVER_CHANNEL;

export const IPC_CHANNELS: readonly IpcChannel[] = [
  'island:snapshot',
  'island:morph',
  'island:layout:get',
  'island:layout:patch',
  'island:passthrough:set',
  'island:activate',
  'island:cycle',
  'island:panel',
  'music:session',
  'music:command',
  'lyrics:current',
  'lyrics:reload',
  'notification:recent',
  'notification:dismiss',
  'weather:report',
  'weather:location:set',
  'weather:refresh',
  'timer:state',
  'timer:start',
  'timer:pause',
  'timer:resume',
  'timer:reset',
  'softbus:snapshot',
  'softbus:announce',
  'softbus:pair:request',
  'softbus:pair:confirm',
  'softbus:unpair',
  'softbus:send',
  'softbus:send-file',
  'softbus:pick-file',
  'stopwatch:state',
  'stopwatch:start',
  'stopwatch:toggle',
  'stopwatch:lap',
  'stopwatch:reset',
  'timer:skip',
  'timer:config:patch',
  'clipboard:recent',
  'clipboard:write',
  'clipboard:pin',
  'clipboard:remove',
  'clipboard:clear',
  'system:state',
  'system:volume:set',
  'system:mute:toggle',
  'system:brightness:set',
  'system:performance',
  'settings:get',
  'settings:patch',
  'settings:reset',
  'app:version',
  'app:displays',
  'app:open-log-dir',
] as const;

export const IPC_EVENT_CHANNELS: readonly IpcEventChannel[] = [
  'island:state-changed',
  'music:session-changed',
  'lyrics:changed',
  'notification:arrived',
  'settings:changed',
  'weather:changed',
  'timer:changed',
  'stopwatch:changed',
  'clipboard:changed',
  'system:changed',
  'performance:changed',
] as const;
