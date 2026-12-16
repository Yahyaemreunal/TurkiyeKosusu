import { COUNTRIES, getCountryById } from '../config/countries.js';
import { RUN_MISSIONS } from '../config/missions.js';
import { CARPET_SKINS, OUTFIT_SKINS, UPGRADE_CATALOG } from '../config/skins.js';

const STORAGE_KEY = 'turkiye_kosusu_profile_v1';
const LEGACY_BEST_KEY = 'turkiye_kosusu_best_score';

const SKIN_CATALOG = {
  outfits: {
    list: OUTFIT_SKINS,
    ownedKey: 'ownedOutfits',
    equippedKey: 'equippedOutfit'
  },
  carpets: {
    list: CARPET_SKINS,
    ownedKey: 'ownedCarpets',
    equippedKey: 'equippedCarpet'
  }
};

/**
 * Oyuncu cüzdanı (Altın Lira), rekor skoru, sahip olunan skinler ve aktif seçimleri yönetir.
 */
export class PlayerProfile {
  constructor() {
    this.data = this.load();
    this.missionBaseline = null;
  }

  load() {
    const legacyBest = Number(localStorage.getItem(LEGACY_BEST_KEY) || 0);
    const defaults = {
      coins: 150, // İlk açılışta mağazayı hemen deneyebilmek için başlangıç Altın Lirası
      bestScore: legacyBest,
      missionIndex: 0,
      lastGiftDate: null,
      ownedOutfits: ['gezgin'],
      ownedCarpets: ['hereke'],
      ownedCountries: ['tr'],
      equippedOutfit: 'gezgin',
      equippedCarpet: 'hereke',
      equippedCountry: 'tr',
      equippedFlag: 'tr',
      selectedRegionIndex: 0,
      characterMode: 'glb',
      playerName: 'Gezgin',
      upgrades: {
        balloon: 1,
        nazar: 1,
        magnet: 1,
        multiplier: 1,
        carpet: 1,
        startCarpets: 1,
        shoes: 1
      }
    };

    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        this.persist(defaults);
        return defaults;
      }
      const parsed = JSON.parse(raw);
      return {
        ...defaults,
        ...parsed,
        bestScore: Math.max(defaults.bestScore, Number(parsed.bestScore || 0)),
        ownedOutfits: Array.isArray(parsed.ownedOutfits) && parsed.ownedOutfits.length > 0 ? parsed.ownedOutfits : defaults.ownedOutfits,
        ownedCarpets: Array.isArray(parsed.ownedCarpets) && parsed.ownedCarpets.length > 0 ? parsed.ownedCarpets : defaults.ownedCarpets,
        ownedCountries: Array.isArray(parsed.ownedCountries) && parsed.ownedCountries.length > 0 ? parsed.ownedCountries : defaults.ownedCountries,
        equippedCountry: parsed.equippedCountry || defaults.equippedCountry,
        equippedFlag: parsed.equippedFlag || parsed.equippedCountry || defaults.equippedFlag,
        selectedRegionIndex: Number.isFinite(parsed.selectedRegionIndex) ? parsed.selectedRegionIndex : 0,
        upgrades: { ...defaults.upgrades, ...(parsed.upgrades || {}) }
      };
    } catch {
      return defaults;
    }
  }

  persist(nextData = this.data) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextData));
    } catch {
      // Depolama kısıtlı ortamlarda sessizce geç
    }
  }

  getCoins() {
    return this.data.coins;
  }

  getBestScore() {
    return this.data.bestScore;
  }

  getActiveMission() {
    const idx = (Number(this.data.missionIndex) || 0) % RUN_MISSIONS.length;
    return RUN_MISSIONS[idx];
  }

  resetMissionBaseline() {
    this.missionBaseline = null;
  }

  tryCompleteMission(runStats) {
    if (!runStats) {
      return null;
    }
    const mission = this.getActiveMission();
    const current = Number(runStats[mission.stat] || 0);
    const hasBaseline = this.missionBaseline !== null;
    const baseVal = hasBaseline ? Number(this.missionBaseline[mission.stat] || 0) : 0;
    const progress = current - baseVal;
    const needed = hasBaseline && mission.stat === 'runRegions' ? 1 : mission.target;

    if (progress < needed) {
      return null;
    }

    this.data.coins += mission.reward;
    this.data.missionIndex = ((Number(this.data.missionIndex) || 0) + 1) % RUN_MISSIONS.length;
    this.missionBaseline = { ...runStats };
    this.persist();
    return mission;
  }

  addCoins(amount) {
    if (amount <= 0) {
      return this.data.coins;
    }
    this.data.coins += amount;
    this.persist();
    return this.data.coins;
  }

  updateBestScore(score) {
    if (score > this.data.bestScore) {
      this.data.bestScore = score;
      this.persist();
      return true;
    }
    return false;
  }

  owns(category, id) {
    const cfg = SKIN_CATALOG[category];
    return cfg ? this.data[cfg.ownedKey].includes(id) : false;
  }

  isEquipped(category, id) {
    const cfg = SKIN_CATALOG[category];
    return cfg ? this.data[cfg.equippedKey] === id : false;
  }

  getEquipped(category) {
    const cfg = SKIN_CATALOG[category];
    if (!cfg) {
      return null;
    }
    const id = this.data[cfg.equippedKey];
    return cfg.list.find((item) => item.id === id) || cfg.list[0];
  }

  buyOrEquip(category, id) {
    const cfg = SKIN_CATALOG[category];
    if (!cfg) {
      return { ok: false, action: 'invalid' };
    }

    const skin = cfg.list.find((item) => item.id === id);
    if (!skin) {
      return { ok: false, action: 'invalid' };
    }

    if (this.owns(category, id)) {
      this.data[cfg.equippedKey] = id;
      this.persist();
      return { ok: true, action: 'equipped', skin };
    }

    if (this.data.coins < skin.price) {
      return { ok: false, action: 'insufficient', skin };
    }

    this.data.coins -= skin.price;
    this.data[cfg.ownedKey].push(id);
    this.data[cfg.equippedKey] = id;
    this.persist();
    return { ok: true, action: 'purchased', skin };
  }

  getUpgradeLevel(id) {
    return Math.max(1, Number(this.data.upgrades?.[id] || 1));
  }

  getUpgradeValue(id) {
    const item = UPGRADE_CATALOG.find((u) => u.id === id);
    if (!item) {
      return 0;
    }
    return item.baseValue + (this.getUpgradeLevel(id) - 1) * item.stepBonus;
  }

  getUpgradePrice(id) {
    const item = UPGRADE_CATALOG.find((u) => u.id === id);
    const level = this.getUpgradeLevel(id);
    if (!item || level >= item.maxLevel) {
      return null;
    }
    return item.prices[level - 1];
  }

  getPowerUpDurations() {
    return {
      balloon: this.getUpgradeValue('balloon'),
      nazar: this.getUpgradeValue('nazar'),
      magnet: this.getUpgradeValue('magnet'),
      multiplier: this.getUpgradeValue('multiplier'),
      carpet: this.getUpgradeValue('carpet'),
      shoes: this.getUpgradeValue('shoes')
    };
  }

  getCharacterMode() {
    return this.data.characterMode === 'stylized' ? 'stylized' : 'glb';
  }

  setCharacterMode(mode) {
    this.data.characterMode = mode === 'stylized' ? 'stylized' : 'glb';
    this.persist();
    return this.data.characterMode;
  }

  getPlayerName() {
    return (this.data.playerName || 'Gezgin').slice(0, 18);
  }

  setPlayerName(name) {
    const clean = String(name || 'Gezgin').trim().slice(0, 18) || 'Gezgin';
    this.data.playerName = clean;
    this.persist();
    return clean;
  }

  buyUpgrade(id) {
    const item = UPGRADE_CATALOG.find((u) => u.id === id);
    if (!item) {
      return { ok: false, action: 'invalid' };
    }
    const level = this.getUpgradeLevel(id);
    if (level >= item.maxLevel) {
      return { ok: false, action: 'maxed', item, level };
    }
    const price = item.prices[level - 1];
    if (this.data.coins < price) {
      return { ok: false, action: 'insufficient', item, price, level };
    }
    this.data.coins -= price;
    this.data.upgrades[id] = level + 1;
    this.persist();
    return { ok: true, action: 'upgraded', item, level: level + 1 };
  }

  ownsCountry(id) {
    return this.data.ownedCountries.includes(id);
  }

  isEquippedCountry(id) {
    return this.data.equippedCountry === id;
  }

  isEquippedFlag(id) {
    return (this.data.equippedFlag || this.data.equippedCountry) === id;
  }

  getEquippedCountry() {
    return getCountryById(this.data.equippedCountry);
  }

  getEquippedFlagCountry() {
    return getCountryById(this.data.equippedFlag || this.data.equippedCountry);
  }

  getSelectedRegionIndex() {
    const country = this.getEquippedCountry();
    const idx = Number(this.data.selectedRegionIndex) || 0;
    return Math.max(0, Math.min(idx, country.regions.length - 1));
  }

  setSelectedRegionIndex(idx) {
    const country = this.getEquippedCountry();
    const safe = Math.max(0, Math.min(Number(idx) || 0, country.regions.length - 1));
    this.data.selectedRegionIndex = safe;
    this.persist();
    return safe;
  }

  buyOrEquipCountry(id) {
    const country = COUNTRIES.find((c) => c.id === id);
    if (!country) {
      return { ok: false, action: 'invalid' };
    }

    if (this.ownsCountry(id)) {
      this.data.equippedCountry = id;
      this.data.equippedFlag = id;
      this.data.selectedRegionIndex = 0;
      this.persist();
      return { ok: true, action: 'equipped', country };
    }

    if (this.data.coins < country.price) {
      return { ok: false, action: 'insufficient', country };
    }

    this.data.coins -= country.price;
    this.data.ownedCountries.push(id);
    this.data.equippedCountry = id;
    this.data.equippedFlag = id;
    this.data.selectedRegionIndex = 0;
    this.persist();
    return { ok: true, action: 'purchased', country };
  }

  equipFlag(id) {
    if (!this.ownsCountry(id)) {
      return { ok: false };
    }
    const country = getCountryById(id);
    this.data.equippedFlag = id;
    this.persist();
    return { ok: true, country };
  }

  todayKey() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  canClaimDailyGift() {
    return this.data.lastGiftDate !== this.todayKey();
  }

  claimDailyGift(amount = 100) {
    if (!this.canClaimDailyGift()) {
      return { ok: false };
    }
    this.data.lastGiftDate = this.todayKey();
    this.data.coins += amount;
    this.persist();
    return { ok: true, amount, coins: this.data.coins };
  }
}
