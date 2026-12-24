/**
 * @file settings.test.ts
 * @description 共享层领域逻辑测试：设置迁移、形态状态机、媒体、歌词、天气、计时与剪贴板
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  DEFAULT_SETTINGS,
  SETTINGS_SCHEMA_VERSION,
  applyPatch,
  migrateSettings,
  normalizeSettings,
  validateSettings,
} from '../settings';
import { DEFAULT_ISLAND_LAYOUT, canMorph, metricsFor, nextPanel } from '../island-state';
import { activeLyricLine, playbackProgress, type MusicSession } from '../music';
import { activeLineIndex, lyricWindow, mergeTranslation, parseLrc } from '../lyrics';
import { isNoticeExpired, noticeFingerprint, type IslandNotice } from '../notification';
import { conditionFromCode, formatTemperature } from '../weather';
import {
  DEFAULT_TIMER_CONFIGURATION,
  createTimerState,
  formatDuration,
  nextPhase,
  pauseTimer,
  resetTimer,
  startTimer,
  tickTimer,
  timerProgress,
} from '../timer';
import { classifyClipboard, clipboardPreview, makeClipboardEntry } from '../clipboard';
import { batteryIcon, clampPercent, volumeIcon } from '../systemcontrol';
import {
  LUNAR_MAX_YEAR,
  LUNAR_MIN_YEAR,
  ganzhiYear,
  leapMonth,
  lunarLabel,
  lunarMonthDays,
  lunarYearDays,
  solarTermOn,
  toLunar,
  zodiacOf,
} from '../lunar';
import {
  clampSettings,
  DEFAULT_SETTINGS as BASE_DEFAULTS,
} from '../settings';
import { ISLAND_PANELS, expandPath, nextMorphOnActivate, type IslandMorphState } from '../island-state';

function session(partial: Partial<MusicSession>): MusicSession {
  return {
    title: '',
    artist: '',
    album: '',
    status: 'unknown',
    positionMs: 0,
    durationMs: 0,
    artwork: null,
    source: 'test',
    canNext: false,
    canPrevious: false,
    ...partial,
  };
}

describe('settings schema', () => {
  it('rejects credentialed lyric api', () => {
    const issues = validateSettings({ music: { lyricApiBase: 'https://user:pw@example.org' } });
    assert.equal(issues.length, 1);
    assert.equal(issues[0]?.path, 'music.lyricApiBase');
  });

  it('accepts a plain https base', () => {
    assert.deepEqual(validateSettings({ music: { lyricApiBase: 'https://lrclib.net' } }), []);
  });

  it('rejects dwell seconds outside bounds', () => {
    assert.equal(validateSettings({ notification: { dwellSeconds: 120 } }).length, 1);
  });

  it('rejects out of range latitude', () => {
    assert.equal(validateSettings({ weather: { location: { name: 'x', latitude: 120, longitude: 0 } } }).length, 1);
  });

  it('rejects unsupported default panel', () => {
    assert.equal(validateSettings({ appearance: { defaultPanel: 'nope' } }).length, 1);
  });

  it('migrates v1 payload carrying legacy opacity', () => {
    const migrated = migrateSettings({ version: 1, islandOpacity: 42 });
    assert.equal(migrated.version, SETTINGS_SCHEMA_VERSION);
    assert.equal(migrated.appearance.layout.opacity, 42);
  });

  it('migrates v3 payload adding default panel', () => {
    const migrated = migrateSettings({ version: 3 });
    assert.equal(migrated.version, SETTINGS_SCHEMA_VERSION);
    assert.equal(migrated.appearance.defaultPanel, 'now');
  });

  it('normalizes empty input to defaults', () => {
    assert.deepEqual(normalizeSettings({}), DEFAULT_SETTINGS);
  });

  it('applies nested patch without dropping siblings', () => {
    const next = applyPatch(DEFAULT_SETTINGS, { music: { showLyrics: false } });
    assert.equal(next.music.showLyrics, false);
    assert.equal(next.music.enabled, DEFAULT_SETTINGS.music.enabled);
    assert.equal(next.weather.enabled, DEFAULT_SETTINGS.weather.enabled);
  });
});

describe('island morph state machine', () => {
  it('forbids jumping idle to expanded', () => {
    assert.equal(canMorph('idle', 'expanded'), false);
  });

  it('allows compact to expanded and back', () => {
    assert.equal(canMorph('compact', 'expanded'), true);
    assert.equal(canMorph('expanded', 'compact'), true);
  });

  it('treats self transition as legal', () => {
    assert.equal(canMorph('expanded', 'expanded'), true);
  });

  it('scales metrics with layout zoom', () => {
    const small = metricsFor('compact', DEFAULT_ISLAND_LAYOUT, 'now');
    const large = metricsFor('compact', { ...DEFAULT_ISLAND_LAYOUT, zoom: 2 }, 'now');
    assert.ok(large.width > small.width);
  });

  it('gives lyrics panel more height than timer panel', () => {
    assert.ok(
      metricsFor('expanded', DEFAULT_ISLAND_LAYOUT, 'lyrics').height >
        metricsFor('expanded', DEFAULT_ISLAND_LAYOUT, 'timer').height,
    );
  });

  it('cycles panel forward and wraps', () => {
    assert.equal(nextPanel('clipboard', 1), 'now');
    assert.equal(nextPanel('now', -1), 'clipboard');
  });

  it('keeps the panel count stable after removing the standalone linking tab', () => {
    assert.equal(ISLAND_PANELS.includes('softbus' as never), false);
    assert.equal(ISLAND_PANELS.length, 7);
  });
});

describe('music helpers', () => {
  it('clamps progress into unit interval', () => {
    assert.equal(playbackProgress(session({ durationMs: 1000, positionMs: 2500 })), 1);
    assert.equal(playbackProgress(session({ durationMs: 0, positionMs: 2500 })), 0);
  });

  it('resolves the active lyric line', () => {
    const lyrics = { provider: 'test', synced: true, lines: [{ time: 0, text: 'a' }, { time: 5, text: 'b' }] };
    assert.equal(activeLyricLine(lyrics, 6), 1);
    assert.equal(activeLyricLine(lyrics, -1), -1);
    assert.equal(activeLyricLine(null, 100), -1);
  });
});

describe('lrc parsing', () => {
  const sample = '[00:01.00]first line\n[00:05.50]second line\n[00:10.00]third line';

  it('parses timestamps into milliseconds', () => {
    const parsed = parseLrc(sample);
    assert.equal(parsed.lines.length, 3);
    assert.equal(parsed.lines[0]?.timeMs, 1000);
    assert.equal(parsed.lines[1]?.timeMs, 5500);
    assert.equal(parsed.synced, true);
  });

  it('sorts lines by time', () => {
    const parsed = parseLrc('[00:10.00]late\n[00:01.00]early');
    assert.equal(parsed.lines[0]?.text, 'early');
  });

  it('resolves active index and window', () => {
    const parsed = parseLrc(sample);
    assert.equal(activeLineIndex(parsed, 6000), 1);
    assert.equal(lyricWindow(parsed, 1, 1).length, 3);
  });

  it('merges translation only on equal length', () => {
    const parsed = parseLrc(sample);
    assert.equal(mergeTranslation(parsed, ['一', '二']).translationEnabled, false);
    assert.equal(mergeTranslation(parsed, ['一', '二', '三']).lines[2]?.translation, '三');
  });

  it('returns empty document for garbage input', () => {
    assert.equal(parseLrc('no timestamps here').lines.length, 0);
  });
});

describe('notification helpers', () => {
  it('produces a stable fingerprint', () => {
    assert.equal(noticeFingerprint('app', 't', 'b'), noticeFingerprint('app', 't', 'b'));
    assert.notEqual(noticeFingerprint('app', 't', 'b'), noticeFingerprint('app', 't', 'c'));
  });

  it('expires notices past ttl', () => {
    const notice: IslandNotice = {
      id: 'n1',
      title: 't',
      body: 'b',
      application: 'app',
      origin: 'toast',
      arrivedAt: 1_000,
      fingerprint: noticeFingerprint('app', 't', 'b'),
    };
    assert.equal(isNoticeExpired(notice, 1_500, 1_000), false);
    assert.equal(isNoticeExpired(notice, 2_500, 1_000), true);
  });
});

describe('weather helpers', () => {
  it('maps open-meteo codes to conditions', () => {
    assert.equal(conditionFromCode(0), 'clear');
    assert.equal(conditionFromCode(61), 'rain');
    assert.equal(conditionFromCode(71), 'snow');
    assert.equal(conditionFromCode(95), 'thunder');
    assert.equal(conditionFromCode(-1), 'unknown');
  });

  it('formats temperature with one degree symbol', () => {
    assert.equal(formatTemperature(23.4), '23°');
  });
});

describe('timer lifecycle', () => {
  it('starts paused and counts down from absolute end', () => {
    const created = createTimerState('countdown', 60_000, 'countdown');
    const started = startTimer(created, 1_000);
    assert.equal(started.endsAt, 61_000);
    assert.equal(tickTimer(started, 31_000).remainingMs, 30_000);
  });

  it('pauses and preserves remaining', () => {
    const started = startTimer(createTimerState('countdown', 60_000, 'c'), 0);
    const paused = pauseTimer(started, 20_000);
    assert.equal(paused.phase, 'paused');
    assert.equal(paused.remainingMs, 40_000);
  });

  it('finishes at zero', () => {
    const started = startTimer(createTimerState('countdown', 1_000, 'c'), 0);
    assert.equal(tickTimer(started, 1_000).phase, 'finished');
  });

  it('resets back to full duration', () => {
    const started = startTimer(createTimerState('countdown', 60_000, 'c'), 0);
    assert.equal(resetTimer(started).remainingMs, 60_000);
  });

  it('alternates pomodoro focus and break', () => {
    const focus = createTimerState('pomodoro', 25 * 60_000, 'focus');
    const breakState = nextPhase(focus, DEFAULT_TIMER_CONFIGURATION);
    assert.equal(breakState.label, 'break');
    assert.equal(breakState.completedPomodoros, 1);
    assert.equal(nextPhase(breakState, DEFAULT_TIMER_CONFIGURATION).label, 'focus');
  });

  it('uses long break on cycle boundary', () => {
    let state = createTimerState('pomodoro', 25 * 60_000, 'focus');
    for (let i = 0; i < DEFAULT_TIMER_CONFIGURATION.cyclesBeforeLongBreak; i += 1) {
      state = nextPhase(state, DEFAULT_TIMER_CONFIGURATION);
      state = nextPhase(state, DEFAULT_TIMER_CONFIGURATION);
    }
    assert.equal(state.completedPomodoros, DEFAULT_TIMER_CONFIGURATION.cyclesBeforeLongBreak);
  });

  it('formats duration as mm:ss', () => {
    assert.equal(formatDuration(0), '00:00');
    assert.equal(formatDuration(65_000), '01:05');
  });

  it('computes progress between zero and one', () => {
    const state = { ...createTimerState('countdown', 1000, 'c'), remainingMs: 250 };
    assert.equal(timerProgress(state), 0.75);
  });
});

describe('clipboard helpers', () => {
  it('classifies urls', () => {
    assert.equal(classifyClipboard('https://example.com/a'), 'url');
  });

  it('classifies windows paths', () => {
    assert.equal(classifyClipboard('C:\\Users\\a\\b.txt'), 'file');
  });

  it('classifies everything else as text', () => {
    assert.equal(classifyClipboard('hello world'), 'text');
  });

  it('truncates long previews', () => {
    assert.ok(clipboardPreview('x'.repeat(400), 50).endsWith('…'));
  });

  it('makes entries with stable shape', () => {
    const entry = makeClipboardEntry('https://a.test');
    assert.equal(entry.kind, 'url');
    assert.equal(entry.pinned, false);
  });
});

describe('lunar calendar', () => {
  it('resolves chinese new year across recent years', () => {
    const cny2024 = toLunar(new Date(2024, 1, 10));
    assert.ok(cny2024);
    assert.equal(`${cny2024.monthLabel}${cny2024.dayLabel}`, '正月初一');
    assert.equal(toLunar(new Date(2025, 0, 29))?.monthLabel, '正月');
    assert.equal(toLunar(new Date(2026, 1, 17))?.monthLabel, '正月');
    assert.equal(toLunar(new Date(2023, 0, 22))?.monthLabel, '正月');
  });

  it('resolves lantern festival to the 15th', () => {
    assert.equal(toLunar(new Date(2024, 1, 24))?.dayLabel, '十五');
  });

  it('reports correct ganzhi and zodiac', () => {
    assert.equal(toLunar(new Date(2024, 1, 10))?.ganzhiYear, '甲辰');
    assert.equal(toLunar(new Date(2026, 1, 17))?.ganzhiYear, '丙午');
    assert.equal(toLunar(new Date(2026, 1, 17))?.zodiac, '马');
    assert.equal(ganzhiYear(1984), '甲子');
    assert.equal(zodiacOf(2000), '龙');
  });

  it('detects solar terms', () => {
    assert.equal(solarTermOn(2026, 2, 4), '立春');
    assert.equal(solarTermOn(2026, 3, 20), '春分');
    assert.equal(solarTermOn(2026, 6, 21), '夏至');
    assert.equal(solarTermOn(2025, 4, 4), '清明');
    assert.equal(solarTermOn(2026, 6, 22), null);
  });

  it('keeps month lengths and year lengths plausible', () => {
    for (let year = LUNAR_MIN_YEAR + 1; year < LUNAR_MAX_YEAR; year += 37) {
      const total = lunarYearDays(year);
      assert.ok(total === 353 || total === 354 || total === 355 || total === 383 || total === 384 || total === 385, `year ${year} -> ${total}`);
      for (let month = 1; month <= 12; month += 1) {
        assert.ok(lunarMonthDays(year, month) === 29 || lunarMonthDays(year, month) === 30);
      }
    }
  });

  it('reports leap month within 1..12 only', () => {
    for (let year = LUNAR_MIN_YEAR; year <= LUNAR_MAX_YEAR; year += 13) {
      const leap = leapMonth(year);
      assert.ok(leap === 0 || (leap >= 1 && leap <= 12));
    }
  });

  it('returns null outside the supported range', () => {
    assert.equal(toLunar(new Date(1899, 0, 1)), null);
    assert.equal(solarTermOn(2200, 2, 4), null);
  });

  it('produces a readable label', () => {
    const label = lunarLabel(new Date(2026, 9, 3));
    assert.ok(label && label.length > 0);
  });
});

describe('settings clamping', () => {
  it('clamps out of range values instead of discarding everything', () => {
    const broken = {
      ...BASE_DEFAULTS,
      notification: { ...BASE_DEFAULTS.notification, dwellSeconds: 9999 },
      clipboard: { ...BASE_DEFAULTS.clipboard, maxEntries: 5 },
    };
    const fixed = clampSettings(broken);
    assert.equal(fixed.notification.dwellSeconds, 30);
    assert.equal(fixed.clipboard.maxEntries, 10);
    assert.equal(fixed.weather.location.name, BASE_DEFAULTS.weather.location.name);
  });

  it('clamps layout geometry', () => {
    const fixed = clampSettings({
      ...BASE_DEFAULTS,
      appearance: {
        ...BASE_DEFAULTS.appearance,
        layout: { ...BASE_DEFAULTS.appearance.layout, zoom: 99, opacity: 0 },
      },
    });
    assert.equal(fixed.appearance.layout.zoom, 4);
    assert.equal(fixed.appearance.layout.opacity, 10);
  });

  it('falls back to a valid default panel', () => {
    const fixed = clampSettings({
      ...BASE_DEFAULTS,
      appearance: { ...BASE_DEFAULTS.appearance, defaultPanel: 'nope' as never },
    });
    assert.equal(fixed.appearance.defaultPanel, 'now');
  });

  it('keeps already valid settings untouched', () => {
    assert.deepEqual(clampSettings(BASE_DEFAULTS), BASE_DEFAULTS);
  });
});

describe('morph activation', () => {
  it('advances idle to compact then expanded', () => {
    assert.equal(nextMorphOnActivate('idle'), 'compact');
    assert.equal(nextMorphOnActivate('compact'), 'expanded');
    assert.equal(nextMorphOnActivate('expanded'), 'compact');
    assert.deepEqual(expandPath('idle'), ['compact', 'expanded']);
    assert.deepEqual(expandPath('expanded'), []);
  });

  it('never produces an illegal transition in the expand path', () => {
    const states: IslandMorphState[] = ['idle', 'compact', 'expanded', 'notification'];
    for (const start of states) {
      let cursor = start;
      for (const step of expandPath(start)) {
        assert.equal(canMorph(cursor, step), true, `${cursor} -> ${step}`);
        cursor = step;
      }
      assert.equal(cursor, 'expanded');
    }
  });
});

describe('system control helpers', () => {
  it('clamps percent to 0..100', () => {
    assert.equal(clampPercent(-5), 0);
    assert.equal(clampPercent(150), 100);
    assert.equal(clampPercent(Number.NaN), 0);
  });

  it('picks volume icon by level', () => {
    assert.equal(volumeIcon({ level: 0, muted: false }), 'volume-mute');
    assert.equal(volumeIcon({ level: 80, muted: true }), 'volume-mute');
    assert.equal(volumeIcon({ level: 20, muted: false }), 'volume-low');
    assert.equal(volumeIcon({ level: 90, muted: false }), 'volume');
  });

  it('picks battery icon by state', () => {
    assert.equal(batteryIcon({ onBattery: true, level: 90, charging: true, remainingMinutes: 20 }), 'battery-bolt');
    assert.equal(batteryIcon({ onBattery: true, level: 90, charging: false, remainingMinutes: 20 }), 'battery');
  });
});
