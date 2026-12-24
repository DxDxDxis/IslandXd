/**
 * @file WeatherPanel.tsx
 * @description 天气面板：当前实况与五日预报
 */

import { Icon, type IconName } from '../components/Icon';
import { WEATHER_ICON_BY_CONDITION, formatTemperature, type WeatherReport } from '../../shared/weather';

export interface WeatherPanelProps {
  report: WeatherReport | null;
  onRefresh(): void;
}

export function WeatherPanel({ report, onRefresh }: WeatherPanelProps): JSX.Element {
  if (!report) {
    return (
      <div className="panel panel-empty">
        <Icon name="cloud" size={26} />
        <p>天气数据加载中</p>
        <button type="button" className="ghost-button" onClick={onRefresh}>
          立即刷新
        </button>
      </div>
    );
  }

  const { current, daily } = report;

  return (
    <div className="panel panel-weather">
      <div className="weather-now">
        <Icon name={WEATHER_ICON_BY_CONDITION[current.condition] as IconName} size={40} />
        <div className="weather-temp">{formatTemperature(current.temperature)}</div>
        <div className="weather-meta">
          <span>{report.location}</span>
          <span>体感 {formatTemperature(current.apparentTemperature)}</span>
        </div>
      </div>

      <div className="weather-stats">
        <span>
          <Icon name="drop" size={12} /> {Math.round(current.humidity)}%
        </span>
        <span>
          <Icon name="wind" size={12} /> {Math.round(current.windSpeed)} km/h
        </span>
      </div>

      {daily.length > 0 && (
        <ul className="weather-daily">
          {daily.slice(0, 5).map((day) => (
            <li key={day.date}>
              <span className="weather-day">{day.date.slice(5)}</span>
              <Icon name={WEATHER_ICON_BY_CONDITION[day.condition] as IconName} size={14} />
              <span className="weather-range">
                {formatTemperature(day.minimum)} / {formatTemperature(day.maximum)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
