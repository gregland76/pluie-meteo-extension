/* popup.js — Logique du popup */

document.addEventListener('DOMContentLoaded', () => {
  // Éléments DOM
  const rainToggle = document.getElementById('rainToggle');
  const btnLight = document.getElementById('btnLight');
  const btnModerate = document.getElementById('btnModerate');
  const btnHeavy = document.getElementById('btnHeavy');
  const autoMode = document.getElementById('autoMode');
  const weatherInfo = document.getElementById('weatherInfo');
  const cityName = document.getElementById('cityName');
  const detectLocation = document.getElementById('detectLocation');
  const citySearch = document.getElementById('citySearch');
  const searchCity = document.getElementById('searchCity');
  const refreshWeather = document.getElementById('refreshWeather');
  const intensityButtons = [btnLight, btnModerate, btnHeavy];

  let currentIntensity = 0;
  let currentLat = null;
  let currentLon = null;
  let currentCity = '—';
  let weatherRainMm = 0;

  // --- Charger l'état sauvegardé ---
  chrome.storage.local.get([
    'rainEnabled', 'rainIntensity', 'autoMode',
    'latitude', 'longitude', 'cityName', 'weatherData'
  ], (result) => {
    if (result.rainEnabled) {
      rainToggle.checked = true;
    }
    if (result.rainIntensity !== undefined) {
      currentIntensity = result.rainIntensity;
      updateIntensityButtons();
    }
    if (result.autoMode) {
      autoMode.checked = true;
    }
    if (result.latitude && result.longitude) {
      currentLat = result.latitude;
      currentLon = result.longitude;
    }
    if (result.cityName) {
      currentCity = result.cityName;
      cityName.textContent = currentCity;
    }
    if (result.weatherData) {
      displayWeather(result.weatherData);
      if (autoMode.checked) {
        applyAutoIntensity();
      }
    }
  });

  // --- Toggle pluie ---
  rainToggle.addEventListener('change', () => {
    const enabled = rainToggle.checked;
    chrome.storage.local.set({ rainEnabled: enabled });

    if (enabled) {
      applyIntensityToPage(currentIntensity);
    } else {
      sendToActiveTab({ action: 'stopRain' });
    }
  });

  // --- Boutons d'intensité ---
  intensityButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const intensity = parseInt(btn.dataset.intensity);
      currentIntensity = intensity;
      updateIntensityButtons();
      chrome.storage.local.set({ rainIntensity: intensity });

      if (rainToggle.checked) {
        applyIntensityToPage(intensity);
      }
    });
  });

  function updateIntensityButtons() {
    intensityButtons.forEach(btn => {
      const intensity = parseInt(btn.dataset.intensity);
      btn.classList.toggle('active', intensity === currentIntensity);
    });
  }

  // --- Mode automatique ---
  autoMode.addEventListener('change', () => {
    chrome.storage.local.set({ autoMode: autoMode.checked });
    if (autoMode.checked) {
      applyAutoIntensity();
    }
  });

  function applyAutoIntensity() {
    // Convertir mm de pluie en intensité 0-3
    // 0 mm = pas de pluie, 0.1-2 mm = léger, 2-10 mm = modéré, >10 mm = fort
    let autoIntensity = 0;
    if (weatherRainMm > 10) {
      autoIntensity = 3;
    } else if (weatherRainMm > 2) {
      autoIntensity = 2;
    } else if (weatherRainMm > 0.1) {
      autoIntensity = 1;
    }

    currentIntensity = autoIntensity;
    updateIntensityButtons();
    chrome.storage.local.set({ rainIntensity: autoIntensity });

    if (rainToggle.checked) {
      applyIntensityToPage(autoIntensity);
    }
  }

  // --- Envoyer l'intensité à l'onglet actif ---
  function applyIntensityToPage(intensity) {
    sendToActiveTab({ action: 'setRainIntensity', intensity });
  }

  function sendToActiveTab(message) {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0] && tabs[0].id) {
        chrome.tabs.sendMessage(tabs[0].id, message).catch(() => {
          // L'onglet n'a peut-être pas encore le content script
        });
      }
    });
  }

  // --- Géolocalisation ---
  detectLocation.addEventListener('click', () => {
    cityName.textContent = 'Localisation...';
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          currentLat = position.coords.latitude;
          currentLon = position.coords.longitude;
          chrome.storage.local.set({ latitude: currentLat, longitude: currentLon });
          fetchWeather(currentLat, currentLon);
        },
        (error) => {
          cityName.textContent = 'Erreur de localisation';
          console.error('Geolocation error:', error);
        }
      );
    } else {
      cityName.textContent = 'Géolocalisation non supportée';
    }
  });

  // --- Recherche de ville ---
  searchCity.addEventListener('click', () => {
    const query = citySearch.value.trim();
    if (!query) return;
    searchCityByQuery(query);
  });

  citySearch.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      const query = citySearch.value.trim();
      if (!query) return;
      searchCityByQuery(query);
    }
  });

  async function searchCityByQuery(query) {
    cityName.textContent = 'Recherche...';
    try {
      const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=1&language=fr&format=json`;
      const response = await fetch(url);
      const data = await response.json();

      if (data.results && data.results.length > 0) {
        const result = data.results[0];
        currentLat = result.latitude;
        currentLon = result.longitude;
        currentCity = result.name + (result.country ? `, ${result.country}` : '');
        cityName.textContent = currentCity;
        chrome.storage.local.set({
          latitude: currentLat,
          longitude: currentLon,
          cityName: currentCity
        });
        fetchWeather(currentLat, currentLon);
      } else {
        cityName.textContent = 'Ville non trouvée';
      }
    } catch (err) {
      cityName.textContent = 'Erreur réseau';
      console.error(err);
    }
  }

  // --- Récupérer la météo ---
  refreshWeather.addEventListener('click', () => {
    if (currentLat && currentLon) {
      fetchWeather(currentLat, currentLon);
    } else {
      cityName.textContent = 'Localisez-vous d\'abord';
    }
  });

  async function fetchWeather(lat, lon) {
    weatherInfo.innerHTML = '<span class="loading">Chargement...</span>';
    try {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,rain,weather_code,wind_speed_10m&timezone=auto&forecast_days=1`;
      const response = await fetch(url);
      const data = await response.json();

      if (data.current) {
        weatherRainMm = data.current.rain || data.current.precipitation || 0;
        const weatherData = {
          temp: data.current.temperature_2m,
          humidity: data.current.relative_humidity_2m,
          rain: weatherRainMm,
          weatherCode: data.current.weather_code,
          windSpeed: data.current.wind_speed_10m,
          timestamp: Date.now()
        };

        chrome.storage.local.set({ weatherData });
        displayWeather(weatherData);

        if (autoMode.checked) {
          applyAutoIntensity();
        }
      }
    } catch (err) {
      weatherInfo.innerHTML = '<span style="color:#ef5350">Erreur météo</span>';
      console.error(err);
    }
  }

  function displayWeather(data) {
    const weatherEmoji = getWeatherEmoji(data.weatherCode);
    const weatherDesc = getWeatherDesc(data.weatherCode);

    weatherInfo.innerHTML = `
      <div class="weather-icon">${weatherEmoji}</div>
      <div class="weather-temp">${Math.round(data.temp)}°C</div>
      <div class="weather-desc">${weatherDesc} · Humidité ${data.humidity}%</div>
      <div class="weather-rain">🌧️ ${data.rain} mm de pluie</div>
    `;
  }

  function getWeatherEmoji(code) {
    if (code <= 3) return '☀️';
    if (code <= 48) return '🌫️';
    if (code <= 57) return '🌧️';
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

  // --- Ouvrir la page de configuration ---
  document.getElementById('openOptions').addEventListener('click', () => {
    if (chrome.runtime.openOptionsPage) {
      chrome.runtime.openOptionsPage();
    } else {
      window.open(chrome.runtime.getURL('options/options.html'));
    }
  });

  // --- Charger la météo automatiquement si coordonnées dispo ---
  if (currentLat && currentLon) {
    chrome.storage.local.get(['weatherData'], (result) => {
      if (result.weatherData) {
        const age = Date.now() - result.weatherData.timestamp;
        // Rafraîchir si plus de 30 minutes
        if (age > 30 * 60 * 1000) {
          fetchWeather(currentLat, currentLon);
        }
      } else {
        fetchWeather(currentLat, currentLon);
      }
    });
  }
});
