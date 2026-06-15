# 🌧️ Pluie Météo — Extension Chrome / Edge

**Pluie Météo** est une extension qui fait tomber de la pluie sur les pages web que vous visitez, en fonction de la **météo réelle** de votre localisation. Plus il pleut dans la réalité, plus l'extension affiche de gouttes !

---

## ✨ Fonctionnalités

- **🌍 Météo en temps réel** — Utilise l'API gratuite [Open-Meteo](https://open-meteo.com) (aucune clé API requise)
- **📍 Géolocalisation automatique** ou recherche de ville manuelle
- **🎚️ 3 niveaux d'intensité** :
  - 🌦️ **Léger** — Quelques gouttes (0,1–2 mm de pluie)
  - 🌧️ **Modéré** — Pluie régulière (2–10 mm)
  - ⛈️ **Fort** — Forte pluie (+10 mm)
- **🤖 Mode automatique** — L'intensité s'adapte automatiquement à la quantité de pluie réelle
- **⚙️ Page de configuration complète** — Réglages des seuils de pluie, nombre de gouttes, vitesse, et comportement
- **🔄 Rafraîchissement automatique** toutes les 15 minutes en mode automatique
- **🎨 Gouttes animées** en CSS avec variation de taille et vitesse selon l'intensité

---

## 📦 Installation

### Depuis le code source

1. **Téléchargez** ou **clonez** ce dépôt
2. Ouvrez **Chrome** ou **Edge**
3. Allez sur `chrome://extensions` (ou `edge://extensions`)
4. Activez le **Mode développeur** (coin supérieur droit)
5. Cliquez sur **Charger l'extension non empaquetée**
6. Sélectionnez le dossier `weather-rain-extension/`

### Via le Chrome Web Store (à venir)

*Bientôt disponible — restez à l'écoute !*

---

## 🚀 Utilisation

1. Cliquez sur l'icône 🌧️ dans la barre d'outils
2. **Localisez-vous** : cliquez sur "📍 Me localiser" ou cherchez une ville
3. **Activez la pluie** avec l'interrupteur
4. Choisissez l'intensité ou activez le **mode automatique**

Ou ouvrez la **page de configuration** (clic droit sur l'icône → Options) pour des réglages avancés.

---

## ⚙️ Configuration avancée

La page d'options (accessible depuis le popup ou via `chrome://extensions`) permet de personnaliser :

| Section | Réglages |
|---------|----------|
| **📍 Localisation** | Recherche de ville, coordonnées GPS, météo actuelle |
| **🌧️ Quantité de pluie** | Seuils personnalisés pour chaque niveau d'intensité |
| **💧 Gouttes** | Nombre max de gouttes par niveau, vitesse d'animation |
| **⚙️ Comportement** | Mode automatique, démarrage auto, éclaboussures |

---

## 🛠️ Structure du projet

```
weather-rain-extension/
├── manifest.json              # Configuration Chrome/Edge (Manifest V3)
├── background/
│   └── service-worker.js      # Service worker : météo, alarmes, messages
├── content/
│   ├── rain.js                # Content script : génère les gouttes de pluie
│   └── rain.css               # Styles d'animation des gouttes
├── popup/
│   ├── popup.html             # Interface du popup
│   ├── popup.css              # Style du popup
│   └── popup.js               # Logique du popup
├── options/
│   ├── options.html           # Page de configuration
│   ├── options.css            # Style de la configuration
│   └── options.js             # Logique de la configuration
├── icons/
│   ├── icon.svg               # Icône source (SVG)
│   ├── icon-16.png            # Icône 16×16
│   ├── icon-48.png            # Icône 48×48
│   └── icon-128.png           # Icône 128×128
└── generate-icons.js          # Script de génération des PNG
```

---

## 🔧 Développement

### Prérequis

- [Node.js](https://nodejs.org/) (pour la génération d'icônes)

### Générer les icônes

```bash
cd weather-rain-extension
npm install
node generate-icons.js
```

### Ajouter l'extension en mode développement

1. Suivez les étapes d'**[installation](#-installation)** ci-dessus
2. Les modifications des fichiers sont appliquées après rechargement de l'extension sur `chrome://extensions`

---

## 📡 API utilisées

- **[Open-Meteo](https://open-meteo.com)** — Météo gratuite et sans clé API
- **[Open-Meteo Geocoding](https://open-meteo.com/en/docs/geocoding-api)** — Recherche de villes

---

## 📄 Licence

Ce projet est sous licence **MIT**. Vous êtes libre de l'utiliser, le modifier et le distribuer.

---

*Fait avec ☕ et 🌧️*
