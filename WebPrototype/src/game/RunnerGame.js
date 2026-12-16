import * as THREE from '../../vendor/three.module.min.js';
import { getCountryById, getCountryPowerMeta } from '../config/countries.js';
import {
  CHUNK_LENGTH,
  LANE_WIDTH,
  POWERUP_META,
  REGION_DURATION_METERS
} from '../config/regions.js';
import { AssetFactory } from './AssetFactory.js';
import { ChunkPool } from './ChunkPool.js';
import { InputController } from './InputController.js';

/**
 * Türkiye Koşusu 3D Endless Runner ana motoru:
 * 3 şeritli fizik, procedural karakter animasyonu, 7 bölge geçişleri, hava efektleri ve çarpışma yönetimi.
 */
export class RunnerGame {
  constructor(canvas, container, soundEngine, uiCallbacks) {
    this.canvas = canvas;
    this.container = container;
    this.sound = soundEngine;
    this.ui = uiCallbacks;

    this.state = 'ready'; // ready | playing | paused | gameover
    this.previewMode = 'home'; // home | shop_outfits | shop_carpets | shop_upgrades | world | game
    this.activeCountry = getCountryById('tr');
    this.regions = this.activeCountry.regions;
    this.startRegionIndex = 0;
    this.baseSpeed = 15.0;
    this.maxSpeed = 44.0;
    this.startingHoverboards = 3;
    this.powerUpDurations = {};
    this.characterMode = 'glb';
    this.lastOutfitSkin = null;
    this.lastCarpetSkin = null;
    this.shopRotationVel = 0;
    this.homeInspectTimer = 0;
    this.cameraZOffset = 10.1;
    this._tmpColor = new THREE.Color();
    this._tmpColor2 = new THREE.Color();

    this.setupThree();
    this.factory = new AssetFactory();
    this.scene.environment = this.factory.textures.createEnvironmentReflectionMap(this.renderer);
    this.setupSkyDome();
    this.pool = new ChunkPool(this.scene, this.factory, this.regions);
    this.runner = this.factory.createRunnerRig();
    this.scene.add(this.runner.root);

    this.guard = this.factory.createGuardRig();
    this.scene.add(this.guard.root);

    this.factory.loadGltfCharacterModels(this.runner, this.guard, this.characterMode === 'glb', () => {
      if (this.lastOutfitSkin || this.lastCarpetSkin) {
        this.factory.applyRunnerSkins(this.runner, this.lastOutfitSkin, this.lastCarpetSkin);
      }
    });

    this.setupWeatherParticles();
    this.setupBurstParticles();
    this.setupClouds();

    this.input = new InputController(container, {
      onLane: (dir) => this.handleLaneInput(dir),
      onJump: () => this.handleJumpInput(),
      onSlide: () => this.handleSlideInput(),
      onCarpet: () => this.tryActivateCarpet(),
      onPause: () => this.togglePause()
    });

    this.resetRunState();
    this.bindResizeObserver();
    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame((t) => this.loop(t));
  }

  setupThree() {
    this.scene = new THREE.Scene();
    const initial = this.regions[0];
    this.scene.background = new THREE.Color(initial.skyColor);
    this.scene.fog = new THREE.FogExp2(initial.fogColor, initial.fogDensity);

    const w = this.container.clientWidth || 420;
    const h = this.container.clientHeight || 740;
    this.camera = new THREE.PerspectiveCamera(58, w / h, 0.1, 210);
    this.camera.position.set(0, 4.9, 8.6);

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      stencil: false,
      powerPreference: 'high-performance'
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h, false);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.hemiLight = new THREE.HemisphereLight(0xfffaf0, 0x3b4856, 0.80);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(initial.sunColor, 1.48);
    this.sunLight.position.set(14, 24, 12);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 65;
    this.sunLight.shadow.camera.left = -14;
    this.sunLight.shadow.camera.right = 14;
    this.sunLight.shadow.camera.top = 18;
    this.sunLight.shadow.camera.bottom = -14;
    this.sunLight.shadow.bias = -0.0005;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.rimLight = new THREE.DirectionalLight(0xbae6fd, 0.45);
    this.rimLight.position.set(-10, 12, -26);
    this.scene.add(this.rimLight);
    this.scene.add(this.rimLight.target);

    // Ön yüz ve anatomik hatlar için yumuşak stüdyo dolgu ışığı
    this.fillLight = new THREE.DirectionalLight(0xfff1e6, 0.44);
    this.fillLight.position.set(-6, 5, 10);
    this.scene.add(this.fillLight);
    this.scene.add(this.fillLight.target);
  }

  setupSkyDome() {
    const initial = this.regions[0];
    this.skyUniforms = {
      uTopColor: { value: new THREE.Color(initial.skyTopColor) },
      uHorizonColor: { value: new THREE.Color(initial.skyHorizonColor) },
      uSunColor: { value: new THREE.Color(initial.sunColor) },
      uSunDir: { value: new THREE.Vector3(0.35, 0.38, -0.85).normalize() },
      uMoonDir: { value: new THREE.Vector3(-0.34, 0.42, -0.84).normalize() },
      uNightFactor: { value: 0.0 }
    };

    const skyGeo = new THREE.SphereGeometry(190, 24, 16);
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: this.skyUniforms,
      vertexShader: `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uTopColor;
        uniform vec3 uHorizonColor;
        uniform vec3 uSunColor;
        uniform vec3 uSunDir;
        uniform vec3 uMoonDir;
        uniform float uNightFactor;
        varying vec3 vDir;
        void main() {
          vec3 dir = normalize(vDir);
          float h = clamp(dir.y, 0.0, 1.0);
          vec3 sky = mix(uHorizonColor, uTopColor, pow(h, 0.52));

          float sunDot = max(dot(dir, uSunDir), 0.0);
          float sunGlow = (pow(sunDot, 14.0) * 0.45 + pow(sunDot, 220.0) * 1.1) * (1.0 - uNightFactor * 0.85);
          sky += uSunColor * sunGlow;

          if (uNightFactor > 0.02) {
            // Gece yıldızları ve dolunay parıltısı
            float starCell = fract(sin(dot(floor(dir * 135.0), vec3(12.9898, 78.233, 37.719))) * 43758.5453);
            float starMask = step(0.9945, starCell) * smoothstep(0.10, 0.48, h) * uNightFactor;
            sky += vec3(0.92, 0.96, 1.0) * starMask * 1.15;

            float moonDot = max(dot(dir, uMoonDir), 0.0);
            float moonGlow = pow(moonDot, 18.0) * 0.25 + smoothstep(0.9965, 0.9982, moonDot) * 1.25;
            sky += vec3(0.84, 0.91, 1.0) * moonGlow * uNightFactor;
          }

          gl_FragColor = vec4(sky, 1.0);
        }
      `
    });
    this.skyDome = new THREE.Mesh(skyGeo, skyMat);
    this.scene.add(this.skyDome);
  }

  setupWeatherParticles() {
    const count = 220;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 24;
      positions[i * 3 + 1] = Math.random() * 14;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 32;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.weatherMat = new THREE.PointsMaterial({
      color: 0xffffff,
      map: this.factory.textures.createSoftParticleTexture(),
      size: 0.24,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      alphaTest: 0.01
    });
    this.weatherPoints = new THREE.Points(geo, this.weatherMat);
    this.scene.add(this.weatherPoints);
  }

  setupBurstParticles() {
    const count = 72;
    this.burstCount = count;
    this.burstCursor = 0;
    this.burstVel = new Float32Array(count * 3);
    this.burstLife = new Float32Array(count);

    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3 + 1] = -999;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.PointsMaterial({
      size: 0.44,
      map: this.factory.textures.createSoftParticleTexture(),
      vertexColors: true,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    this.burstPoints = new THREE.Points(geo, mat);
    this.burstPoints.frustumCulled = false;
    this.scene.add(this.burstPoints);
  }

  setupClouds() {
    this.clouds = [];
    for (let i = 0; i < 8; i++) {
      const c = this.factory.createCloudCluster();
      c.position.set(
        (Math.random() - 0.5) * 90,
        24 + Math.random() * 12,
        -i * 24 - 15
      );
      c.scale.setScalar(1.1 + Math.random() * 1.1);
      this.scene.add(c);
      this.clouds.push({ mesh: c, driftSpeed: 0.8 + Math.random() * 1.2 });
    }
  }

  spawnBurst(x, y, z, colorHex, count = 8, spread = 3.2) {
    if (!this.burstPoints) {
      return;
    }
    const pos = this.burstPoints.geometry.getAttribute('position');
    const col = this.burstPoints.geometry.getAttribute('color');
    const c = new THREE.Color(colorHex);

    for (let i = 0; i < count; i++) {
      const idx = this.burstCursor;
      this.burstCursor = (this.burstCursor + 1) % this.burstCount;

      pos.setXYZ(idx, x + (Math.random() - 0.5) * 0.4, y + (Math.random() - 0.5) * 0.4, z + (Math.random() - 0.5) * 0.4);
      col.setXYZ(idx, c.r, c.g, c.b);
      this.burstVel[idx * 3] = (Math.random() - 0.5) * spread;
      this.burstVel[idx * 3 + 1] = 1.2 + Math.random() * spread;
      this.burstVel[idx * 3 + 2] = (Math.random() - 0.5) * spread;
      this.burstLife[idx] = 0.45 + Math.random() * 0.25;
    }

    pos.needsUpdate = true;
    col.needsUpdate = true;
  }

  updateBurstParticles(dt) {
    if (!this.burstPoints) {
      return;
    }
    const pos = this.burstPoints.geometry.getAttribute('position');
    let dirty = false;

    for (let i = 0; i < this.burstCount; i++) {
      if (this.burstLife[i] <= 0) {
        continue;
      }
      dirty = true;
      this.burstLife[i] -= dt;
      if (this.burstLife[i] <= 0) {
        pos.setY(i, -999);
      } else {
        const vx = this.burstVel[i * 3];
        const vy = this.burstVel[i * 3 + 1] - 6.5 * dt;
        const vz = this.burstVel[i * 3 + 2];
        this.burstVel[i * 3 + 1] = vy;
        pos.setXYZ(
          i,
          pos.getX(i) + vx * dt,
          pos.getY(i) + vy * dt,
          pos.getZ(i) + vz * dt
        );
      }
    }

    if (dirty) {
      pos.needsUpdate = true;
    }
  }

  bindResizeObserver() {
    const updateSize = () => {
      const w = this.container.clientWidth || 420;
      const h = this.container.clientHeight || 740;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h, false);
    };
    this.resizeObserver = new ResizeObserver(updateSize);
    this.resizeObserver.observe(this.container);
    updateSize();
  }

  resetRunState() {
    if (this.activeChunks) {
      for (const chunk of this.activeChunks) {
        this.pool.releaseChunk(chunk);
      }
    }

    this.activeChunks = [];
    if (this.pool) {
      this.pool.lastStaticZByLane = { '-1': 999, '0': 999, '1': 999 };
    }
    this.speed = this.baseSpeed;
    this.distance = 0;
    this.scoreAccum = 0;
    this.score = 0;
    this.coins = 0;
    this.hoverboards = this.startingHoverboards;
    this.runJumps = 0;
    this.runNearMisses = 0;
    this.runRegionsVisited = 1;
    this.runElapsed = 0;
    this.isNightNotified = false;

    this.lane = 0;
    this.previousLane = 0;
    this.playerX = 0;
    this.playerY = 0;
    this.playerZ = 0;
    this.velocityY = 0;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.slideTimer = 0;
    this.isFastFalling = false;
    this.slideQueuedOnLand = false;
    this.invulnerableTimer = 0;
    this.stumbleTimer = 0;
    this.cameraShake = 0;
    this.runAnimPhase = 0;
    this.guardAnimPhase = 0;
    this.guardX = 0;
    this.guardZOffset = 3.2;
    this.guardActiveTimer = 6.0;
    this.stepDustTimer = 0;
    this.trailTimer = 0;
    this.comboCount = 0;
    this.comboTimer = 0;

    this.powerUps = {};
    this.syncRunnerPowerVisuals();

    this.regionIndex = this.startRegionIndex;
    this.distanceInRegion = 0;
    this.gateSpawnedForRegion = false;
    this.tunnelChunksRemaining = 0;
    this.tunnelCooldownChunks = 1;
    this.cameraZOffset = 10.1;
    this.nextSpawnZ = 0;

    const startRegion = this.regions[this.regionIndex];
    this.scene.background.setHex(startRegion.skyColor);
    this.scene.fog.color.setHex(startRegion.fogColor);
    this.scene.fog.density = startRegion.fogDensity;
    this.sunLight.color.setHex(startRegion.sunColor);
    this.sunLight.intensity = 1.45;
    this.hemiLight.intensity = 0.74;
    this.hemiLight.color.setHex(0xfffaf0);
    this.hemiLight.groundColor.setHex(startRegion.groundColor);
    this.rimLight.intensity = 0.42;
    this.rimLight.color.setHex(0xbae6fd);
    if (this.weatherMat) {
      this.weatherMat.opacity = startRegion.weather === 'none' ? 0 : 0.72;
    }
    if (this.factory.cloudMat) {
      this.factory.cloudMat.color.setHex(0xffffff);
    }
    if (this.guard?.torchConeMat) {
      this.guard.torchConeMat.opacity = 0.16;
    }

    if (this.burstPoints) {
      this.burstLife.fill(0);
      const pos = this.burstPoints.geometry.getAttribute('position');
      for (let i = 0; i < this.burstCount; i++) {
        pos.setY(i, -999);
      }
      pos.needsUpdate = true;
    }
    if (this.skyUniforms) {
      this.skyUniforms.uTopColor.value.setHex(startRegion.skyTopColor);
      this.skyUniforms.uHorizonColor.value.setHex(startRegion.skyHorizonColor);
      this.skyUniforms.uSunColor.value.setHex(startRegion.sunColor);
      this.skyUniforms.uNightFactor.value = 0.0;
      this.skyDome.position.set(0, 0, 0);
    }

    this.runner.root.position.set(0, 0, 0);
    this.runner.root.rotation.set(0, 0, 0);
    this.runner.visual.scale.set(1, 1, 1);
    this.runner.visual.position.set(0, 0, 0);
    this.runner.visual.rotation.set(0, 0, 0);
    this.runner.headGroup.rotation.set(0, 0, 0);
    if (this.runner.contactShadow) {
      this.runner.contactShadow.position.y = 0.025;
      this.runner.contactShadow.scale.set(1, 1, 1);
      this.runner.contactShadow.material.opacity = 0.45;
    }

    if (this.guard) {
      this.guard.root.position.set(-2.2, 0, -4.5);
      this.guard.root.rotation.set(0, Math.PI + 0.12, 0);
      this.guard.root.visible = true;
    }

    if (this.clouds) {
      for (let i = 0; i < this.clouds.length; i++) {
        this.clouds[i].mesh.position.z = -i * 24 - 15;
      }
    }

    // Başlangıç parçaları (ilk 2 parça güvenli)
    for (let i = 0; i < 6; i++) {
      this.spawnNextChunk(i < 2);
    }

    this.emitHudSync();
    this.ui.onRegionChanged?.(startRegion);
  }

  applySkins(outfitSkin, carpetSkin) {
    this.lastOutfitSkin = outfitSkin;
    this.lastCarpetSkin = carpetSkin;
    this.factory.applyRunnerSkins(this.runner, outfitSkin, carpetSkin);
  }

  setCharacterMode(mode) {
    this.characterMode = mode === 'stylized' ? 'stylized' : 'glb';
    const useGlb = this.characterMode === 'glb';
    this.factory.setRigGlbVisible(this.runner, useGlb);
    this.factory.setRigGlbVisible(this.guard, useGlb);
    if (this.lastOutfitSkin || this.lastCarpetSkin) {
      this.factory.applyRunnerSkins(this.runner, this.lastOutfitSkin, this.lastCarpetSkin);
    }
  }

  applyWorldTheme(country, startRegionIndex = 0, flagCountryId = null) {
    const targetCountry = country || getCountryById('tr');
    const safeIdx = Math.max(0, Math.min(Number(startRegionIndex) || 0, targetCountry.regions.length - 1));
    const countryChanged = this.activeCountry?.id !== targetCountry.id;
    const regionChanged = this.startRegionIndex !== safeIdx;

    this.activeCountry = targetCountry;
    this.regions = targetCountry.regions;
    this.startRegionIndex = safeIdx;
    this.factory.setActiveFlag(flagCountryId || targetCountry.id);
    this.factory.applyCountryJokers(targetCountry);
    this.sound.setMusicTheme?.(targetCountry.id);

    if (this.state === 'ready' && (countryChanged || regionChanged)) {
      this.pool.warmUpRegions(this.regions);
      this.resetRunState();
    }
  }

  applyUpgrades(durations, startingHoverboards) {
    this.powerUpDurations = durations || {};
    this.startingHoverboards = Math.max(1, Number(startingHoverboards || 3));
    if (this.state === 'ready') {
      this.hoverboards = this.startingHoverboards;
      this.ui.onHoverboardCountChanged?.(this.hoverboards);
    }
  }

  rotatePreview(deltaRad) {
    if (this.state !== 'ready') {
      return;
    }
    this.runner.root.rotation.y += deltaRad;
    this.shopRotationVel = deltaRad * 14;
    this.homeInspectTimer = 2.6;
  }

  setPreviewMode(mode) {
    this.previewMode = mode;
    if (this.state === 'ready') {
      const isCarpet = mode === 'shop_carpets';
      this.runner.hoverCarpet.visible = isCarpet;
      this.runner.hoverCarpet.position.y = isCarpet ? 0.44 : 0.14;
    }
  }

  returnToHome() {
    this.sound.stopMusic();
    this.resetRunState();
    this.state = 'ready';
    this.setPreviewMode('home');
    this.ui.onStateChanged?.(this.state);
  }

  startRun() {
    this.beginPlaySession(this.state === 'gameover');
  }

  restartRun() {
    this.beginPlaySession(true);
  }

  beginPlaySession(shouldReset) {
    this.sound.unlock();
    if (shouldReset) {
      this.resetRunState();
    }
    this.previewMode = 'game';
    this.runner.root.rotation.y = 0;
    this.runner.visual.position.set(0, 0, 0);
    this.runner.visual.scale.set(1, 1, 1);
    this.runner.visual.rotation.set(0, 0, 0);
    this.runner.headGroup.rotation.set(0, 0, 0);
    this.runner.leftKnee.rotation.x = 0;
    this.runner.rightKnee.rotation.x = 0;
    this.runner.leftForearm.rotation.x = 0.78;
    this.runner.rightForearm.rotation.x = 0.78;
    this.runner.hoverCarpet.position.y = 0.14;
    if (this.guard) {
      this.guard.root.visible = true;
      this.guard.root.rotation.set(0, 0, 0);
      this.guardX = this.playerX;
      this.guardZOffset = 2.4;
      this.guardActiveTimer = 6.0;
      this.sound.playWhistle();
    }
    this.syncRunnerPowerVisuals();
    this.sound.setMusicTheme?.(this.activeCountry?.id || 'tr');
    this.sound.startMusic();
    this.state = 'playing';
    this.ui.onRunStarted?.();
    this.ui.onStateChanged?.(this.state);
  }

  togglePause() {
    if (this.state === 'playing') {
      this.state = 'paused';
      this.sound.stopMusic();
      this.ui.onStateChanged?.(this.state);
    } else if (this.state === 'paused') {
      this.state = 'playing';
      this.invulnerableTimer = Math.max(this.invulnerableTimer, 1.0);
      this.lastTime = performance.now();
      this.sound.startMusic();
      this.ui.onStateChanged?.(this.state);
    }
  }

  handleLaneInput(dir) {
    if (this.state !== 'playing') {
      return;
    }

    const nextLane = Math.max(-1, Math.min(1, this.lane + dir));
    if (nextLane === this.lane) {
      this.triggerStumble();
      return;
    }

    this.previousLane = this.lane;
    this.lane = nextLane;
    this.sound.playLaneSwitch();
  }

  handleJumpInput() {
    if (this.state !== 'playing' || this.isPowerActive('balloon')) {
      return;
    }

    this.isFastFalling = false;
    this.slideQueuedOnLand = false;
    if (this.slideTimer > 0) {
      // Eğilmiş durumdayken zıplama komutu gelirse anında eğilmeden çık ve zıpla
      this.slideTimer = 0;
      const supportY = this.getSupportGroundY();
      if (this.playerY <= supportY + 0.08) {
        this.coyoteTimer = 0.12;
      }
    }
    this.jumpBufferTimer = 0.14;
  }

  handleSlideInput() {
    if (this.state !== 'playing' || this.isPowerActive('balloon')) {
      return;
    }

    const supportY = this.getSupportGroundY();
    if (this.playerY <= supportY + 0.08) {
      this.jumpBufferTimer = 0;
      if (this.slideTimer <= 0) {
        this.startSlide();
      }
    } else {
      this.jumpBufferTimer = 0;
      this.velocityY = Math.min(this.velocityY, -10);
      this.isFastFalling = true;
      this.slideQueuedOnLand = true;
    }
  }

  tryActivateCarpet() {
    if (this.state !== 'playing') {
      return;
    }
    if (this.hoverboards <= 0 || this.isPowerActive('carpet')) {
      return;
    }

    this.hoverboards -= 1;
    this.activatePowerUp('carpet');
    this.ui.onHoverboardCountChanged?.(this.hoverboards);
  }

  activatePowerUp(kind) {
    const powerMeta = getCountryPowerMeta(this.activeCountry?.id);
    const meta = powerMeta[kind] || POWERUP_META[kind];
    if (!meta) {
      return;
    }

    this.powerUps[kind] = this.powerUpDurations[kind] || meta.duration;
    if (kind === 'balloon') {
      this.slideTimer = 0;
    }
    this.syncRunnerPowerVisuals();
    this.sound.playPowerUp();
    this.ui.onBonusToast?.(`${meta.icon ? `${meta.icon} ` : ''}${meta.label.toUpperCase('tr-TR')}!`);
    this.emitHudSync();
  }

  isPowerActive(kind) {
    return (this.powerUps[kind] || 0) > 0;
  }

  syncRunnerPowerVisuals() {
    this.runner.hoverCarpet.visible = this.isPowerActive('carpet') && !this.isPowerActive('balloon');
    this.runner.balloonRig.visible = this.isPowerActive('balloon');
    this.runner.nazarAura.visible = this.isPowerActive('nazar');
  }

  startSlide() {
    this.slideDuration = 0.68;
    this.slideTimer = this.slideDuration;
    this.spawnBurst(this.playerX, this.playerY + 0.18, this.playerZ, 0xe2e8f0, 6, 2.4);
    this.sound.playSlide();
  }

  loop(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;

    if (this.state === 'playing') {
      this.updatePlaying(dt);
    } else if (this.state === 'ready') {
      this.updateIdlePreview(dt);
    } else if (this.state === 'gameover') {
      this.updateGameOverCatch(dt);
      this.updateBurstParticles(dt);
      if (this.runner.glbModel?.visible && this.runner.glbMixer) {
        this.factory.playGlbAnimation(this.runner, 'sad', 0.2, 1.0);
        this.runner.glbMixer.update(dt);
      }
    }

    this.renderer.render(this.scene, this.camera);
    this.rafId = requestAnimationFrame((t) => this.loop(t));
  }

  updateIdlePreview(dt) {
    this.runAnimPhase += dt * 3.5;
    const isShop = this.previewMode.startsWith('shop_') || this.previewMode === 'world';
    const isCarpetPreview = this.previewMode === 'shop_carpets';

    this.runner.hoverCarpet.visible = isCarpetPreview;
    this.runner.hoverCarpet.position.y = isCarpetPreview ? 0.44 : 0.14;
    this.runner.visual.position.y = (isCarpetPreview ? 0.52 : 0) + Math.sin(this.runAnimPhase) * 0.035;

    if (isShop) {
      this.runner.leftArm.rotation.x = Math.sin(this.runAnimPhase * 0.6) * 0.10;
      this.runner.rightArm.rotation.x = -Math.sin(this.runAnimPhase * 0.6) * 0.10;
      this.runner.leftForearm.rotation.x = 0.38;
      this.runner.rightForearm.rotation.x = 0.38;
      this.runner.leftLeg.rotation.x = isCarpetPreview ? 0.18 : 0.05;
      this.runner.rightLeg.rotation.x = isCarpetPreview ? -0.18 : -0.05;
      this.runner.leftKnee.rotation.x = isCarpetPreview ? -0.25 : -0.08;
      this.runner.rightKnee.rotation.x = isCarpetPreview ? -0.20 : -0.08;

      if (Math.abs(this.shopRotationVel) > 0.02) {
        this.runner.root.rotation.y += this.shopRotationVel * dt;
        this.shopRotationVel *= Math.exp(-6 * dt);
      } else {
        this.shopRotationVel = 0;
        this.runner.root.rotation.y += dt * 0.6;
      }
    } else {
      // Başlangıç ekranı hazır koşu pozu
      this.runner.leftArm.rotation.x = -0.12 + Math.sin(this.runAnimPhase * 0.6) * 0.08;
      this.runner.rightArm.rotation.x = 0.18 - Math.sin(this.runAnimPhase * 0.6) * 0.08;
      this.runner.leftForearm.rotation.x = 0.52;
      this.runner.rightForearm.rotation.x = 0.65;
      this.runner.leftLeg.rotation.x = 0.18;
      this.runner.rightLeg.rotation.x = -0.14;
      this.runner.leftKnee.rotation.x = -0.16;
      this.runner.rightKnee.rotation.x = -0.14;
      this.runner.headGroup.rotation.y = Math.sin(this.runAnimPhase * 0.4) * 0.10;

      if (this.homeInspectTimer > 0) {
        this.homeInspectTimer = Math.max(0, this.homeInspectTimer - dt);
        this.runner.root.rotation.y += this.shopRotationVel * dt;
        this.shopRotationVel *= Math.exp(-5 * dt);
      } else {
        const targetRot = Math.PI - 0.36 + Math.sin(this.runAnimPhase * 0.35) * 0.12;
        this.runner.root.rotation.y += (targetRot - this.runner.root.rotation.y) * (1 - Math.exp(-6 * dt));
      }
    }

    if (this.guard) {
      this.guard.root.visible = !isShop;
      this.guard.visual.position.y = Math.sin(this.runAnimPhase * 0.8) * 0.03;
      this.guard.leftLeg.rotation.x = 0.06;
      this.guard.rightLeg.rotation.x = -0.06;
      if (this.guard.leftKnee) {
        this.guard.leftKnee.rotation.x = -0.08;
        this.guard.rightKnee.rotation.x = -0.06;
      }
      this.guard.leftArm.rotation.x = 0.05;
      this.guard.rightArm.rotation.x = -0.25 + Math.sin(this.runAnimPhase * 0.5) * 0.12;
      if (this.guard.leftForearm) {
        this.guard.leftForearm.rotation.x = 0.35;
        this.guard.rightForearm.rotation.x = 0.65;
      }
      if (this.guard.root.visible && this.guard.glbModel?.visible && this.guard.glbMixer) {
        this.factory.playGlbAnimation(this.guard, 'idle', 0.2, 1.0);
        this.guard.glbMixer.update(dt);
      }
    }

    if (this.runner.glbModel?.visible && this.runner.glbMixer) {
      this.factory.playGlbAnimation(this.runner, 'idle', 0.2, 1.0);
      this.runner.glbMixer.update(dt);
    }

    this.updateWeatherStep(dt, this.regions[this.regionIndex], 1 - Math.exp(-3.5 * dt));
    this.updateClouds(dt);
    this.updateCamera(dt);
  }

  updatePlaying(dt) {
    // Mesafeye bağlı rekabetçi hızlanma eğrisi (15 m/s -> 44 m/s)
    const targetSpeed = Math.min(this.maxSpeed, this.baseSpeed + Math.sqrt(this.distance) * 0.52);
    this.speed += (targetSpeed - this.speed) * (1 - Math.exp(-1.6 * dt));

    if (this.jumpBufferTimer > 0) this.jumpBufferTimer -= dt;
    if (this.invulnerableTimer > 0) this.invulnerableTimer -= dt;
    if (this.stumbleTimer > 0) this.stumbleTimer -= dt;
    if (this.cameraShake > 0) this.cameraShake = Math.max(0, this.cameraShake - dt * 2.5);
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0 && this.comboCount > 0) {
        this.comboCount = 0;
        this.ui.onComboChanged?.(0);
      }
    }

    this.tickPowerUps(dt);
    this.updateRunnerMovement(dt);
    this.animateRunner(dt);
    this.updateGuardChase(dt);
    this.updateWorldChunks(dt);
    this.updateCollectiblesAndMagnet(dt);
    this.checkObstacleCollisions();
    this.updateBurstParticles(dt);
    this.updateClouds(dt);
    this.updateAtmosphereAndWeather(dt);
    this.updateCamera(dt);
  }

  updateGuardChase(dt) {
    if (!this.guard) {
      return;
    }

    if (this.guardActiveTimer > 0) {
      this.guardActiveTimer = Math.max(0, this.guardActiveTimer - dt);
    }

    // Hata yapılmadıkça bir süre sonra kamera arkasına (12.5m) düşer; takılınca tekrar yaklaşır
    const targetZOffset = this.guardActiveTimer > 0
      ? (this.stumbleTimer > 0 ? 1.65 : 3.25)
      : 12.5;
    const zLerp = this.stumbleTimer > 0 ? 5.5 : 1.4;

    this.guardZOffset += (targetZOffset - this.guardZOffset) * (1 - Math.exp(-zLerp * dt));
    this.guardX += (this.playerX - this.guardX) * (1 - Math.exp(-7.5 * dt));

    const isVisible = this.guardZOffset < 10.6;
    this.guard.root.visible = isVisible;
    if (!isVisible) {
      return;
    }

    this.guard.root.rotation.set(0, 0, 0);
    this.guardAnimPhase += dt * this.speed * 0.96;
    const swing = Math.sin(this.guardAnimPhase);
    this.guard.root.position.set(this.guardX, 0, this.playerZ + this.guardZOffset);
    this.guard.visual.position.y = Math.abs(swing) * 0.08;
    this.guard.visual.rotation.x = 0.14;
    this.guard.leftLeg.rotation.x = swing * 0.85;
    this.guard.rightLeg.rotation.x = -swing * 0.85;
    if (this.guard.leftKnee) {
      this.guard.leftKnee.rotation.x = -Math.max(0, -swing) * 0.90 - 0.14;
      this.guard.rightKnee.rotation.x = -Math.max(0, swing) * 0.90 - 0.14;
    }
    this.guard.leftArm.rotation.x = -swing * 0.72;
    // Sağ elde el feneri ileri ve hafif sağa sola sallanır
    this.guard.rightArm.rotation.x = -0.42 + swing * 0.32;
    if (this.guard.leftForearm) {
      this.guard.leftForearm.rotation.x = 0.75;
      this.guard.rightForearm.rotation.x = 0.52;
    }
    if (this.guard.glbModel?.visible && this.guard.glbMixer) {
      const guardScale = Math.max(0.85, (this.speed / 15.0) * 1.12);
      this.factory.playGlbAnimation(this.guard, 'run', 0.16, guardScale);
      this.guard.glbMixer.update(dt);
    }

    // Koşucu ve bekçi ayak altı hafif toz efekti
    this.stepDustTimer -= dt;
    if (this.stepDustTimer <= 0) {
      this.stepDustTimer = 0.14;
      if (this.playerY <= 0.05 && !this.isPowerActive('balloon') && !this.isPowerActive('carpet')) {
        this.spawnBurst(this.playerX, 0.08, this.playerZ + 0.3, 0xd6cfc2, 2, 1.2);
      }
      if (this.guardZOffset < 8.5) {
        this.spawnBurst(this.guardX, 0.08, this.playerZ + this.guardZOffset + 0.3, 0xcbd5e1, 2, 1.1);
      }
    }
  }

  updateGameOverCatch(dt) {
    if (!this.guard) {
      return;
    }
    this.guard.root.visible = true;
    this.guard.root.rotation.set(0, 0, 0);
    this.guardZOffset += (1.15 - this.guardZOffset) * (1 - Math.exp(-6 * dt));
    this.guardX += (this.playerX - this.guardX) * (1 - Math.exp(-8 * dt));
    this.guard.root.position.set(this.guardX, 0, this.playerZ + this.guardZOffset);
    this.guard.visual.rotation.x = 0;
    this.guard.visual.position.y = 0;
    this.guard.leftLeg.rotation.x = 0;
    this.guard.rightLeg.rotation.x = 0;
    if (this.guard.leftKnee) {
      this.guard.leftKnee.rotation.x = 0;
      this.guard.rightKnee.rotation.x = 0;
    }
    this.guard.leftArm.rotation.x = -0.15;
    this.guard.rightArm.rotation.x = -0.55;
    if (this.guard.leftForearm) {
      this.guard.leftForearm.rotation.x = 0.45;
      this.guard.rightForearm.rotation.x = 0.55;
    }
    if (this.guard.glbModel?.visible && this.guard.glbMixer) {
      this.factory.playGlbAnimation(this.guard, 'idle', 0.18, 1.0);
      this.guard.glbMixer.update(dt);
    }
  }

  updateClouds(dt) {
    if (!this.clouds) {
      return;
    }
    for (const c of this.clouds) {
      c.mesh.position.x += c.driftSpeed * dt;
      if (c.mesh.position.x > 55) c.mesh.position.x = -55;
      if (c.mesh.position.z > this.playerZ + 25) {
        c.mesh.position.z = this.playerZ - 175 - Math.random() * 25;
      }
    }
  }

  tickPowerUps(dt) {
    let changed = false;
    for (const kind of Object.keys(this.powerUps)) {
      if (this.powerUps[kind] <= 0) {
        continue;
      }
      this.powerUps[kind] -= dt;
      changed = true;
      if (this.powerUps[kind] <= 0) {
        delete this.powerUps[kind];
        if (kind === 'balloon') {
          this.invulnerableTimer = Math.max(this.invulnerableTimer, 1.4);
          this.velocityY = 0;
        }
        this.syncRunnerPowerVisuals();
      }
    }

    if (changed) {
      this.ui.onPowerUpsUpdated?.(this.powerUps, this.powerUpDurations, getCountryPowerMeta(this.activeCountry?.id));
    }
  }

  updateRunnerMovement(dt) {
    const supportY = this.getSupportGroundY();
    const isGrounded = this.playerY <= supportY + 0.04;
    if (isGrounded) {
      this.coyoteTimer = 0.10;
      this.isFastFalling = false;
      if (this.slideQueuedOnLand) {
        this.slideQueuedOnLand = false;
        this.startSlide();
      }
    } else {
      this.coyoteTimer -= dt;
    }

    if (this.isPowerActive('balloon')) {
      const targetY = 6.95;
      const riseRate = this.playerY < 5.6 ? 12 : 8;
      this.playerY += (targetY - this.playerY) * (1 - Math.exp(-riseRate * dt));
      this.velocityY = 0;
    } else {
      if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
        this.jumpBufferTimer = 0;
        this.coyoteTimer = 0;
        this.slideTimer = 0;
        this.isFastFalling = false;
        this.slideQueuedOnLand = false;
        const superShoes = this.isPowerActive('shoes');
        this.velocityY = superShoes ? 21.2 : 13.8;
        this.runJumps += 1;
        this.sound.playJump();
        if (superShoes) {
          this.spawnBurst(this.playerX, this.playerY + 0.14, this.playerZ, 0xfb923c, 9, 3.2);
          this.sound.vibrate?.(16);
        }
      }

      const gravMult = this.isFastFalling ? 3.2 : 1.0;
      this.velocityY += -36 * gravMult * dt;
      this.playerY += this.velocityY * dt;

      if (this.playerY <= supportY) {
        this.playerY = supportY;
        this.velocityY = 0;
      }
    }

    if (this.slideTimer > 0) {
      this.slideTimer = Math.max(0, this.slideTimer - dt);
    }

    const targetX = this.lane * LANE_WIDTH;
    const prevX = this.playerX;
    const laneLerp = 15 + (this.speed - this.baseSpeed) * 0.35;
    this.playerX += (targetX - this.playerX) * (1 - Math.exp(-laneLerp * dt));
    this.lateralVelocity = (this.playerX - prevX) / dt;

    const deltaZ = this.speed * dt;
    this.playerZ -= deltaZ;
    this.distance += deltaZ;

    const speedBonusMult = 1 + Math.floor(Math.max(0, this.speed - this.baseSpeed) / 7);
    const multiplier = speedBonusMult * (this.isPowerActive('multiplier') ? 2 : 1);
    this.scoreAccum += deltaZ * 10 * multiplier;
    const nextScore = Math.floor(this.scoreAccum);
    if (nextScore !== this.score) {
      this.score = nextScore;
    }

    this.distanceInRegion += deltaZ;
    const activeRegion = this.regions[this.regionIndex];
    if (this.distanceInRegion >= REGION_DURATION_METERS) {
      this.distanceInRegion -= REGION_DURATION_METERS;
      this.regionIndex = (this.regionIndex + 1) % this.regions.length;
      this.runRegionsVisited += 1;
      this.gateSpawnedForRegion = false;
      this.sound.playRegionChange();
      this.ui.onRegionChanged?.(this.regions[this.regionIndex]);
    }

    this.updateObstaclesAndNearMiss(dt);
    this.updateTunnelRoofBonus();
    this.checkFloatingOrigin();

    this.trailTimer -= dt;
    if (this.trailTimer <= 0) {
      if (this.isPowerActive('shoes')) {
        this.trailTimer = 0.06;
        this.spawnBurst(this.playerX, this.playerY + 0.16, this.playerZ + 0.3, 0xfb923c, 2, 1.8);
      } else if (this.isPowerActive('carpet') && !this.isPowerActive('balloon')) {
        this.trailTimer = 0.07;
        this.spawnBurst(this.playerX, this.playerY + 0.25, this.playerZ + 0.5, 0xa855f7, 2, 1.6);
      } else if (this.speed > 26) {
        this.trailTimer = 0.08;
        this.spawnBurst(this.playerX, this.playerY + 0.55, this.playerZ + 0.4, 0x38bdf8, 2, 1.5);
      } else {
        this.trailTimer = 0.12;
      }
    }

    this.runner.root.position.set(this.playerX, this.playerY, this.playerZ);
    this.ui.onProgressUpdated?.({
      score: this.score,
      distance: Math.floor(this.distance),
      speedKmh: Math.round(this.speed * 3.6),
      multiplier,
      comboCount: this.comboCount,
      regionProgress: this.distanceInRegion / REGION_DURATION_METERS,
      regionName: activeRegion.name,
      runStats: {
        runCoins: this.coins,
        runDistance: Math.floor(this.distance),
        runJumps: this.runJumps,
        runNearMisses: this.runNearMisses,
        runRegions: this.runRegionsVisited
      }
    });
  }

  getSupportGroundY() {
    let supportY = 0;
    for (const chunk of this.activeChunks) {
      if (
        chunk.hasTunnel &&
        Math.abs(this.playerX) <= 4.95 &&
        this.playerZ <= chunk.zStart + 0.3 &&
        this.playerZ >= chunk.zEnd - 0.3 &&
        this.playerY >= 5.10
      ) {
        supportY = Math.max(supportY, 5.55);
      }
      for (const obs of chunk.obstacles) {
        if (!obs.group.visible) continue;
        const ox = obs.group.position.x;
        const oz = obs.group.position.z;
        const c = obs.collider;
        if (Math.abs(this.playerX - ox) > c.halfW + 0.28) continue;
        if (Math.abs(this.playerZ - oz) > c.halfD + 0.25) continue;

        if (c.passRule === 'ramp') {
          const t = Math.max(0, Math.min(1, ((oz + c.halfD) - this.playerZ) / (c.halfD * 2)));
          supportY = Math.max(supportY, t * 2.95);
        } else if (obs.type === 'double_decker' && this.playerY >= 2.80) {
          supportY = Math.max(supportY, 3.38);
        } else if (obs.type === 'tram' && this.playerY >= 2.35) {
          supportY = Math.max(supportY, 2.95);
        }
      }
    }
    return supportY;
  }

  updateObstaclesAndNearMiss(dt) {
    for (const chunk of this.activeChunks) {
      for (const obs of chunk.obstacles) {
        if (!obs.group.visible) continue;
        if (obs.moveSpeed > 0) {
          obs.group.position.z += obs.moveSpeed * dt;
        }

        if (obs.nearMissAwarded || obs.collider.passRule === 'ramp') continue;
        const oz = obs.group.position.z;
        if (oz > this.playerZ + 0.7 && oz < this.playerZ + 3.5) {
          const ox = obs.group.position.x;
          const dx = Math.abs(this.playerX - ox);
          const closeSide = dx >= obs.collider.halfW && dx < obs.collider.halfW + 1.55 && this.playerY < obs.collider.maxY;
          const cleanJumpOver = dx <= obs.collider.halfW + 0.35 && this.playerY >= obs.collider.maxY - 0.12;
          if (closeSide || cleanJumpOver) {
            obs.nearMissAwarded = true;
            this.scoreAccum += 50;
            this.score = Math.floor(this.scoreAccum);
            this.runNearMisses += 1;
            this.comboCount += 1;
            this.comboTimer = 1.85;
            this.sound.playNearMiss();
            this.sound.vibrate?.(16);
            this.ui.onComboChanged?.(this.comboCount);
            this.ui.onFloatingText?.('⚡ +50', '#fbbf24');
            this.ui.onBonusToast?.('KIL PAYI! +50');
          }
        }
      }
    }
  }

  updateTunnelRoofBonus() {
    for (const chunk of this.activeChunks) {
      if (
        chunk.hasTunnel &&
        !chunk.tunnelBonusAwarded &&
        this.playerZ <= chunk.zStart - 2 &&
        this.playerZ >= chunk.zEnd + 2 &&
        (this.isPowerActive('balloon') || this.playerY >= 5.10)
      ) {
        chunk.tunnelBonusAwarded = true;
        this.scoreAccum += 75;
        this.score = Math.floor(this.scoreAccum);
        this.comboCount += 1;
        this.comboTimer = 1.85;
        this.sound.playNearMiss();
        this.sound.vibrate?.(18);
        this.ui.onComboChanged?.(this.comboCount);
        this.ui.onFloatingText?.('🎈 +75', '#38bdf8');
        this.ui.onBonusToast?.('🎈 TÜNEL ÜSTÜ! +75');
      }
    }
  }

  isNearTunnelForLowCamera() {
    for (const chunk of this.activeChunks) {
      if (
        chunk.hasTunnel &&
        this.playerZ <= chunk.zStart + 9.5 &&
        this.playerZ >= chunk.zEnd - 9.0
      ) {
        return true;
      }
    }
    return false;
  }

  checkFloatingOrigin() {
    if (this.playerZ > -3000) {
      return;
    }
    const shift = 3000;
    this.playerZ += shift;
    this.nextSpawnZ += shift;
    for (const chunk of this.activeChunks) {
      chunk.chunkItem.mesh.position.z += shift;
      chunk.zStart += shift;
      chunk.zEnd += shift;
      if (chunk.gateMesh) chunk.gateMesh.position.z += shift;
      if (chunk.tunnelMesh) chunk.tunnelMesh.position.z += shift;
      for (const obs of chunk.obstacles) obs.group.position.z += shift;
      for (const col of chunk.collectibles) col.mesh.position.z += shift;
    }
    for (const laneKey of ['-1', '0', '1']) {
      if (this.pool.lastStaticZByLane[laneKey] < 900) {
        this.pool.lastStaticZByLane[laneKey] += shift;
      }
    }
    for (const c of this.clouds) {
      c.mesh.position.z += shift;
    }
    if (this.burstPoints) {
      const pos = this.burstPoints.geometry.getAttribute('position');
      for (let i = 0; i < this.burstCount; i++) {
        if (this.burstLife[i] > 0) pos.setZ(i, pos.getZ(i) + shift);
      }
      pos.needsUpdate = true;
    }
  }

  animateRunner(dt) {
    const v = this.runner.visual;
    const supportY = this.getSupportGroundY();
    const heightAboveFloor = Math.max(0, this.playerY - supportY);
    const isFlying = this.isPowerActive('balloon');
    const isCarpet = this.isPowerActive('carpet') && !isFlying;
    const isSliding = this.slideTimer > 0;

    // Yan yatma eğimi (şerit geçiş hissi)
    const targetTilt = Math.max(-0.28, Math.min(0.28, -this.lateralVelocity * 0.02));
    v.rotation.z += (targetTilt - v.rotation.z) * (1 - Math.exp(-14 * dt));

    if (isSliding) {
      // Kompakt parkur 360° ileri takla (ağırlık merkezi etrafında yere batmadan döner)
      const dur = this.slideDuration || 0.68;
      const p = Math.max(0, Math.min(1, 1 - this.slideTimer / dur));
      const theta = -p * Math.PI * 2;
      const centerH = 0.56 + Math.sin(p * Math.PI) * 0.24;
      const pivotOffset = 0.90;

      v.scale.set(1, 1, 1);
      v.rotation.x = theta;
      v.position.y = centerH - pivotOffset * Math.cos(theta);
      v.position.z = -pivotOffset * Math.sin(theta);

      this.runner.headGroup.rotation.x = 0.45;
      this.runner.leftLeg.rotation.x = 1.25;
      this.runner.rightLeg.rotation.x = 1.25;
      this.runner.leftKnee.rotation.x = -1.75;
      this.runner.rightKnee.rotation.x = -1.75;
      this.runner.leftArm.rotation.x = 1.15;
      this.runner.rightArm.rotation.x = 1.15;
      this.runner.leftForearm.rotation.x = 1.05;
      this.runner.rightForearm.rotation.x = 1.05;
    } else if (isFlying || isCarpet) {
      v.scale.set(1, 1, 1);
      v.rotation.x = 0.12;
      v.position.z = 0;
      v.position.y = isCarpet ? 0.24 + Math.sin(performance.now() * 0.008) * 0.06 : 0;
      this.runner.headGroup.rotation.x = 0;
      this.runner.leftLeg.rotation.x = 0.25;
      this.runner.rightLeg.rotation.x = -0.25;
      this.runner.leftKnee.rotation.x = -0.32;
      this.runner.rightKnee.rotation.x = -0.24;
      this.runner.leftArm.rotation.x = isFlying ? -2.4 : -0.35;
      this.runner.rightArm.rotation.x = isFlying ? -2.4 : -0.35;
      this.runner.leftForearm.rotation.x = isFlying ? 0.2 : 0.5;
      this.runner.rightForearm.rotation.x = isFlying ? 0.2 : 0.5;
    } else if (heightAboveFloor > 0.15) {
      v.scale.set(1, 1, 1);
      v.rotation.x = -0.08;
      v.position.set(0, 0, 0);
      this.runner.headGroup.rotation.x = 0;
      this.runner.leftLeg.rotation.x = 0.65;
      this.runner.rightLeg.rotation.x = -0.35;
      this.runner.leftKnee.rotation.x = -0.85;
      this.runner.rightKnee.rotation.x = -0.55;
      this.runner.leftArm.rotation.x = -1.1;
      this.runner.rightArm.rotation.x = -0.9;
      this.runner.leftForearm.rotation.x = 0.5;
      this.runner.rightForearm.rotation.x = 0.5;
    } else {
      v.scale.set(1, 1, 1);
      v.rotation.x = 0.08;
      v.position.z = 0;
      this.runAnimPhase += dt * this.speed * 0.88;
      const swing = Math.sin(this.runAnimPhase);
      v.position.y = Math.abs(swing) * 0.09;
      this.runner.headGroup.rotation.x = 0;
      this.runner.leftLeg.rotation.x = swing * 0.85;
      this.runner.rightLeg.rotation.x = -swing * 0.85;
      this.runner.leftKnee.rotation.x = -Math.max(0, -swing) * 0.95 - 0.14;
      this.runner.rightKnee.rotation.x = -Math.max(0, swing) * 0.95 - 0.14;
      this.runner.leftArm.rotation.x = -swing * 0.72;
      this.runner.rightArm.rotation.x = swing * 0.72;
      this.runner.leftForearm.rotation.x = 0.78;
      this.runner.rightForearm.rotation.x = 0.78;
    }

    if (this.runner.glbModel?.visible && this.runner.glbMixer) {
      let glbKey = 'run';
      let glbScale = Math.max(0.85, (this.speed / 15.0) * 1.15);
      if (isSliding) {
        glbKey = 'sneak';
        glbScale = 1.0;
      } else if (isFlying || isCarpet) {
        glbKey = 'idle';
        glbScale = 1.0;
      } else if (heightAboveFloor > 0.15) {
        glbKey = 'run';
        glbScale = 0.45;
      }
      this.factory.playGlbAnimation(this.runner, glbKey, 0.12, glbScale);
      this.runner.glbMixer.update(dt);
    }

    if (this.runner.nazarAura.visible) {
      const pulse = 1 + Math.sin(performance.now() * 0.008) * 0.06;
      this.runner.nazarAura.scale.setScalar(pulse);
      if (this.runner.nazarOrbit) {
        this.runner.nazarOrbit.rotation.y += dt * 3.2;
      }
    }

    if (this.runner.contactShadow) {
      this.runner.contactShadow.position.y = supportY - this.playerY + 0.025;
      const shadowScale = 1 + heightAboveFloor * 0.12;
      this.runner.contactShadow.scale.set(shadowScale, shadowScale, 1);
      this.runner.contactShadow.material.opacity = Math.max(0.08, 0.45 - heightAboveFloor * 0.055);
    }
  }

  updateWorldChunks() {
    const spawnHorizonZ = this.playerZ - 165;
    while (this.nextSpawnZ > spawnHorizonZ) {
      this.spawnNextChunk(false);
    }

    const despawnZ = this.playerZ + 22;
    while (this.activeChunks.length > 0 && this.activeChunks[0].zEnd > despawnZ) {
      const oldest = this.activeChunks.shift();
      this.pool.releaseChunk(oldest);
    }
  }

  spawnNextChunk(isSafe) {
    const region = this.regions[this.regionIndex];
    const remaining = REGION_DURATION_METERS - this.distanceInRegion;
    const shouldSpawnGate = !isSafe && !this.gateSpawnedForRegion && remaining <= 65;

    if (shouldSpawnGate) {
      this.gateSpawnedForRegion = true;
    }

    const nextRegion = shouldSpawnGate
      ? this.regions[(this.regionIndex + 1) % this.regions.length]
      : region;

    let hasTunnel = false;
    if (!isSafe && !shouldSpawnGate) {
      if (this.tunnelChunksRemaining > 0) {
        hasTunnel = true;
        this.tunnelChunksRemaining -= 1;
      } else if (this.tunnelCooldownChunks > 0) {
        this.tunnelCooldownChunks -= 1;
      } else {
        const tunnelChance = this.isPowerActive('balloon') ? 0.55 : 0.28;
        if (Math.random() < tunnelChance) {
          hasTunnel = true;
          this.tunnelChunksRemaining = Math.random() < 0.5 ? 1 : 0;
          this.tunnelCooldownChunks = 2;
        }
      }
    } else {
      this.tunnelChunksRemaining = 0;
    }

    const record = this.pool.acquireChunk(
      shouldSpawnGate ? nextRegion : region,
      this.nextSpawnZ,
      isSafe,
      shouldSpawnGate,
      hasTunnel
    );

    if (this.isPowerActive('balloon') && !shouldSpawnGate && !hasTunnel) {
      this.pool.spawnAerialCoins(this.nextSpawnZ, record.collectibles);
    }

    this.activeChunks.push(record);
    this.nextSpawnZ -= CHUNK_LENGTH;
  }

  updateCollectiblesAndMagnet(dt) {
    const magnetOn = this.isPowerActive('magnet');
    const magnetRangeSq = 11 * 11;
    const spinDelta = dt * 2.8;

    for (const chunk of this.activeChunks) {
      for (const col of chunk.collectibles) {
        if (!col.active) {
          continue;
        }

        const pos = col.mesh.position;
        if (pos.z > this.playerZ - 110) {
          col.mesh.rotation.y += spinDelta;
        }

        if (col.kind === 'coin' && magnetOn) {
          const dx = this.playerX - pos.x;
          const dy = (this.playerY + 1.0) - pos.y;
          const dz = this.playerZ - pos.z;
          const distSq = dx * dx + dy * dy + dz * dz;
          if (distSq < magnetRangeSq) {
            const pull = Math.min(1, 26 * dt / Math.max(0.25, Math.sqrt(distSq)));
            pos.x += dx * pull;
            pos.y += dy * pull;
            pos.z += dz * pull;
          }
        }

        const dx = Math.abs(pos.x - this.playerX);
        const dy = Math.abs(pos.y - (this.playerY + 0.95));
        const dz = Math.abs(pos.z - this.playerZ);

        if (dx < 0.95 && dy < 1.35 && dz < 1.05) {
          col.active = false;
          col.mesh.visible = false;
          if (col.kind === 'coin') {
            this.coins += 1;
            this.comboCount += 1;
            this.comboTimer = 1.65;
            const comboBonus = Math.min(5, Math.floor(this.comboCount / 5));
            this.scoreAccum += (10 + comboBonus * 5);
            this.score = Math.floor(this.scoreAccum);
            this.sound.playCoin(this.comboCount);
            this.spawnBurst(pos.x, pos.y, pos.z, 0xfbbf24, 7, 2.8);
            this.ui.onCoinsChanged?.(this.coins);
            this.ui.onComboChanged?.(this.comboCount);
            if (this.comboCount > 1 && this.comboCount % 10 === 0) {
              this.sound.vibrate?.(15);
              this.ui.onFloatingText?.(`🔥 ${this.comboCount}x KOMBO!`, '#fb923c');
            } else if (this.comboCount % 3 === 1) {
              this.ui.onFloatingText?.('+1', '#fde047');
            }
          } else if (col.kind === 'chest') {
            this.collectTreasureChest(pos);
          } else {
            this.spawnBurst(pos.x, pos.y, pos.z, 0x38bdf8, 14, 4.0);
            this.activatePowerUp(col.kind);
          }
        }
      }
    }
  }

  collectTreasureChest(pos) {
    this.sound.playChest?.();
    this.sound.vibrate?.([25, 35, 45]);
    this.spawnBurst(pos.x, pos.y, pos.z, 0xfbbf24, 18, 4.8);
    const roll = Math.random();
    if (roll < 0.45) {
      this.coins += 50;
      this.ui.onCoinsChanged?.(this.coins);
      this.ui.onFloatingText?.('🎁 +50 🪙', '#fde047');
      this.ui.onBonusToast?.('🎁 HAZİNE: +50 ALTIN!');
    } else if (roll < 0.78) {
      this.hoverboards += 2;
      this.ui.onHoverboardCountChanged?.(this.hoverboards);
      this.ui.onFloatingText?.('🎁 +2 HALI', '#a855f7');
      this.ui.onBonusToast?.('🎁 HAZİNE: +2 UÇAN HALI!');
    } else {
      this.activatePowerUp('multiplier');
      this.activatePowerUp('nazar');
      this.ui.onFloatingText?.('🎁 SÜPER ÖDÜL!', '#38bdf8');
      this.ui.onBonusToast?.('🎁 HAZİNE: 2X + KALKAN!');
    }
  }

  checkObstacleCollisions() {
    if (this.invulnerableTimer > 0 || this.isPowerActive('balloon')) {
      return;
    }

    const playerHalfW = 0.36;
    const playerHalfD = 0.36;
    const playerMinY = this.playerY;
    const playerMaxY = this.playerY + (this.slideTimer > 0 ? 0.85 : 1.72);

    for (const chunk of this.activeChunks) {
      for (const obs of chunk.obstacles) {
        if (!obs.group.visible) {
          continue;
        }

        const c = obs.collider;
        if (c.passRule === 'ramp') {
          continue;
        }

        const oz = obs.group.position.z;
        if (Math.abs(this.playerZ - oz) >= c.halfD + playerHalfD) {
          continue;
        }

        if (
          (obs.type === 'tram' && this.playerY >= 2.35) ||
          (obs.type === 'double_decker' && this.playerY >= 2.80)
        ) {
          continue;
        }

        const ox = obs.group.position.x;
        const overlapX = Math.abs(this.playerX - ox) < (c.halfW + playerHalfW);
        const overlapY = playerMaxY > c.minY && playerMinY < c.maxY;

        if (!overlapX || !overlapY) {
          continue;
        }

        // Yan kenardan hafif çarpma (Side Stumble)
        const isSideClip =
          Math.abs(this.playerX - ox) > c.halfW * 0.72 &&
          Math.abs(this.playerZ - oz) < c.halfD * 0.92 &&
          this.previousLane !== this.lane;

        if (isSideClip) {
          this.lane = this.previousLane;
          this.triggerStumble();
          return;
        }

        if (this.tryConsumeProtection(obs)) {
          return;
        }

        this.triggerGameOver();
        return;
      }
    }
  }

  tryConsumeProtection(obs) {
    if (this.isPowerActive('nazar')) {
      delete this.powerUps.nazar;
    } else if (this.isPowerActive('carpet')) {
      delete this.powerUps.carpet;
    } else {
      return false;
    }

    obs.group.visible = false;
    this.invulnerableTimer = 1.25;
    this.cameraShake = 0.35;
    this.syncRunnerPowerVisuals();
    this.spawnBurst(this.playerX, this.playerY + 1.0, this.playerZ, 0x38bdf8, 18, 4.8);
    this.sound.playShieldBreak();
    this.ui.onPowerUpsUpdated?.(this.powerUps, this.powerUpDurations, getCountryPowerMeta(this.activeCountry?.id));
    return true;
  }

  triggerStumble() {
    if (this.stumbleTimer > 0) {
      if (!this.isPowerActive('nazar') && !this.isPowerActive('carpet')) {
        this.triggerGameOver();
      }
      return;
    }
    this.stumbleTimer = 3.2;
    this.guardActiveTimer = 8.0;
    this.invulnerableTimer = 0.35;
    this.cameraShake = 0.25;
    this.comboCount = 0;
    this.comboTimer = 0;
    this.guardZOffset = Math.min(this.guardZOffset, 6.2);
    this.sound.playShieldBreak();
    this.sound.playWhistle();
    this.sound.vibrate?.([35, 30, 35]);
    this.ui.onComboChanged?.(0);
    this.ui.onBonusToast?.('⚠️ BEKÇİ YAKLAŞTI!');
  }

  triggerGameOver() {
    this.state = 'gameover';
    this.cameraShake = 0.5;
    this.comboCount = 0;
    this.comboTimer = 0;
    this.ui.onComboChanged?.(0);
    if (this.guard) {
      this.guardZOffset = Math.min(this.guardZOffset, 4.5);
    }
    this.sound.stopMusic();
    this.sound.playCrash();
    this.ui.onStateChanged?.(this.state, {
      score: this.score,
      coins: this.coins,
      distance: Math.floor(this.distance),
      regionName: this.regions[this.regionIndex].name,
      runStats: {
        runCoins: this.coins,
        runDistance: Math.floor(this.distance),
        runJumps: this.runJumps,
        runNearMisses: this.runNearMisses,
        runRegions: this.runRegionsVisited
      }
    });
  }

  smoothstep(edge0, edge1, x) {
    const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
    return t * t * (3 - 2 * t);
  }

  getNightCycleFactors() {
    // 92 sn tam döngü: 0..28s Gündüz -> 28..42s Gün Batımı -> 42..74s Gece -> 74..92s Şafak
    const cycleTime = this.runElapsed % 92;
    let nightFactor = 0;
    if (cycleTime >= 28 && cycleTime < 42) {
      nightFactor = this.smoothstep(28, 42, cycleTime);
    } else if (cycleTime >= 42 && cycleTime < 74) {
      nightFactor = 1;
    } else if (cycleTime >= 74) {
      nightFactor = 1 - this.smoothstep(74, 92, cycleTime);
    }
    const sunsetFactor = Math.sin(Math.PI * nightFactor);
    return { nightFactor, sunsetFactor };
  }

  updateAtmosphereAndWeather(dt) {
    this.runElapsed += dt;
    const { nightFactor, sunsetFactor } = this.getNightCycleFactors();

    if (!this.isNightNotified && nightFactor >= 0.65) {
      this.isNightNotified = true;
      this.ui.onBonusToast?.('🌙 GECE MODU BAŞLADI!');
    } else if (this.isNightNotified && nightFactor <= 0.25) {
      this.isNightNotified = false;
      this.ui.onBonusToast?.('🌅 GÜNEŞ DOĞUYOR!');
    }

    const region = this.regions[this.regionIndex];
    const t = 1 - Math.exp(-2.4 * dt);

    // Bölge renklerini gün batımı ve gece ile harmanla (0 GC ayırması)
    this._tmpColor.setHex(region.skyColor);
    if (sunsetFactor > 0.01) this._tmpColor.lerp(this._tmpColor2.setHex(0xc2410c), sunsetFactor * 0.45);
    this._tmpColor.lerp(this._tmpColor2.setHex(0x070d1f), nightFactor * 0.92);
    this.scene.background.lerp(this._tmpColor, t);

    this._tmpColor.setHex(region.fogColor);
    if (sunsetFactor > 0.01) this._tmpColor.lerp(this._tmpColor2.setHex(0xea580c), sunsetFactor * 0.5);
    this._tmpColor.lerp(this._tmpColor2.setHex(0x0c1730), nightFactor * 0.92);
    this.scene.fog.color.lerp(this._tmpColor, t);
    this.scene.fog.density += (region.fogDensity * (1 + nightFactor * 0.2) - this.scene.fog.density) * t;

    this._tmpColor.setHex(region.sunColor);
    if (sunsetFactor > 0.01) this._tmpColor.lerp(this._tmpColor2.setHex(0xff7b54), sunsetFactor * 0.65);
    this._tmpColor.lerp(this._tmpColor2.setHex(0x93c5fd), nightFactor * 0.85);
    this.sunLight.color.lerp(this._tmpColor, t);
    this.sunLight.intensity += ((1.45 - nightFactor * 0.95) - this.sunLight.intensity) * t;

    this._tmpColor.setHex(0xfffaf0).lerp(this._tmpColor2.setHex(0x3b5998), nightFactor);
    this.hemiLight.color.lerp(this._tmpColor, t);
    this._tmpColor.setHex(region.groundColor).lerp(this._tmpColor2.setHex(0x0f172a), nightFactor * 0.72);
    this.hemiLight.groundColor.lerp(this._tmpColor, t);
    this.hemiLight.intensity += ((0.74 - nightFactor * 0.34) - this.hemiLight.intensity) * t;

    this.rimLight.intensity += ((0.42 + nightFactor * 0.42) - this.rimLight.intensity) * t;
    this.rimLight.color.lerp(this._tmpColor.setHex(nightFactor > 0.4 ? 0x60a5fa : 0xbae6fd), t);

    if (this.factory.cloudMat) {
      this._tmpColor.setHex(0xffffff);
      if (sunsetFactor > 0.01) this._tmpColor.lerp(this._tmpColor2.setHex(0xfdba74), sunsetFactor * 0.6);
      this._tmpColor.lerp(this._tmpColor2.setHex(0x1e293b), nightFactor * 0.9);
      this.factory.cloudMat.color.lerp(this._tmpColor, t);
    }

    if (this.guard?.torchConeMat) {
      this.guard.torchConeMat.opacity = 0.16 + nightFactor * 0.22;
    }

    if (this.skyUniforms) {
      this._tmpColor.setHex(region.skyTopColor);
      if (sunsetFactor > 0.01) this._tmpColor.lerp(this._tmpColor2.setHex(0x4c1d95), sunsetFactor * 0.55);
      this._tmpColor.lerp(this._tmpColor2.setHex(0x040817), nightFactor * 0.95);
      this.skyUniforms.uTopColor.value.lerp(this._tmpColor, t);

      this._tmpColor.setHex(region.skyHorizonColor);
      if (sunsetFactor > 0.01) this._tmpColor.lerp(this._tmpColor2.setHex(0xf97316), sunsetFactor * 0.65);
      this._tmpColor.lerp(this._tmpColor2.setHex(0x102042), nightFactor * 0.95);
      this.skyUniforms.uHorizonColor.value.lerp(this._tmpColor, t);

      this._tmpColor.setHex(region.sunColor);
      if (sunsetFactor > 0.01) this._tmpColor.lerp(this._tmpColor2.setHex(0xfb7185), sunsetFactor * 0.7);
      this.skyUniforms.uSunColor.value.lerp(this._tmpColor, t);
      this.skyUniforms.uNightFactor.value += (nightFactor - this.skyUniforms.uNightFactor.value) * t;
      this.skyDome.position.set(this.playerX, 0, this.playerZ);
    }

    this.updateWeatherStep(dt, region, t);
  }

  updateWeatherStep(dt, region, blendFactor) {
    if (!region || !this.weatherMat) {
      return;
    }
    const targetOpacity = region.weather === 'none' ? 0 : 0.72;
    this.weatherMat.opacity += (targetOpacity - this.weatherMat.opacity) * blendFactor;

    if (this.weatherMat.opacity > 0.02) {
      const isRain = region.weather === 'rain';
      this.weatherMat.size = isRain ? 0.14 : 0.24;
      this.weatherMat.color.setHex(isRain ? 0xa5d8ff : 0xffffff);

      this.weatherPoints.position.set(this.playerX, 0, this.playerZ - 12);
      const posAttr = this.weatherPoints.geometry.getAttribute('position');
      const fallSpeed = isRain ? 22 : 4.5;
      const driftX = isRain ? 0 : Math.sin(performance.now() * 0.002) * 1.4;

      for (let i = 0; i < posAttr.count; i++) {
        let y = posAttr.getY(i) - fallSpeed * dt;
        let x = posAttr.getX(i) + driftX * dt;
        if (y < 0) y = 14;
        if (x > 12) x = -12;
        if (x < -12) x = 12;
        posAttr.setXY(i, x, y);
      }
      posAttr.needsUpdate = true;
    }
  }

  updateCamera(dt) {
    if (this.state === 'ready') {
      const isShop = this.previewMode.startsWith('shop_') || this.previewMode === 'world';
      const isCarpet = this.previewMode === 'shop_carpets';
      const targetCamX = isCarpet ? 0.25 : (isShop ? 0.1 : 0.66);
      const targetCamY = isCarpet ? 2.55 : (isShop ? 1.98 : 1.38);
      const targetCamZ = isCarpet ? 4.30 : (isShop ? 4.25 : 4.08);
      const lookY = isCarpet ? -0.78 : (isShop ? -0.42 : 0.92);

      this.camera.position.x += (targetCamX - this.camera.position.x) * (1 - Math.exp(-6 * dt));
      this.camera.position.y += (targetCamY - this.camera.position.y) * (1 - Math.exp(-6 * dt));
      this.camera.position.z += (targetCamZ - this.camera.position.z) * (1 - Math.exp(-6 * dt));
      this.camera.lookAt(0, lookY, 0);

      this.sunLight.position.set(10, 20, 14);
      this.sunLight.target.position.set(0, 0, 0);
      this.rimLight.position.set(-8, 10, -14);
      this.rimLight.target.position.set(0, 1, 0);
      this.fillLight.position.set(-4.5, 3.2, 6);
      this.fillLight.target.position.set(0, 1.1, 0);
      return;
    }

    const shakeX = this.cameraShake > 0 ? (Math.random() - 0.5) * this.cameraShake : 0;
    const shakeY = this.cameraShake > 0 ? (Math.random() - 0.5) * this.cameraShake : 0;

    const isLowInTunnel =
      this.playerY < 5.10 &&
      !this.isPowerActive('balloon') &&
      this.isNearTunnelForLowCamera();

    const targetCamX = this.playerX * 0.52 + shakeX;
    const baseCamY = isLowInTunnel ? Math.min(this.playerY + 3.25, 3.85) : this.playerY + 4.9;
    const targetCamY = baseCamY + shakeY;
    const desiredCamZOffset = isLowInTunnel ? 8.2 : 10.1;
    this.cameraZOffset += (desiredCamZOffset - this.cameraZOffset) * (1 - Math.exp(-6 * dt));
    const targetCamZ = this.playerZ + this.cameraZOffset;

    this.camera.position.x += (targetCamX - this.camera.position.x) * (1 - Math.exp(-8 * dt));
    this.camera.position.y += (targetCamY - this.camera.position.y) * (1 - Math.exp(-7 * dt));
    this.camera.position.z = targetCamZ;

    this.camera.lookAt(
      this.playerX * 0.35,
      this.playerY + (isLowInTunnel ? 1.1 : 1.25),
      this.playerZ - 10
    );

    this.sunLight.position.set(this.playerX + 12, 24, this.playerZ + 10);
    this.sunLight.target.position.set(this.playerX, 0, this.playerZ - 15);
    this.rimLight.position.set(this.playerX - 10, 12, this.playerZ - 26);
    this.rimLight.target.position.set(this.playerX, 1, this.playerZ);
    this.fillLight.position.set(this.playerX - 5, this.playerY + 4, this.playerZ + 9);
    this.fillLight.target.position.set(this.playerX, this.playerY + 1, this.playerZ);
  }

  emitHudSync() {
    const speedBonusMult = 1 + Math.floor(Math.max(0, this.speed - this.baseSpeed) / 7);
    this.ui.onProgressUpdated?.({
      score: this.score,
      distance: Math.floor(this.distance),
      speedKmh: Math.round(this.speed * 3.6),
      multiplier: speedBonusMult * (this.isPowerActive('multiplier') ? 2 : 1),
      comboCount: this.comboCount,
      regionProgress: this.distanceInRegion / REGION_DURATION_METERS,
      regionName: this.regions[this.regionIndex].name
    });
    this.ui.onCoinsChanged?.(this.coins);
    this.ui.onHoverboardCountChanged?.(this.hoverboards);
    this.ui.onPowerUpsUpdated?.(this.powerUps, this.powerUpDurations, getCountryPowerMeta(this.activeCountry?.id));
    this.ui.onStateChanged?.(this.state);
  }

  destroy() {
    cancelAnimationFrame(this.rafId);
    this.resizeObserver?.disconnect();
    this.input?.destroy();
    this.renderer?.dispose();
  }
}
