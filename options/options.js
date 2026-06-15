/* options.js — Logique de la page de configuration */

'use strict';

// === Éléments DOM ===
const $ = (id) => document.getElementById(id);

const configCityName = $('configCityName');
const configSearchCity = $('configSearchCity');
const searchResults = $('searchResults');
const configLatitude = $('configLatitude');
const configLongitude = $('configLongitude');
const configDetectLocation = $('configDetectLocation');
const configWeatherDisplay = $('configWeatherDisplay');
const configRefreshWeather = $('configRefreshWeather');
const configAutoMode = $('configAutoMode');
const configAutoStart = $('configAutoStart');
const configShowSplash = $('configShowSplash');
const configSave = $('configSave');
const configReset = $('configReset');
const saveStatus = $('saveStatus');

// Seuils
const thresholdLightMin = $('thresholdLightMin');
const thresholdLightMax = $('thresholdLightMax');
const thresholdModerateMin = $('thresholdModerateMin');
const thresholdModerateMax = $('thresholdModerateMax');
const thresholdHeavyMin = $('thresholdHeavyMin');

// Avancé
const dropMaxLight = $('dropMaxLight');
const dropMaxLightVal = $('dropMaxLightVal');
const dropMaxModerate = $('dropMaxModerate');
const dropMaxModerateVal = $('dropMaxModerateVal');
const dropMaxHeavy = $('dropMaxHeavy');
const dropMaxHeavyVal = $('dropMaxHeavyVal');
const dropSpeed = $('dropSpeed');

// === État ===
let currentWeatherData = null;
let searchTimeout = null;

// === Charger la configuration ===
function loadConfig() {
  chrome.storage.local.get([
    'latitude', 'longitude', 'cityName',
    'autoMode', 'autoStart', 'showSplash',
    'thresholdLightMin', 'thresholdLightMax',
    'thresholdModerateMin', 'thresholdModerateMax',
    'thresholdHeavyMin',
    'dropMaxLight', 'dropMaxModerate', 'dropMaxHeavy',
    'dropSpeed',
    'weatherData'
  ], (result) => {
    if (result.latitude) configLatitude.value = result.latitude;
    if (result.longitude) configLongitude.value = result.longitude;
    if (result.cityName) configCityName.value = result.cityName;

    if (result.autoMode) configAutoMode.checked = true;
    if (result.autoStart) configAutoStart.checked = true;
    if (result.showSplash !== undefined) configShowSplash.checked = result.showSplash;

    if (result.thresholdLightMin !== undefined) thresholdLightMin.value = result.thresholdLightMin;
    if (result.thresholdLightMax !== undefined) thresholdLightMax.value = result.thresholdLightMax;
    if (result.thresholdModerateMin !== undefined) thresholdModerateMin.value = result.thresholdModerateMin;
    if (result.thresholdModerateMax !== undefined) thresholdModerateMax.value = result.thresholdModerateMax;
    if (result.thresholdHeavyMin !== undefined) thresholdHeavyMin.value = result.thresholdHeavyMin;

    if (result.dropMaxLight !== undefined) { dropMaxLight.value = result.dropMaxLight; updateRangeLabel(dropMaxLight, dropMaxLightVal); }
    if (result.dropMaxModerate !== undefined) { dropMaxModerate.value = result.dropMaxModerate; updateRangeLabel(dropMaxModerate, dropMaxModerateVal); }
    if (result.dropMaxHeavy !== undefined) { dropMaxHeavy.value = result.dropMaxHeavy; updateRangeLabel(dropMaxHeavy, dropMaxHeavyVal); }
    if (result.dropSpeed) dropSpeed.value = result.dropSpeed;

    if (result.weatherData) {
      currentWeatherData = result.weatherData;
      displayWeatherData(result.weatherData);
    }
  });
}

// === Sauvegarder la configuration ===
function saveConfig() {
  const config = {
    latitude: parseFloat(configLatitude.value) || null,
    longitude: parseFloat(configLongitude.value) || null,
    cityName: configCityName.value || '—',
    autoMode: configAutoMode.checked,
    autoStart: configAutoStart.checked,
    showSplash: configShowSplash.checked,
    thresholdLightMin: parseFloat(thresholdLightMin.value) || 0.1,
    thresholdLightMax: parseFloat(thresholdLightMax.value) || 2,
    thresholdModerateMin: parseFloat(thresholdModerateMin.value) || 2,
    thresholdModerateMax: parseFloat(thresholdModerateMax.value) || 10,
    thresholdHeavyMin: parseFloat(thresholdHeavyMin.value) || 10,
    dropMaxLight: parseInt(dropMaxLight.value) || 40,
    dropMaxModerate: parseInt(dropMaxModerate.value) || 100,
    dropMaxHeavy: parseInt(dropMaxHeavy.value) || 200,
    dropSpeed: dropSpeed.value
  };

  chrome.storage.local.set(config, () => {
    if (chrome.runtime.lastError) {
      showSaveStatus('Erreur lors de la sauvegarde', 'error');
    } else {
      showSaveStatus('Configuration enregistrée ✓', 'success');

      // Notifier le content script si la pluie est active
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        if (tabs[0] && tabs[0].id) {
          chrome.tabs.sendMessage(tabs[0].id, {
            action: 'configUpdated',
            config: {
              dropMaxLight: config.dropMaxLight,
              dropMaxModerate: config.dropMaxModerate,
              dropMaxHeavy: config.dropMaxHeavy,
              dropSpeed: config.dropSpeed,
              showSplash: config.showSplash,
              autoMode: config.autoMode
            }
          }).catch(() => {});
        }
      });
    }
  });
}

// === Réinitialiser ===
function resetConfig() {
  chrome.storage.local.set({
    latitude: null,
    longitude: null,
    cityName: '—',
    autoMode: false,
    autoStart: false,
    showSplash: true,
    thresholdLightMin: 0.1,
    thresholdLightMax: 2,
    thresholdModerateMin: 2,
    thresholdModerateMax: 10,
    thresholdHeavyMin: 10,
    dropMaxLight: 40,
    dropMaxModerate: 100,
    dropMaxHeavy: 200,
    dropSpeed: '1',
    weatherData: null
  }, () => {
    loadConfig();
    showSaveStatus('Configuration réinitialisée', 'success');
  });
}

// === Afficher le statut de sauvegarde ===
function showSaveStatus(message, type) {
  saveStatus.textContent = message;
  saveStatus.className = 'save-status visible ' + type;
  setTimeout(() => {
    saveStatus.classList.remove('visible');
  }, 3000);
}

// === Mise à jour des labels de range ===
function updateRangeLabel(range, label) {
  label.textContent = range.value;
}

dropMaxLight.addEventListener('input', () => updateRangeLabel(dropMaxLight, dropMaxLightVal));
dropMaxModerate.addEventListener('input', () => updateRangeLabel(dropMaxModerate, dropMaxModerateVal));
dropMaxHeavy.addEventListener('input', () => updateRangeLabel(dropMaxHeavy, dropMaxHeavyVal));

// === Recherche de ville (avec autocomplétion) ===
configCityName.addEventListener('input', () => {
  clearTimeout(searchTimeout);
  const query = configCityName.value.trim();
  if (query.length < 2) {
    searchResults.classList.remove('visible');
    searchResults.innerHTML = '';
    return;
  }
  searchTimeout = setTimeout(() => searchCities(query), 300);
});

configSearchCity.addEventListener('click', () => {
  const query = configCityName.value.trim();
  if (query) searchCities(query);
});

async function searchCities(query) {
  try {
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=6&language=fr&format=json`;
    const response = await fetch(url);
    const data = await response.json();

    if (data.results && data.results.length > 0) {
      searchResults.innerHTML = '';
      searchResults.classList.add('visible');

      data.results.forEach((result) => {
        const item = document.createElement('div');
        item.className = 'search-result-item';
        const country = result.country || result.country_code || '';
        item.innerHTML = `<span class="result-name">${result.name}</span> <span class="result-country">${country} · ${result.latitude.toFixed(4)}, ${result.longitude.toFixed(4)}</span>`;
        item.addEventListener('click', () => {
          selectCity(result);
        });
        searchResults.appendChild(item);
      });
    } else {
      searchResults.classList.remove('visible');
    }
  } catch (err) {
    console.error('Erreur recherche ville:', err);
  }
}

function selectCity(result) {
  configCityName.value = result.name + (result.country ? `, ${result.country}` : '');
  configLatitude.value = result.latitude;
  configLongitude.value = result.longitude;
  searchResults.classList.remove('visible');
  searchResults.innerHTML = '';
  fetchWeather(result.latitude, result.longitude);
}

// === Géolocalisation ===
configDetectLocation.addEventListener('click', () => {
  if (!navigator.geolocation) {
    showSaveStatus('Géolocalisation non supportée', 'error');
    return;
  }
  navigator.geolocation.getCurrentPosition(
    (position) => {
      configLatitude.value = position.coords.latitude;
      configLongitude.value = position.coords.longitude;

      // Reverse geocoding via Open-Meteo
      reverseGeocode(position.coords.latitude, position.coords.longitude);
      fetchWeather(position.coords.latitude, position.coords.longitude);
    },
    (error) => {
      showSaveStatus('Erreur de localisation: ' + error.message, 'error');
    }
  );
});

async function reverseGeocode(lat, lon) {
  try {
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=reverse&latitude=${lat}&longitude=${lon}&count=1&language=fr&format=json`;
    // Open-Meteo ne supporte pas le reverse geocoding directement,
    // on utilise donc une approche alternative
    const resp = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m&timezone=auto`);
    if (resp.ok) {
      // On laisse le nom de ville vide — l'utilisateur peut le définir
      configCityName.value = `${lat.toFixed(4)}, ${lon.toFixed(4)}`;
    }
  } catch (err) {
    configCityName.value = `${lat.toFixed(4)}, ${lon.toFixed(4)}`;
  }
}

// === Météo ===
configRefreshWeather.addEventListener('click', () => {
  const lat = parseFloat(configLatitude.value);
  const lon = parseFloat(configLongitude.value);
  if (!lat || !lon) {
    showSaveStatus('Définissez d\'abord une localisation', 'error');
    return;
  }
  fetchWeather(lat, lon);
});

async function fetchWeather(lat, lon) {
  configWeatherDisplay.innerHTML = '<span class="weather-placeholder">Chargement...</span>';
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,precipitation,rain,weather_code,wind_speed_10m&timezone=auto&forecast_days=1`;
    const response = await fetch(url);
    const data = await response.json();

    if (data.current) {
      currentWeatherData = {
        temp: data.current.temperature_2m,
        humidity: data.current.relative_humidity_2m,
        rain: data.current.rain || data.current.precipitation || 0,
        weatherCode: data.current.weather_code,
        windSpeed: data.current.wind_speed_10m,
        timestamp: Date.now()
      };
      displayWeatherData(currentWeatherData);
      chrome.storage.local.set({ weatherData: currentWeatherData });
    }
  } catch (err) {
    configWeatherDisplay.innerHTML = '<span style="color:#ef5350">Erreur réseau</span>';
  }
}

function displayWeatherData(data) {
  const emoji = getWeatherEmoji(data.weatherCode);
  const desc = getWeatherDesc(data.weatherCode);

  configWeatherDisplay.innerHTML = `
    <div class="weather-display-content">
      <div class="weather-emoji">${emoji}</div>
      <div class="weather-details">
        <div class="weather-temp">${Math.round(data.temp)}°C</div>
        <div class="weather-desc">${desc} · Humidité ${data.humidity}% · Vent ${data.windSpeed} km/h</div>
        <div class="weather-rain-mm">🌧️ ${data.rain} mm de pluie</div>
      </div>
    </div>
  `;
}

function getWeatherEmoji(code) {
  if (code <= 3) return '☀️';
  if (code <= 48) return '🌫️';
  if (code <= 57) return '🌦️';
  if (code <= 67) return '🌧️';
  if (code <= 77) return '❄️';
  if (code <= 82) return '🌧️';
  if (code <= 86) return '❄️';
  if (code >= 95) return '⛈️';
  return '🌤️';
}

function getWeatherDesc(code) {
  if (code === 0) return 'Ciel clair';
  if (code <= 3) return 'Partiellement nuageux';
  if (code <= 48) return 'Brouillard';
  if (code <= 57) return 'Bruine';
  if (code <= 67) return 'Pluie';
  if (code <= 77) return 'Neige';
  if (code <= 82) return 'Averses';
  if (code <= 86) return 'Neige';
  if (code >= 95) return 'Orage';
  return 'Variable';
}

// === Boutons principaux ===
configSave.addEventListener('click', saveConfig);
configReset.addEventListener('click', resetConfig);

// === Charger au démarrage ===
document.addEventListener('DOMContentLoaded', loadConfig);
