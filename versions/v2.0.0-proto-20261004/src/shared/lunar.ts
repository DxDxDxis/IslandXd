/**
 * @file lunar.ts
 * @description 农历换算：干支、生肖、农历年月日、闰月与二十四节气
 * @description 数据表覆盖 1900-2100，超出范围一律返回 null 而不是给出错误结果
 */

export const LUNAR_MIN_YEAR = 1900;
export const LUNAR_MAX_YEAR = 2100;

const HEAVENLY_STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'] as const;
const EARTHLY_BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'] as const;
const ZODIACS = ['鼠', '牛', '虎', '兔', '龙', '蛇', '马', '羊', '猴', '鸡', '狗', '猪'] as const;
const LUNAR_MONTHS = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '冬', '腊'] as const;
const LUNAR_DAYS = [
  '初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十',
  '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十',
  '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十',
] as const;

export const SOLAR_TERMS = [
  '小寒', '大寒', '立春', '雨水', '惊蛰', '春分', '清明', '谷雨', '立夏', '小满', '芒种', '夏至',
  '小暑', '大暑', '立秋', '处暑', '白露', '秋分', '寒露', '霜降', '立冬', '小雪', '大雪', '冬至',
] as const;

const LUNAR_INFO = [
  0x04bd8, 0x04ae0, 0x0a570, 0x054d5, 0x0d260, 0x0d950, 0x16554, 0x056a0, 0x09ad0, 0x055d2,
  0x04ae0, 0x0a5b6, 0x0a4d0, 0x0d250, 0x1d255, 0x0b540, 0x0d6a0, 0x0ada2, 0x095b0, 0x14977,
  0x04970, 0x0a4b0, 0x0b4b5, 0x06a50, 0x06d40, 0x1ab54, 0x02b60, 0x09570, 0x052f2, 0x04970,
  0x06566, 0x0d4a0, 0x0ea50, 0x06e95, 0x05ad0, 0x02b60, 0x186e3, 0x092e0, 0x1c8d7, 0x0c950,
  0x0d4a0, 0x1d8a6, 0x0b550, 0x056a0, 0x1a5b4, 0x025d0, 0x092d0, 0x0d2b2, 0x0a950, 0x0b557,
  0x06ca0, 0x0b550, 0x15355, 0x04da0, 0x0a5b0, 0x14573, 0x052b0, 0x0a9a8, 0x0e950, 0x06aa0,
  0x0aea6, 0x0ab50, 0x04b60, 0x0aae4, 0x0a570, 0x05260, 0x0f263, 0x0d950, 0x05b57, 0x056a0,
  0x096d0, 0x04dd5, 0x04ad0, 0x0a4d0, 0x0d4d4, 0x0d250, 0x0d558, 0x0b540, 0x0b6a0, 0x195a6,
  0x095b0, 0x049b0, 0x0a974, 0x0a4b0, 0x0b27a, 0x06a50, 0x06d40, 0x0af46, 0x0ab60, 0x09570,
  0x04af5, 0x04970, 0x064b0, 0x074a3, 0x0ea50, 0x06b58, 0x055c0, 0x0ab60, 0x096d5, 0x092e0,
  0x0c960, 0x0d954, 0x0d4a0, 0x0da50, 0x07552, 0x056a0, 0x0abb7, 0x025d0, 0x092d0, 0x0cab5,
  0x0a950, 0x0b4a0, 0x0baa4, 0x0ad50, 0x055d9, 0x04ba0, 0x0a5b0, 0x15176, 0x052b0, 0x0a930,
  0x07954, 0x06aa0, 0x0ad50, 0x05b52, 0x04b60, 0x0a6e6, 0x0a4e0, 0x0d260, 0x0ea65, 0x0d530,
  0x05aa0, 0x076a3, 0x096d0, 0x04afb, 0x04ad0, 0x0a4d0, 0x1d0b6, 0x0d250, 0x0d520, 0x0dd45,
  0x0b5a0, 0x056d0, 0x055b2, 0x049b0, 0x0a577, 0x0a4b0, 0x0aa50, 0x1b255, 0x06d20, 0x0ada0,
  0x14b63, 0x09370, 0x049f8, 0x04970, 0x064b0, 0x168a6, 0x0ea50, 0x06b20, 0x1a6c4, 0x0aae0,
  0x0a2e0, 0x0d2e3, 0x0c960, 0x0d557, 0x0d4a0, 0x0da50, 0x05d55, 0x056a0, 0x0a6d0, 0x055d4,
  0x052d0, 0x0a9b8, 0x0a950, 0x0b4a0, 0x0b6a6, 0x0ad50, 0x055a0, 0x0aba4, 0x0a5b0, 0x052b0,
  0x0b273, 0x06930, 0x07337, 0x06aa0, 0x0ad50, 0x14b55, 0x04b60, 0x0a570, 0x054e4, 0x0d160,
  0x0e968, 0x0d520, 0x0daa0, 0x16aa6, 0x056d0, 0x04ae0, 0x0a9d4, 0x0a2d0, 0x0d150, 0x0f252,
  0x0d520,
] as const;

const TERM_INFO = [
  0, 21208, 42467, 63836, 85337, 107014, 128867, 150921, 173149, 195551, 218072, 240693,
  263343, 285989, 308563, 331033, 353350, 375494, 397844, 420175, 442800, 465464, 488609, 511740,
] as const;

const BASE_UTC = Date.UTC(1900, 0, 31);
const MS_PER_DAY = 86_400_000;

export interface LunarDate {
  year: number;
  month: number;
  day: number;
  isLeapMonth: boolean;
  monthLabel: string;
  dayLabel: string;
  ganzhiYear: string;
  zodiac: string;
  solarTerm: string | null;
}

function infoFor(year: number): number | null {
  if (year < LUNAR_MIN_YEAR || year > LUNAR_MAX_YEAR) return null;
  return LUNAR_INFO[year - LUNAR_MIN_YEAR] ?? null;
}

export function leapMonth(year: number): number {
  const info = infoFor(year);
  if (info === null) return 0;
  return info & 0xf;
}

export function leapMonthDays(year: number): number {
  if (leapMonth(year) === 0) return 0;
  const info = infoFor(year);
  if (info === null) return 0;
  return info & 0x10000 ? 30 : 29;
}

export function lunarMonthDays(year: number, month: number): number {
  const info = infoFor(year);
  if (info === null || month < 1 || month > 12) return 0;
  return info & (0x10000 >> month) ? 30 : 29;
}

export function lunarYearDays(year: number): number {
  const info = infoFor(year);
  if (info === null) return 0;
  let sum = 348;
  for (let bit = 0x8000; bit > 0x8; bit >>= 1) {
    if (info & bit) sum += 1;
  }
  return sum + leapMonthDays(year);
}

export function ganzhiYear(year: number): string {
  const stemIndex = (((year - 4) % 10) + 10) % 10;
  const branchIndex = (((year - 4) % 12) + 12) % 12;
  return `${HEAVENLY_STEMS[stemIndex] ?? ''}${EARTHLY_BRANCHES[branchIndex] ?? ''}`;
}

export function zodiacOf(year: number): string {
  const index = (((year - 4) % 12) + 12) % 12;
  return ZODIACS[index] ?? '';
}

export function solarTermOn(year: number, month: number, day: number): string | null {
  if (year < LUNAR_MIN_YEAR || year > LUNAR_MAX_YEAR) return null;
  for (let index = 0; index < TERM_INFO.length; index += 1) {
    const offset = TERM_INFO[index];
    if (offset === undefined) continue;
    const stamp =
      31_556_952_974.7 * (year - 1900) + offset * 60_000 + Date.UTC(1900, 0, 6, 2, 5);
    const moment = new Date(stamp);
    if (moment.getUTCFullYear() === year && moment.getUTCMonth() + 1 === month && moment.getUTCDate() === day) {
      return SOLAR_TERMS[index] ?? null;
    }
  }
  return null;
}

export function toLunar(date: Date): LunarDate | null {
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const day = date.getDate();

  let offset = Math.floor((Date.UTC(year, month - 1, day) - BASE_UTC) / MS_PER_DAY);
  if (offset < 0) return null;

  let cursor = LUNAR_MIN_YEAR;
  let yearDays = 0;
  while (cursor <= LUNAR_MAX_YEAR) {
    yearDays = lunarYearDays(cursor);
    if (offset < yearDays) break;
    offset -= yearDays;
    cursor += 1;
  }
  if (cursor > LUNAR_MAX_YEAR) return null;

  const leap = leapMonth(cursor);
  let isLeapMonth = false;
  let lunarMonth = 1;

  while (lunarMonth <= 12) {
    let monthDays = lunarMonthDays(cursor, lunarMonth);
    if (leap > 0 && lunarMonth === leap + 1 && !isLeapMonth) {
      isLeapMonth = true;
      lunarMonth -= 1;
      monthDays = leapMonthDays(cursor);
    }
    if (offset < monthDays) break;
    offset -= monthDays;
    if (isLeapMonth && lunarMonth === leap) isLeapMonth = false;
    lunarMonth += 1;
  }
  if (lunarMonth > 12 && !isLeapMonth) return null;

  const lunarDay = offset + 1;
  return {
    year: cursor,
    month: lunarMonth,
    day: lunarDay,
    isLeapMonth,
    monthLabel: `${isLeapMonth ? '闰' : ''}${LUNAR_MONTHS[lunarMonth - 1] ?? ''}月`,
    dayLabel: LUNAR_DAYS[lunarDay - 1] ?? `${lunarDay}`,
    ganzhiYear: ganzhiYear(cursor),
    zodiac: zodiacOf(cursor),
    solarTerm: solarTermOn(year, month, day),
  };
}

export function lunarLabel(date: Date): string | null {
  const lunar = toLunar(date);
  if (!lunar) return null;
  const term = lunar.solarTerm ? ` · ${lunar.solarTerm}` : '';
  return `${lunar.monthLabel}${lunar.dayLabel}${term}`;
}
