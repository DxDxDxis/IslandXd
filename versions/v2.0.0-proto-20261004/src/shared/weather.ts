/**
 * @file weather.ts
 * @description 天气领域模型与 Open-Meteo 响应归一化
 */

export type WeatherCondition =
  | 'clear'
  | 'partly'
  | 'cloudy'
  | 'overcast'
  | 'fog'
  | 'drizzle'
  | 'rain'
  | 'snow'
  | 'thunder'
  | 'unknown';

export interface WeatherCurrent {
  temperature: number;
  apparentTemperature: number;
  humidity: number;
  windSpeed: number;
  condition: WeatherCondition;
  isDay: boolean;
}

export interface WeatherDaily {
  date: string;
  minimum: number;
  maximum: number;
  condition: WeatherCondition;
}

export interface WeatherReport {
  location: string;
  current: WeatherCurrent;
  daily: WeatherDaily[];
  fetchedAt: number;
}

export interface WeatherLocation {
  name: string;
  latitude: number;
  longitude: number;
}

const WEATHER_CODE_MAP: Record<number, WeatherCondition> = {
  0: 'clear',
  1: 'clear',
  2: 'partly',
  3: 'overcast',
  45: 'fog',
  48: 'fog',
  51: 'drizzle',
  53: 'drizzle',
  55: 'drizzle',
  56: 'drizzle',
  57: 'drizzle',
  61: 'rain',
  63: 'rain',
  65: 'rain',
  66: 'rain',
  67: 'rain',
  71: 'snow',
  73: 'snow',
  75: 'snow',
  77: 'snow',
  80: 'rain',
  81: 'rain',
  82: 'rain',
  85: 'snow',
  86: 'snow',
  95: 'thunder',
  96: 'thunder',
  99: 'thunder',
};

export function conditionFromCode(code: number): WeatherCondition {
  return WEATHER_CODE_MAP[code] ?? 'unknown';
}

export const WEATHER_ICON_BY_CONDITION: Record<WeatherCondition, string> = {
  clear: 'sun',
  partly: 'cloud-sun',
  cloudy: 'cloud',
  overcast: 'cloud',
  fog: 'wind',
  drizzle: 'rain',
  rain: 'rain',
  snow: 'snow',
  thunder: 'bolt',
  unknown: 'cloud',
};

export function formatTemperature(value: number): string {
  return `${Math.round(value)}°`;
}
