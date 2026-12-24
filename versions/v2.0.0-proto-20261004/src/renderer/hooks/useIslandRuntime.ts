/**
 * @file useIslandRuntime.ts
 * @description 渲染层运行时状态：把主进程推送的各路快照收敛为单一 React 状态源
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import type { IslandSnapshot, IslandPanel } from '../../shared/island-state';
import type { SoftBusSnapshot } from '../../shared/softbusView';
import type { MusicSession, PlaybackCommand } from '../../shared/music';
import type { LyricsDocument } from '../../shared/lyrics';
import type { IslandNotice } from '../../shared/notification';
import type { SettingsSchema, SettingsPatch } from '../../shared/settings';
import type { WeatherReport, WeatherLocation } from '../../shared/weather';
import type { TimerState, TimerConfiguration, TimerKind } from '../../shared/timer';
import type { ClipboardEntry } from '../../shared/clipboard';
import type { SystemControlState, PerformanceSnapshot } from '../../shared/systemcontrol';
import type { WinIslandApi } from '../../preload';

interface IslandRuntimeState {
  snapshot: IslandSnapshot | null;
  music: MusicSession | null;
  lyrics: LyricsDocument | null;
  notices: IslandNotice[];
  settings: SettingsSchema | null;
  weather: WeatherReport | null;
  timer: TimerState | null;
  clipboard: ClipboardEntry[];
  system: SystemControlState | null;
  performance: PerformanceSnapshot | null;
  softbus: SoftBusSnapshot | null;
}

const MAX_VISIBLE_NOTICES = 6;

function requireApi(): WinIslandApi | null {
  const candidate = window.winisland;
  if (!candidate || typeof candidate.island?.snapshot !== 'function') return null;
  return candidate;
}

const api: WinIslandApi | null = requireApi();

export const BRIDGE_UNAVAILABLE = 'preload bridge unavailable';

function safe<T>(promise: Promise<T>, apply: (value: T) => void): void {
  void promise.then(apply).catch(() => undefined);
}

export interface IslandRuntime extends IslandRuntimeState {
  morph(target: NonNullable<IslandSnapshot>['morph']): void;
  setPanel(panel: IslandPanel): void;
  cyclePanel(delta: number): void;
  command(command: PlaybackCommand): void;
  dismissNotice(id: string): void;
  patchSettings(patch: SettingsPatch): void;
  resetSettings(): void;
  setWeatherLocation(location: WeatherLocation): void;
  refreshWeather(): void;
  startTimer(kind: TimerKind, minutes: number): void;
  pauseTimer(): void;
  resumeTimer(): void;
  resetTimer(): void;
  skipTimer(): void;
  patchTimerConfig(patch: Partial<TimerConfiguration>): void;
  writeClipboard(content: string): void;
  pinClipboard(id: string): void;
  removeClipboard(id: string): void;
  clearClipboard(): void;
  setVolume(level: number): void;
  toggleMute(): void;
  setBrightness(level: number): void;
  reloadLyrics(): void;
  activate(): void;
  bridgeReady: boolean;
  announce(): void;
  requestPair(deviceId: string): Promise<string | null>;
  sendToDevice(deviceId: string, content: string): void;
  pickFile(): void;
  sendFileToDevice(deviceId: string): void;
  confirmPair(deviceId: string, pin: string): Promise<boolean>;
  unpair(deviceId: string): void;
}

export function useIslandRuntime(): IslandRuntime {
  const [snapshot, setSnapshot] = useState<IslandSnapshot | null>(null);
  const [music, setMusic] = useState<MusicSession | null>(null);
  const [lyrics, setLyrics] = useState<LyricsDocument | null>(null);
  const [notices, setNotices] = useState<IslandNotice[]>([]);
  const [settings, setSettings] = useState<SettingsSchema | null>(null);
  const [weather, setWeather] = useState<WeatherReport | null>(null);
  const [timer, setTimer] = useState<TimerState | null>(null);
  const [clipboard, setClipboard] = useState<ClipboardEntry[]>([]);
  const [system, setSystem] = useState<SystemControlState | null>(null);
  const [performance, setPerformance] = useState<PerformanceSnapshot | null>(null);
  const [softbus, setSoftbus] = useState<SoftBusSnapshot | null>(null);
  const alive = useRef(true);

  useEffect(() => {
    if (!api) return;
    alive.current = true;
    const guard = <T,>(apply: (value: T) => void) => (value: T): void => {
      if (alive.current) apply(value);
    };
    const disposers = [
      api.on.islandStateChanged(guard(setSnapshot)),
      api.on.musicSessionChanged(guard(setMusic)),
      api.on.lyricsChanged(guard(setLyrics)),
      api.on.notificationArrived(
        guard<IslandNotice>((next) => setNotices((prev) => [next, ...prev].slice(0, MAX_VISIBLE_NOTICES))),
      ),
      api.on.settingsChanged(guard(setSettings)),
      api.on.weatherChanged(guard(setWeather)),
      api.on.timerChanged(guard(setTimer)),
      api.on.clipboardChanged(guard(setClipboard)),
      api.on.systemChanged(guard(setSystem)),
      api.on.performanceChanged(guard(setPerformance)),
      api.on.softbusChanged(guard(setSoftbus)),
    ];

    safe(api.island.snapshot(), guard(setSnapshot));
    safe(api.music.session(), guard(setMusic));
    safe(api.lyrics.current(), guard(setLyrics));
    safe(api.notification.recent(), guard<IslandNotice[]>((next) => setNotices(next.slice(0, MAX_VISIBLE_NOTICES))));
    safe(api.settings.get(), guard(setSettings));
    safe(api.weather.report(), guard(setWeather));
    safe(api.timer.state(), guard(setTimer));
    safe(api.clipboard.recent(), guard(setClipboard));
    safe(api.system.state(), guard(setSystem));
    safe(api.system.performance(), guard(setPerformance));
    safe(api.softbus.snapshot(), guard(setSoftbus));

    return () => {
      alive.current = false;
      for (const dispose of disposers) dispose();
    };
  }, []);

  return useMemo(
    () => ({
      snapshot,
      music,
      lyrics,
      notices,
      settings,
      weather,
      timer,
      clipboard,
      system,
      performance,
      softbus,
      bridgeReady: Boolean(api),
      morph: (target) => void api?.island.morph(target),
      setPanel: (panel) => void api?.island.panel(panel),
      cyclePanel: (delta) => {
        if (!api) return;
        void api.island.cycle(delta);
      },
      activate: () => void api?.island.activate(),
      command: (command) => void api?.music.command(command),
      dismissNotice: (id) => {
        void api?.notification.dismiss(id);
        setNotices((prev) => prev.filter((notice) => notice.id !== id));
      },
      patchSettings: (patch) => void api?.settings.patch(patch),
      resetSettings: () => void api?.settings.reset(),
      setWeatherLocation: (location) => void api?.weather.setLocation(location),
      refreshWeather: () => void api?.weather.refresh(),
      startTimer: (kind, minutes) => void api?.timer.start(kind, minutes),
      pauseTimer: () => void api?.timer.pause(),
      resumeTimer: () => void api?.timer.resume(),
      resetTimer: () => void api?.timer.reset(),
      skipTimer: () => void api?.timer.skip(),
      patchTimerConfig: (patch) => void api?.timer.patchConfig(patch),
      writeClipboard: (content) => void api?.clipboard.write(content),
      pinClipboard: (id) => void api?.clipboard.pin(id),
      removeClipboard: (id) => void api?.clipboard.remove(id),
      clearClipboard: () => void api?.clipboard.clear(),
      setVolume: (level) => void api?.system.setVolume(level),
      toggleMute: () => void api?.system.toggleMute(),
      setBrightness: (level) => void api?.system.setBrightness(level),
      reloadLyrics: () => void api?.lyrics.reload(),
      announce: () => void api?.softbus.announce(),
      sendToDevice: (deviceId, content) => void api?.softbus.send(deviceId, 'clipboard', { content }),
      pickFile: () => void api?.softbus.pickFile(),
      sendFileToDevice: (deviceId) => void api?.softbus.sendFile(deviceId),
      requestPair: async (deviceId) => {
        if (!api) return null;
        const result = await api.softbus.requestPair(deviceId);
        return result.ok ? result.pin : null;
      },
      confirmPair: async (deviceId, pin) => {
        if (!api) return false;
        const result = await api.softbus.confirmPair(deviceId, pin);
        return result.ok;
      },
      unpair: (deviceId) => void api?.softbus.unpair(deviceId),
    }),
    [snapshot, music, lyrics, notices, settings, weather, timer, clipboard, system, performance],
  );
}
