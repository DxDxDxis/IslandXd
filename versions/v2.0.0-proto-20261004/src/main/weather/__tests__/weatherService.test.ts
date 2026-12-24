/**
 * @file weatherService.test.ts
 * @description 天气服务测试：归一化、失败保留、位置切换与广播
 */

import assert from 'node:assert/strict';
import { after, describe, it } from 'node:test';

import { createWeatherService, type WeatherService } from '../weatherService';
import type { IpcEventChannel, IpcEventMap } from '../../../shared/ipc-contract';

const services: WeatherService[] = [];

function sink(): { send(channel: IpcEventChannel, payload: IpcEventMap[IpcEventChannel]): void; count: number } {
  const state = { count: 0 };
  return {
    get count() {
      return state.count;
    },
    send() {
      state.count += 1;
    },
  } as { send(channel: IpcEventChannel, payload: IpcEventMap[IpcEventChannel]): void; count: number };
}

const LOCATION = { name: '北京', latitude: 39.9042, longitude: 116.4074 };

const GOOD_PAYLOAD = {
  current: {
    temperature_2m: 23.4,
    apparent_temperature: 25.1,
    relative_humidity_2m: 61,
    wind_speed_10m: 12.5,
    weather_code: 61,
    is_day: 1,
  },
  daily: {
    time: ['2026-10-03', '2026-10-04', '2026-10-05'],
    weather_code: [61, 0, 71],
    temperature_2m_max: [26, 28, 19],
    temperature_2m_min: [15, 16, 8],
  },
};

function fetcher(status: number, body: unknown): typeof fetch {
  return (async () =>
    ({
      ok: status >= 200 && status < 300,
      status,
      json: async () => body,
    }) as unknown as Response) as unknown as typeof fetch;
}

after(() => {
  for (const service of services) service.dispose();
});

describe('weather service', () => {
  it('starts empty', () => {
    const service = createWeatherService({ target: sink(), location: LOCATION, fetcher: fetcher(200, GOOD_PAYLOAD) });
    services.push(service);
    assert.equal(service.report(), null);
  });

  it('normalizes an open-meteo payload', async () => {
    const service = createWeatherService({ target: sink(), location: LOCATION, fetcher: fetcher(200, GOOD_PAYLOAD) });
    services.push(service);
    const report = await service.refresh();
    assert.ok(report);
    assert.equal(report.location, '北京');
    assert.equal(report.current.temperature, 23.4);
    assert.equal(report.current.condition, 'rain');
    assert.equal(report.current.isDay, true);
    assert.equal(report.daily.length, 3);
    assert.equal(report.daily[1]?.condition, 'clear');
    assert.equal(report.daily[2]?.condition, 'snow');
  });

  it('keeps the last good report when the network fails', async () => {
    let broken = false;
    const service = createWeatherService({
      target: sink(),
      location: LOCATION,
      fetcher: (async () => {
        if (broken) throw new Error('offline');
        return { ok: true, status: 200, json: async () => GOOD_PAYLOAD } as unknown as Response;
      }) as unknown as typeof fetch,
    });
    services.push(service);
    await service.refresh();
    const first = service.report();
    broken = true;
    const second = await service.refresh();
    assert.ok(second);
    assert.equal(second.current.temperature, first?.current.temperature);
  });

  it('keeps the last good report on a non-ok status', async () => {
    let status = 200;
    const service = createWeatherService({
      target: sink(),
      location: LOCATION,
      fetcher: (async () =>
        ({ ok: status === 200, status, json: async () => GOOD_PAYLOAD }) as unknown as Response) as unknown as typeof fetch,
    });
    services.push(service);
    await service.refresh();
    status = 500;
    const after = await service.refresh();
    assert.ok(after, 'previous report must survive');
  });

  it('returns null for a payload missing current data', async () => {
    const service = createWeatherService({
      target: sink(),
      location: LOCATION,
      fetcher: fetcher(200, { daily: {} }),
    });
    services.push(service);
    assert.equal(await service.refresh(), null);
  });

  it('clears the cache when the location changes', async () => {
    const service = createWeatherService({ target: sink(), location: LOCATION, fetcher: fetcher(200, GOOD_PAYLOAD) });
    services.push(service);
    await service.refresh();
    const next = await service.setLocation({ name: '上海', latitude: 31.23, longitude: 121.47 });
    assert.ok(next);
    assert.equal(next.location, '上海');
    assert.equal(service.report()?.location, '上海');
  });

  it('broadcasts on a successful fetch', async () => {
    const target = sink();
    const service = createWeatherService({ target, location: LOCATION, fetcher: fetcher(200, GOOD_PAYLOAD) });
    services.push(service);
    await service.refresh();
    assert.ok(target.count >= 1);
  });

  it('does not broadcast when nothing was fetched', async () => {
    const target = sink();
    const service = createWeatherService({
      target,
      location: LOCATION,
      fetcher: fetcher(200, { daily: {} }),
    });
    services.push(service);
    await service.refresh();
    assert.equal(target.count, 0);
  });

  it('builds the request from the configured location', async () => {
    let seen = '';
    const service = createWeatherService({
      target: sink(),
      location: LOCATION,
      fetcher: (async (url: string) => {
        seen = url;
        return { ok: true, status: 200, json: async () => GOOD_PAYLOAD } as unknown as Response;
      }) as unknown as typeof fetch,
    });
    services.push(service);
    await service.refresh();
    assert.ok(seen.includes('latitude=39.9042'));
    assert.ok(seen.includes('longitude=116.4074'));
    assert.ok(seen.includes('open-meteo.com'));
  });

  it('disposes without throwing', () => {
    const service = createWeatherService({ target: sink(), location: LOCATION, fetcher: fetcher(200, GOOD_PAYLOAD) });
    assert.doesNotThrow(() => service.dispose());
  });
});
