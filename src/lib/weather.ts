export type WeatherLayer = "clear" | "rain";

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

  const precipitation = Number(current.precipitation ?? current.rain ?? 0);
  const weatherCode = typeof current.weather_code === "number" ? current.weather_code : undefined;
  const layer = weatherCode && rainyWeatherCodes.has(weatherCode) ? "rain" : precipitation > 0 ? "rain" : "clear";

  return {
    layer,
    label: layer === "rain" ? "本地有雨" : "本地无雨",
    temperature: typeof current.temperature_2m === "number" ? Math.round(current.temperature_2m) : undefined,
    weatherCode,
    precipitation,
    updatedAt: new Date().toISOString(),
  };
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
