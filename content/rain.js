/* rain.js — Content script : génère la pluie sur la page */

(function () {
  'use strict';

  // Éviter les doubles injections
  if (window.__rainExtensionLoaded) return;
  window.__rainExtensionLoaded = true;

  let container = null;
  let activeDrops = [];
  let animationId = null;
  let currentIntensity = 0; // 0 = pas de pluie, 1 = légère, 2 = modérée, 3 = forte
  let maxDrops = 0;
  let spawnRate = 0; // gouttes par seconde
  let lastSpawnTime = 0;
  let isRunning = false;

  // --- Création du conteneur ---
  function createContainer() {
    if (container) return;
    container = document.createElement('div');
    container.className = 'rain-container';
    container.id = '__rainExtensionContainer';
    document.body.appendChild(container);
  }

  // --- Suppression du conteneur ---
  function removeContainer() {
    if (container) {
      container.remove();
      container = null;
    }
    activeDrops = [];
  }

  // --- Créer une goutte ---
  function createDrop() {
    if (!container) return;

    const drop = document.createElement('div');
    drop.className = 'rain-drop';

    // Position horizontale aléatoire
    const x = Math.random() * window.innerWidth;
    drop.style.left = x + 'px';

    // Taille variable selon l'intensité
    const height = 12 + Math.random() * 18 + currentIntensity * 4;
    const width = 1 + Math.random() * 1.5 + currentIntensity * 0.3;
    drop.style.height = height + 'px';
    drop.style.width = width + 'px';

    // Vitesse variable (plus rapide = plus intense)
    const duration = 0.6 + Math.random() * 1.2 - currentIntensity * 0.15;
    drop.style.animationDuration = duration + 's';

    // Délai aléatoire pour éviter la synchronisation
    drop.style.animationDelay = '0s';

    container.appendChild(drop);
    activeDrops.push({ el: drop, createdAt: performance.now(), duration: duration * 1000 });

    // Nettoyer les gouttes qui ont fini leur animation
    cleanupDrops();
  }

  // --- Nettoyer les gouttes terminées ---
  function cleanupDrops() {
    const now = performance.now();
    activeDrops = activeDrops.filter(d => {
      if (now - d.createdAt > d.duration + 200) {
        if (d.el.parentNode) d.el.remove();
        return false;
      }
      return true;
    });
  }

  // --- Boucle d'animation ---
  function rainLoop(timestamp) {
    if (!isRunning) return;

    // Spawn de nouvelles gouttes selon le taux
    if (timestamp - lastSpawnTime > 1000 / spawnRate) {
      const dropsToSpawn = Math.max(1, Math.floor(spawnRate / 60));
      for (let i = 0; i < dropsToSpawn; i++) {
        if (activeDrops.length < maxDrops) {
          createDrop();
        }
      }
      lastSpawnTime = timestamp;
    }

    cleanupDrops();
    animationId = requestAnimationFrame(rainLoop);
  }

  // --- Configurer l'intensité ---
  function setIntensity(intensity) {
    currentIntensity = Math.max(0, Math.min(3, intensity));

    if (currentIntensity === 0) {
      stopRain();
      return;
    }

    // Définir les paramètres selon l'intensité
    switch (currentIntensity) {
      case 1: // Pluie légère
        maxDrops = 40;
        spawnRate = 20;
        break;
      case 2: // Pluie modérée
        maxDrops = 100;
        spawnRate = 60;
        break;
      case 3: // Pluie forte
        maxDrops = 200;
        spawnRate = 120;
        break;
      default:
        maxDrops = 0;
        spawnRate = 0;
    }

    startRain();
  }

  // --- Démarrer la pluie ---
  function startRain() {
    if (isRunning) return;
    createContainer();
    isRunning = true;
    lastSpawnTime = performance.now();
    animationId = requestAnimationFrame(rainLoop);
  }

  // --- Arrêter la pluie ---
  function stopRain() {
    isRunning = false;
    if (animationId) {
      cancelAnimationFrame(animationId);
      animationId = null;
    }
    // Supprimer toutes les gouttes
    activeDrops.forEach(d => { if (d.el.parentNode) d.el.remove(); });
    activeDrops = [];
    removeContainer();
  }

  // --- Écouter les messages du background/popup ---
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === 'setRainIntensity') {
      setIntensity(message.intensity);
      sendResponse({ success: true });
    } else if (message.action === 'getStatus') {
      sendResponse({ running: isRunning, intensity: currentIntensity });
    } else if (message.action === 'stopRain') {
      stopRain();
      sendResponse({ success: true });
    }
    return true;
  });

  // --- Vérifier l'état stocké au chargement ---
  chrome.storage.local.get(['rainEnabled', 'rainIntensity'], (result) => {
    if (result.rainEnabled && result.rainIntensity > 0) {
      setIntensity(result.rainIntensity);
    }
  });

  console.log('🌧️ Extension Pluie Météo chargée !');
})();
