export interface CurrentWeather {
  temperature: number;
  apparentTemperature: number;
  humidity: number;
  windSpeed: number;
  weatherCode: number;
  isDay: boolean;
}

/**
 * Códigos WMO (estándar meteorológico usado por Open-Meteo).
 * No están todos los códigos posibles, pero cubren los casos comunes.
 * https://open-meteo.com/en/docs -> "WMO Weather interpretation codes"
 */
const WEATHER_CODES: Record<number, { label: string; emoji: string }> = {
  0: { label: 'Despejado', emoji: '☀️' },
  1: { label: 'Mayormente despejado', emoji: '🌤️' },
  2: { label: 'Parcialmente nublado', emoji: '⛅' },
  3: { label: 'Nublado', emoji: '☁️' },
  45: { label: 'Niebla', emoji: '🌫️' },
  48: { label: 'Niebla escarchada', emoji: '🌫️' },
  51: { label: 'Llovizna leve', emoji: '🌦️' },
  53: { label: 'Llovizna', emoji: '🌦️' },
  55: { label: 'Llovizna intensa', emoji: '🌦️' },
  61: { label: 'Lluvia leve', emoji: '🌧️' },
  63: { label: 'Lluvia', emoji: '🌧️' },
  65: { label: 'Lluvia intensa', emoji: '🌧️' },
  71: { label: 'Nevada leve', emoji: '🌨️' },
  73: { label: 'Nevada', emoji: '🌨️' },
  75: { label: 'Nevada intensa', emoji: '🌨️' },
  80: { label: 'Chubascos leves', emoji: '🌦️' },
  81: { label: 'Chubascos', emoji: '🌦️' },
  82: { label: 'Chubascos intensos', emoji: '⛈️' },
  95: { label: 'Tormenta', emoji: '⛈️' },
  96: { label: 'Tormenta con granizo', emoji: '⛈️' },
  99: { label: 'Tormenta fuerte con granizo', emoji: '⛈️' },
};

export function describeWeatherCode(code: number) {
  return WEATHER_CODES[code] ?? { label: 'Clima desconocido', emoji: '🌡️' };
}

export async function getCurrentWeather(latitude: number, longitude: number): Promise<CurrentWeather> {
  const params = new URLSearchParams({
    latitude: latitude.toString(),
    longitude: longitude.toString(),
    current: 'temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,is_day',
    timezone: 'auto',
  });

  const res = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`);
  if (!res.ok) throw new Error('No se pudo obtener el clima');

  const data = await res.json();
  const current = data.current;

  return {
    temperature: Math.round(current.temperature_2m),
    apparentTemperature: Math.round(current.apparent_temperature),
    humidity: Math.round(current.relative_humidity_2m),
    windSpeed: Math.round(current.wind_speed_10m),
    weatherCode: current.weather_code,
    isDay: current.is_day === 1,
  };
}
