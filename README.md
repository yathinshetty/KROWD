<div align="center">

# KROWD

### Explore Destinations. Stay Crowd-Aware

**Discover places. Understand crowds. Explore smarter.**

An interactive map-based application to explore places, understand crowd patterns, and discover city conditions across Karnataka.

<br/>

<a href="https://github.com/yathinshetty/KROWD/releases/tag/V1.0.0">
  <img src="https://img.shields.io/badge/DOWNLOAD%20ANDROID%20APP-84CC16?style=for-the-badge&logo=android&logoColor=white" alt="Download KROWD Android App"/>
</a>

<a href="https://github.com/yathinshetty/KROWD">
  <img src="https://img.shields.io/badge/VIEW%20SOURCE%20CODE-181717?style=for-the-badge&logo=github&logoColor=white" alt="View Source Code"/>
</a>

<br/>

<a href="https://github.com/yathinshetty/KROWD/releases/latest">
  <img src="https://img.shields.io/github/v/release/yathinshetty/KROWD?color=84CC16&label=Latest%20Release" alt="Latest Release"/>
</a>
<img src="https://img.shields.io/badge/Platform-Android-brightgreen?logo=android" alt="Android"/>
<img src="https://img.shields.io/badge/Status-Available-84CC16" alt="Available"/>

<br/><br/>

**Android APK Available · Version 1.0.0 · Free Download**

</div>

---

## 📱 Download & Install KROWD

KROWD is available as an Android APK.

### Download

**[⬇️ Download KROWD Android App — v1.0.0](https://github.com/yathinshetty/KROWD/releases/tag/V1.0.0)**

### Installation Instructions

1. Click the download button above.
2. Open the latest KROWD release.
3. Download `KROWD-V1.0.0.zip`.
4. Extract the ZIP file on your Android phone.
5. Open the extracted `KROWD.apk` file.
6. Allow installation from this source if prompted.
7. Tap **Install**.
8. Open KROWD and allow location access to discover nearby places.

**Note:** KROWD is currently distributed through GitHub as a direct Android APK download and is not available on the Google Play Store.

---

## 🌍 About KROWD

KROWD is a map-based place discovery and city intelligence application designed to help people explore places across India. Discover temples, malls, tourist attractions, parks, restaurants, markets, and other popular destinations.


It combines an interactive map-first interface with:

- Live Open-Meteo weather information.
- TomTom Live Traffic Flow data.
- Time-of-day crowd intelligence.
- Anonymous community crowd reports.
- Nearby place discovery and distance-based filtering.
- GPS-based city-aware insights.

The goal is to help people make more informed decisions about where to go and when to visit.

---

## ✨ Core Features

### 1. Interactive Map & Place Discovery

- Map-first interface powered by MapLibre GL JS.
- Explore 189 verified locations across Karnataka.
- Discover temples, malls, parks, tourist destinations, restaurants, markets, and more.
- Search places and explore nearby destinations.
- View detailed information through an interactive location panel.

### 2. Crowd Intelligence

- Crowd levels categorized as Low, Moderate, High, and Very High.
- Time-of-day crowd pattern estimation.
- Category-based crowd intelligence.
- Weather and traffic signals used to adjust crowd estimates.
- Anonymous community crowd reports with a 90-minute rolling window.

### 3. Live Weather Information

Powered by the Open-Meteo Forecast API.

- Current temperature.
- Feels-like temperature.
- Rain probability.
- Humidity.
- UV index.
- Visibility.
- Hourly weather forecast.
- 7-day weather forecast.

### 4. Live Traffic Intelligence

Powered by the TomTom Traffic Flow Segment API.

- Live road speeds.
- Free-flow speed comparison.
- Traffic delay information.
- Congestion level indicators.
- Viewport-scoped traffic data.

### 5. Nearby Discovery & Smart Filtering

The Nearby view includes:

**Sorting options:**
- Nearest.
- Nearby & less crowded.
- Least crowded.
- Most popular.
- Best weather conditions.

**Distance filtering:**
- Adjustable distance range from 2 km to 100 km.
- Any-distance option.
- Real-time filtering using Haversine distance calculations.

### 6. GPS-Aware City Insights

Automatically identifies the user's nearest supported Karnataka city hub.

The Insights view provides:

- City-specific weather information.
- Corridor traffic status.
- Hourly crowd rhythm charts.
- Notable activity spikes.
- Busy and less-crowded destination lists.
- Regional city intelligence.

### 7. Google Maps Navigation

- Get Directions option for discovered locations.
- Opens Google Maps navigation using destination coordinates.
- Supports opening the native Google Maps application when available.

### 8. Responsive Mobile-First Experience

- Mobile-friendly interactive interface.
- Expandable three-state bottom sheet.
- Floating bottom navigation.
- Smooth transitions and micro-interactions.
- Desktop discovery rail and location intelligence drawer.

---

## 🗺️ Place Directory Architecture

KROWD organizes its 189 locations into two categories.

| Category | Number of Places | Description |
|---|---:|---|
| Visiting Destinations | 568 | Temples, malls, parks, tourist landmarks, restaurants, markets, and event venues |
| Transport Hubs | 186 | Metro stations, KSRTC/BMTC terminals, railway junctions, BRTS corridors, and airports |
| **Total** | **754** | India location directory |

Transport hubs are excluded from the default sightseeing layer and are surfaced through transit-related searches or the Transport category.

---

## 🛠️ Tech Stack

| Category | Technologies |
|---|---|
| Frontend | React 19, TypeScript, Vite 8 |
| Styling | Tailwind CSS v4 |
| Animations | Motion (`motion/react`) |
| Mapping | MapLibre GL JS |
| Data Visualization | Recharts |
| Icons | Lucide React |
| Backend | Node.js, Express |
| Development Server | TSX |
| Weather API | Open-Meteo |
| Traffic API | TomTom Traffic Flow |
| Mobile Application | Capacitor |
| PWA | vite-plugin-pwa |
| Version Control | Git & GitHub |
| Deployment | Vercel |

---

## 🎨 Design System & Aesthetics

KROWD uses an Apple Maps-inspired spatial layout styled with a crisp **Neo-Mint & Obsidian** palette.

| Token | Hex | Role |
|---|---|---|
| Neo-Mint Canvas | `#E6F4D7` | Primary app canvas and map framing |
| Soft Mint Surface | `#F2FAE8` | Secondary hover and subtle tinted pills |
| Card Surface | `#FFFFFF` | Elevated cards, popovers, and bottom sheet |
| Obsidian Ink | `#121814` | Dark intelligence cards and active pills |
| Primary Text | `#1A211C` | Headings and primary UI copy |
| Muted Sage Text | `#627065` | Metadata and secondary labels |
| Electric Lime Accent | `#84CC16` / `#A3E635` | Primary actions and highlights |
| Sage Border | `#D1E7BD` | Card and control borders |
| Crowd Colors | `#4ADE80`, `#FACC15`, `#F87171`, `#EF4444` | Crowd-level indicators |

### Typography & Interactions

- Plus Jakarta Sans for display headings.
- System sans-serif typography for interface elements.
- Tabular numerals for telemetry.
- GPU-accelerated opacity and transform transitions.
- Smooth tab navigation and tactile button feedback.
- Responsive mobile and desktop layouts.

---

## ⚙️ Getting Started

Want to explore the source code or run KROWD locally? Follow these instructions.

### Prerequisites

- Node.js 20+
- npm
- Git
- Code editor (VS Code recommended)

### 1. Clone the Repository

```bash
git clone https://github.com/yathinshetty/KROWD.git
```

### 2. Navigate to the Project

```bash
cd KROWD
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Configure Environment Variables

Copy `.env.example` to `.env` and configure the required or optional environment variables.

```bash
cp .env.example .env
```

Available configuration:

| Variable | Description |
|---|---|
| `VITE_TOMTOM_API_KEY` | TomTom Traffic Flow API key |
| `PORT` | Express server port (defaults to `3000`) |

### 5. Start the Development Server

```bash
npm run dev
```

The Express + Vite middleware server listens on:

```text
http://localhost:3000
```

### 6. Typecheck & Production Build

```bash
npm run lint
npm run build
```

---

## 📂 Project Structure

```text
KROWD/
│
├── server.ts
│
├── server/
│   ├── data/
│   │   └── bengaluruPlaces.ts
│   │
│   └── services/
│       └── Server-side crowd, traffic,
│           weather, and report services
│
├── src/
│   ├── App.tsx
│   ├── index.css
│   │
│   ├── components/
│   │   ├── common/
│   │   ├── discover/
│   │   ├── map/
│   │   ├── place/
│   │   └── search/
│   │
│   ├── hooks/
│   │   ├── useGeolocation
│   │   └── useRecentSearches
│   │
│   ├── pages/
│   │   ├── NearbyPage
│   │   └── InsightsPage
│   │
│   ├── services/
│   │   └── API client and intelligence services
│   │
│   ├── types/
│   │   └── krowd.ts
│   │
│   └── utils/
│       └── Utility functions and helpers
│
├── .env.example
├── package.json
└── README.md
```

---

## 🔮 Future Improvements

- More location coverage across Karnataka.
- Improved crowd prediction accuracy.
- Additional community reporting capabilities.
- Enhanced traffic intelligence.
- More detailed location insights.
- Further Android application improvements.

---

## ⚠️ Data & Accuracy

KROWD combines external weather and traffic information with time-based crowd estimates and anonymous community reports.

Crowd estimates are not direct measurements from physical crowd sensors. Actual conditions may differ from predicted crowd levels.

Live weather and traffic information depend on the availability of their respective API services.

---

## 📌 Project Links

| Resource | Link |
|---|---|
| Live Application | [KROWD Web App](https://krowdindia.vercel.app/) |
| GitHub Repository | [KROWD Source Code](https://github.com/yathinshetty/KROWD) |
| Android Release | [Download KROWD v1.0.0](https://github.com/yathinshetty/KROWD/releases/tag/V1.0.0) |
| Latest Release | [GitHub Releases](https://github.com/yathinshetty/KROWD/releases/latest) |

---

## 👨‍💻 Developer

**Yathin AG**

CSE Student | AI & Backend Enthusiast | Developer

- GitHub: [@yathinshetty](https://github.com/yathinshetty)
- LinkedIn: [Yathin Shetty](https://www.linkedin.com/in/yathinshettyy/)

---

<div align="center">

### KROWD

**Discover More. Explore Smarter.**

Built with curiosity and a passion for technology.

</div>

© 2026 Yathin AG. All Rights Reserved.

The source code of KROWD is publicly available for viewing
and educational reference. Unauthorized copying, modification,
redistribution, or commercial use is not permitted.
