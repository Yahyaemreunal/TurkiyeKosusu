import { CONTINENT_FILTERS, COUNTRIES, createCountryFlagSvg, getCountryById, getCountryPowerMeta } from './config/countries.js';
import { POWERUP_META } from './config/regions.js';
import { CARPET_SKINS, OUTFIT_SKINS, RARITY_META, UPGRADE_CATALOG } from './config/skins.js';
import { SoundEngine } from './audio/SoundEngine.js';
import { PlayerProfile } from './game/PlayerProfile.js';
import { RunnerGame } from './game/RunnerGame.js';

const dom = {
  stage: document.getElementById('game-stage'),
  canvas: document.getElementById('game-canvas'),
  hudLayer: document.getElementById('hud-layer'),
  speedLines: document.getElementById('speed-lines'),
  floatingFxLayer: document.getElementById('floating-fx-layer'),
  score: document.getElementById('hud-score'),
  mult: document.getElementById('hud-mult'),
  hudCombo: document.getElementById('hud-combo'),
  distance: document.getElementById('hud-distance'),
  coins: document.getElementById('hud-coins'),
  regionName: document.getElementById('hud-region-name'),
  regionProgress: document.getElementById('hud-region-progress'),
  bestInline: document.getElementById('hud-best-inline'),
  banner: document.getElementById('region-banner'),
  bannerTitle: document.getElementById('banner-title'),
  bannerSub: document.getElementById('banner-sub'),
  bonusToast: document.getElementById('bonus-toast'),
  powerUpList: document.getElementById('powerup-list'),
  btnCarpet: document.getElementById('btn-carpet'),
  carpetCount: document.getElementById('carpet-count'),
  btnMute: document.getElementById('btn-mute'),
  btnHomeMute: document.getElementById('btn-home-mute'),
  btnPause: document.getElementById('btn-pause'),
  btnStart: document.getElementById('btn-start'),
  btnOpenWorld: document.getElementById('btn-open-world'),
  btnHomeCountry: document.getElementById('btn-home-country'),
  homeFlagIcon: document.getElementById('home-flag-icon'),
  homeCountryLabel: document.getElementById('home-country-label'),
  homeHeroEyebrow: document.getElementById('home-hero-eyebrow'),
  homeHeroTitle: document.getElementById('home-hero-title'),
  homeRouteStrip: document.getElementById('home-route-strip'),
  homeRegionNote: document.getElementById('home-region-note'),
  homeEquippedFlag: document.getElementById('home-equipped-flag'),
  btnOpenShop: document.getElementById('btn-open-shop'),
  shopBadge: document.getElementById('shop-badge'),
  btnModelToggle: document.getElementById('btn-model-toggle'),
  btnOpenLeaderboard: document.getElementById('btn-open-leaderboard'),
  btnOpenHowto: document.getElementById('btn-open-howto'),
  btnHowtoClose: document.getElementById('btn-howto-close'),
  btnShopBack: document.getElementById('btn-shop-back'),
  btnWorldBack: document.getElementById('btn-world-back'),
  btnDailyGift: document.getElementById('btn-daily-gift'),
  btnResume: document.getElementById('btn-resume'),
  btnPauseHome: document.getElementById('btn-pause-home'),
  btnRestart: document.getElementById('btn-restart'),
  btnGameOverLeaderboard: document.getElementById('btn-gameover-leaderboard'),
  btnShareScore: document.getElementById('btn-share-score'),
  shareFeedback: document.getElementById('share-feedback'),
  btnGameOverHome: document.getElementById('btn-gameover-home'),
  screenHome: document.getElementById('screen-home'),
  homeShowcaseStage: document.getElementById('home-showcase-stage'),
  screenShop: document.getElementById('screen-shop'),
  screenWorld: document.getElementById('screen-world'),
  worldWallet: document.getElementById('world-wallet'),
  worldPreviewStage: document.getElementById('world-preview-stage'),
  worldPreviewBadge: document.getElementById('world-preview-badge'),
  worldContinentTabs: document.getElementById('world-continent-tabs'),
  worldFeedback: document.getElementById('world-feedback'),
  worldGrid: document.getElementById('world-grid'),
  shopPreviewStage: document.getElementById('shop-preview-stage'),
  shopPreviewBadge: document.getElementById('shop-preview-badge'),
  homeWallet: document.getElementById('home-wallet'),
  shopWallet: document.getElementById('shop-wallet'),
  homeEquippedOutfit: document.getElementById('home-equipped-outfit'),
  homeEquippedCarpet: document.getElementById('home-equipped-carpet'),
  homeBestScore: document.getElementById('home-best-score'),
  homeMission: document.getElementById('home-mission'),
  tabOutfits: document.getElementById('tab-outfits'),
  tabCarpets: document.getElementById('tab-carpets'),
  tabUpgrades: document.getElementById('tab-upgrades'),
  shopFeedback: document.getElementById('shop-feedback'),
  shopGrid: document.getElementById('shop-grid'),
  modalPause: document.getElementById('modal-pause'),
  modalGameOver: document.getElementById('modal-gameover'),
  modalHowto: document.getElementById('modal-howto'),
  modalLeaderboard: document.getElementById('modal-leaderboard'),
  inputPlayerName: document.getElementById('input-player-name'),
  leaderboardList: document.getElementById('leaderboard-list'),
  btnLeaderboardClose: document.getElementById('btn-leaderboard-close'),
  finalScore: document.getElementById('final-score'),
  finalCoins: document.getElementById('final-coins'),
  finalDistance: document.getElementById('final-distance'),
  finalBest: document.getElementById('final-best'),
  gameOverRegion: document.getElementById('gameover-region')
};

const profile = new PlayerProfile();
const sound = new SoundEngine();

let game = null;
let shopOpen = false;
let worldOpen = false;
let howtoOpen = false;
let leaderboardOpen = false;
let lastRunSummary = null;
let activeShopTab = 'outfits'; // outfits | carpets | upgrades
let activeContinent = 'all';
let previewedSkinId = null;
let previewCountryId = null;
let bannerTimeout = null;
let toastTimeout = null;
let feedbackTimeout = null;
let worldFeedbackTimeout = null;
const feedbackTimers = new Map();
let gameState = 'ready';

function getShopBadgeState() {
  if (profile.canClaimDailyGift()) {
    return '🎁';
  }
  const coins = profile.getCoins();
  const canBuySkin =
    OUTFIT_SKINS.some((s) => !profile.owns('outfits', s.id) && coins >= s.price) ||
    CARPET_SKINS.some((s) => !profile.owns('carpets', s.id) && coins >= s.price);
  if (canBuySkin) {
    return '!';
  }
  const canBuyUpgrade = UPGRADE_CATALOG.some((item) => {
    const price = profile.getUpgradePrice(item.id);
    return price !== null && coins >= price;
  });
  return canBuyUpgrade ? '↑' : '';
}

function renderHomeRegionSelector(country, selectedIdx) {
  dom.homeRouteStrip.innerHTML = '';
  const regions = country.regions || [];
  regions.forEach((region, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `route-pill${idx === selectedIdx ? ' active' : ''}`;
    btn.textContent = region.shortName || region.name;
    btn.title = `${region.name} (${region.subtitle})`;
    btn.addEventListener('click', () => {
      sound.unlock();
      sound.playCoin();
      profile.setSelectedRegionIndex(idx);
      syncProfileUI();
    });
    dom.homeRouteStrip.appendChild(btn);
  });

  const activeRegion = regions[selectedIdx] || regions[0];
  if (activeRegion) {
    dom.homeRegionNote.textContent = `📍 Başlangıç: ${activeRegion.name} • ${activeRegion.subtitle}`;
  }
}

function updateMissionWalletUI() {
  const walletText = profile.getCoins().toLocaleString('tr-TR');
  const bestText = profile.getBestScore().toLocaleString('tr-TR');
  const mission = profile.getActiveMission();
  const shopBadgeText = getShopBadgeState();

  dom.homeWallet.textContent = walletText;
  dom.shopWallet.textContent = walletText;
  dom.worldWallet.textContent = walletText;
  dom.homeBestScore.textContent = bestText;
  dom.bestInline.textContent = `Rekor: ${bestText}`;
  dom.homeMission.textContent = `🎯 Görev: ${mission.title} • Ödül: +${mission.reward} 🪙`;
  dom.btnDailyGift.classList.toggle('hidden', !profile.canClaimDailyGift());
  dom.shopBadge.textContent = shopBadgeText;
  dom.shopBadge.classList.toggle('hidden', !shopBadgeText);
}

function syncProfileUI() {
  updateMissionWalletUI();

  const outfit = profile.getEquipped('outfits');
  const carpet = profile.getEquipped('carpets');
  const country = profile.getEquippedCountry();
  const flagCountry = profile.getEquippedFlagCountry();
  const selectedRegionIdx = profile.getSelectedRegionIndex();

  dom.homeEquippedOutfit.textContent = outfit.name;
  dom.homeEquippedCarpet.textContent = carpet.name;
  dom.homeEquippedFlag.textContent = flagCountry.name;
  dom.homeFlagIcon.innerHTML = createCountryFlagSvg(flagCountry, 22, 15);
  dom.homeCountryLabel.textContent = country.name;
  dom.homeHeroTitle.textContent = country.runTitle;
  dom.homeHeroEyebrow.textContent = flagCountry.id !== country.id
    ? `TEMA: ${country.name.toUpperCase()} • BAYRAK: ${flagCountry.name.toUpperCase()}`
    : `3D DÜNYA TURU • ${country.regions.length} BÖLGE`;
  renderHomeRegionSelector(country, selectedRegionIdx);

  const charMode = profile.getCharacterMode();
  dom.btnModelToggle.textContent = charMode === 'glb' ? '🤖 3D İskelet' : '🧑 Stilize';
  dom.btnModelToggle.classList.toggle('active-glb', charMode === 'glb');
  if (document.activeElement !== dom.inputPlayerName) {
    dom.inputPlayerName.value = profile.getPlayerName();
  }

  if (game) {
    game.setCharacterMode?.(charMode);
    game.applySkins(outfit, carpet);
    game.applyUpgrades(profile.getPowerUpDurations(), profile.getUpgradeValue('startCarpets'));
    if (!worldOpen || !previewCountryId) {
      game.applyWorldTheme(country, selectedRegionIdx, flagCountry.id);
    }
  }
}

function updateWorldBadge() {
  const country = getCountryById(previewCountryId || profile.getEquippedCountry().id);
  const rarity = RARITY_META[country.rarity] || RARITY_META.classic;
  dom.worldPreviewBadge.innerHTML = `${country.name} (${country.regions.length} Bölge) • <span style="color:${rarity.color}">${rarity.label}</span>`;
}

function updatePreviewBadge() {
  if (activeShopTab === 'upgrades') {
    dom.shopPreviewBadge.textContent = 'Güçlendirici Seviyeleri';
    return;
  }

  const list = activeShopTab === 'outfits' ? OUTFIT_SKINS : CARPET_SKINS;
  const active = list.find((s) => s.id === (previewedSkinId || profile.getEquipped(activeShopTab).id)) || list[0];
  const rarity = RARITY_META[active.rarity] || RARITY_META.classic;
  dom.shopPreviewBadge.innerHTML = `${active.name} • <span style="color:${rarity.color}">${rarity.label}</span>`;
}

function syncViewVisibility() {
  const inHome = gameState === 'ready' && !shopOpen && !worldOpen;
  const inShop = gameState === 'ready' && shopOpen && !worldOpen;
  const inWorld = gameState === 'ready' && worldOpen;
  const inGameHud = gameState === 'playing' || gameState === 'paused';

  if (!inHome) {
    howtoOpen = false;
  }
  if (gameState !== 'ready' && gameState !== 'gameover') {
    leaderboardOpen = false;
  }

  dom.screenHome.classList.toggle('hidden', !inHome);
  dom.screenShop.classList.toggle('hidden', !inShop);
  dom.screenWorld.classList.toggle('hidden', !inWorld);
  dom.hudLayer.classList.toggle('hidden', !inGameHud);
  dom.modalPause.classList.toggle('hidden', gameState !== 'paused');
  dom.modalGameOver.classList.toggle('hidden', gameState !== 'gameover' || leaderboardOpen);
  dom.modalHowto.classList.toggle('hidden', !(inHome && howtoOpen && !leaderboardOpen));
  dom.modalLeaderboard.classList.toggle('hidden', !leaderboardOpen);

  if (game) {
    if (inWorld) {
      game.setPreviewMode('world');
      updateWorldBadge();
    } else if (inShop) {
      const modeMap = { outfits: 'shop_outfits', carpets: 'shop_carpets', upgrades: 'shop_upgrades' };
      game.setPreviewMode(modeMap[activeShopTab] || 'shop_outfits');
      updatePreviewBadge();
    } else if (inHome) {
      game.setPreviewMode('home');
    }
  }
}

function showTransientFeedback(el, text, isError = false) {
  el.textContent = text;
  el.classList.toggle('error', isError);
  clearTimeout(feedbackTimers.get(el));
  feedbackTimers.set(el, setTimeout(() => {
    el.textContent = '';
    el.classList.remove('error');
  }, 2400));
}

function showWorldFeedback(text, isError = false) {
  showTransientFeedback(dom.worldFeedback, text, isError);
}

function renderWorldTabs() {
  dom.worldContinentTabs.innerHTML = '';
  for (const cont of CONTINENT_FILTERS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `world-tab${activeContinent === cont.id ? ' active' : ''}`;
    btn.textContent = cont.label;
    btn.addEventListener('click', () => {
      activeContinent = cont.id;
      renderWorldTabs();
      renderWorldGrid();
    });
    dom.worldContinentTabs.appendChild(btn);
  }
}

function renderWorldGrid() {
  dom.worldGrid.innerHTML = '';
  const wallet = profile.getCoins();
  const list = activeContinent === 'all'
    ? COUNTRIES
    : COUNTRIES.filter((c) => c.continent === activeContinent);

  for (const country of list) {
    const owned = profile.ownsCountry(country.id);
    const equippedTheme = profile.isEquippedCountry(country.id);
    const equippedFlag = profile.isEquippedFlag(country.id);
    const isPreviewing = previewCountryId === country.id && !equippedTheme;
    const canAfford = wallet >= country.price;
    const rarity = RARITY_META[country.rarity] || RARITY_META.classic;
    const regionSummary = country.regions.map((r) => r.shortName).join(' • ');

    let btnClass = 'buy';
    let btnLabel = `Al • ${country.price}`;
    if (equippedTheme) {
      btnClass = 'equipped';
      btnLabel = '✓ Aktif Tema';
    } else if (owned) {
      btnClass = 'equip';
      btnLabel = 'Tema Seç';
    } else if (!canAfford) {
      btnClass = 'locked';
    }

    const card = document.createElement('div');
    card.className = `skin-card${equippedTheme ? ' equipped' : ''}${isPreviewing ? ' previewing' : ''}`;
    card.innerHTML = `
      <div>
        <div class="country-swatch">
          ${createCountryFlagSvg(country, 60, 38)}
          <span class="rarity-badge" style="color:${rarity.color}">${rarity.label}</span>
        </div>
        <div class="skin-name" style="margin-top:7px">${country.name}</div>
        <div class="country-regions-mini">${country.regions.length} Bölge: ${regionSummary}</div>
      </div>
      <div class="country-card-actions">
        <button class="skin-action-btn ${btnClass}" type="button">${btnLabel}</button>
        ${owned ? `<button class="flag-only-btn${equippedFlag ? ' active' : ''}" type="button" title="Sadece bu ülke bayrağını tak">${equippedFlag ? '🚩 Bayrak' : 'Bayrak'}</button>` : ''}
      </div>
    `;

    card.addEventListener('click', (e) => {
      if (e.target.closest('button')) {
        return;
      }
      previewCountryId = country.id;
      game.applyWorldTheme(country, 0, country.id);
      updateWorldBadge();
      showWorldFeedback(`${country.name} teması ve bayrağı 3D olarak önizleniyor.`);
      renderWorldGrid();
    });

    card.querySelector('.skin-action-btn').addEventListener('click', () => {
      sound.unlock();
      const result = profile.buyOrEquipCountry(country.id);
      if (result.action === 'purchased') {
        previewCountryId = null;
        sound.playPurchase();
        showWorldFeedback(`${country.name} açıldı! Ana tema ve bayrak seçildi.`);
      } else if (result.action === 'equipped') {
        previewCountryId = null;
        sound.playCoin();
        showWorldFeedback(`${country.name} ana teması seçildi.`);
      } else if (result.action === 'insufficient') {
        previewCountryId = country.id;
        game.applyWorldTheme(country, 0, country.id);
        updateWorldBadge();
        sound.playError();
        showWorldFeedback(`Önizleniyor — ${country.price - profile.getCoins()} Altın daha gerekli.`, true);
      }

      if (result.ok) {
        syncProfileUI();
      }
      updateWorldBadge();
      renderWorldGrid();
    });

    const flagBtn = card.querySelector('.flag-only-btn');
    if (flagBtn) {
      flagBtn.addEventListener('click', () => {
        sound.unlock();
        profile.equipFlag(country.id);
        previewCountryId = null;
        sound.playCoin();
        showWorldFeedback(`${country.name} bayrağı sırt çantasına ve direklere takıldı!`);
        syncProfileUI();
        renderWorldGrid();
      });
    }

    dom.worldGrid.appendChild(card);
  }
}

function showBonusToast(text) {
  dom.bonusToast.textContent = text;
  dom.bonusToast.classList.add('visible');
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => dom.bonusToast.classList.remove('visible'), 1600);
}

function showShopFeedback(text, isError = false) {
  showTransientFeedback(dom.shopFeedback, text, isError);
}

function createSkinSwatchSvg(skin, isCarpet) {
  if (isCarpet) {
    return `
      <svg width="36" height="24" viewBox="0 0 36 24" aria-hidden="true">
        <rect x="3" y="2" width="30" height="20" rx="2" fill="${skin.swatch[0]}" stroke="${skin.swatch[1]}" stroke-width="2.5"/>
        <polygon points="18,5 25,12 18,19 11,12" fill="${skin.swatch[1]}"/>
      </svg>
    `;
  }
  return `
    <svg width="30" height="26" viewBox="0 0 30 26" aria-hidden="true">
      <path d="M9 5 L15 2 L21 5 L27 10 L23 14 L21 12 L21 24 L9 24 L9 12 L7 14 L3 10 Z" fill="${skin.swatch[0]}" stroke="#ffffff" stroke-width="1.3"/>
      <circle cx="15" cy="4.5" r="3" fill="${skin.swatch[1]}"/>
    </svg>
  `;
}

function renderUpgradeCards() {
  const wallet = profile.getCoins();
  const countryMeta = getCountryPowerMeta(profile.getEquippedCountry().id);
  for (const item of UPGRADE_CATALOG) {
    const cultural = countryMeta[item.id];
    const displayName = cultural ? cultural.label : item.name;
    const displayIcon = cultural?.icon || item.icon;
    const level = profile.getUpgradeLevel(item.id);
    const isMax = level >= item.maxLevel;
    const price = profile.getUpgradePrice(item.id);
    const currentVal = profile.getUpgradeValue(item.id);
    const nextVal = currentVal + item.stepBonus;
    const canAfford = price !== null && wallet >= price;

    const pips = Array.from({ length: item.maxLevel }, (_, idx) =>
      `<span class="upgrade-pip${idx < level ? ' filled' : ''}"></span>`
    ).join('');

    const statLabel = isMax
      ? `${Number(currentVal.toFixed(1))} ${item.unit} (MAKS)`
      : `${Number(currentVal.toFixed(1))} → ${Number(nextVal.toFixed(1))} ${item.unit}`;

    const btnClass = isMax ? 'equipped' : (canAfford ? 'buy' : 'locked');
    const btnLabel = isMax ? '✓ MAKSİMUM' : `Yükselt • ${price}`;

    const card = document.createElement('div');
    card.className = `skin-card${isMax ? ' equipped' : ''}`;
    card.innerHTML = `
      <div>
        <div class="upgrade-head">
          <span class="upgrade-icon">${displayIcon}</span>
          <span class="upgrade-lvl">Lv. ${level}/${item.maxLevel}</span>
        </div>
        <div class="skin-name" style="margin-top:6px">${displayName}</div>
        <div class="skin-tagline">${item.desc}</div>
        <div class="upgrade-pips">${pips}</div>
        <div class="upgrade-stat">${statLabel}</div>
      </div>
      <button class="skin-action-btn ${btnClass}" type="button">${btnLabel}</button>
    `;

    card.querySelector('.skin-action-btn').addEventListener('click', () => {
      sound.unlock();
      const result = profile.buyUpgrade(item.id);
      if (result.action === 'upgraded') {
        sound.playPurchase();
        showShopFeedback(`${displayName} Seviye ${result.level} oldu!`);
      } else if (result.action === 'maxed') {
        showShopFeedback(`${displayName} maksimum seviyede.`);
      } else if (result.action === 'insufficient') {
        sound.playError();
        showShopFeedback(`Yetersiz Altın! ${result.price - profile.getCoins()} Altın daha gerekli.`, true);
      }

      syncProfileUI();
      renderShopGrid();
    });

    dom.shopGrid.appendChild(card);
  }
}

function renderSkinCards() {
  const items = activeShopTab === 'outfits' ? OUTFIT_SKINS : CARPET_SKINS;
  const wallet = profile.getCoins();

  for (const skin of items) {
    const owned = profile.owns(activeShopTab, skin.id);
    const equipped = profile.isEquipped(activeShopTab, skin.id);
    const isPreviewing = previewedSkinId === skin.id && !equipped;
    const canAfford = wallet >= skin.price;
    const rarity = RARITY_META[skin.rarity] || RARITY_META.classic;

    const card = document.createElement('div');
    card.className = `skin-card${equipped ? ' equipped' : ''}${isPreviewing ? ' previewing' : ''}`;

    const swatchBg = `linear-gradient(135deg, ${skin.swatch[0]} 0%, ${skin.swatch[1]} 100%)`;
    const iconSvg = createSkinSwatchSvg(skin, activeShopTab === 'carpets');

    let btnClass = 'buy';
    let btnLabel = `Satın Al • ${skin.price}`;
    if (equipped) {
      btnClass = 'equipped';
      btnLabel = '✓ Seçili';
    } else if (owned) {
      btnClass = 'equip';
      btnLabel = 'Kullan';
    } else if (!canAfford) {
      btnClass = 'locked';
    }

    card.innerHTML = `
      <div>
        <div class="skin-swatch" style="background:${swatchBg}">
          ${iconSvg}
          <span class="rarity-badge" style="color:${rarity.color}">${rarity.label}</span>
        </div>
        <div class="skin-name" style="margin-top:8px">${skin.name}</div>
        <div class="skin-tagline">${isPreviewing ? '👁️ 3D Önizleniyor' : skin.tagline}</div>
      </div>
      <button class="skin-action-btn ${btnClass}" type="button">${btnLabel}</button>
    `;

    card.addEventListener('click', (e) => {
      if (e.target.closest('.skin-action-btn')) {
        return;
      }
      previewedSkinId = skin.id;
      const outfit = activeShopTab === 'outfits' ? skin : profile.getEquipped('outfits');
      const carpet = activeShopTab === 'carpets' ? skin : profile.getEquipped('carpets');
      game.applySkins(outfit, carpet);
      updatePreviewBadge();
      showShopFeedback(`${skin.name} 3D olarak önizleniyor.`);
      renderShopGrid();
    });

    card.querySelector('.skin-action-btn').addEventListener('click', () => {
      sound.unlock();
      const result = profile.buyOrEquip(activeShopTab, skin.id);
      if (result.action === 'purchased') {
        previewedSkinId = null;
        sound.playPurchase();
        showShopFeedback(`${skin.name} satın alındı ve kuşanıldı!`);
      } else if (result.action === 'equipped') {
        previewedSkinId = null;
        sound.playCoin();
        showShopFeedback(`${skin.name} seçildi.`);
      } else if (result.action === 'insufficient') {
        previewedSkinId = skin.id;
        const outfit = activeShopTab === 'outfits' ? skin : profile.getEquipped('outfits');
        const carpet = activeShopTab === 'carpets' ? skin : profile.getEquipped('carpets');
        game.applySkins(outfit, carpet);
        updatePreviewBadge();
        sound.playError();
        showShopFeedback(`Önizleniyor — Satın almak için ${skin.price - profile.getCoins()} Altın daha gerekli.`, true);
      }

      if (result.ok) {
        syncProfileUI();
      }
      renderShopGrid();
    });

    dom.shopGrid.appendChild(card);
  }
}

function renderShopGrid() {
  const tabs = [
    [dom.tabOutfits, 'outfits'],
    [dom.tabCarpets, 'carpets'],
    [dom.tabUpgrades, 'upgrades']
  ];
  for (const [el, key] of tabs) {
    const active = activeShopTab === key;
    el.classList.toggle('active', active);
    el.setAttribute('aria-selected', String(active));
  }

  dom.shopGrid.innerHTML = '';
  if (activeShopTab === 'upgrades') {
    renderUpgradeCards();
  } else {
    renderSkinCards();
  }
}

function setShopTab(tab) {
  activeShopTab = tab;
  previewedSkinId = null;
  syncProfileUI();
  renderShopGrid();
  syncViewVisibility();
}

function spawnFloatingText(text, color = '#fde047') {
  if (!dom.floatingFxLayer) return;
  while (dom.floatingFxLayer.childElementCount > 6) {
    dom.floatingFxLayer.firstElementChild?.remove();
  }
  const el = document.createElement('span');
  el.className = 'floating-fx';
  el.textContent = text;
  el.style.color = color;
  el.style.left = `calc(50% + ${Math.round((Math.random() - 0.5) * 90)}px)`;
  dom.floatingFxLayer.appendChild(el);
  setTimeout(() => el.remove(), 860);
}

function renderLeaderboardEntries(entries) {
  dom.leaderboardList.innerHTML = '';
  const safeList = Array.isArray(entries) ? entries : (entries ? [entries] : []);
  if (safeList.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'lb-empty';
    empty.textContent = 'Henüz kayıtlı skor yok — ilk rekoru sen kır!';
    dom.leaderboardList.appendChild(empty);
    return;
  }

  safeList.forEach((item, idx) => {
    const row = document.createElement('div');
    row.className = `lb-row${idx < 3 ? ' top' : ''}`;

    const left = document.createElement('div');
    left.className = 'lb-left';

    const rank = document.createElement('span');
    rank.className = 'lb-rank';
    rank.textContent = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`;

    const flagWrap = document.createElement('span');
    const c = getCountryById(item.countryId || 'tr');
    flagWrap.innerHTML = createCountryFlagSvg(c, 20, 14);

    const meta = document.createElement('div');
    const nameEl = document.createElement('div');
    nameEl.className = 'lb-name';
    nameEl.textContent = item.name || 'Gezgin';

    const subEl = document.createElement('div');
    subEl.className = 'lb-sub';
    subEl.textContent = `${item.countryName || c.name} • ${(Number(item.distance) || 0).toLocaleString('tr-TR')} m`;

    meta.append(nameEl, subEl);
    left.append(rank, flagWrap, meta);

    const scoreEl = document.createElement('div');
    scoreEl.className = 'lb-score';
    scoreEl.textContent = (Number(item.score) || 0).toLocaleString('tr-TR');

    row.append(left, scoreEl);
    dom.leaderboardList.appendChild(row);
  });
}

const LOCAL_LEADERBOARD_KEY = 'turkiye_kosusu_leaderboard_v1';

function sortLeaderboardEntries(entries, limit) {
  return [...entries]
    .filter((entry) => entry && typeof entry === 'object')
    .sort((a, b) => ((Number(b.score) || 0) - (Number(a.score) || 0)) || ((Number(b.distance) || 0) - (Number(a.distance) || 0)))
    .slice(0, limit);
}

function readLocalLeaderboard() {
  try {
    const raw = localStorage.getItem(LOCAL_LEADERBOARD_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLocalLeaderboardEntry(entry) {
  try {
    const merged = sortLeaderboardEntries([...readLocalLeaderboard(), entry], 20);
    localStorage.setItem(LOCAL_LEADERBOARD_KEY, JSON.stringify(merged));
  } catch {
    // Depolama kısıtlı ortamlarda sessizce geç
  }
}

async function fetchStaticLeaderboard() {
  let staticEntries = [];
  try {
    const res = await fetch('./leaderboard.json', { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data?.entries)) staticEntries = data.entries;
    }
  } catch {
    // Statik JSON yoksa yalnızca yerel kayıtları kullan
  }

  return sortLeaderboardEntries([...staticEntries, ...readLocalLeaderboard()], 15);
}

async function fetchLeaderboard() {
  dom.leaderboardList.innerHTML = '<div class="lb-empty">Yükleniyor...</div>';
  try {
    const res = await fetch('/api/leaderboard', { cache: 'no-store' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    renderLeaderboardEntries(data?.entries);
  } catch {
    const fallbackEntries = await fetchStaticLeaderboard();
    renderLeaderboardEntries(fallbackEntries);
  }
}

async function submitLeaderboardScore(summary) {
  if (!summary || !summary.score || summary.score <= 0) return;
  const country = profile.getEquippedCountry();
  const payload = {
    name: profile.getPlayerName(),
    score: summary.score,
    distance: summary.distance,
    countryId: country.id,
    countryName: country.name
  };

  try {
    const res = await fetch('/api/leaderboard', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error('HTTP ' + res.status);
  } catch {
    saveLocalLeaderboardEntry({
      ...payload,
      date: new Date().toLocaleDateString('tr-TR')
    });
  }
}

function openLeaderboard() {
  sound.unlock();
  howtoOpen = false;
  shopOpen = false;
  worldOpen = false;
  leaderboardOpen = true;
  dom.inputPlayerName.value = profile.getPlayerName();
  syncViewVisibility();
  fetchLeaderboard();
}

async function shareLastScore() {
  sound.unlock();
  const c = profile.getEquippedCountry();
  const name = profile.getPlayerName();
  const sc = lastRunSummary?.score ?? profile.getBestScore();
  const dist = lastRunSummary?.distance ?? 0;
  const shareText = `🏃 ${name}, ${c.runTitle} oyununda ${sc.toLocaleString('tr-TR')} puan (${dist.toLocaleString('tr-TR')} m) yaptı! Sen geçebilir misin? 👉 ${window.location.href}`;

  if (navigator.share) {
    try {
      await navigator.share({ title: c.runTitle, text: shareText, url: window.location.href });
      showTransientFeedback(dom.shareFeedback, '📤 Skor paylaşıldı!');
      return;
    } catch {
      // Kullanıcı iptal ettiyse pano kopyalamaya düş
    }
  }

  try {
    await navigator.clipboard.writeText(shareText);
    showTransientFeedback(dom.shareFeedback, '📋 Skor ve link panoya kopyalandı!');
  } catch {
    const ta = document.createElement('textarea');
    ta.value = shareText;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
    showTransientFeedback(dom.shareFeedback, '📋 Skor ve link kopyalandı!');
  }
}

game = new RunnerGame(dom.canvas, dom.stage, sound, {
  onRunStarted: () => {
    profile.resetMissionBaseline();
    dom.hudCombo.classList.add('hidden');
    if (dom.speedLines) dom.speedLines.style.opacity = '0';
  },

  onProgressUpdated: ({ score, distance, speedKmh, multiplier, regionProgress, regionName, runStats }) => {
    dom.score.textContent = score.toLocaleString('tr-TR');
    dom.distance.textContent = `${distance.toLocaleString('tr-TR')} m • ${speedKmh || 54} km/sa`;
    dom.mult.textContent = `${multiplier}X`;
    dom.regionName.textContent = regionName;
    dom.regionProgress.style.width = `${Math.min(100, regionProgress * 100).toFixed(1)}%`;

    if (dom.speedLines) {
      const speedPct = Math.max(0, Math.min(1, ((speedKmh || 54) - 68) / 75));
      dom.speedLines.style.opacity = speedPct.toFixed(2);
    }

    if (runStats && gameState === 'playing') {
      const completed = profile.tryCompleteMission(runStats);
      if (completed) {
        sound.playMissionComplete();
        const nextMission = profile.getActiveMission();
        showBonusToast(`🎯 GÖREV +${completed.reward} 🪙 • Yeni: ${nextMission.title}`);
        updateMissionWalletUI();
      }
    }
  },

  onComboChanged: (combo) => {
    if (!dom.hudCombo) return;
    if (combo >= 2) {
      dom.hudCombo.textContent = `${combo}x KOMBO`;
      dom.hudCombo.classList.remove('hidden');
    } else {
      dom.hudCombo.classList.add('hidden');
    }
  },

  onFloatingText: (text, color) => {
    spawnFloatingText(text, color);
  },

  onBonusToast: (text) => {
    showBonusToast(text);
  },

  onCoinsChanged: (coins) => {
    dom.coins.textContent = coins.toLocaleString('tr-TR');
  },

  onHoverboardCountChanged: (count) => {
    dom.carpetCount.textContent = `x${count} (Space)`;
    dom.btnCarpet.disabled = count <= 0;
  },

  onPowerUpsUpdated: (activeMap, durationsMap, powerMetaMap) => {
    dom.powerUpList.innerHTML = '';
    const activeMetaMap = powerMetaMap || getCountryPowerMeta(profile.getEquippedCountry().id);
    for (const [kind, remaining] of Object.entries(activeMap)) {
      const meta = activeMetaMap[kind] || POWERUP_META[kind];
      if (!meta || remaining <= 0) {
        continue;
      }

      const maxDur = (durationsMap && durationsMap[kind]) || meta.duration;
      const pct = Math.max(0, Math.min(100, (remaining / maxDur) * 100));
      const pill = document.createElement('div');
      pill.className = 'powerup-pill';
      pill.innerHTML = `
        <div class="powerup-pill-head">
          <span>${meta.icon ? `${meta.icon} ` : ''}${meta.label}</span>
          <span>${remaining.toFixed(1)}s</span>
        </div>
        <div class="powerup-pill-bar">
          <div class="powerup-pill-fill" style="width:${pct}%;background:${meta.color}"></div>
        </div>
      `;
      dom.powerUpList.appendChild(pill);
    }
  },

  onRegionChanged: (region) => {
    dom.bannerTitle.textContent = region.name;
    dom.bannerSub.textContent = region.subtitle;
    dom.banner.classList.add('visible');
    clearTimeout(bannerTimeout);
    bannerTimeout = setTimeout(() => dom.banner.classList.remove('visible'), 2800);
  },

  onStateChanged: (state, summary) => {
    gameState = state;
    if (state !== 'ready') {
      shopOpen = false;
      worldOpen = false;
      howtoOpen = false;
      previewCountryId = null;
    }

    if (state === 'gameover' && summary) {
      lastRunSummary = summary;
      profile.addCoins(summary.coins);
      profile.updateBestScore(summary.score);
      syncProfileUI();
      submitLeaderboardScore(summary);

      dom.finalScore.textContent = summary.score.toLocaleString('tr-TR');
      dom.finalCoins.textContent = `+${summary.coins.toLocaleString('tr-TR')}`;
      dom.finalDistance.textContent = `${summary.distance.toLocaleString('tr-TR')} m`;
      dom.finalBest.textContent = profile.getBestScore().toLocaleString('tr-TR');
      dom.gameOverRegion.textContent = `Son Bölge: ${summary.regionName}`;
      if (dom.shareFeedback) dom.shareFeedback.textContent = '';
    }

    syncViewVisibility();
  }
});

// Anasayfa, Mağaza & Ülke Menüsü 360° önizleme sürüklemesi
let dragActive = false;
let lastDragX = 0;

function startPreviewDrag(e) {
  dragActive = true;
  lastDragX = e.clientX;
}

dom.shopPreviewStage.addEventListener('pointerdown', startPreviewDrag);
dom.worldPreviewStage.addEventListener('pointerdown', startPreviewDrag);
dom.homeShowcaseStage.addEventListener('pointerdown', startPreviewDrag);
window.addEventListener('pointermove', (e) => {
  if (!dragActive || gameState !== 'ready' || howtoOpen) {
    return;
  }
  const dx = e.clientX - lastDragX;
  lastDragX = e.clientX;
  game.rotatePreview(dx * 0.015);
});
window.addEventListener('pointerup', () => {
  dragActive = false;
});
window.addEventListener('pointercancel', () => {
  dragActive = false;
});

function toggleMute() {
  sound.unlock();
  const nextMuted = !sound.isMuted();
  sound.setMuted(nextMuted);
  if (!nextMuted && gameState === 'playing') {
    sound.startMusic();
  }
  const icon = nextMuted ? '🔇' : '🔊';
  dom.btnMute.textContent = icon;
  dom.btnHomeMute.textContent = icon;
}

function openWorldMenu() {
  sound.unlock();
  howtoOpen = false;
  shopOpen = false;
  worldOpen = true;
  previewCountryId = null;
  renderWorldTabs();
  renderWorldGrid();
  syncViewVisibility();
}

dom.btnStart.addEventListener('click', () => {
  shopOpen = false;
  worldOpen = false;
  howtoOpen = false;
  previewedSkinId = null;
  previewCountryId = null;
  syncProfileUI();
  game.startRun();
});

dom.btnOpenHowto.addEventListener('click', () => {
  sound.unlock();
  howtoOpen = true;
  syncViewVisibility();
});

dom.btnHowtoClose.addEventListener('click', () => {
  howtoOpen = false;
  syncViewVisibility();
});

dom.btnOpenWorld.addEventListener('click', openWorldMenu);
dom.btnHomeCountry.addEventListener('click', openWorldMenu);

dom.btnWorldBack.addEventListener('click', () => {
  worldOpen = false;
  previewCountryId = null;
  syncProfileUI();
  syncViewVisibility();
});

dom.btnOpenShop.addEventListener('click', () => {
  sound.unlock();
  howtoOpen = false;
  worldOpen = false;
  shopOpen = true;
  previewedSkinId = null;
  renderShopGrid();
  syncViewVisibility();
});

dom.btnShopBack.addEventListener('click', () => {
  shopOpen = false;
  previewedSkinId = null;
  syncProfileUI();
  syncViewVisibility();
});

dom.btnDailyGift.addEventListener('click', () => {
  sound.unlock();
  const res = profile.claimDailyGift(100);
  if (res.ok) {
    sound.playMissionComplete();
    showShopFeedback('🎁 Günlük hediye +100 Altın Lira eklendi!');
    syncProfileUI();
    renderShopGrid();
  }
});

dom.tabOutfits.addEventListener('click', () => setShopTab('outfits'));
dom.tabCarpets.addEventListener('click', () => setShopTab('carpets'));
dom.tabUpgrades.addEventListener('click', () => setShopTab('upgrades'));

dom.btnResume.addEventListener('click', () => game.togglePause());
dom.btnRestart.addEventListener('click', () => game.restartRun());
dom.btnPause.addEventListener('click', () => game.togglePause());
dom.btnCarpet.addEventListener('click', () => game.tryActivateCarpet());
dom.btnPauseHome.addEventListener('click', () => {
  shopOpen = false;
  worldOpen = false;
  previewCountryId = null;
  syncProfileUI();
  game.returnToHome();
});
dom.btnGameOverHome.addEventListener('click', () => {
  shopOpen = false;
  worldOpen = false;
  previewCountryId = null;
  syncProfileUI();
  game.returnToHome();
});
dom.btnMute.addEventListener('click', toggleMute);
dom.btnHomeMute.addEventListener('click', toggleMute);

dom.btnModelToggle.addEventListener('pointerdown', (e) => e.stopPropagation());
dom.btnModelToggle.addEventListener('click', () => {
  sound.unlock();
  const nextMode = profile.getCharacterMode() === 'glb' ? 'stylized' : 'glb';
  profile.setCharacterMode(nextMode);
  sound.playCoin();
  syncProfileUI();
});

dom.btnOpenLeaderboard.addEventListener('click', openLeaderboard);
dom.btnGameOverLeaderboard.addEventListener('click', openLeaderboard);
dom.btnLeaderboardClose.addEventListener('click', () => {
  leaderboardOpen = false;
  syncViewVisibility();
});

dom.btnShareScore.addEventListener('click', shareLastScore);

dom.inputPlayerName.addEventListener('input', (e) => {
  profile.setPlayerName(e.target.value);
});
dom.inputPlayerName.addEventListener('keydown', (e) => {
  e.stopPropagation();
});

syncProfileUI();
syncViewVisibility();
