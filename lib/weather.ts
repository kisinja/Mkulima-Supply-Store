// lib/weather.ts
//
// Current weather for the homepage hero. This must never break the page or
// the build: if the weather service is slow, down or blocks the request,
// we return null and the hero falls back to its normal "good farming
// conditions" message.

export interface WeatherData {
  current: {
    temperature_2m: number;
    precipitation: number;
    wind_speed_10m: number;
  };
}

// Busia, Kenya
const LATITUDE = 0.4608;
const LONGITUDE = 34.1117;

export async function getWeather(): Promise<WeatherData | null> {
  try {
    const res = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${LATITUDE}&longitude=${LONGITUDE}&current=temperature_2m,precipitation,wind_speed_10m`,
      {
        next: { revalidate: 60 * 60 }, // refresh at most once an hour
        signal: AbortSignal.timeout(5000), // never hang the build or a page
      },
    );

    if (!res.ok) return null;

    const data = await res.json();
    const c = data?.current;
    if (
      !c ||
      typeof c.temperature_2m !== "number" ||
      typeof c.precipitation !== "number" ||
      typeof c.wind_speed_10m !== "number"
    ) {
      return null;
    }
    return { current: c };
  } catch (err) {
    console.error("Weather fetch failed, using default hero:", err);
    return null;
  }
}