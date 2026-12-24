/**
 * @file weatherService.ts
 * @description 天气服务：Open-Meteo 拉取、缓存与广播
 * @description 网络失败时保留上一次成功结果，不把界面打成空状态
 */

import type { WeatherLocation, WeatherReport } from '../../shared/weather';
import { conditionFromCode } from '../../shared/weather';
import type { IpcEventChannel, IpcEventMap } from '../../shared/ipc-contract';

export interface BroadcastTarget {
  send(channel: IpcEventChannel, payload: IpcEventMap[IpcEventChannel]): void;
}

export interface WeatherService {
  report(): WeatherReport | null;
  setLocation(location: WeatherLocation): Promise<WeatherReport | null>;
  refresh(): Promise<WeatherReport | null>;
  start(): void;
  dispose(): void;
}

export interface WeatherServiceOptions {
  target: BroadcastTarget;
  location: WeatherLocation;
  intervalMs?: number;
  fetcher?: typeof fetch;
}

const OPEN_METEO = 'https://api.open-meteo.com/v1/forecast';

function buildUrl(location: WeatherLocation): string {
  const params = new URLSearchParams({
    latitude: location.latitude.toFixed(4),
    longitude: location.longitude.toFixed(4),
    current: 'temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code,is_day',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min',
    forecast_days: '5',
    timezone: 'auto',
  });
  return `${OPEN_METEO}?${params.toString()}`;
}

interface JsonResponse {
  ok: boolean;
  status: number;
  json(): Promise<unknown>;
}

interface OpenMeteoResponse {
  current?: {
    temperature_2m?: number;
    apparent_temperature?: number;
    relative_humidity_2m?: number;
    wind_speed_10m?: number;
    weather_code?: number;
    is_day?: number;
  };
  daily?: {
    time?: string[];
    weather_code?: number[];
    temperature_2m_max?: number[];
    temperature_2m_min?: number[];
  };
}

function normalize(raw: OpenMeteoResponse, location: WeatherLocation): WeatherReport | null {
  const current = raw.current;
  if (!current || typeof current.temperature_2m !== 'number') return null;
  const daily = raw.daily;
  const times = daily?.time ?? [];
  const highs = daily?.temperature_2m_max ?? [];
  const lows = daily?.temperature_2m_min ?? [];
  const codes = daily?.weather_code ?? [];

  return {
    location: location.name,
    current: {
      temperature: current.temperature_2m,
      apparentTemperature: current.apparent_temperature ?? current.temperature_2m,
      humidity: current.relative_humidity_2m ?? 0,
      windSpeed: current.wind_speed_10m ?? 0,
      condition: conditionFromCode(current.weather_code ?? -1),
      isDay: current.is_day !== 0,
    },
    daily: times.map((date, index) => ({
      date,
      maximum: highs[index] ?? 0,
      minimum: lows[index] ?? 0,
      condition: conditionFromCode(codes[index] ?? -1),
    })),
    fetchedAt: Date.now(),
  };
}

export function createWeatherService(options: WeatherServiceOptions): WeatherService {
  const { target } = options;
  const intervalMs = options.intervalMs ?? 15 * 60_000;
  const doFetch = options.fetcher ?? ((...args: Parameters<typeof fetch>) => fetch(...args));

  let location = options.location;
  let cached: WeatherReport | null = null;
  let timer: NodeJS.Timeout | null = null;
  let inFlight = false;

  async function pull(): Promise<WeatherReport | null> {
    if (inFlight) return cached;
    inFlight = true;
    try {
      const response = (await doFetch(buildUrl(location), {
        signal: AbortSignal.timeout(8000),
      })) as unknown as JsonResponse;
      if (!response.ok) return cached;
      const json = (await response.json()) as OpenMeteoResponse;
      const next = normalize(json, location);
      if (next) {
        cached = next;
        target.send('weather:changed', next);
      }
      return cached;
    } catch {
      return cached;
    } finally {
      inFlight = false;
    }
  }

  return {
    report: () => cached,
    async setLocation(next: WeatherLocation): Promise<WeatherReport | null> {
      location = next;
      cached = null;
      return pull();
    },
    refresh: pull,
    start(): void {
      void pull();
      if (timer) return;
      timer = setInterval(() => void pull(), intervalMs);
      timer.unref?.();
    },
    dispose(): void {
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
      cached = null;
    },
  };
}
