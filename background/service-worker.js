/* service-worker.js — Background : gère la météo et l'état global */

'use strict';

// Installation de l'extension
chrome.runtime.onInstalled.addListener(() => {
  console.log('🌧️ Extension Pluie Météo installée');

  // Valeurs par défaut
  chrome.storage.local.set({
    rainEnabled: false,
    rainIntensity: 0,
    autoMode: false,
    latitude: null,
    longitude: null,
    cityName: '—',
    weatherData: null
  });
});

// Écouter les messages du popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'getWeather') {
    handleGetWeather(message.lat, message.lon)
      .then(data => sendResponse({ success: true, data }))
      .catch(err => sendResponse({ success: false, error: err.message }));
    return true; // Réponse asynchrone
  }

  if (message.action === 'geocode') {
    handleGeocode(message.query)
      .then(data => sendResponse({ success: true, data }))
      .catch(err => sendResponse({ success: false, error: err.message }));
    return true;
  }
});

// Récupérer la météo
async function handleGetWeather(lat, lon) {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,rain,weather_code,wind_speed_10m&timezone=auto&forecast_days=1`;

  const response = await fetch(url);
  if (!response.ok) throw new Error('API météo indisponible');

  const data = await response.json();
  return {
    temp: data.current.temperature_2m,
    humidity: data.current.relative_humidity_2m,
    rain: data.current.rain || data.current.precipitation || 0,
    weatherCode: data.current.weather_code,
    windSpeed: data.current.wind_speed_10m,
    timestamp: Date.now()
  };
}

// Géocodage de ville
async function handleGeocode(query) {
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=1&language=fr&format=json`;

  const response = await fetch(url);
  if (!response.ok) throw new Error('Géocodage indisponible');

  const data = await response.json();
  if (data.results && data.results.length > 0) {
    return {
      lat: data.results[0].latitude,
      lon: data.results[0].longitude,
      name: data.results[0].name,
      country: data.results[0].country || ''
    };
  }
  throw new Error('Ville non trouvée');
}

// Rafraîchir périodiquement la météo pour le mode auto (toutes les 15 minutes)
const REFRESH_INTERVAL = 15 * 60 * 1000;

async function refreshWeatherIfNeeded() {
  const result = await chrome.storage.local.get([
    'autoMode', 'latitude', 'longitude', 'weatherData', 'rainEnabled'
  ]);

  if (!result.autoMode || !result.latitude || !result.longitude || !result.rainEnabled) {
    return;
  }

  const age = result.weatherData ? Date.now() - result.weatherData.timestamp : Infinity;
  if (age > REFRESH_INTERVAL) {
    try {
      const weatherData = await handleGetWeather(result.latitude, result.longitude);
      await chrome.storage.local.set({ weatherData });

      // Calculer l'intensité automatique
      const rainMm = weatherData.rain;
      let autoIntensity = 0;
      if (rainMm > 10) autoIntensity = 3;
      else if (rainMm > 2) autoIntensity = 2;
      else if (rainMm > 0.1) autoIntensity = 1;

      await chrome.storage.local.set({ rainIntensity: autoIntensity });

      // Notifier les onglets
      const tabs = await chrome.tabs.query({});
      for (const tab of tabs) {
        if (tab.id) {
          chrome.tabs.sendMessage(tab.id, {
            action: 'setRainIntensity',
            intensity: autoIntensity
          }).catch(() => {});
        }
      }
    } catch (err) {
      console.error('Erreur refresh météo:', err);
    }
  }
}

// Alarm périodique
chrome.alarms.create('weatherRefresh', { periodInMinutes: 15 });

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === 'weatherRefresh') {
    refreshWeatherIfNeeded();
  }
});

console.log('🌧️ Service Worker Pluie Météo démarré');
