import { POWERUP_META, REGIONS as TURKEY_REGIONS } from './regions.js';

/**
 * Kıtalar ve Mağaza / Tema Menüsündeki kıta filtre sekmeleri.
 */
export const CONTINENT_FILTERS = [
  { id: 'all', label: 'Tümü' },
  { id: 'avrupa', label: 'Avrupa' },
  { id: 'asya', label: 'Asya' },
  { id: 'amerika', label: 'Amerika' },
  { id: 'diger', label: 'Afrika & Oky.' }
];

function makeRegion({
  id,
  name,
  shortName,
  subtitle,
  propStyle,
  skyColor,
  skyTopColor,
  skyHorizonColor,
  fogColor,
  fogDensity = 0.008,
  sunColor = 0xfff1d6,
  roadColor,
  curbColor,
  groundColor,
  weather = 'none',
  hasTramRails = false,
  accentColor,
  obstacles
}) {
  return {
    id,
    name,
    shortName: shortName || name.split('•')[0].trim(),
    subtitle,
    propStyle: propStyle || id,
    skyColor,
    skyTopColor,
    skyHorizonColor,
    fogColor,
    fogDensity,
    sunColor,
    roadColor,
    curbColor,
    groundColor,
    weather,
    hasTramRails,
    accentColor,
    obstacles: obstacles || ['tram', 'taxi', 'simit', 'barrier_low', 'barrier_high']
  };
}

const TURKEY_SHORT_NAMES = {
  marmara: 'Marmara',
  icanadolu: 'Kapadokya',
  karadeniz: 'Karadeniz',
  ege: 'Ege',
  akdeniz: 'Akdeniz',
  doguanadolu: 'Doğu',
  guneydoguanadolu: 'G.Doğu'
};

/**
 * Tüm oynanabilir ülkeler: her ülkenin kendi bayrağı, satın alma bedeli ve bölgeleri vardır.
 */
export const COUNTRIES = [
  {
    id: 'tr',
    name: 'Türkiye',
    runTitle: 'TÜRKİYE KOŞUSU',
    continent: 'avrupa',
    rarity: 'classic',
    price: 0,
    tagline: 'İstanbul’dan Anadolu’ya 7 coğrafi bölge',
    flagColors: ['#e30a17', '#ffffff'],
    flagSpec: { type: 'tr' },
    regions: TURKEY_REGIONS.map((r) => ({
      ...r,
      shortName: TURKEY_SHORT_NAMES[r.id] || r.name,
      propStyle: r.id
    }))
  },
  {
    id: 'az',
    name: 'Azerbaycan',
    runTitle: 'AZERBAYCAN TURU',
    continent: 'asya',
    rarity: 'rare',
    price: 120,
    tagline: 'Bakü Alev Kuleleri, Hazar & Kafkaslar',
    flagColors: ['#00b5e2', '#ef3340', '#509e2f'],
    flagSpec: { type: 'az' },
    regions: [
      makeRegion({
        id: 'az_baku',
        name: 'Bakü • Hazar Kıyısı',
        shortName: 'Bakü',
        subtitle: 'İçerişehir, Bulvar & Alev Işıkları',
        propStyle: 'marmara',
        skyColor: 0x3b9ae8,
        skyTopColor: 0x1656b0,
        skyHorizonColor: 0xc2e6ff,
        fogColor: 0xb0d9f5,
        roadColor: 0x454f5e,
        curbColor: 0xe3d5be,
        groundColor: 0x4b7485,
        hasTramRails: true,
        accentColor: 0x00b5e2
      }),
      makeRegion({
        id: 'az_gobustan',
        name: 'Gobustan • Kaya Vadi',
        shortName: 'Gobustan',
        subtitle: 'Kızıl Kayalıklar & Yanar Dağ',
        propStyle: 'icanadolu',
        skyColor: 0xea9e60,
        skyTopColor: 0x5274a8,
        skyHorizonColor: 0xfad2a2,
        fogColor: 0xf0c28e,
        roadColor: 0xb0825a,
        curbColor: 0x8a5e3f,
        groundColor: 0xc49266,
        accentColor: 0xef3340,
        obstacles: ['taxi', 'simit', 'barrier_low', 'barrier_high']
      }),
      makeRegion({
        id: 'az_qabala',
        name: 'Gebele • Ormanlar',
        shortName: 'Gebele',
        subtitle: 'Yağmurlu Kafkas Dağları & Yayla',
        propStyle: 'karadeniz',
        skyColor: 0x55777f,
        skyTopColor: 0x325059,
        skyHorizonColor: 0x99b5ae,
        fogColor: 0x8aa8a2,
        fogDensity: 0.014,
        roadColor: 0x363f45,
        curbColor: 0x6f5943,
        groundColor: 0x2a6e41,
        weather: 'rain',
        accentColor: 0x509e2f,
        obstacles: ['taxi', 'simit', 'barrier_low', 'barrier_high']
      }),
      makeRegion({
        id: 'az_sahdag',
        name: 'Şahdağ • Zirve',
        shortName: 'Şahdağ',
        subtitle: 'Karlı Kafkas Geçidi',
        propStyle: 'doguanadolu',
        skyColor: 0x99c2e8,
        skyTopColor: 0x5485bd,
        skyHorizonColor: 0xe6f2fc,
        fogColor: 0xd9e9f7,
        fogDensity: 0.011,
        roadColor: 0x56616e,
        curbColor: 0xe6eff7,
        groundColor: 0xe2ebf5,
        weather: 'snow',
        hasTramRails: true,
        accentColor: 0x38bdf8
      })
    ]
  },
  {
    id: 'gr',
    name: 'Yunanistan',
    runTitle: 'YUNANİSTAN TURU',
    continent: 'avrupa',
    rarity: 'rare',
    price: 160,
    tagline: 'Antik Akropolis, beyaz adalar & Ege',
    flagColors: ['#0d5eaf', '#ffffff'],
    flagSpec: { type: 'gr' },
    regions: [
      makeRegion({
        id: 'gr_athens',
        name: 'Atina • Akropolis',
        shortName: 'Atina',
        subtitle: 'Mermer Sütunlar & Tarihi Cadde',
        propStyle: 'ege',
        skyColor: 0x4fb8f7,
        skyTopColor: 0x1d7cd9,
        skyHorizonColor: 0xd8f1ff,
        fogColor: 0xcceafa,
        roadColor: 0xd6cfc2,
        curbColor: 0xf5f2eb,
        groundColor: 0x769956,
        accentColor: 0x0d5eaf,
        obstacles: ['taxi', 'simit', 'barrier_low', 'barrier_high']
      }),
      makeRegion({
        id: 'gr_santorini',
        name: 'Santorini • Beyaz Ada',
        shortName: 'Santorini',
        subtitle: 'Mavi Kubbeler & Turkuaz Ege',
        propStyle: 'akdeniz',
        skyColor: 0x2ec4ed,
        skyTopColor: 0x0d7ecf,
        skyHorizonColor: 0xcbf6ff,
        fogColor: 0xbff0fa,
        roadColor: 0xe5e0d5,
        curbColor: 0xffffff,
        groundColor: 0x0e8fc7,
        accentColor: 0x0284c7,
        obstacles: ['taxi', 'simit', 'barrier_low', 'barrier_high']
      }),
      makeRegion({
        id: 'gr_thessaloniki',
        name: 'Selanik • Kıyı Bulvarı',
        shortName: 'Selanik',
        subtitle: 'Sahil Evleri & Kordon Caddesi',
        propStyle: 'marmara',
        skyColor: 0x58acf2,
        skyTopColor: 0x2574cc,
        skyHorizonColor: 0xd1ecff,
        fogColor: 0xc2e2f7,
        roadColor: 0x545d69,
        curbColor: 0xded5c6,
        groundColor: 0x5f7b6e,
        hasTramRails: true,
        accentColor: 0x2563eb
      }),
      makeRegion({
        id: 'gr_meteora',
        name: 'Meteora • Kayalıklar',
        shortName: 'Meteora',
        subtitle: 'Yüksek Taş Kuleler & Günbatımı',
        propStyle: 'icanadolu',
        skyColor: 0xeba168,
        skyTopColor: 0x567ab0,
        skyHorizonColor: 0xfad4a7,
        fogColor: 0xefc395,
        roadColor: 0xb38a66,
        curbColor: 0xd8c3a5,
        groundColor: 0x8f8860,
        accentColor: 0xd97706,
        obstacles: ['taxi', 'simit', 'barrier_low', 'barrier_high']
      })
    ]
  },
  {
    id: 'it',
    name: 'İtalya',
    runTitle: 'İTALYA TURU',
    continent: 'avrupa',
    rarity: 'rare',
    price: 200,
    tagline: 'Roma kalıntıları, Venedik, Toskana & Alpler',
    flagColors: ['#009246', '#ce2b37'],
    flagSpec: { type: 'v_stripes', colors: ['#009246', '#ffffff', '#ce2b37'] },
    regions: [
      makeRegion({
        id: 'it_roma',
        name: 'Roma • Antik Forum',
        shortName: 'Roma',
        subtitle: 'Kolezyum & Mermer Sütunlar',
        propStyle: 'ege',
        skyColor: 0x5ab7f2,
        skyTopColor: 0x277bd4,
        skyHorizonColor: 0xffe8c7,
        fogColor: 0xe6dbc8,
        roadColor: 0x8c8276,
        curbColor: 0xe5dac7,
        groundColor: 0x778d56,
        accentColor: 0xce2b37,
        obstacles: ['taxi', 'simit', 'barrier_low', 'barrier_high']
      }),
      makeRegion({
        id: 'it_venedik',
        name: 'Venedik • Tarihi Meydan',
        shortName: 'Venedik',
        subtitle: 'Renkli Cepheler & Tramvay Hattı',
        propStyle: 'marmara',
        skyColor: 0x4ca6f5,
        skyTopColor: 0x1d6fd6,
        skyHorizonColor: 0xcbe8ff,
        fogColor: 0xb7dcf8,
        roadColor: 0x5c606b,
        curbColor: 0xe5d8c3,
        groundColor: 0x497e8c,
        hasTramRails: true,
        accentColor: 0x009246
      }),
      makeRegion({
        id: 'it_toskana',
        name: 'Toskana • Taş Köyler',
        shortName: 'Toskana',
        subtitle: 'Sıcak Taş Evler & Günbatımı',
        propStyle: 'guneydoguanadolu',
        skyColor: 0xe69856,
        skyTopColor: 0x5979ab,
        skyHorizonColor: 0xf7cfa3,
        fogColor: 0xebc597,
        roadColor: 0xb88b5a,
        curbColor: 0xdec08d,
        groundColor: 0x9b8e4d,
        accentColor: 0xb45309,
        obstacles: ['taxi', 'simit', 'barrier_low', 'barrier_high']
      }),
      makeRegion({
        id: 'it_amalfi',
        name: 'Amalfi • Sahil Yolu',
        shortName: 'Amalfi',
        subtitle: 'Palmiyeler & Akdeniz Mavisi',
        propStyle: 'akdeniz',
        skyColor: 0x2bc7eb,
        skyTopColor: 0x0e86d4,
        skyHorizonColor: 0xc2f6ff,
        fogColor: 0xb9f0f7,
        roadColor: 0xd6ba87,
        curbColor: 0xf6e6c2,
        groundColor: 0x16a89c,
        accentColor: 0x0ea5e9,
        obstacles: ['taxi', 'simit', 'barrier_low', 'barrier_high']
      }),
      makeRegion({
        id: 'it_dolomit',
        name: 'Dolomitler • Alpler',
        shortName: 'Alpler',
        subtitle: 'Kuzey İtalya Karlı Geçidi',
        propStyle: 'doguanadolu',
        skyColor: 0x9ec5e6,
        skyTopColor: 0x5c8dc2,
        skyHorizonColor: 0xe6f2fc,
        fogColor: 0xdcebf7,
        fogDensity: 0.011,
        roadColor: 0x55606b,
        curbColor: 0xe8f1f7,
        groundColor: 0xe3ecf5,
        weather: 'snow',
        hasTramRails: true,
        accentColor: 0x38bdf8
      })
    ]
  },
  {
    id: 'de',
    name: 'Almanya',
    runTitle: 'ALMANYA TURU',
    continent: 'avrupa',
    rarity: 'rare',
    price: 220,
    tagline: 'Berlin bulvarları, Kara Orman & Bavyera',
    flagColors: ['#111827', '#dd0000', '#ffce00'],
    flagSpec: { type: 'h_stripes', colors: ['#111827', '#dd0000', '#ffce00'] },
    regions: [
      makeRegion({
        id: 'de_berlin',
        name: 'Berlin • Alexanderplatz',
        shortName: 'Berlin',
        subtitle: 'Geniş Bulvar & Şehir Tramvayı',
        propStyle: 'marmara',
        skyColor: 0x599fe3,
        skyTopColor: 0x2a66ad,
        skyHorizonColor: 0xcfe4fa,
        fogColor: 0xbfd6ed,
        roadColor: 0x4b535e,
        curbColor: 0xcbd5e1,
        groundColor: 0x55695b,
        hasTramRails: true,
        accentColor: 0xffce00
      }),
      makeRegion({
        id: 'de_karaorman',
        name: 'Kara Orman • Yağmur',
        shortName: 'Kara Orman',
        subtitle: 'Sık Çamlar & Yağmurlu Vadi',
        propStyle: 'karadeniz',
        skyColor: 0x4f6d75,
        skyTopColor: 0x2d4852,
        skyHorizonColor: 0x8ea9a6,
        fogColor: 0x829d9a,
        fogDensity: 0.0145,
        roadColor: 0x30373d,
        curbColor: 0x6b5c4d,
        groundColor: 0x1e5631,
        weather: 'rain',
        accentColor: 0x22c55e,
        obstacles: ['taxi', 'simit', 'barrier_low', 'barrier_high']
      }),
      makeRegion({
        id: 'de_bavyera',
        name: 'Bavyera • Alp Zirvesi',
        shortName: 'Bavyera',
        subtitle: 'Karlı Alpler & Dağ Treni',
        propStyle: 'doguanadolu',
        skyColor: 0x99c2e8,
        skyTopColor: 0x5485bd,
        skyHorizonColor: 0xe6f2fc,
        fogColor: 0xd9e9f7,
        fogDensity: 0.011,
        roadColor: 0x525d69,
        curbColor: 0xe8f1f7,
        groundColor: 0xe6eef6,
        weather: 'snow',
        hasTramRails: true,
        accentColor: 0x60a5fa
      }),
      makeRegion({
        id: 'de_ren',
        name: 'Ren Vadisi • Kaleler',
        shortName: 'Ren Vadisi',
        subtitle: 'Tarihi Taş Evler & Bağlar',
        propStyle: 'guneydoguanadolu',
        skyColor: 0xd99b66,
        skyTopColor: 0x5271a3,
        skyHorizonColor: 0xf4cfa8,
        fogColor: 0xe8c39b,
        roadColor: 0x9e7d5c,
        curbColor: 0xd9c2a3,
        groundColor: 0x708a52,
        accentColor: 0xdd0000,
        obstacles: ['taxi', 'simit', 'barrier_low', 'barrier_high']
      })
    ]
  },
  {
    id: 'fr',
    name: 'Fransa',
    runTitle: 'FRANSA TURU',
    continent: 'avrupa',
    rarity: 'epic',
    price: 250,
    tagline: 'Paris caddeleri, Fransız Rivierası & Chamonix',
    flagColors: ['#0055a4', '#ef4135'],
    flagSpec: { type: 'v_stripes', colors: ['#0055a4', '#ffffff', '#ef4135'] },
    regions: [
      makeRegion({
        id: 'fr_paris',
        name: 'Paris • Şanzelize',
        shortName: 'Paris',
        subtitle: 'Klasik Bulvarlar & Gece Işıkları',
        propStyle: 'marmara',
        skyColor: 0x5b9ee0,
        skyTopColor: 0x255fad,
        skyHorizonColor: 0xdbeafe,
        fogColor: 0xc5daf2,
        roadColor: 0x525866,
        curbColor: 0xe2dacb,
        groundColor: 0x5c7361,
        hasTramRails: true,
        accentColor: 0x0055a4
      }),
      makeRegion({
        id: 'fr_nice',
        name: 'Nice • Riviera Sahili',
        shortName: 'Nice',
        subtitle: 'Palmiyeler & Masmavi Kıyı',
        propStyle: 'akdeniz',
        skyColor: 0x2bc7eb,
        skyTopColor: 0x0e86d4,
        skyHorizonColor: 0xc2f6ff,
        fogColor: 0xb9f0f7,
        roadColor: 0xd6ba87,
        curbColor: 0xf6e6c2,
        groundColor: 0x1aa89c,
        accentColor: 0x0284c7,
        obstacles: ['taxi', 'simit', 'barrier_low', 'barrier_high']
      }),
      makeRegion({
        id: 'fr_normandiya',
        name: 'Normandiya • Kıyı Yağmuru',
        shortName: 'Normandiya',
        subtitle: 'Sisli Kıyılar & Yeşil Çayırlar',
        propStyle: 'karadeniz',
        skyColor: 0x62808a,
        skyTopColor: 0x3b5863,
        skyHorizonColor: 0xa4bebc,
        fogColor: 0x95b0ae,
        fogDensity: 0.014,
        roadColor: 0x3a434a,
        curbColor: 0x82735f,
        groundColor: 0x38784c,
        weather: 'rain',
        accentColor: 0x38bdf8,
        obstacles: ['taxi', 'simit', 'barrier_low', 'barrier_high']
      }),
      makeRegion({
        id: 'fr_chamonix',
        name: 'Chamonix • Mont Blanc',
        shortName: 'Mont Blanc',
        subtitle: 'Kar Fırtınası & Alp Rayları',
        propStyle: 'doguanadolu',
        skyColor: 0x9cc4e8,
        skyTopColor: 0x5989bf,
        skyHorizonColor: 0xe8f3fd,
        fogColor: 0xdbeaf7,
        fogDensity: 0.011,
        roadColor: 0x55606b,
        curbColor: 0xe8f1f7,
        groundColor: 0xe6eff7,
        weather: 'snow',
        hasTramRails: true,
        accentColor: 0xef4135
      }),
      makeRegion({
        id: 'fr_provence',
        name: 'Provence • Taş Kasaba',
        shortName: 'Provence',
        subtitle: 'Tarihi Taş Evler & Sıcak Güneş',
        propStyle: 'guneydoguanadolu',
        skyColor: 0xe69553,
        skyTopColor: 0x6376ab,
        skyHorizonColor: 0xf7cca0,
        fogColor: 0xebc294,
        roadColor: 0xc29869,
        curbColor: 0xe5cca4,
        groundColor: 0x7b6ea8,
        accentColor: 0x8b5cf6,
        obstacles: ['taxi', 'simit', 'barrier_low', 'barrier_high']
      })
    ]
  },
  {
    id: 'es',
    name: 'İspanya',
    runTitle: 'İSPANYA TURU',
    continent: 'avrupa',
    rarity: 'epic',
    price: 260,
    tagline: 'Madrid, Barselona sahilleri & Endülüs güneşi',
    flagColors: ['#aa151b', '#f1bf00'],
    flagSpec: { type: 'es' },
    regions: [
      makeRegion({
        id: 'es_madrid',
        name: 'Madrid • Gran Via',
        shortName: 'Madrid',
        subtitle: 'İhtişamlı Caddeler & Meydanlar',
        propStyle: 'marmara',
        skyColor: 0x4ca6f5,
        skyTopColor: 0x1d6fd6,
        skyHorizonColor: 0xffe4b8,
        fogColor: 0xdce6f5,
        roadColor: 0x555b66,
        curbColor: 0xe0d1b8,
        groundColor: 0x80795a,
        hasTramRails: true,
        accentColor: 0xaa151b
      }),
      makeRegion({
        id: 'es_barcelona',
        name: 'Barselona • Sahil',
        shortName: 'Barselona',
        subtitle: 'Palmiyeler & Akdeniz Meltemi',
        propStyle: 'akdeniz',
        skyColor: 0x2bc7eb,
        skyTopColor: 0x0e86d4,
        skyHorizonColor: 0xc2f6ff,
        fogColor: 0xb9f0f7,
        roadColor: 0xd6ba87,
        curbColor: 0xf6e6c2,
        groundColor: 0x1ea898,
        accentColor: 0xf1bf00,
        obstacles: ['taxi', 'simit', 'barrier_low', 'barrier_high']
      }),
      makeRegion({
        id: 'es_sevilla',
        name: 'Endülüs • Sevilla',
        shortName: 'Sevilla',
        subtitle: 'Sıcak Taş Avlular & Portakal Ağaçları',
        propStyle: 'guneydoguanadolu',
        skyColor: 0xec924d,
        skyTopColor: 0x5c76a8,
        skyHorizonColor: 0xfac896,
        fogColor: 0xf0be8b,
        roadColor: 0xc28955,
        curbColor: 0xe8c48e,
        groundColor: 0xc4955e,
        accentColor: 0xea580c,
        obstacles: ['taxi', 'simit', 'barrier_low', 'barrier_high']
      }),
      makeRegion({
        id: 'es_pirene',
        name: 'Pireneler • Kış Geçidi',
        shortName: 'Pireneler',
        subtitle: 'Kuzey Sınırı Karlı Yollar',
        propStyle: 'doguanadolu',
        skyColor: 0x9ec5e6,
        skyTopColor: 0x5c8dc2,
        skyHorizonColor: 0xe6f2fc,
        fogColor: 0xdcebf7,
        fogDensity: 0.011,
        roadColor: 0x55606b,
        curbColor: 0xe8f1f7,
        groundColor: 0xe3ecf5,
        weather: 'snow',
        hasTramRails: true,
        accentColor: 0x60a5fa
      })
    ]
  },
  {
    id: 'gb',
    name: 'İngiltere',
    runTitle: 'İNGİLTERE TURU',
    continent: 'avrupa',
    rarity: 'epic',
    price: 280,
    tagline: 'Londra caddeleri, İskoç yağmuru & tarihi şehir',
    flagColors: ['#012169', '#c8102e'],
    flagSpec: { type: 'uk' },
    regions: [
      makeRegion({
        id: 'gb_london',
        name: 'Londra • Westminster',
        shortName: 'Londra',
        subtitle: 'Kraliyet Bulvarı & Tramvay Hattı',
        propStyle: 'marmara',
        skyColor: 0x6b8eb2,
        skyTopColor: 0x3b587a,
        skyHorizonColor: 0xcbd8e6,
        fogColor: 0xbac8d6,
        fogDensity: 0.011,
        roadColor: 0x3c434d,
        curbColor: 0xcfd6de,
        groundColor: 0x4b6355,
        hasTramRails: true,
        accentColor: 0xc8102e
      }),
      makeRegion({
        id: 'gb_scotland',
        name: 'İskoçya • Yaylalar',
        shortName: 'İskoçya',
        subtitle: 'Yoğun Yağmur & Zümrüt Vadiler',
        propStyle: 'karadeniz',
        skyColor: 0x506a73,
        skyTopColor: 0x2e4752,
        skyHorizonColor: 0x91aaa6,
        fogColor: 0x859e9a,
        fogDensity: 0.016,
        roadColor: 0x323940,
        curbColor: 0x695a4b,
        groundColor: 0x26633d,
        weather: 'rain',
        accentColor: 0x0ea5e9,
        obstacles: ['taxi', 'simit', 'barrier_low', 'barrier_high']
      }),
      makeRegion({
        id: 'gb_bath',
        name: 'Bath • Tarihi Sütunlar',
        shortName: 'Bath',
        subtitle: 'Antik Roma Hamamı & Taş Kemerler',
        propStyle: 'ege',
        skyColor: 0x6ca9db,
        skyTopColor: 0x3571a8,
        skyHorizonColor: 0xdbeaf7,
        fogColor: 0xcde0f0,
        roadColor: 0xbdb5a6,
        curbColor: 0xe6dfd1,
        groundColor: 0x5c8550,
        accentColor: 0x012169,
        obstacles: ['taxi', 'simit', 'barrier_low', 'barrier_high']
      }),
      makeRegion({
        id: 'gb_highlands_snow',
        name: 'Cairngorms • Kış',
        shortName: 'Kuzey Karı',
        subtitle: 'Beyaz Örtü & Buzlu Dağ Yolu',
        propStyle: 'doguanadolu',
        skyColor: 0x96b8d9,
        skyTopColor: 0x557fa8,
        skyHorizonColor: 0xdfebf7,
        fogColor: 0xd2e1f0,
        fogDensity: 0.012,
        roadColor: 0x4f5a66,
        curbColor: 0xe2edf7,
        groundColor: 0xdfe9f5,
        weather: 'snow',
        hasTramRails: true,
        accentColor: 0x60a5fa
      })
    ]
  },
  {
    id: 'nl',
    name: 'Hollanda',
    runTitle: 'HOLLANDA TURU',
    continent: 'avrupa',
    rarity: 'epic',
    price: 290,
    tagline: 'Amsterdam kanalları, Rotterdam & yeşil köyler',
    flagColors: ['#ae1c28', '#21468b'],
    flagSpec: { type: 'h_stripes', colors: ['#ae1c28', '#ffffff', '#21468b'] },
    regions: [
      makeRegion({
        id: 'nl_amsterdam',
        name: 'Amsterdam • Kanallar',
        shortName: 'Amsterdam',
        subtitle: 'Tuğla Evler & Şehir Tramvayı',
        propStyle: 'marmara',
        skyColor: 0x5ba3e0,
        skyTopColor: 0x2665ab,
        skyHorizonColor: 0xd1e7fc,
        fogColor: 0xc2daf2,
        roadColor: 0x4b535e,
        curbColor: 0xd9cbb8,
        groundColor: 0x3b7680,
        hasTramRails: true,
        accentColor: 0xf97316
      }),
      makeRegion({
        id: 'nl_rotterdam',
        name: 'Rotterdam • Liman',
        shortName: 'Rotterdam',
        subtitle: 'Kuzey Denizi Yağmuru & Orman',
        propStyle: 'karadeniz',
        skyColor: 0x5b7985,
        skyTopColor: 0x385461,
        skyHorizonColor: 0x9eb8b8,
        fogColor: 0x8ea9a9,
        fogDensity: 0.014,
        roadColor: 0x363e45,
        curbColor: 0x706150,
        groundColor: 0x2d7548,
        weather: 'rain',
        accentColor: 0x21468b,
        obstacles: ['taxi', 'simit', 'barrier_low', 'barrier_high']
      }),
      makeRegion({
        id: 'nl_giethoorn',
        name: 'Giethoorn • Lale Bahçeleri',
        shortName: 'Giethoorn',
        subtitle: 'Yeşil Kırlar & Parlak Güneş',
        propStyle: 'ege',
        skyColor: 0x4cb8f5,
        skyTopColor: 0x2180d6,
        skyHorizonColor: 0xd8f1ff,
        fogColor: 0xcceafa,
        roadColor: 0xd1c7b8,
        curbColor: 0xf5efe6,
        groundColor: 0x5ca340,
        accentColor: 0xae1c28,
        obstacles: ['taxi', 'simit', 'barrier_low', 'barrier_high']
      }),
      makeRegion({
        id: 'nl_coast',
        name: 'Texel • Kuzey Kıyısı',
        shortName: 'Texel',
        subtitle: 'Kumsal Yolları & Rüzgarlı Sahil',
        propStyle: 'akdeniz',
        skyColor: 0x3abbe3,
        skyTopColor: 0x187ec7,
        skyHorizonColor: 0xcbf2fc,
        fogColor: 0xbdebf7,
        roadColor: 0xd6bf94,
        curbColor: 0xf5ebd1,
        groundColor: 0x189ea6,
        accentColor: 0x0ea5e9,
        obstacles: ['taxi', 'simit', 'barrier_low', 'barrier_high']
      })
    ]
  },
  {
    id: 'ru',
    name: 'Rusya',
    runTitle: 'RUSYA TURU',
    continent: 'avrupa',
    rarity: 'epic',
    price: 320,
    tagline: 'Moskova, Sibirya karları & St. Petersburg',
    flagColors: ['#0039a6', '#d52b1e'],
    flagSpec: { type: 'h_stripes', colors: ['#ffffff', '#0039a6', '#d52b1e'] },
    regions: [
      makeRegion({
        id: 'ru_moskova',
        name: 'Moskova • Merkez',
        shortName: 'Moskova',
        subtitle: 'Tarihi Meydan & Geniş Raylar',
        propStyle: 'marmara',
        skyColor: 0x6296c9,
        skyTopColor: 0x2e5c94,
        skyHorizonColor: 0xd6e6f7,
        fogColor: 0xc6d9ed,
        roadColor: 0x4a525e,
        curbColor: 0xd9cfc1,
        groundColor: 0x58665e,
        hasTramRails: true,
        accentColor: 0xd52b1e
      }),
      makeRegion({
        id: 'ru_sibirya',
        name: 'Sibirya • Buz Geçidi',
        shortName: 'Sibirya',
        subtitle: 'Yoğun Kar & Trans-Sibirya Rayı',
        propStyle: 'doguanadolu',
        skyColor: 0x99bfe3,
        skyTopColor: 0x5280b5,
        skyHorizonColor: 0xe6f2fc,
        fogColor: 0xd8e8f7,
        fogDensity: 0.012,
        roadColor: 0x55606b,
        curbColor: 0xedf4fa,
        groundColor: 0xe8f0f7,
        weather: 'snow',
        hasTramRails: true,
        accentColor: 0x38bdf8
      }),
      makeRegion({
        id: 'ru_petersburg',
        name: 'St. Petersburg • Yağmur',
        shortName: 'Petersburg',
        subtitle: 'Kuzey Nehri & Serin Yağış',
        propStyle: 'karadeniz',
        skyColor: 0x587680,
        skyTopColor: 0x35505c,
        skyHorizonColor: 0x9cb3b3,
        fogColor: 0x8da6a6,
        fogDensity: 0.014,
        roadColor: 0x39414a,
        curbColor: 0x73695e,
        groundColor: 0x2c6642,
        weather: 'rain',
        accentColor: 0x0039a6,
        obstacles: ['taxi', 'simit', 'barrier_low', 'barrier_high']
      }),
      makeRegion({
        id: 'ru_altay',
        name: 'Altay • Bozkır',
        shortName: 'Altay',
        subtitle: 'Kızıl Kayalar & Ufuk Çizgisi',
        propStyle: 'icanadolu',
        skyColor: 0xe3a068,
        skyTopColor: 0x5275a8,
        skyHorizonColor: 0xf7cfa3,
        fogColor: 0xebc294,
        roadColor: 0xba8b61,
        curbColor: 0x8f6443,
        groundColor: 0xbd9568,
        accentColor: 0xea580c,
        obstacles: ['taxi', 'simit', 'barrier_low', 'barrier_high']
      })
    ]
  },
  {
    id: 'eg',
    name: 'Mısır',
    runTitle: 'MISIR TURU',
    continent: 'diger',
    rarity: 'epic',
    price: 340,
    tagline: 'Gize çölleri, Luksor tapınakları & Kızıldeniz',
    flagColors: ['#ce1126', '#c09300'],
    flagSpec: { type: 'h_stripes', colors: ['#ce1126', '#ffffff', '#111827'], emblem: 'eg' },
    regions: [
      makeRegion({
        id: 'eg_kahire',
        name: 'Kahire • Eski Şehir',
        shortName: 'Kahire',
        subtitle: 'Kum Taşı Konaklar & Çarşı',
        propStyle: 'guneydoguanadolu',
        skyColor: 0xeb9852,
        skyTopColor: 0x5977a8,
        skyHorizonColor: 0xfad19e,
        fogColor: 0xefc390,
        roadColor: 0xc2935e,
        curbColor: 0xe3bc84,
        groundColor: 0xd1a36b,
        accentColor: 0xc09300,
        obstacles: ['taxi', 'simit', 'barrier_low', 'barrier_high']
      }),
      makeRegion({
        id: 'eg_gize',
        name: 'Gize • Altın Çöl',
        shortName: 'Gize',
        subtitle: 'Sıcak Rüzgar & Çöl Tepeleri',
        propStyle: 'icanadolu',
        skyColor: 0xf5ab62,
        skyTopColor: 0x4f7eb8,
        skyHorizonColor: 0xffd7a3,
        fogColor: 0xf7cc99,
        roadColor: 0xc9965d,
        curbColor: 0xa1703e,
        groundColor: 0xe0b277,
        accentColor: 0xf59e0b,
        obstacles: ['taxi', 'simit', 'barrier_low', 'barrier_high']
      }),
      makeRegion({
        id: 'eg_luksor',
        name: 'Luksor • Tapınaklar',
        shortName: 'Luksor',
        subtitle: 'Anıtsal Sütunlar & Nil Kenarı',
        propStyle: 'ege',
        skyColor: 0x4fb8f7,
        skyTopColor: 0x2482db,
        skyHorizonColor: 0xffe4bd,
        fogColor: 0xeddcc4,
        roadColor: 0xd8c6a8,
        curbColor: 0xf0e5cf,
        groundColor: 0xb09d5e,
        accentColor: 0xce1126,
        obstacles: ['taxi', 'simit', 'barrier_low', 'barrier_high']
      }),
      makeRegion({
        id: 'eg_sharm',
        name: 'Şarm • Kızıldeniz',
        shortName: 'Kızıldeniz',
        subtitle: 'Palmiyeler & Mercan Sahili',
        propStyle: 'akdeniz',
        skyColor: 0x2bc7eb,
        skyTopColor: 0x0e86d4,
        skyHorizonColor: 0xc2f6ff,
        fogColor: 0xb9f0f7,
        roadColor: 0xd9be8a,
        curbColor: 0xf7e7c3,
        groundColor: 0x16ab9e,
        accentColor: 0x06b6d4,
        obstacles: ['taxi', 'simit', 'barrier_low', 'barrier_high']
      })
    ]
  },
  {
    id: 'br',
    name: 'Brezilya',
    runTitle: 'BREZİLYA TURU',
    continent: 'amerika',
    rarity: 'epic',
    price: 380,
    tagline: 'Rio sahilleri, São Paulo & Amazon ormanları',
    flagColors: ['#009c3b', '#ffdf00'],
    flagSpec: { type: 'br' },
    regions: [
      makeRegion({
        id: 'br_rio',
        name: 'Rio • Copacabana',
        shortName: 'Rio',
        subtitle: 'Palmiyeler & Atlantik Kumsalı',
        propStyle: 'akdeniz',
        skyColor: 0x2bc7eb,
        skyTopColor: 0x0e86d4,
        skyHorizonColor: 0xc2f6ff,
        fogColor: 0xb9f0f7,
        roadColor: 0xd8be8a,
        curbColor: 0xf7ebd2,
        groundColor: 0x1cb898,
        accentColor: 0x009c3b,
        obstacles: ['taxi', 'simit', 'barrier_low', 'barrier_high']
      }),
      makeRegion({
        id: 'br_saopaulo',
        name: 'São Paulo • Metropol',
        shortName: 'São Paulo',
        subtitle: 'Gökdelenler & Hareketli Cadde',
        propStyle: 'marmara',
        skyColor: 0x4ca6f5,
        skyTopColor: 0x1d6fd6,
        skyHorizonColor: 0xcbe8ff,
        fogColor: 0xb7dcf8,
        roadColor: 0x505863,
        curbColor: 0xd4c9b8,
        groundColor: 0x50735c,
        hasTramRails: true,
        accentColor: 0xffdf00
      }),
      makeRegion({
        id: 'br_amazon',
        name: 'Amazon • Yağmur Ormanı',
        shortName: 'Amazon',
        subtitle: 'Tropikal Yağış & Dev Ağaçlar',
        propStyle: 'karadeniz',
        skyColor: 0x4c7873,
        skyTopColor: 0x2b524d,
        skyHorizonColor: 0x8db3a5,
        fogColor: 0x80a699,
        fogDensity: 0.015,
        roadColor: 0x3c3b36,
        curbColor: 0x6b563c,
        groundColor: 0x196935,
        weather: 'rain',
        accentColor: 0x22c55e,
        obstacles: ['taxi', 'simit', 'barrier_low', 'barrier_high']
      }),
      makeRegion({
        id: 'br_salvador',
        name: 'Salvador • Tarihi Şehir',
        shortName: 'Salvador',
        subtitle: 'Renkli Taş Evler & Sıcak Güneş',
        propStyle: 'guneydoguanadolu',
        skyColor: 0xe69553,
        skyTopColor: 0x5876a8,
        skyHorizonColor: 0xf7cca0,
        fogColor: 0xebc294,
        roadColor: 0xb88956,
        curbColor: 0xdcb47e,
        groundColor: 0xc59863,
        accentColor: 0xf59e0b,
        obstacles: ['taxi', 'simit', 'barrier_low', 'barrier_high']
      })
    ]
  },
  {
    id: 'us',
    name: 'ABD',
    runTitle: 'ABD TURU',
    continent: 'amerika',
    rarity: 'legendary',
    price: 420,
    tagline: 'New York, Miami sahili, Büyük Kanyon & Alaska',
    flagColors: ['#b22234', '#3c3b6e'],
    flagSpec: { type: 'us' },
    regions: [
      makeRegion({
        id: 'us_nyc',
        name: 'New York • Manhattan',
        shortName: 'New York',
        subtitle: 'Sarı Taksiler & Metro Rayları',
        propStyle: 'marmara',
        skyColor: 0x4ca6f5,
        skyTopColor: 0x1d6fd6,
        skyHorizonColor: 0xcbe8ff,
        fogColor: 0xb7dcf8,
        roadColor: 0x48505c,
        curbColor: 0xd1d5db,
        groundColor: 0x566470,
        hasTramRails: true,
        accentColor: 0xb22234
      }),
      makeRegion({
        id: 'us_miami',
        name: 'Miami • Ocean Drive',
        shortName: 'Miami',
        subtitle: 'Palmiyeler & Turkuaz Atlantik',
        propStyle: 'akdeniz',
        skyColor: 0x2bc7eb,
        skyTopColor: 0x0e86d4,
        skyHorizonColor: 0xc2f6ff,
        fogColor: 0xb9f0f7,
        roadColor: 0xd6ba87,
        curbColor: 0xf6e6c2,
        groundColor: 0x1ab59d,
        accentColor: 0x06b6d4,
        obstacles: ['taxi', 'simit', 'barrier_low', 'barrier_high']
      }),
      makeRegion({
        id: 'us_canyon',
        name: 'Arizona • Büyük Kanyon',
        shortName: 'Kanyon',
        subtitle: 'Kızıl Kule Kayalar & Çöl Yolu',
        propStyle: 'icanadolu',
        skyColor: 0xeb8d52,
        skyTopColor: 0x4a72ad,
        skyHorizonColor: 0xffc994,
        fogColor: 0xf2ba88,
        roadColor: 0xb56d45,
        curbColor: 0x8f4e2d,
        groundColor: 0xc97b4f,
        accentColor: 0xea580c,
        obstacles: ['taxi', 'simit', 'barrier_low', 'barrier_high']
      }),
      makeRegion({
        id: 'us_alaska',
        name: 'Alaska • Buzul Yolu',
        shortName: 'Alaska',
        subtitle: 'Yoğun Kar & Kuzey Ekspresi',
        propStyle: 'doguanadolu',
        skyColor: 0x9ec5e6,
        skyTopColor: 0x5c8dc2,
        skyHorizonColor: 0xe6f2fc,
        fogColor: 0xdcebf7,
        fogDensity: 0.011,
        roadColor: 0x55606b,
        curbColor: 0xe8f1f7,
        groundColor: 0xe3ecf5,
        weather: 'snow',
        hasTramRails: true,
        accentColor: 0x3b82f6
      }),
      makeRegion({
        id: 'us_sf',
        name: 'San Francisco • Körfez',
        shortName: 'S. Francisco',
        subtitle: 'Sisli Orman & Kıyı Yağmuru',
        propStyle: 'karadeniz',
        skyColor: 0x5e7d87,
        skyTopColor: 0x3a5763,
        skyHorizonColor: 0xa2bebb,
        fogColor: 0x94b0ad,
        fogDensity: 0.014,
        roadColor: 0x3c444d,
        curbColor: 0x736658,
        groundColor: 0x2c6e45,
        weather: 'rain',
        accentColor: 0xef4444,
        obstacles: ['taxi', 'simit', 'barrier_low', 'barrier_high']
      })
    ]
  },
  {
    id: 'kr',
    name: 'Güney Kore',
    runTitle: 'GÜNEY KORE TURU',
    continent: 'asya',
    rarity: 'legendary',
    price: 450,
    tagline: 'Seul ışıkları, Jeju adası & Seoraksan karları',
    flagColors: ['#cd2e3a', '#0047a0'],
    flagSpec: { type: 'kr' },
    regions: [
      makeRegion({
        id: 'kr_seul',
        name: 'Seul • Gangnam',
        shortName: 'Seul',
        subtitle: 'Modern Bulvarlar & Hızlı Hatlar',
        propStyle: 'marmara',
        skyColor: 0x4ca6f5,
        skyTopColor: 0x1d6fd6,
        skyHorizonColor: 0xcbe8ff,
        fogColor: 0xb7dcf8,
        roadColor: 0x4a525e,
        curbColor: 0xdce3eb,
        groundColor: 0x54687a,
        hasTramRails: true,
        accentColor: 0x0047a0
      }),
      makeRegion({
        id: 'kr_jeju',
        name: 'Jeju • Turkuaz Ada',
        shortName: 'Jeju',
        subtitle: 'Palmiyeler & Okyanus Sahili',
        propStyle: 'akdeniz',
        skyColor: 0x2bc7eb,
        skyTopColor: 0x0e86d4,
        skyHorizonColor: 0xc2f6ff,
        fogColor: 0xb9f0f7,
        roadColor: 0xd6ba87,
        curbColor: 0xf6e6c2,
        groundColor: 0x1fb59b,
        accentColor: 0x06b6d4,
        obstacles: ['taxi', 'simit', 'barrier_low', 'barrier_high']
      }),
      makeRegion({
        id: 'kr_seoraksan',
        name: 'Seoraksan • Kış Dağı',
        shortName: 'Seoraksan',
        subtitle: 'Karlı Çamlar & Dağ Geçidi',
        propStyle: 'doguanadolu',
        skyColor: 0x9ec5e6,
        skyTopColor: 0x5c8dc2,
        skyHorizonColor: 0xe6f2fc,
        fogColor: 0xdcebf7,
        fogDensity: 0.011,
        roadColor: 0x55606b,
        curbColor: 0xe8f1f7,
        groundColor: 0xe3ecf5,
        weather: 'snow',
        hasTramRails: true,
        accentColor: 0x60a5fa
      }),
      makeRegion({
        id: 'kr_gyeongju',
        name: 'Gyeongju • Tarihi Kent',
        shortName: 'Gyeongju',
        subtitle: 'Antik Sütunlar & Yeşil Park',
        propStyle: 'ege',
        skyColor: 0x58baf5,
        skyTopColor: 0x2681d4,
        skyHorizonColor: 0xdcf2ff,
        fogColor: 0xcceafa,
        roadColor: 0xd6cfc2,
        curbColor: 0xf2eee6,
        groundColor: 0x65944e,
        accentColor: 0xcd2e3a,
        obstacles: ['taxi', 'simit', 'barrier_low', 'barrier_high']
      })
    ]
  },
  {
    id: 'jp',
    name: 'Japonya',
    runTitle: 'JAPONYA TURU',
    continent: 'asya',
    rarity: 'legendary',
    price: 500,
    tagline: 'Tokyo rayları, Kyoto, Fuji & Hokkaido karı',
    flagColors: ['#bc002d', '#ffffff'],
    flagSpec: { type: 'jp' },
    regions: [
      makeRegion({
        id: 'jp_tokyo',
        name: 'Tokyo • Shibuya',
        shortName: 'Tokyo',
        subtitle: 'Gökdelenler & Hızlı Tren Rayları',
        propStyle: 'marmara',
        skyColor: 0x4ca6f5,
        skyTopColor: 0x1d6fd6,
        skyHorizonColor: 0xd6eaff,
        fogColor: 0xc2def7,
        roadColor: 0x434a54,
        curbColor: 0xd8dee6,
        groundColor: 0x506273,
        hasTramRails: true,
        accentColor: 0xbc002d
      }),
      makeRegion({
        id: 'jp_kyoto',
        name: 'Kyoto • Eski Başkent',
        shortName: 'Kyoto',
        subtitle: 'Tarihi Ahşap-Taş Evler & Huzur',
        propStyle: 'guneydoguanadolu',
        skyColor: 0xe69568,
        skyTopColor: 0x5976ab,
        skyHorizonColor: 0xfad2b4,
        fogColor: 0xefc3a8,
        roadColor: 0x9e7d64,
        curbColor: 0xdec0a4,
        groundColor: 0xa87d56,
        accentColor: 0xf43f5e,
        obstacles: ['taxi', 'simit', 'barrier_low', 'barrier_high']
      }),
      makeRegion({
        id: 'jp_hokkaido',
        name: 'Hokkaido • Kış',
        shortName: 'Hokkaido',
        subtitle: 'Yoğun Kar & Kuzey Demiryolu',
        propStyle: 'doguanadolu',
        skyColor: 0x9ec5e6,
        skyTopColor: 0x5c8dc2,
        skyHorizonColor: 0xe6f2fc,
        fogColor: 0xdcebf7,
        fogDensity: 0.011,
        roadColor: 0x55606b,
        curbColor: 0xe8f1f7,
        groundColor: 0xe8f0f7,
        weather: 'snow',
        hasTramRails: true,
        accentColor: 0x74b9ff
      }),
      makeRegion({
        id: 'jp_okinawa',
        name: 'Okinawa • Turkuaz Ada',
        shortName: 'Okinawa',
        subtitle: 'Tropikal Palmiyeler & Pasifik',
        propStyle: 'akdeniz',
        skyColor: 0x2bc7eb,
        skyTopColor: 0x0e86d4,
        skyHorizonColor: 0xc2f6ff,
        fogColor: 0xb9f0f7,
        roadColor: 0xd6ba87,
        curbColor: 0xf6e6c2,
        groundColor: 0x1eb89c,
        accentColor: 0x06b6d4,
        obstacles: ['taxi', 'simit', 'barrier_low', 'barrier_high']
      }),
      makeRegion({
        id: 'jp_fuji',
        name: 'Fuji • Sisli Orman',
        shortName: 'Fuji',
        subtitle: 'Yağmurlu Dağ Etekleri & Çamlar',
        propStyle: 'karadeniz',
        skyColor: 0x5c7c82,
        skyTopColor: 0x3b5862,
        skyHorizonColor: 0x9cb8b3,
        fogColor: 0x8ea9a4,
        fogDensity: 0.014,
        roadColor: 0x343c42,
        curbColor: 0x6e563e,
        groundColor: 0x286e3e,
        weather: 'rain',
        accentColor: 0x22c55e,
        obstacles: ['taxi', 'simit', 'barrier_low', 'barrier_high']
      })
    ]
  },
  {
    id: 'cn',
    name: 'Çin',
    runTitle: 'ÇİN TURU',
    continent: 'asya',
    rarity: 'legendary',
    price: 520,
    tagline: 'Şanghay, Çin Seddi geçidi, Guilin & Harbin',
    flagColors: ['#de2910', '#ffde00'],
    flagSpec: { type: 'cn' },
    regions: [
      makeRegion({
        id: 'cn_shanghai',
        name: 'Şanghay • Bund',
        shortName: 'Şanghay',
        subtitle: 'Modern Kuleler & Işıklı Bulvar',
        propStyle: 'marmara',
        skyColor: 0x4ca6f5,
        skyTopColor: 0x1d6fd6,
        skyHorizonColor: 0xcbe8ff,
        fogColor: 0xb7dcf8,
        roadColor: 0x4b535e,
        curbColor: 0xd4c9b8,
        groundColor: 0x506b6b,
        hasTramRails: true,
        accentColor: 0xde2910
      }),
      makeRegion({
        id: 'cn_sed',
        name: 'Çin Seddi • Dağ Geçidi',
        shortName: 'Çin Seddi',
        subtitle: 'Sarp Tepeler & Taş Geçit',
        propStyle: 'icanadolu',
        skyColor: 0xe6a163,
        skyTopColor: 0x4f78ad,
        skyHorizonColor: 0xfad2a0,
        fogColor: 0xefc390,
        roadColor: 0xb58e66,
        curbColor: 0xd4c2a7,
        groundColor: 0x8f8a58,
        accentColor: 0xffde00,
        obstacles: ['taxi', 'simit', 'barrier_low', 'barrier_high']
      }),
      makeRegion({
        id: 'cn_guilin',
        name: 'Guilin • Sisli Tepeler',
        shortName: 'Guilin',
        subtitle: 'Yağmurlu Vadi & Zümrüt Doğa',
        propStyle: 'karadeniz',
        skyColor: 0x5c7c82,
        skyTopColor: 0x3b5862,
        skyHorizonColor: 0x9cb8b3,
        fogColor: 0x8ea9a4,
        fogDensity: 0.015,
        roadColor: 0x343c42,
        curbColor: 0x6e563e,
        groundColor: 0x266e42,
        weather: 'rain',
        accentColor: 0x10b981,
        obstacles: ['taxi', 'simit', 'barrier_low', 'barrier_high']
      }),
      makeRegion({
        id: 'cn_harbin',
        name: 'Harbin • Buz Şehri',
        shortName: 'Harbin',
        subtitle: 'Kuzey Karı & Kış Ekspresi',
        propStyle: 'doguanadolu',
        skyColor: 0x9ec5e6,
        skyTopColor: 0x5c8dc2,
        skyHorizonColor: 0xe6f2fc,
        fogColor: 0xdcebf7,
        fogDensity: 0.011,
        roadColor: 0x55606b,
        curbColor: 0xe8f1f7,
        groundColor: 0xe3ecf5,
        weather: 'snow',
        hasTramRails: true,
        accentColor: 0x38bdf8
      })
    ]
  },
  {
    id: 'in',
    name: 'Hindistan',
    runTitle: 'HİNDİSTAN TURU',
    continent: 'asya',
    rarity: 'legendary',
    price: 540,
    tagline: 'Yeni Delhi, Jaipur, Goa sahili & Himalayalar',
    flagColors: ['#ff9933', '#138808'],
    flagSpec: { type: 'h_stripes', colors: ['#ff9933', '#ffffff', '#138808'], emblem: 'in' },
    regions: [
      makeRegion({
        id: 'in_delhi',
        name: 'Yeni Delhi • Eski Çarşı',
        shortName: 'Yeni Delhi',
        subtitle: 'Kum Taşı Konaklar & Hareket',
        propStyle: 'guneydoguanadolu',
        skyColor: 0xeb9552,
        skyTopColor: 0x5876a8,
        skyHorizonColor: 0xfad09e,
        fogColor: 0xefc290,
        roadColor: 0xbd8958,
        curbColor: 0xe0b57c,
        groundColor: 0xc9965e,
        accentColor: 0xff9933,
        obstacles: ['taxi', 'simit', 'barrier_low', 'barrier_high']
      }),
      makeRegion({
        id: 'in_jaipur',
        name: 'Jaipur • Pembe Kayalar',
        shortName: 'Jaipur',
        subtitle: 'Sıcak Günbatımı & Çöl Kaleleri',
        propStyle: 'icanadolu',
        skyColor: 0xf29f68,
        skyTopColor: 0x5973ad,
        skyHorizonColor: 0xffcfa3,
        fogColor: 0xf2c194,
        roadColor: 0xc9886b,
        curbColor: 0xdea38a,
        groundColor: 0xd69678,
        accentColor: 0xec4899,
        obstacles: ['taxi', 'simit', 'barrier_low', 'barrier_high']
      }),
      makeRegion({
        id: 'in_goa',
        name: 'Goa • Palmiye Sahili',
        shortName: 'Goa',
        subtitle: 'Tropikal Kumsal & Hint Okyanusu',
        propStyle: 'akdeniz',
        skyColor: 0x2bc7eb,
        skyTopColor: 0x0e86d4,
        skyHorizonColor: 0xc2f6ff,
        fogColor: 0xb9f0f7,
        roadColor: 0xd6ba87,
        curbColor: 0xf6e6c2,
        groundColor: 0x16ab9c,
        accentColor: 0x138808,
        obstacles: ['taxi', 'simit', 'barrier_low', 'barrier_high']
      }),
      makeRegion({
        id: 'in_himalaya',
        name: 'Himalayalar • Zirve',
        shortName: 'Himalaya',
        subtitle: 'Yüksek Geçitler & Yoğun Kar',
        propStyle: 'doguanadolu',
        skyColor: 0x9ec5e6,
        skyTopColor: 0x5c8dc2,
        skyHorizonColor: 0xe6f2fc,
        fogColor: 0xdcebf7,
        fogDensity: 0.011,
        roadColor: 0x55606b,
        curbColor: 0xe8f1f7,
        groundColor: 0xe3ecf5,
        weather: 'snow',
        hasTramRails: true,
        accentColor: 0x38bdf8
      })
    ]
  },
  {
    id: 'au',
    name: 'Avustralya',
    runTitle: 'AVUSTRALYA TURU',
    continent: 'diger',
    rarity: 'legendary',
    price: 580,
    tagline: 'Sidney limanı, Gold Coast, Uluru & Tazmanya',
    flagColors: ['#00008b', '#ff0000'],
    flagSpec: { type: 'au' },
    regions: [
      makeRegion({
        id: 'au_sydney',
        name: 'Sidney • Liman',
        shortName: 'Sidney',
        subtitle: 'Köprü Silüeti & Liman Caddesi',
        propStyle: 'marmara',
        skyColor: 0x44b0f5,
        skyTopColor: 0x1a72d4,
        skyHorizonColor: 0xcce9ff,
        fogColor: 0xb8defa,
        roadColor: 0x4f5866,
        curbColor: 0xdbd3c4,
        groundColor: 0x268599,
        hasTramRails: true,
        accentColor: 0x00008b
      }),
      makeRegion({
        id: 'au_goldcoast',
        name: 'Gold Coast • Altın Sahil',
        shortName: 'Gold Coast',
        subtitle: 'Palmiyeler & Pasifik Dalgaları',
        propStyle: 'akdeniz',
        skyColor: 0x2bc7eb,
        skyTopColor: 0x0e86d4,
        skyHorizonColor: 0xc2f6ff,
        fogColor: 0xb9f0f7,
        roadColor: 0xd9be8a,
        curbColor: 0xf7e7c3,
        groundColor: 0x1ab59c,
        accentColor: 0xf59e0b,
        obstacles: ['taxi', 'simit', 'barrier_low', 'barrier_high']
      }),
      makeRegion({
        id: 'au_uluru',
        name: 'Uluru • Kızıl Çöl',
        shortName: 'Uluru',
        subtitle: 'Kızıl Taş Oluşumlar & Outback',
        propStyle: 'icanadolu',
        skyColor: 0xf0924d,
        skyTopColor: 0x4b74ab,
        skyHorizonColor: 0xffc794,
        fogColor: 0xf2bb8a,
        roadColor: 0xb8663d,
        curbColor: 0x8c4726,
        groundColor: 0xc97246,
        accentColor: 0xd97706,
        obstacles: ['taxi', 'simit', 'barrier_low', 'barrier_high']
      }),
      makeRegion({
        id: 'au_tasmania',
        name: 'Tazmanya • Yağmurlu Orman',
        shortName: 'Tazmanya',
        subtitle: 'Serin Yağmur & Çam Vadileri',
        propStyle: 'karadeniz',
        skyColor: 0x5c7c82,
        skyTopColor: 0x3b5862,
        skyHorizonColor: 0x9cb8b3,
        fogColor: 0x8ea9a4,
        fogDensity: 0.014,
        roadColor: 0x343c42,
        curbColor: 0x6e563e,
        groundColor: 0x286e3e,
        weather: 'rain',
        accentColor: 0x10b981,
        obstacles: ['taxi', 'simit', 'barrier_low', 'barrier_high']
      })
    ]
  }
];

const COUNTRY_JOKERS = {
  tr: {
    nazar: { label: 'Nazar Boncuğu', icon: '🧿', shieldStyle: 'nazar', auraColor: 0x0ea5e9, rimColor: 0xfbbf24 },
    balloon: { label: 'Kapadokya Balonu', icon: '🎈', flyStyle: 'balloon', colors: [0xd63031, 0xf59e0b, 0x0284c7] },
    magnet: { label: 'Sultan Mıknatısı', icon: '🧲', color: 0xdc2626 },
    multiplier: { label: '2x Selçuklu Zümrüdü', icon: '⚡', color: 0xfbbf24 }
  },
  az: {
    nazar: { label: 'Göz Muncuqu', icon: '🧿', shieldStyle: 'nazar', auraColor: 0x00b5e2, rimColor: 0xfbbf24 },
    balloon: { label: 'Hazar Balonu', icon: '🎈', flyStyle: 'balloon', colors: [0x00b5e2, 0xef3340, 0x509e2f] },
    magnet: { label: 'Ateş Mıknatısı', icon: '🧲', color: 0xef3340 },
    multiplier: { label: '2x Hazar Safiri', icon: '⚡', color: 0x00b5e2 }
  },
  gr: {
    nazar: { label: 'Mati Göz Tılsımı', icon: '🧿', shieldStyle: 'nazar_mati', auraColor: 0x0d5eaf, rimColor: 0xf8fafc },
    balloon: { label: 'Ege Balonu', icon: '🎈', flyStyle: 'balloon', colors: [0x0d5eaf, 0xffffff, 0x38bdf8] },
    magnet: { label: 'Olimpos Mıknatısı', icon: '🧲', color: 0x0d5eaf },
    multiplier: { label: '2x Zeytin Altını', icon: '⚡', color: 0xfacc15 }
  },
  it: {
    nazar: { label: 'Roma Defne Kalkanı', icon: '🛡️', shieldStyle: 'laurel', auraColor: 0xce2b37, rimColor: 0xfbbf24 },
    balloon: { label: 'Venedik Balonu', icon: '🎈', flyStyle: 'balloon', colors: [0x009246, 0xffffff, 0xce2b37] },
    magnet: { label: 'İtalyan Mıknatısı', icon: '🧲', color: 0x009246 },
    multiplier: { label: '2x Altın Taç', icon: '⚡', color: 0xfbbf24 }
  },
  de: {
    nazar: { label: 'Şövalye Kalkanı', icon: '🛡️', shieldStyle: 'crest_de', auraColor: 0xfbbf24, rimColor: 0x1e293b },
    balloon: { label: 'Alman Zeplini', icon: '🛸', flyStyle: 'zeppelin', colors: [0x94a3b8, 0xdd0000, 0xffce00] },
    magnet: { label: 'Bavyera Mıknatısı', icon: '🧲', color: 0x1e293b },
    multiplier: { label: '2x Ren Kristali', icon: '⚡', color: 0xffce00 }
  },
  fr: {
    nazar: { label: 'Kraliyet Zambağı', icon: '⚜️', shieldStyle: 'fleur', auraColor: 0x2563eb, rimColor: 0xfbbf24 },
    balloon: { label: 'Montgolfier Balonu', icon: '🎈', flyStyle: 'balloon', colors: [0x0055a4, 0xfbbf24, 0xef4135] },
    magnet: { label: 'Paris Mıknatısı', icon: '🧲', color: 0x0055a4 },
    multiplier: { label: '2x Şanzelize Safiri', icon: '⚡', color: 0x38bdf8 }
  },
  es: {
    nazar: { label: 'Endülüs Güneşi', icon: '☀️', shieldStyle: 'sun_es', auraColor: 0xf59e0b, rimColor: 0xaa151b },
    balloon: { label: 'Fiesta Balonu', icon: '🎈', flyStyle: 'balloon', colors: [0xaa151b, 0xf1bf00, 0xea580c] },
    magnet: { label: 'Madrid Mıknatısı', icon: '🧲', color: 0xaa151b },
    multiplier: { label: '2x Altın Güneş', icon: '⚡', color: 0xf1bf00 }
  },
  gb: {
    nazar: { label: 'Kraliyet Tacı', icon: '👑', shieldStyle: 'crown', auraColor: 0xc8102e, rimColor: 0xfbbf24 },
    balloon: { label: 'Londra Zeplini', icon: '🛸', flyStyle: 'zeppelin', colors: [0x012169, 0xc8102e, 0xe2e8f0] },
    magnet: { label: 'Westminster Mıknatısı', icon: '🧲', color: 0xc8102e },
    multiplier: { label: '2x Taç Yakutu', icon: '⚡', color: 0xef4444 }
  },
  nl: {
    nazar: { label: 'Turuncu Lale Tılsımı', icon: '🌷', shieldStyle: 'tulip', auraColor: 0xf97316, rimColor: 0xffffff },
    balloon: { label: 'Amsterdam Balonu', icon: '🎈', flyStyle: 'balloon', colors: [0xf97316, 0x21468b, 0xffffff] },
    magnet: { label: 'Kanal Mıknatısı', icon: '🧲', color: 0xf97316 },
    multiplier: { label: '2x Lale Kristali', icon: '⚡', color: 0xfb923c }
  },
  ru: {
    nazar: { label: 'Kış Yıldızı', icon: '❄️', shieldStyle: 'snowflake', auraColor: 0x60a5fa, rimColor: 0xd52b1e },
    balloon: { label: 'Sibirya Zeplini', icon: '🛸', flyStyle: 'zeppelin', colors: [0xe2e8f0, 0x0039a6, 0xd52b1e] },
    magnet: { label: 'Kremlin Mıknatısı', icon: '🧲', color: 0x0039a6 },
    multiplier: { label: '2x Kuzey Elması', icon: '⚡', color: 0x60a5fa }
  },
  eg: {
    nazar: { label: 'Horus’un Gözü', icon: '👁️', shieldStyle: 'horus', auraColor: 0xf59e0b, rimColor: 0x0284c7 },
    balloon: { label: 'Ra Güneş Küresi', icon: '🌞', flyStyle: 'sun_orb', colors: [0xfbbf24, 0x06b6d4, 0xd97706] },
    magnet: { label: 'Firavun Mıknatısı', icon: '🧲', color: 0xd97706 },
    multiplier: { label: '2x Altın Piramit', icon: '⚡', color: 0xfacc15 }
  },
  br: {
    nazar: { label: 'Karnaval Güneşi', icon: '🌟', shieldStyle: 'carnival', auraColor: 0x22c55e, rimColor: 0xfacc15 },
    balloon: { label: 'Rio Balonu', icon: '🎈', flyStyle: 'balloon', colors: [0x009c3b, 0xffdf00, 0x002776] },
    magnet: { label: 'Samba Mıknatısı', icon: '🧲', color: 0x009c3b },
    multiplier: { label: '2x Zümrüt Kristal', icon: '⚡', color: 0x22c55e }
  },
  us: {
    nazar: { label: 'Yıldızlı Kalkan', icon: '🛡️', shieldStyle: 'usa_shield', auraColor: 0x3b82f6, rimColor: 0xb22234 },
    balloon: { label: 'Kanyon Balonu', icon: '🎈', flyStyle: 'balloon', colors: [0xb22234, 0xffffff, 0x3c3b6e] },
    magnet: { label: 'Metro Mıknatısı', icon: '🧲', color: 0xb22234 },
    multiplier: { label: '2x Özgürlük Yıldızı', icon: '⚡', color: 0x60a5fa }
  },
  kr: {
    nazar: { label: 'Taegeuk Kalkanı', icon: '☯️', shieldStyle: 'taegeuk', auraColor: 0x0047a0, rimColor: 0xcd2e3a },
    balloon: { label: 'Seul Gökyüzü Feneri', icon: '🏮', flyStyle: 'sky_lantern', colors: [0xcd2e3a, 0x0047a0, 0xfbbf24] },
    magnet: { label: 'K-Mıknatıs', icon: '🧲', color: 0x0047a0 },
    multiplier: { label: '2x Siber Kristal', icon: '⚡', color: 0x38bdf8 }
  },
  jp: {
    nazar: { label: 'Omamori Tılsımı', icon: '⛩️', shieldStyle: 'omamori', auraColor: 0xf43f5e, rimColor: 0xfbbf24 },
    balloon: { label: 'Chochin Gökyüzü Feneri', icon: '🏮', flyStyle: 'sky_lantern', colors: [0xdc2626, 0xfef3c7, 0xf59e0b] },
    magnet: { label: 'Shibuya Mıknatısı', icon: '🧲', color: 0xbc002d },
    multiplier: { label: '2x Sakura Yakutu', icon: '⚡', color: 0xf472b6 }
  },
  cn: {
    nazar: { label: 'Yeşim Bi Tılsımı', icon: '🐉', shieldStyle: 'jade_bi', auraColor: 0x10b981, rimColor: 0xf59e0b },
    balloon: { label: 'Kongming Gökyüzü Feneri', icon: '🏮', flyStyle: 'sky_lantern', colors: [0xde2910, 0xffde00, 0xf97316] },
    magnet: { label: 'Şans Mıknatısı', icon: '🧲', color: 0xde2910 },
    multiplier: { label: '2x İmparator Yeşimi', icon: '⚡', color: 0x10b981 }
  },
  in: {
    nazar: { label: 'Mandala Çakra', icon: '☸️', shieldStyle: 'mandala', auraColor: 0xf97316, rimColor: 0x138808 },
    balloon: { label: 'Güneş Çakra Küresi', icon: '🌞', flyStyle: 'sun_orb', colors: [0xff9933, 0xffffff, 0x138808] },
    magnet: { label: 'Delhi Mıknatısı', icon: '🧲', color: 0xff9933 },
    multiplier: { label: '2x Safir Lotus', icon: '⚡', color: 0xa855f7 }
  },
  au: {
    nazar: { label: 'Güney Haçı Tılsımı', icon: '🪃', shieldStyle: 'boomerang', auraColor: 0xf59e0b, rimColor: 0x00008b },
    balloon: { label: 'Outback Balonu', icon: '🎈', flyStyle: 'balloon', colors: [0x00008b, 0xff0000, 0xfbbf24] },
    magnet: { label: 'Sidney Mıknatısı', icon: '🧲', color: 0x00008b },
    multiplier: { label: '2x Altın Opal', icon: '⚡', color: 0x38bdf8 }
  }
};

export function getCountryById(id) {
  const c = COUNTRIES.find((item) => item.id === id) || COUNTRIES[0];
  return { ...c, jokers: COUNTRY_JOKERS[c.id] || COUNTRY_JOKERS.tr };
}

export function getCountryJokers(countryId) {
  return COUNTRY_JOKERS[countryId] || COUNTRY_JOKERS.tr;
}

export function getCountryPowerMeta(countryId) {
  const j = getCountryJokers(countryId);
  return {
    ...POWERUP_META,
    balloon: { ...POWERUP_META.balloon, label: j.balloon.label, icon: j.balloon.icon, flyStyle: j.balloon.flyStyle },
    nazar: { ...POWERUP_META.nazar, label: j.nazar.label, icon: j.nazar.icon, shieldStyle: j.nazar.shieldStyle },
    magnet: { ...POWERUP_META.magnet, label: j.magnet.label, icon: j.magnet.icon },
    multiplier: { ...POWERUP_META.multiplier, label: j.multiplier.label, icon: j.multiplier.icon },
    shoes: { ...POWERUP_META.shoes, icon: '🦘' },
    carpet: { ...POWERUP_META.carpet, icon: '🪄' }
  };
}

/**
 * UI kartları ve butonları için ülke bayrağının keskin vektör SVG gösterimini üretir.
 */
export function createCountryFlagSvg(country, width = 44, height = 28) {
  const s = country?.flagSpec || { type: 'tr' };
  let inner = '';

  switch (s.type) {
    case 'tr':
      inner = `
        <rect width="60" height="40" fill="#e30a17"/>
        <circle cx="22" cy="20" r="10" fill="#ffffff"/>
        <circle cx="24.5" cy="20" r="8" fill="#e30a17"/>
        <polygon points="33,20 38,18.2 35.2,22.5 35.2,17.5 38,21.8" fill="#ffffff"/>
      `;
      break;
    case 'az':
      inner = `
        <rect width="60" height="13.4" fill="#00b5e2"/>
        <rect y="13.3" width="60" height="13.4" fill="#ef3340"/>
        <rect y="26.6" width="60" height="13.4" fill="#509e2f"/>
        <circle cx="28" cy="20" r="5.5" fill="#ffffff"/>
        <circle cx="29.6" cy="20" r="4.4" fill="#ef3340"/>
        <circle cx="34.5" cy="20" r="2.2" fill="#ffffff"/>
      `;
      break;
    case 'v_stripes':
      inner = `
        <rect width="20" height="40" fill="${s.colors[0]}"/>
        <rect x="20" width="20" height="40" fill="${s.colors[1]}"/>
        <rect x="40" width="20" height="40" fill="${s.colors[2]}"/>
      `;
      break;
    case 'h_stripes': {
      let emb = '';
      if (s.emblem === 'eg') {
        emb = '<rect x="26" y="15.5" width="8" height="9" rx="2" fill="#c09300"/>';
      } else if (s.emblem === 'in') {
        emb = '<circle cx="30" cy="20" r="4.5" fill="none" stroke="#000080" stroke-width="1.4"/><circle cx="30" cy="20" r="1.3" fill="#000080"/>';
      }
      inner = `
        <rect width="60" height="13.4" fill="${s.colors[0]}"/>
        <rect y="13.3" width="60" height="13.4" fill="${s.colors[1]}"/>
        <rect y="26.6" width="60" height="13.4" fill="${s.colors[2]}"/>
        ${emb}
      `;
      break;
    }
    case 'es':
      inner = `
        <rect width="60" height="40" fill="#aa151b"/>
        <rect y="10" width="60" height="20" fill="#f1bf00"/>
        <rect x="13" y="14" width="7" height="10" rx="2" fill="#aa151b"/>
      `;
      break;
    case 'jp':
      inner = `
        <rect width="60" height="40" fill="#ffffff"/>
        <circle cx="30" cy="20" r="11" fill="#bc002d"/>
      `;
      break;
    case 'kr':
      inner = `
        <rect width="60" height="40" fill="#ffffff"/>
        <circle cx="30" cy="20" r="9.5" fill="#cd2e3a"/>
        <path d="M20.5 20 A9.5 9.5 0 0 0 39.5 20 A4.75 4.75 0 0 0 30 20 A4.75 4.75 0 0 1 20.5 20 Z" fill="#0047a0"/>
        <rect x="10" y="7" width="8" height="2.2" transform="rotate(-34 14 8)" fill="#111827"/>
        <rect x="42" y="30" width="8" height="2.2" transform="rotate(-34 46 31)" fill="#111827"/>
        <rect x="42" y="7" width="8" height="2.2" transform="rotate(34 46 8)" fill="#111827"/>
        <rect x="10" y="30" width="8" height="2.2" transform="rotate(34 14 31)" fill="#111827"/>
      `;
      break;
    case 'uk':
      inner = `
        <rect width="60" height="40" fill="#012169"/>
        <path d="M0,0 L60,40 M60,0 L0,40" stroke="#ffffff" stroke-width="7"/>
        <path d="M0,0 L60,40 M60,0 L0,40" stroke="#c8102e" stroke-width="3.6"/>
        <path d="M30,0 V40 M0,20 H60" stroke="#ffffff" stroke-width="11"/>
        <path d="M30,0 V40 M0,20 H60" stroke="#c8102e" stroke-width="6.5"/>
      `;
      break;
    case 'au':
      inner = `
        <rect width="60" height="40" fill="#00008b"/>
        <rect width="28" height="20" fill="#012169"/>
        <path d="M0,0 L28,20 M28,0 L0,20" stroke="#ffffff" stroke-width="3.4"/>
        <path d="M14,0 V20 M0,10 H28" stroke="#ffffff" stroke-width="5.2"/>
        <path d="M14,0 V20 M0,10 H28" stroke="#ff0000" stroke-width="3"/>
        <circle cx="14" cy="30" r="3" fill="#ffffff"/>
        <circle cx="44" cy="11" r="2" fill="#ffffff"/>
        <circle cx="51" cy="18" r="2" fill="#ffffff"/>
        <circle cx="44" cy="29" r="2.2" fill="#ffffff"/>
      `;
      break;
    case 'gr':
      inner = `
        <rect width="60" height="40" fill="#0d5eaf"/>
        <rect y="4.5" width="60" height="4.4" fill="#ffffff"/>
        <rect y="13.3" width="60" height="4.4" fill="#ffffff"/>
        <rect y="22.2" width="60" height="4.4" fill="#ffffff"/>
        <rect y="31.1" width="60" height="4.4" fill="#ffffff"/>
        <rect width="23" height="22.2" fill="#0d5eaf"/>
        <rect x="9.5" width="4" height="22.2" fill="#ffffff"/>
        <rect y="9" width="23" height="4" fill="#ffffff"/>
      `;
      break;
    case 'us':
      inner = `
        <rect width="60" height="40" fill="#ffffff"/>
        <rect y="0" width="60" height="3.2" fill="#b22234"/>
        <rect y="6.2" width="60" height="3.2" fill="#b22234"/>
        <rect y="12.3" width="60" height="3.2" fill="#b22234"/>
        <rect y="18.4" width="60" height="3.2" fill="#b22234"/>
        <rect y="24.6" width="60" height="3.2" fill="#b22234"/>
        <rect y="30.8" width="60" height="3.2" fill="#b22234"/>
        <rect y="36.9" width="60" height="3.1" fill="#b22234"/>
        <rect width="26" height="21.5" fill="#3c3b6e"/>
        <circle cx="5" cy="5" r="1.2" fill="#ffffff"/><circle cx="13" cy="5" r="1.2" fill="#ffffff"/><circle cx="21" cy="5" r="1.2" fill="#ffffff"/>
        <circle cx="9" cy="11" r="1.2" fill="#ffffff"/><circle cx="17" cy="11" r="1.2" fill="#ffffff"/>
        <circle cx="5" cy="17" r="1.2" fill="#ffffff"/><circle cx="13" cy="17" r="1.2" fill="#ffffff"/><circle cx="21" cy="17" r="1.2" fill="#ffffff"/>
      `;
      break;
    case 'br':
      inner = `
        <rect width="60" height="40" fill="#009c3b"/>
        <polygon points="30,4 54,20 30,36 6,20" fill="#ffdf00"/>
        <circle cx="30" cy="20" r="8.5" fill="#002776"/>
        <path d="M22,19 Q30,17 38,22" fill="none" stroke="#ffffff" stroke-width="1.8"/>
      `;
      break;
    case 'cn':
    default:
      inner = `
        <rect width="60" height="40" fill="#de2910"/>
        <circle cx="14" cy="13" r="5" fill="#ffde00"/>
        <circle cx="24" cy="7" r="1.7" fill="#ffde00"/>
        <circle cx="27" cy="12" r="1.7" fill="#ffde00"/>
        <circle cx="27" cy="17" r="1.7" fill="#ffde00"/>
        <circle cx="23" cy="21" r="1.7" fill="#ffde00"/>
      `;
      break;
  }

  return `<svg width="${width}" height="${height}" viewBox="0 0 60 40" aria-hidden="true" style="border-radius:4px;box-shadow:0 2px 6px rgba(0,0,0,0.45);display:block">${inner}</svg>`;
}
