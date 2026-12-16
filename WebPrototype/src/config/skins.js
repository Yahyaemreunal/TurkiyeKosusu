/**
 * Mağazada satın alınabilir kıyafetler, uçan halılar, nadirlik seviyeleri ve güçlendirme yükseltmeleri.
 */
export const RARITY_META = {
  classic: { label: 'Klasik', color: '#94a3b8' },
  rare: { label: 'Nadir', color: '#38bdf8' },
  epic: { label: 'Destansı', color: '#c084fc' },
  legendary: { label: 'Efsanevi', color: '#fbbf24' }
};

export const OUTFIT_SKINS = [
  {
    id: 'gezgin',
    name: 'İstanbullu Gezgin',
    tagline: 'Klasik mavi kapüşon & kırmızı şapka',
    rarity: 'classic',
    price: 0,
    colors: {
      hoodie: 0x1687e8,
      pants: 0x1f2a37,
      cap: 0xd93829,
      shoeUpper: 0xf8fafc,
      shoeSole: 0xe84118,
      pack: 0x374151
    },
    swatch: ['#1687e8', '#d93829']
  },
  {
    id: 'kaptan',
    name: 'Boğaz Kaptanı',
    tagline: 'Lacivert denizci ceketi & beyaz kep',
    rarity: 'rare',
    price: 120,
    colors: {
      hoodie: 0x1e3a5f,
      pants: 0xd6cfc2,
      cap: 0xf8fafc,
      shoeUpper: 0x1e3a5f,
      shoeSole: 0xf59e0b,
      pack: 0x92400e
    },
    swatch: ['#1e3a5f', '#f8fafc']
  },
  {
    id: 'kapadokya',
    name: 'Kapadokya Kaşifi',
    tagline: 'Kiremit yelek & çöl kaşifi stili',
    rarity: 'rare',
    price: 250,
    colors: {
      hoodie: 0xc25934,
      pants: 0x786246,
      cap: 0xeab308,
      shoeUpper: 0x92400e,
      shoeSole: 0xfde68a,
      pack: 0x451a03
    },
    swatch: ['#c25934', '#eab308']
  },
  {
    id: 'horon',
    name: 'Karadeniz Efe',
    tagline: 'Zümrüt içlik & gece siyahı yelek',
    rarity: 'epic',
    price: 400,
    colors: {
      hoodie: 0x0f766e,
      pants: 0x111827,
      cap: 0x111827,
      shoeUpper: 0x1f2937,
      shoeSole: 0x10b981,
      pack: 0x064e3b,
      emissive: 0x064e3b
    },
    swatch: ['#0f766e', '#10b981']
  },
  {
    id: 'altin_efendi',
    name: 'Altın Efendi',
    tagline: 'Kraliyet siyahı & parlak altın detaylar',
    rarity: 'legendary',
    price: 750,
    colors: {
      hoodie: 0x18181b,
      pants: 0x27272a,
      cap: 0xf59e0b,
      shoeUpper: 0xfbbf24,
      shoeSole: 0xffffff,
      pack: 0xb45309,
      emissive: 0x451a03,
      metalness: 0.45
    },
    swatch: ['#18181b', '#fbbf24']
  },
  {
    id: 'gece_neon',
    name: 'Gece Neon Koşucusu',
    tagline: 'Gece parlayan turkuaz-mor siber stil',
    rarity: 'legendary',
    price: 950,
    colors: {
      hoodie: 0x0891b2,
      pants: 0x1e1b4b,
      cap: 0xe879f9,
      shoeUpper: 0x22d3ee,
      shoeSole: 0xf0abfc,
      pack: 0x4c1d95,
      emissive: 0x06b6d4,
      metalness: 0.35
    },
    swatch: ['#06b6d4', '#e879f9']
  }
];

export const CARPET_SKINS = [
  {
    id: 'hereke',
    name: 'Hereke Klasik',
    tagline: 'Geleneksel bordo & lacivert madalyon',
    rarity: 'classic',
    price: 0,
    palette: {
      base: '#9b1c1c',
      border: '#f59e0b',
      innerBorder: '#1e3a5f',
      diamond: '#1e3a5f',
      core: '#fbbf24',
      fringe: '#f5f0e1',
      emissive: 0x240505
    },
    swatch: ['#9b1c1c', '#fbbf24']
  },
  {
    id: 'milas',
    name: 'Milas Turkuazı',
    tagline: 'Ege turkuazı & mercan dokuma',
    rarity: 'rare',
    price: 100,
    palette: {
      base: '#0e7490',
      border: '#fb923c',
      innerBorder: '#fef3c7',
      diamond: '#c2410c',
      core: '#fef08a',
      fringe: '#fffbeb',
      emissive: 0x062c36
    },
    swatch: ['#0e7490', '#fb923c']
  },
  {
    id: 'konya',
    name: 'Konya Zümrüt',
    tagline: 'Zümrüt yeşili & kehribar desen',
    rarity: 'rare',
    price: 220,
    palette: {
      base: '#065f46',
      border: '#fbbf24',
      innerBorder: '#ecfdf5',
      diamond: '#92400e',
      core: '#fde68a',
      fringe: '#f5f5f4',
      emissive: 0x03291e
    },
    swatch: ['#065f46', '#fbbf24']
  },
  {
    id: 'kars',
    name: 'Kars Gece Yıldızı',
    tagline: 'Gece laciverti & Selçuklu yıldızı',
    rarity: 'epic',
    price: 380,
    palette: {
      base: '#1e1b4b',
      border: '#f43f5e',
      innerBorder: '#38bdf8',
      diamond: '#be123c',
      core: '#facc15',
      fringe: '#e2e8f0',
      emissive: 0x161240
    },
    swatch: ['#1e1b4b', '#f43f5e']
  },
  {
    id: 'pamukkale',
    name: 'Pamukkale Kristali',
    tagline: 'Traverten beyazı & buz mavisi parıltı',
    rarity: 'epic',
    price: 520,
    palette: {
      base: '#e0f2fe',
      border: '#0284c7',
      innerBorder: '#38bdf8',
      diamond: '#0369a1',
      core: '#ffffff',
      fringe: '#bae6fd',
      emissive: 0x0c4a6e
    },
    swatch: ['#e0f2fe', '#0284c7']
  },
  {
    id: 'sultan',
    name: 'Sultan İpeği',
    tagline: 'Altın ipek parıltılı özel dokuma',
    rarity: 'legendary',
    price: 650,
    palette: {
      base: '#b45309',
      border: '#fef08a',
      innerBorder: '#7f1d1d',
      diamond: '#7f1d1d',
      core: '#ffffff',
      fringe: '#fef9c3',
      emissive: 0x5c2a04
    },
    swatch: ['#b45309', '#fef08a']
  }
];

export const UPGRADE_CATALOG = [
  {
    id: 'balloon',
    name: 'Kapadokya Balonu',
    icon: '🎈',
    desc: 'Gökyüzünde uçuş ve altın toplama süresi',
    baseValue: 7.5,
    stepBonus: 1.6,
    unit: 'sn',
    maxLevel: 5,
    prices: [80, 150, 240, 360]
  },
  {
    id: 'nazar',
    name: 'Nazar Boncuğu',
    icon: '🧿',
    desc: 'Kalkan koruma süresi',
    baseValue: 16.0,
    stepBonus: 4.5,
    unit: 'sn',
    maxLevel: 5,
    prices: [75, 140, 220, 340]
  },
  {
    id: 'magnet',
    name: 'Altın Mıknatıs',
    icon: '🧲',
    desc: '3 şeritten Altın Lira çekme süresi',
    baseValue: 10.0,
    stepBonus: 3.0,
    unit: 'sn',
    maxLevel: 5,
    prices: [70, 130, 210, 320]
  },
  {
    id: 'multiplier',
    name: '2x Puan Çarpanı',
    icon: '⚡',
    desc: 'İki kat puan süresi',
    baseValue: 12.0,
    stepBonus: 3.0,
    unit: 'sn',
    maxLevel: 5,
    prices: [85, 160, 250, 380]
  },
  {
    id: 'carpet',
    name: 'Uçan Halı Süresi',
    icon: '🪄',
    desc: 'Halı koruma süresi',
    baseValue: 20.0,
    stepBonus: 4.5,
    unit: 'sn',
    maxLevel: 5,
    prices: [70, 135, 215, 330]
  },
  {
    id: 'startCarpets',
    name: 'Başlangıç Halısı',
    icon: '🛡️',
    desc: 'Her koşuya başlarken hazır halı adedi',
    baseValue: 3,
    stepBonus: 1,
    unit: 'adet',
    maxLevel: 5,
    prices: [90, 170, 270, 400]
  },
  {
    id: 'shoes',
    name: 'Yaylı Süper Ayakkabı',
    icon: '🦘',
    desc: 'Çok yüksek zıplayıp çatıların üstüne çıkma süresi',
    baseValue: 10.5,
    stepBonus: 2.8,
    unit: 'sn',
    maxLevel: 5,
    prices: [75, 145, 230, 350]
  }
];
