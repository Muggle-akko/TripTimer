export type WeatherLayer = "clear" | "cloud" | "fog" | "rain" | "snow";

export type WeatherReport = {
  layer: WeatherLayer;
  label: string;
  temperature?: number;
  weatherCode?: number;
  precipitation?: number;
  updatedAt: string;
};

type OpenMeteoCurrent = {
  temperature_2m?: number;
  weather_code?: number;
  precipitation?: number;
  rain?: number;
};

type OpenMeteoResponse = {
  current?: OpenMeteoCurrent;
};

const rainyWeatherCodes = new Set([
  51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99,
]);
const snowyWeatherCodes = new Set([71, 73, 75, 77, 85, 86]);
const foggyWeatherCodes = new Set([45, 48]);
const cloudyWeatherCodes = new Set([1, 2, 3]);

export async function fetchLocalWeather(): Promise<WeatherReport> {
  const coordinates = await requestCoordinates();
  const params = new URLSearchParams({
    latitude: coordinates.latitude.toFixed(4),
    longitude: coordinates.longitude.toFixed(4),
    current: "temperature_2m,weather_code,precipitation,rain",
    timezone: "auto",
  });

  const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params.toString()}`);

  if (!response.ok) {
    throw new Error("Weather request failed");
  }

  const data = (await response.json()) as OpenMeteoResponse;
  const current = data.current;

  if (!current) {
    throw new Error("Weather response is missing current conditions");
  }

  const temperature = typeof current.temperature_2m === "number" ? Math.round(current.temperature_2m) : undefined;
  const precipitation = Number(current.precipitation ?? current.rain ?? 0);
  const weatherCode = typeof current.weather_code === "number" ? current.weather_code : undefined;
  const layer = resolveWeatherLayer(weatherCode, precipitation, temperature);

  return {
    layer,
    label: weatherLayerLabel(layer),
    temperature,
    weatherCode,
    precipitation,
    updatedAt: new Date().toISOString(),
  };
}

export function resolveWeatherLayer(
  weatherCode: number | undefined,
  precipitation: number,
  temperature: number | undefined
): WeatherLayer {
  if (weatherCode && snowyWeatherCodes.has(weatherCode)) {
    return "snow";
  }

  if (weatherCode && foggyWeatherCodes.has(weatherCode)) {
    return "fog";
  }

  if (weatherCode && rainyWeatherCodes.has(weatherCode)) {
    return temperature !== undefined && temperature <= 1 ? "snow" : "rain";
  }

  if (precipitation > 0) {
    return temperature !== undefined && temperature <= 1 ? "snow" : "rain";
  }

  if (weatherCode && cloudyWeatherCodes.has(weatherCode)) {
    return "cloud";
  }

  return "clear";
}

function weatherLayerLabel(layer: WeatherLayer) {
  if (layer === "rain") {
    return "本地有雨";
  }

  if (layer === "snow") {
    return "本地有雪";
  }

  if (layer === "fog") {
    return "本地有雾";
  }

  if (layer === "cloud") {
    return "本地多云";
  }

  return "本地晴朗";
}

function requestCoordinates(): Promise<GeolocationCoordinates> {
  if (!navigator.geolocation) {
    throw new Error("Geolocation is not available");
  }

  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(
      (position) => resolve(position.coords),
      reject,
      {
        enableHighAccuracy: false,
        maximumAge: 30 * 60 * 1000,
        timeout: 10000,
      }
    );
  });
}
