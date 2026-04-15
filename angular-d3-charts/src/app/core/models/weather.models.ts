export interface GeoCity {
  id: number;
  name: string;
  country: string;
  country_code: string; // ISO-2 lower-case (e.g. "in")
  admin1?: string;
  latitude: number;
  longitude: number;
  timezone?: string;
  population?: number;
  elevation?: number;
}

export interface CurrentWeather {
  time: string;
  temperature: number;
  apparent_temperature: number;
  humidity: number;
  wind_speed: number;
  wind_direction: number;
  precipitation: number;
  weather_code: number;
  is_day: number;
}

export interface DailyForecast {
  date: Date;
  temp_max: number;
  temp_min: number;
  precipitation: number;
  weather_code: number;
  sunrise: string;
  sunset: string;
  wind_max: number;
}

export interface HourlyPoint {
  time: Date;
  temperature: number;
  humidity: number;
  precipitation: number;
  rain: number;
  wind_speed: number;
}

export interface WeatherForecast {
  city: GeoCity;
  current: CurrentWeather;
  hourly: HourlyPoint[];
  daily: DailyForecast[];
}

export interface SavedCity extends GeoCity {
  savedAt: number;
}
