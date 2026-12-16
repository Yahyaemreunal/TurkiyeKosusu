/**
 * Türkiye'nin 7 coğrafi bölgesi, güçlendiriciler ve engeller için merkezi yapılandırma.
 * Prototipte oyuncuların tüm bölgeleri kısa sürede deneyimleyebilmesi için her bölge 240m sürer.
 */
export const LANE_WIDTH = 2.6;
export const CHUNK_LENGTH = 30;
export const REGION_DURATION_METERS = 240;

export const REGIONS = [
  {
    id: 'marmara',
    name: 'Marmara • İstanbul',
    subtitle: 'İstiklal Caddesi, Galata & Boğaz',
    skyColor: 0x4ca6f5,
    skyTopColor: 0x1d6fd6,
    skyHorizonColor: 0xcbe8ff,
    fogColor: 0xb7dcf8,
    fogDensity: 0.0075,
    sunColor: 0xfff1d6,
    roadColor: 0x525965,
    curbColor: 0xd4c9b8,
    groundColor: 0x5e7261,
    weather: 'none',
    hasTramRails: true,
    accentColor: 0xd93829,
    obstacles: ['tram', 'simit', 'taxi', 'barrier_low', 'barrier_high']
  },
  {
    id: 'icanadolu',
    name: 'İç Anadolu • Kapadokya',
    subtitle: 'Peri Bacaları & Sıcak Hava Balonları',
    skyColor: 0xf2a463,
    skyTopColor: 0x4d7cb8,
    skyHorizonColor: 0xffd099,
    fogColor: 0xf5c89b,
    fogDensity: 0.0085,
    sunColor: 0xffd59e,
    roadColor: 0xc08f65,
    curbColor: 0x916342,
    groundColor: 0xd4a477,
    weather: 'none',
    hasTramRails: false,
    accentColor: 0xe67e22,
    obstacles: ['barrier_low', 'barrier_high', 'simit', 'taxi']
  },
  {
    id: 'karadeniz',
    name: 'Karadeniz • Yaylalar',
    subtitle: 'Sisli Dağlar, Yağmur & Çay Bahçeleri',
    skyColor: 0x5c7c82,
    skyTopColor: 0x3b5862,
    skyHorizonColor: 0x9cb8b3,
    fogColor: 0x8ea9a4,
    fogDensity: 0.015,
    sunColor: 0xd0e4e8,
    roadColor: 0x343c42,
    curbColor: 0x6e563e,
    groundColor: 0x286e3e,
    weather: 'rain',
    hasTramRails: false,
    accentColor: 0x2ecc71,
    obstacles: ['barrier_low', 'barrier_high', 'taxi', 'simit']
  },
  {
    id: 'ege',
    name: 'Ege • Antik Kent & Kıyılar',
    subtitle: 'Mermer Sütunlar & Zeytinlikler',
    skyColor: 0x4fb8f7,
    skyTopColor: 0x2482db,
    skyHorizonColor: 0xd8f1ff,
    fogColor: 0xcceafa,
    fogDensity: 0.007,
    sunColor: 0xfff5d6,
    roadColor: 0xd8d1c5,
    curbColor: 0xf2eee6,
    groundColor: 0x6f9450,
    weather: 'none',
    hasTramRails: false,
    accentColor: 0x2980b9,
    obstacles: ['barrier_low', 'barrier_high', 'simit', 'taxi']
  },
  {
    id: 'akdeniz',
    name: 'Akdeniz • Turkuaz Sahil',
    subtitle: 'Palmiyeler & Turkuaz Deniz Kenarı',
    skyColor: 0x2bc7eb,
    skyTopColor: 0x0e86d4,
    skyHorizonColor: 0xc2f6ff,
    fogColor: 0xb9f0f7,
    fogDensity: 0.0065,
    sunColor: 0xffe8b8,
    roadColor: 0xd6ba87,
    curbColor: 0xf6e6c2,
    groundColor: 0x23b599,
    weather: 'none',
    hasTramRails: false,
    accentColor: 0x00a8cc,
    obstacles: ['taxi', 'simit', 'barrier_low', 'barrier_high']
  },
  {
    id: 'doguanadolu',
    name: 'Doğu Anadolu • Kış Geçidi',
    subtitle: 'Ağrı Dağı & Doğu Ekspresi',
    skyColor: 0x9ec5e6,
    skyTopColor: 0x5c8dc2,
    skyHorizonColor: 0xe6f2fc,
    fogColor: 0xdcebf7,
    fogDensity: 0.011,
    sunColor: 0xf0f7ff,
    roadColor: 0x55606b,
    curbColor: 0xe8f1f7,
    groundColor: 0xe3ecf5,
    weather: 'snow',
    hasTramRails: true,
    accentColor: 0x74b9ff,
    obstacles: ['tram', 'barrier_low', 'barrier_high', 'taxi']
  },
  {
    id: 'guneydoguanadolu',
    name: 'Güneydoğu Anadolu',
    subtitle: 'Mardin Taş Konakları & Göbeklitepe',
    skyColor: 0xe69553,
    skyTopColor: 0x5876a8,
    skyHorizonColor: 0xf7cca0,
    fogColor: 0xebc294,
    fogDensity: 0.0085,
    sunColor: 0xffd291,
    roadColor: 0xb88956,
    curbColor: 0xdcb47e,
    groundColor: 0xc59863,
    weather: 'none',
    hasTramRails: false,
    accentColor: 0xd35400,
    obstacles: ['simit', 'barrier_low', 'barrier_high', 'taxi']
  }
];

export const POWERUP_META = {
  balloon: {
    id: 'balloon',
    label: 'Kapadokya Balonu',
    duration: 7.5,
    color: '#ff6b4a'
  },
  carpet: {
    id: 'carpet',
    label: 'Uçan Halı',
    duration: 20.0,
    color: '#d63031'
  },
  nazar: {
    id: 'nazar',
    label: 'Nazar Boncuğu',
    duration: 16.0,
    color: '#0984e3'
  },
  magnet: {
    id: 'magnet',
    label: 'Altın Mıknatıs',
    duration: 10.0,
    color: '#e17055'
  },
  multiplier: {
    id: 'multiplier',
    label: '2x Çarpan',
    duration: 12.0,
    color: '#fdcb6e'
  },
  shoes: {
    id: 'shoes',
    label: 'Yaylı Süper Ayakkabı',
    duration: 10.5,
    color: '#fb923c'
  }
};
