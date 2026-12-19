// =========================================================
// WEATHER APP JAVASCRIPT
// Powered by OpenWeatherMap API (arycodes reference project)
// =========================================================

const API_KEY = "fd1dc5e631945eedc58e1b75eae8df9d";
const WEATHER_BASE = "https://api.openweathermap.org/data/2.5/weather";
const FORECAST_BASE = "https://api.openweathermap.org/data/2.5/forecast";
const STORAGE_KEY_RECENT_CITIES = "arycodes_weather_recent";
const STORAGE_KEY_UNIT = "arycodes_weather_unit";

// State
let currentUnit = "metric"; // 'metric' (°C) or 'imperial' (°F)
let currentCity = "Delhi";
let recentCities = [];

// DOM Elements
const searchForm = document.getElementById("search-form");
const cityInput = document.getElementById("city-input");
const clearSearchBtn = document.getElementById("clear-search-btn");
const recentBar = document.getElementById("recent-bar");
const recentList = document.getElementById("recent-list");
const clearRecentBtn = document.getElementById("clear-recent-btn");

const unitCBtn = document.getElementById("unit-c-btn");
const unitFBtn = document.getElementById("unit-f-btn");
const geoBtn = document.getElementById("geo-btn");

const stateLoading = document.getElementById("state-loading");
const stateError = document.getElementById("state-error");
const errorTitle = document.getElementById("error-title");
const errorDesc = document.getElementById("error-desc");
const weatherDashboard = document.getElementById("weather-dashboard");

// Hero Elements
const heroCity = document.getElementById("hero-city");
const heroDate = document.getElementById("hero-date");
const heroConditionPill = document.getElementById("hero-condition-pill");
const heroConditionText = document.getElementById("hero-condition-text");
const heroTemp = document.getElementById("hero-temp");
const heroFeels = document.getElementById("hero-feels");
const heroHl = document.getElementById("hero-hl");
const heroIconBlock = document.getElementById("hero-icon-block");

// Metrics
const metricHumidity = document.getElementById("metric-humidity");
const metricHumiditySub = document.getElementById("metric-humidity-sub");
const metricWind = document.getElementById("metric-wind");
const metricWindDir = document.getElementById("metric-wind-dir");
const metricPressure = document.getElementById("metric-pressure");
const metricVisibility = document.getElementById("metric-visibility");
const metricVisibilitySub = document.getElementById("metric-visibility-sub");

// Forecasts
const hourlyRibbon = document.getElementById("hourly-ribbon");
const dailyList = document.getElementById("daily-list");

// =========================================================
// INITIALIZATION
// =========================================================
document.addEventListener("DOMContentLoaded", () => {
  loadPreferences();
  renderRecentCities();
  setupEventListeners();

  // Load default city (Delhi)
  fetchWeatherByCity(currentCity);
});

function loadPreferences() {
  try {
    const savedUnit = localStorage.getItem(STORAGE_KEY_UNIT);
    if (savedUnit === "metric" || savedUnit === "imperial") {
      currentUnit = savedUnit;
    }
    updateUnitButtons();

    const storedRecent = localStorage.getItem(STORAGE_KEY_RECENT_CITIES);
    if (storedRecent) recentCities = JSON.parse(storedRecent);
  } catch (err) {
    console.warn("Storage reading error:", err);
  }
}

function setupEventListeners() {
  // Input clearing
  cityInput.addEventListener("input", () => {
    clearSearchBtn.hidden = !cityInput.value.trim();
  });

  clearSearchBtn.addEventListener("click", () => {
    cityInput.value = "";
    clearSearchBtn.hidden = true;
    cityInput.focus();
  });

  // Unit switcher
  unitCBtn.addEventListener("click", () => switchUnit("metric"));
  unitFBtn.addEventListener("click", () => switchUnit("imperial"));

  // Geolocation
  if (geoBtn) {
    geoBtn.addEventListener("click", handleGeolocation);
  }

  // Suggestion chips
  document.querySelectorAll(".chip-suggestion").forEach((btn) => {
    btn.addEventListener("click", () => {
      const city = btn.dataset.city;
      if (city) {
        cityInput.value = city;
        clearSearchBtn.hidden = false;
        fetchWeatherByCity(city);
      }
    });
  });

  // Clear recent
  if (clearRecentBtn) {
    clearRecentBtn.addEventListener("click", () => {
      recentCities = [];
      localStorage.removeItem(STORAGE_KEY_RECENT_CITIES);
      renderRecentCities();
    });
  }
}

function switchUnit(newUnit) {
  if (currentUnit === newUnit) return;
  currentUnit = newUnit;
  localStorage.setItem(STORAGE_KEY_UNIT, newUnit);
  updateUnitButtons();
  if (currentCity) {
    fetchWeatherByCity(currentCity);
  }
}

function updateUnitButtons() {
  unitCBtn.classList.toggle("is-active", currentUnit === "metric");
  unitFBtn.classList.toggle("is-active", currentUnit === "imperial");
}

// =========================================================
// SEARCH & FETCH
// =========================================================
function handleSearch() {
  const query = cityInput.value.trim();
  if (!query) return;
  fetchWeatherByCity(query);
}

async function fetchWeatherByCity(cityName) {
  showState("loading");

  try {
    const weatherUrl = `${WEATHER_BASE}?q=${encodeURIComponent(cityName)}&appid=${API_KEY}&units=${currentUnit}`;
    const forecastUrl = `${FORECAST_BASE}?q=${encodeURIComponent(cityName)}&appid=${API_KEY}&units=${currentUnit}`;

    const [weatherRes, forecastRes] = await Promise.all([
      fetch(weatherUrl),
      fetch(forecastUrl),
    ]);

    const weatherData = await weatherRes.json();
    const forecastData = await forecastRes.json();

    if (weatherRes.ok && weatherData.cod === 200) {
      currentCity = weatherData.name;
      addToRecentCities(weatherData.name);
      renderWeatherDashboard(weatherData, forecastData);
      showState("result");
    } else {
      errorTitle.textContent = "City Not Found";
      errorDesc.textContent = `Could not find weather data for "${cityName}". Please verify the city name and try again.`;
      showState("error");
    }
  } catch (err) {
    console.error("Weather fetch failed:", err);
    errorTitle.textContent = "Connection Error";
    errorDesc.textContent =
      "Unable to retrieve live forecast data. Please verify your internet connection.";
    showState("error");
  }
}

async function fetchWeatherByCoords(lat, lon) {
  showState("loading");

  try {
    const weatherUrl = `${WEATHER_BASE}?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=${currentUnit}`;
    const forecastUrl = `${FORECAST_BASE}?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=${currentUnit}`;

    const [weatherRes, forecastRes] = await Promise.all([
      fetch(weatherUrl),
      fetch(forecastUrl),
    ]);

    const weatherData = await weatherRes.json();
    const forecastData = await forecastRes.json();

    if (weatherRes.ok && weatherData.cod === 200) {
      currentCity = weatherData.name;
      cityInput.value = weatherData.name;
      clearSearchBtn.hidden = false;
      addToRecentCities(weatherData.name);
      renderWeatherDashboard(weatherData, forecastData);
      showState("result");
    } else {
      errorTitle.textContent = "Location Error";
      errorDesc.textContent = "Could not find weather data for your coordinates.";
      showState("error");
    }
  } catch (err) {
    console.error("Coords fetch failed:", err);
    errorTitle.textContent = "Location Error";
    errorDesc.textContent = "Unable to retrieve weather for your coordinates.";
    showState("error");
  }
}

function handleGeolocation() {
  if (!navigator.geolocation) {
    alert("Geolocation is not supported by your browser.");
    return;
  }

  showState("loading");
  navigator.geolocation.getCurrentPosition(
    (position) => {
      fetchWeatherByCoords(position.coords.latitude, position.coords.longitude);
    },
    (error) => {
      console.warn("Geolocation denied or failed:", error);
      // Fallback to Delhi or current city
      fetchWeatherByCity(currentCity || "Delhi");
    },
    { timeout: 8000 }
  );
}

function showState(state) {
  stateLoading.hidden = state !== "loading";
  stateError.hidden = state !== "error";
  weatherDashboard.hidden = state !== "result";
}

// =========================================================
// RENDER WEATHER DASHBOARD
// =========================================================
function renderWeatherDashboard(weather, forecast) {
  const tempUnitSymbol = currentUnit === "metric" ? "°C" : "°F";
  const speedUnit = currentUnit === "metric" ? "km/h" : "mph";

  // 1. Hero Block
  const country = weather.sys && weather.sys.country ? `, ${weather.sys.country}` : "";
  heroCity.textContent = `${weather.name}${country}`;

  // Date formatting with local timezone offset
  const now = new Date();
  const dateOptions = { weekday: "long", month: "short", day: "numeric" };
  heroDate.textContent = now.toLocaleDateString("en-US", dateOptions);

  const conditionDesc =
    weather.weather && weather.weather[0] ? weather.weather[0].description : "Clear";
  const conditionMain =
    weather.weather && weather.weather[0] ? weather.weather[0].main : "Clear";
  heroConditionText.textContent = conditionDesc;

  const currentTemp = Math.round(weather.main.temp);
  heroTemp.textContent = `${currentTemp}°`;

  const feelsLike = Math.round(weather.main.feels_like);
  heroFeels.textContent = `Feels like ${feelsLike}°`;

  const tempMin = Math.round(weather.main.temp_min);
  const tempMax = Math.round(weather.main.temp_max);
  heroHl.textContent = `H: ${tempMax}° · L: ${tempMin}°`;

  heroIconBlock.innerHTML = getWeatherSvgIcon(conditionMain, 80);

  // 2. Metrics Block
  // Humidity
  const humidity = weather.main.humidity;
  metricHumidity.textContent = `${humidity}%`;
  metricHumiditySub.textContent =
    humidity < 35 ? "Dry air" : humidity < 65 ? "Comfortable" : "Humid";

  // Wind
  // API wind speed is in m/s for metric, mph for imperial
  let windSpeedValue = weather.wind.speed;
  if (currentUnit === "metric") {
    windSpeedValue = Math.round(windSpeedValue * 3.6); // m/s to km/h
  } else {
    windSpeedValue = Math.round(windSpeedValue);
  }
  metricWind.textContent = `${windSpeedValue} ${speedUnit}`;
  metricWindDir.textContent = `${getWindDirection(weather.wind.deg)} direction`;

  // Pressure
  metricPressure.textContent = `${weather.main.pressure} hPa`;

  // Visibility (meters to km / miles)
  const visMeters = weather.visibility || 10000;
  if (currentUnit === "metric") {
    const visKm = Math.round(visMeters / 1000);
    metricVisibility.textContent = `${visKm} km`;
    metricVisibilitySub.textContent = visKm >= 10 ? "Clear view" : "Reduced visibility";
  } else {
    const visMi = Math.round((visMeters / 1609.34) * 10) / 10;
    metricVisibility.textContent = `${visMi} mi`;
    metricVisibilitySub.textContent = visMi >= 6 ? "Clear view" : "Reduced visibility";
  }

  // 3. Hourly Forecast Ribbon (Next 8 slices = 24 hrs)
  hourlyRibbon.innerHTML = "";
  if (forecast && Array.isArray(forecast.list)) {
    const nextSlices = forecast.list.slice(0, 8);
    nextSlices.forEach((item) => {
      const itemDate = new Date(item.dt * 1000);
      let hours = itemDate.getHours();
      const ampm = hours >= 12 ? "PM" : "AM";
      hours = hours % 12 || 12;
      const timeStr = `${hours} ${ampm}`;

      const itemTemp = Math.round(item.main.temp);
      const itemMain = item.weather && item.weather[0] ? item.weather[0].main : "Clear";

      const card = document.createElement("div");
      card.className = "hourly-item";
      card.innerHTML = `
        <span class="hourly-time">${timeStr}</span>
        <div class="hourly-icon">${getWeatherSvgIcon(itemMain, 24)}</div>
        <span class="hourly-temp">${itemTemp}°</span>
      `;
      hourlyRibbon.appendChild(card);
    });
  }

  // 4. 5-Day Forecast Grouping
  dailyList.innerHTML = "";
  if (forecast && Array.isArray(forecast.list)) {
    const daysMap = {};

    forecast.list.forEach((item) => {
      const itemDate = new Date(item.dt * 1000);
      const dayKey = itemDate.toISOString().split("T")[0];

      if (!daysMap[dayKey]) {
        daysMap[dayKey] = {
          date: itemDate,
          min: item.main.temp,
          max: item.main.temp,
          weatherCounts: {},
          descriptions: {},
        };
      }

      // Track min and max
      if (item.main.temp < daysMap[dayKey].min) daysMap[dayKey].min = item.main.temp;
      if (item.main.temp > daysMap[dayKey].max) daysMap[dayKey].max = item.main.temp;

      // Track conditions to pick the most prominent one
      const cond = item.weather && item.weather[0] ? item.weather[0].main : "Clear";
      const desc = item.weather && item.weather[0] ? item.weather[0].description : "Clear";
      daysMap[dayKey].weatherCounts[cond] = (daysMap[dayKey].weatherCounts[cond] || 0) + 1;
      daysMap[dayKey].descriptions[cond] = desc;
    });

    const dayKeys = Object.keys(daysMap).slice(0, 5);
    dayKeys.forEach((key, index) => {
      const dayData = daysMap[key];
      const weekday =
        index === 0
          ? "Today"
          : dayData.date.toLocaleDateString("en-US", { weekday: "short" });
      const monthDay = dayData.date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      });

      // Find top condition
      let topCond = "Clear";
      let topCount = 0;
      for (const cond in dayData.weatherCounts) {
        if (dayData.weatherCounts[cond] > topCount) {
          topCount = dayData.weatherCounts[cond];
          topCond = cond;
        }
      }
      const topDesc = dayData.descriptions[topCond] || topCond;

      const row = document.createElement("div");
      row.className = "daily-row";
      row.innerHTML = `
        <div class="daily-day-block">
          <span class="daily-day">${weekday}</span>
          <span class="daily-date">${monthDay}</span>
        </div>
        <div class="daily-condition-block">
          <div class="daily-icon">${getWeatherSvgIcon(topCond, 24)}</div>
          <span class="daily-desc">${escapeHtml(topDesc)}</span>
        </div>
        <div class="daily-temp-block">
          <span class="daily-high">${Math.round(dayData.max)}°</span>
          <span class="daily-low">${Math.round(dayData.min)}°</span>
        </div>
      `;
      dailyList.appendChild(row);
    });
  }
}

// =========================================================
// SVG WEATHER ICONS GENERATOR
// =========================================================
function getWeatherSvgIcon(condition, size = 40) {
  const c = (condition || "").toLowerCase();

  // Clear / Sunny
  if (c.includes("clear")) {
    return `
      <svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="12" cy="12" r="5"></circle>
        <line x1="12" y1="1" x2="12" y2="3"></line>
        <line x1="12" y1="21" x2="12" y2="23"></line>
        <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line>
        <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line>
        <line x1="1" y1="12" x2="3" y2="12"></line>
        <line x1="21" y1="12" x2="23" y2="12"></line>
        <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line>
        <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line>
      </svg>
    `;
  }

  // Rain / Drizzle
  if (c.includes("rain") || c.includes("drizzle")) {
    return `
      <svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M20 16.58A5 5 0 0 0 18 7h-1.26A8 8 0 1 0 4 15.25"></path>
        <line x1="8" y1="19" x2="8" y2="22"></line>
        <line x1="12" y1="18" x2="12" y2="21"></line>
        <line x1="16" y1="19" x2="16" y2="22"></line>
      </svg>
    `;
  }

  // Thunderstorm
  if (c.includes("thunder")) {
    return `
      <svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="#6366f1" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M19 16.9A5 5 0 0 0 18 7h-1.26a8 8 0 1 0-11.62 9"></path>
        <polygon points="13 11 9 17 15 17 11 23"></polygon>
      </svg>
    `;
  }

  // Snow
  if (c.includes("snow")) {
    return `
      <svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="#0ea5e9" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M20 17.58A5 5 0 0 0 18 8h-1.26A8 8 0 1 0 4 16.25"></path>
        <line x1="8" y1="16" x2="8.01" y2="16"></line>
        <line x1="8" y1="20" x2="8.01" y2="20"></line>
        <line x1="12" y1="18" x2="12.01" y2="18"></line>
        <line x1="12" y1="22" x2="12.01" y2="22"></line>
        <line x1="16" y1="16" x2="16.01" y2="16"></line>
        <line x1="16" y1="20" x2="16.01" y2="20"></line>
      </svg>
    `;
  }

  // Atmosphere (Mist, Smoke, Haze, Dust, Fog, Sand)
  if (
    c.includes("mist") ||
    c.includes("fog") ||
    c.includes("haze") ||
    c.includes("smoke")
  ) {
    return `
      <svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <line x1="4" y1="8" x2="20" y2="8"></line>
        <line x1="6" y1="12" x2="18" y2="12"></line>
        <line x1="4" y1="16" x2="20" y2="16"></line>
        <line x1="7" y1="20" x2="17" y2="20"></line>
      </svg>
    `;
  }

  // Default: Clouds
  return `
    <svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="#64748b" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"></path>
    </svg>
  `;
}

function getWindDirection(deg) {
  if (typeof deg !== "number") return "Variable";
  const directions = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  const index = Math.round((deg % 360) / 45) % 8;
  return directions[index];
}

// =========================================================
// RECENT CITIES
// =========================================================
function addToRecentCities(city) {
  const clean = city.trim();
  recentCities = recentCities.filter(
    (c) => c.toLowerCase() !== clean.toLowerCase()
  );
  recentCities.unshift(clean);
  if (recentCities.length > 6) {
    recentCities = recentCities.slice(0, 6);
  }
  localStorage.setItem(
    STORAGE_KEY_RECENT_CITIES,
    JSON.stringify(recentCities)
  );
  renderRecentCities();
}

function renderRecentCities() {
  if (!recentList || !recentBar) return;
  if (recentCities.length === 0) {
    recentBar.hidden = true;
    recentList.innerHTML = "";
    return;
  }

  recentBar.hidden = false;
  recentList.innerHTML = recentCities
    .map(
      (c) =>
        `<button type="button" class="recent-chip" data-city="${escapeHtml(c)}">${escapeHtml(c)}</button>`
    )
    .join("");

  recentList.querySelectorAll(".recent-chip").forEach((btn) => {
    btn.addEventListener("click", () => {
      const city = btn.dataset.city;
      if (city) {
        cityInput.value = city;
        clearSearchBtn.hidden = false;
        fetchWeatherByCity(city);
      }
    });
  });
}

// Utility: HTML escape
function escapeHtml(str) {
  if (!str) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
