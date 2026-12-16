import * as THREE from '../../vendor/three.module.min.js';
import { getCountryById, getCountryJokers } from '../config/countries.js';

/**
 * Harici görsel dosyasına ihtiyaç duymadan Canvas2D üzerinden yüksek çözünürlüklü
 * PBR dokuları (diffuse, bump, roughness, emissive) ve ortam yansıma haritası üretir.
 */
export class TextureFactory {
  constructor() {
    this.cache = new Map();
  }

  getCached(key, builder) {
    if (!this.cache.has(key)) {
      this.cache.set(key, builder());
    }
    return this.cache.get(key);
  }

  makeCanvas(w, h) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    return { canvas, ctx: canvas.getContext('2d') };
  }

  toTexture(canvas, { repeatX = 1, repeatY = 1, isColor = true } = {}) {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = 8;
    if (isColor) {
      tex.colorSpace = THREE.SRGBColorSpace;
    }
    return tex;
  }

  seedRandom(seed) {
    let s = seed % 2147483647;
    if (s <= 0) s += 2147483646;
    return () => {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
  }

  hexToRgb(hex) {
    const c = new THREE.Color(hex);
    return {
      r: Math.round(c.r * 255),
      g: Math.round(c.g * 255),
      b: Math.round(c.b * 255)
    };
  }

  createRoadTextures(regionId, baseColorHex, isWet = false) {
    return this.getCached(`road_${regionId}`, () => {
      const size = 512;
      const { canvas: mapC, ctx: mapCtx } = this.makeCanvas(size, size);
      const { canvas: bumpC, ctx: bumpCtx } = this.makeCanvas(size, size);
      const { canvas: roughC, ctx: roughCtx } = this.makeCanvas(size, size);

      const rgb = this.hexToRgb(baseColorHex);
      const rand = this.seedRandom(regionId.length * 997 + 13);

      // Derz / harç tabanı
      mapCtx.fillStyle = `rgb(${Math.max(0, rgb.r - 36)}, ${Math.max(0, rgb.g - 36)}, ${Math.max(0, rgb.b - 36)})`;
      mapCtx.fillRect(0, 0, size, size);

      bumpCtx.fillStyle = '#202020';
      bumpCtx.fillRect(0, 0, size, size);

      roughCtx.fillStyle = isWet ? '#484848' : '#d2d2d2';
      roughCtx.fillRect(0, 0, size, size);

      const isCobble = regionId === 'marmara' || regionId === 'ege' || regionId === 'guneydoguanadolu';
      if (isCobble) {
        const rows = 14;
        const cols = 10;
        const cellH = size / rows;
        const cellW = size / cols;

        for (let r = 0; r < rows; r++) {
          const xOffset = (r % 2) * (cellW * 0.5);
          for (let c = -1; c <= cols; c++) {
            const x = c * cellW + xOffset + 2;
            const y = r * cellH + 2;
            const w = cellW - 4;
            const h = cellH - 4;
            const jitter = Math.round((rand() - 0.5) * 32);

            const sr = Math.min(255, Math.max(0, rgb.r + jitter));
            const sg = Math.min(255, Math.max(0, rgb.g + jitter));
            const sb = Math.min(255, Math.max(0, rgb.b + jitter));

            mapCtx.fillStyle = `rgb(${sr},${sg},${sb})`;
            this.roundRect(mapCtx, x, y, w, h, 5);
            mapCtx.fill();

            const bVal = 175 + Math.round((rand() - 0.5) * 55);
            bumpCtx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
            this.roundRect(bumpCtx, x, y, w, h, 5);
            bumpCtx.fill();

            const rVal = isWet ? 70 + Math.round(rand() * 70) : 165 + Math.round(rand() * 55);
            roughCtx.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
            this.roundRect(roughCtx, x, y, w, h, 5);
            roughCtx.fill();
          }
        }
      } else {
        // Doğal taş / asfalt / kum dokusu ve ince çatlak taneleri
        mapCtx.fillStyle = `rgb(${rgb.r},${rgb.g},${rgb.b})`;
        mapCtx.fillRect(0, 0, size, size);
        bumpCtx.fillStyle = '#909090';
        bumpCtx.fillRect(0, 0, size, size);

        for (let i = 0; i < 3200; i++) {
          const x = rand() * size;
          const y = rand() * size;
          const s = 1 + rand() * 3.5;
          const delta = Math.round((rand() - 0.5) * 38);
          mapCtx.fillStyle = `rgba(${Math.max(0, rgb.r + delta)},${Math.max(0, rgb.g + delta)},${Math.max(0, rgb.b + delta)},0.55)`;
          mapCtx.fillRect(x, y, s, s);

          const b = 120 + Math.round((rand() - 0.5) * 90);
          bumpCtx.fillStyle = `rgb(${b},${b},${b})`;
          bumpCtx.fillRect(x, y, s, s);
        }

        if (isWet) {
          // Karadeniz için ıslak su birikintisi parlamaları
          for (let p = 0; p < 10; p++) {
            const px = rand() * size;
            const py = rand() * size;
            const pr = 35 + rand() * 60;
            const grad = roughCtx.createRadialGradient(px, py, 4, px, py, pr);
            grad.addColorStop(0, 'rgba(18,18,18,0.95)');
            grad.addColorStop(1, 'rgba(150,150,150,0)');
            roughCtx.fillStyle = grad;
            roughCtx.beginPath();
            roughCtx.arc(px, py, pr, 0, Math.PI * 2);
            roughCtx.fill();
          }
        }
      }

      return {
        map: this.toTexture(mapC, { repeatX: 2, repeatY: 6, isColor: true }),
        bumpMap: this.toTexture(bumpC, { repeatX: 2, repeatY: 6, isColor: false }),
        roughnessMap: this.toTexture(roughC, { repeatX: 2, repeatY: 6, isColor: false })
      };
    });
  }

  createCurbTextures(baseColorHex) {
    return this.getCached(`curb_${baseColorHex}`, () => {
      const size = 256;
      const { canvas: mapC, ctx: mapCtx } = this.makeCanvas(size, size);
      const { canvas: bumpC, ctx: bumpCtx } = this.makeCanvas(size, size);
      const rgb = this.hexToRgb(baseColorHex);
      const rand = this.seedRandom(baseColorHex + 71);

      mapCtx.fillStyle = `rgb(${Math.max(0, rgb.r - 28)},${Math.max(0, rgb.g - 28)},${Math.max(0, rgb.b - 28)})`;
      mapCtx.fillRect(0, 0, size, size);
      bumpCtx.fillStyle = '#303030';
      bumpCtx.fillRect(0, 0, size, size);

      const rows = 8;
      const cols = 4;
      const ch = size / rows;
      const cw = size / cols;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const j = Math.round((rand() - 0.5) * 20);
          mapCtx.fillStyle = `rgb(${Math.min(255, Math.max(0, rgb.r + j))},${Math.min(255, Math.max(0, rgb.g + j))},${Math.min(255, Math.max(0, rgb.b + j))})`;
          mapCtx.fillRect(c * cw + 2, r * ch + 2, cw - 4, ch - 4);
          bumpCtx.fillStyle = '#c8c8c8';
          bumpCtx.fillRect(c * cw + 2, r * ch + 2, cw - 4, ch - 4);
        }
      }

      return {
        map: this.toTexture(mapC, { repeatX: 1, repeatY: 8, isColor: true }),
        bumpMap: this.toTexture(bumpC, { repeatX: 1, repeatY: 8, isColor: false })
      };
    });
  }

  createBuildingFacadeTextures(wallHex, accentHex) {
    return this.getCached(`facade_${wallHex}_${accentHex}`, () => {
      const w = 256;
      const h = 512;
      const { canvas: mapC, ctx: mapCtx } = this.makeCanvas(w, h);
      const { canvas: emC, ctx: emCtx } = this.makeCanvas(w, h);
      const { canvas: bumpC, ctx: bumpCtx } = this.makeCanvas(w, h);

      const rgb = this.hexToRgb(wallHex);
      const rand = this.seedRandom(wallHex + accentHex);

      mapCtx.fillStyle = `rgb(${rgb.r},${rgb.g},${rgb.b})`;
      mapCtx.fillRect(0, 0, w, h);
      emCtx.fillStyle = '#000000';
      emCtx.fillRect(0, 0, w, h);
      bumpCtx.fillStyle = '#888888';
      bumpCtx.fillRect(0, 0, w, h);

      // Taş/sıva dokusu ve yatay kat silmeleri
      for (let y = 0; y < h; y += 24) {
        mapCtx.fillStyle = 'rgba(0,0,0,0.06)';
        mapCtx.fillRect(0, y, w, 2);
      }

      // Kat pencereleri
      for (let row = 0; row < 4; row++) {
        const wy = 40 + row * 95;
        for (let col = 0; col < 3; col++) {
          const wx = 26 + col * 74;
          const lit = rand() > 0.35;

          // Pencere pervazı
          mapCtx.fillStyle = '#f5f0e6';
          mapCtx.fillRect(wx - 4, wy - 4, 52, 68);
          bumpCtx.fillStyle = '#d8d8d8';
          bumpCtx.fillRect(wx - 4, wy - 4, 52, 68);

          // Cam içi
          mapCtx.fillStyle = lit ? '#ffdf8e' : '#263849';
          mapCtx.fillRect(wx, wy, 44, 60);
          bumpCtx.fillStyle = '#383838';
          bumpCtx.fillRect(wx, wy, 44, 60);

          if (lit) {
            emCtx.fillStyle = '#ffb84d';
            emCtx.fillRect(wx + 2, wy + 2, 40, 56);
          }

          // Pencere kayıtları
          mapCtx.fillStyle = '#ffffff';
          mapCtx.fillRect(wx + 20, wy, 4, 60);
          mapCtx.fillRect(wx, wy + 28, 44, 4);
          emCtx.fillStyle = '#000000';
          emCtx.fillRect(wx + 20, wy, 4, 60);
          emCtx.fillRect(wx, wy + 28, 44, 4);
        }
      }

      // Zemin kat dükkan tentesi
      const acc = this.hexToRgb(accentHex);
      mapCtx.fillStyle = `rgb(${acc.r},${acc.g},${acc.b})`;
      mapCtx.fillRect(0, h - 84, w, 84);
      mapCtx.fillStyle = 'rgba(255,255,255,0.22)';
      for (let sx = 0; sx < w; sx += 32) {
        mapCtx.fillRect(sx, h - 84, 16, 22);
      }

      return {
        map: this.toTexture(mapC, { isColor: true }),
        emissiveMap: this.toTexture(emC, { isColor: true }),
        bumpMap: this.toTexture(bumpC, { isColor: false })
      };
    });
  }

  createKilimTexture(palette = null) {
    const p = palette || {
      base: '#9b1c1c',
      border: '#f59e0b',
      innerBorder: '#1e3a5f',
      diamond: '#1e3a5f',
      core: '#fbbf24',
      fringe: '#f5f0e1'
    };
    const key = `kilim_${p.base}_${p.border}_${p.core}`;
    return this.getCached(key, () => {
      const w = 256;
      const h = 512;
      const { canvas, ctx } = this.makeCanvas(w, h);

      ctx.fillStyle = p.base;
      ctx.fillRect(0, 0, w, h);

      // Dış bordür
      ctx.strokeStyle = p.border;
      ctx.lineWidth = 14;
      ctx.strokeRect(18, 22, w - 36, h - 44);

      ctx.strokeStyle = p.innerBorder;
      ctx.lineWidth = 8;
      ctx.strokeRect(34, 38, w - 68, h - 76);

      // Geleneksel Anadolu göbek madalyonları
      for (const cy of [140, 256, 372]) {
        ctx.fillStyle = p.diamond;
        ctx.beginPath();
        ctx.moveTo(w / 2, cy - 52);
        ctx.lineTo(w / 2 + 54, cy);
        ctx.lineTo(w / 2, cy + 52);
        ctx.lineTo(w / 2 - 54, cy);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = p.core;
        ctx.beginPath();
        ctx.moveTo(w / 2, cy - 28);
        ctx.lineTo(w / 2 + 28, cy);
        ctx.lineTo(w / 2, cy + 28);
        ctx.lineTo(w / 2 - 28, cy);
        ctx.closePath();
        ctx.fill();
      }

      // Saçak uçları
      ctx.fillStyle = p.fringe;
      for (let x = 10; x < w - 10; x += 12) {
        ctx.fillRect(x, 0, 5, 16);
        ctx.fillRect(x, h - 16, 5, 16);
      }

      return this.toTexture(canvas, { isColor: true });
    });
  }

  createCoinTextures() {
    return this.getCached('coinTex', () => {
      const size = 256;
      const { canvas: mapC, ctx: mapCtx } = this.makeCanvas(size, size);
      const { canvas: bumpC, ctx: bumpCtx } = this.makeCanvas(size, size);

      const grad = mapCtx.createRadialGradient(90, 85, 12, 128, 128, 128);
      grad.addColorStop(0, '#fff7b2');
      grad.addColorStop(0.55, '#f5b922');
      grad.addColorStop(1, '#b87708');
      mapCtx.fillStyle = grad;
      mapCtx.fillRect(0, 0, size, size);

      bumpCtx.fillStyle = '#909090';
      bumpCtx.fillRect(0, 0, size, size);

      // Kabartmalı dış çember
      mapCtx.strokeStyle = '#ffe57f';
      mapCtx.lineWidth = 14;
      mapCtx.beginPath();
      mapCtx.arc(128, 128, 102, 0, Math.PI * 2);
      mapCtx.stroke();

      bumpCtx.strokeStyle = '#ffffff';
      bumpCtx.lineWidth = 14;
      bumpCtx.beginPath();
      bumpCtx.arc(128, 128, 102, 0, Math.PI * 2);
      bumpCtx.stroke();

      // Merkez yıldız kabartması
      this.drawStar(mapCtx, 128, 128, 5, 52, 22, '#fff099');
      this.drawStar(bumpCtx, 128, 128, 5, 52, 22, '#ffffff');

      return {
        map: this.toTexture(mapC, { isColor: true }),
        bumpMap: this.toTexture(bumpC, { isColor: false })
      };
    });
  }

  createBarrierStripeTexture() {
    return this.getCached('barrierStripe', () => {
      const w = 256;
      const h = 128;
      const { canvas, ctx } = this.makeCanvas(w, h);
      ctx.fillStyle = '#f97316';
      ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = '#f8fafc';
      for (let x = -h; x < w + h; x += 64) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + 32, 0);
        ctx.lineTo(x + 32 + h, h);
        ctx.lineTo(x + h, h);
        ctx.closePath();
        ctx.fill();
      }
      return this.toTexture(canvas, { isColor: true });
    });
  }

  createTaxiSideTexture() {
    return this.getCached('taxiSide', () => {
      const w = 512;
      const h = 128;
      const { canvas, ctx } = this.makeCanvas(w, h);
      ctx.fillStyle = '#f5b800';
      ctx.fillRect(0, 0, w, h);

      // Siyah-beyaz klasik İstanbul taksi dama şeridi
      const sq = 16;
      for (let x = 40; x < w - 40; x += sq) {
        for (let r = 0; r < 2; r++) {
          ctx.fillStyle = ((x / sq + r) % 2 === 0) ? '#111827' : '#ffffff';
          ctx.fillRect(x, 54 + r * sq, sq, sq);
        }
      }
      return this.toTexture(canvas, { isColor: true });
    });
  }

  createTramSignTexture() {
    return this.getCached('tramSign', () => {
      const w = 256;
      const h = 64;
      const { canvas, ctx } = this.makeCanvas(w, h);
      ctx.fillStyle = '#7f1d1d';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#fef3c7';
      ctx.lineWidth = 4;
      ctx.strokeRect(4, 4, w - 8, h - 8);
      ctx.fillStyle = '#fef3c7';
      ctx.font = 'bold 24px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('TAKSİM - TÜNEL', w / 2, h / 2);
      return this.toTexture(canvas, { isColor: true });
    });
  }

  createTurkishFlagTexture() {
    return this.createFlagTexture('tr');
  }

  createFlagTexture(countryId = 'tr') {
    const country = getCountryById(countryId);
    const key = `flag_${country.id}`;
    return this.getCached(key, () => {
      const w = 512;
      const h = 340;
      const { canvas, ctx } = this.makeCanvas(w, h);
      const s = country.flagSpec || { type: 'tr' };

      switch (s.type) {
        case 'tr':
          ctx.fillStyle = '#e30a17';
          ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(170, h / 2, 85, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#e30a17';
          ctx.beginPath();
          ctx.arc(192, h / 2, 68, 0, Math.PI * 2);
          ctx.fill();
          this.drawStarRotated(ctx, 276, h / 2, 5, 42, 16, '#ffffff', Math.PI);
          break;
        case 'az':
          ctx.fillStyle = '#00b5e2';
          ctx.fillRect(0, 0, w, h / 3);
          ctx.fillStyle = '#ef3340';
          ctx.fillRect(0, h / 3, w, h / 3 + 1);
          ctx.fillStyle = '#509e2f';
          ctx.fillRect(0, (h * 2) / 3, w, h / 3 + 1);
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(238, h / 2, 46, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ef3340';
          ctx.beginPath();
          ctx.arc(252, h / 2, 37, 0, Math.PI * 2);
          ctx.fill();
          this.drawStar(ctx, 298, h / 2, 8, 22, 11, '#ffffff');
          break;
        case 'v_stripes':
          for (let i = 0; i < 3; i++) {
            ctx.fillStyle = s.colors[i];
            ctx.fillRect((w / 3) * i, 0, w / 3 + 2, h);
          }
          break;
        case 'h_stripes':
          for (let i = 0; i < 3; i++) {
            ctx.fillStyle = s.colors[i];
            ctx.fillRect(0, (h / 3) * i, w, h / 3 + 2);
          }
          if (s.emblem === 'eg') {
            ctx.fillStyle = '#c09300';
            ctx.fillRect(w / 2 - 22, h / 2 - 36, 44, 72);
          } else if (s.emblem === 'in') {
            ctx.strokeStyle = '#000080';
            ctx.lineWidth = 8;
            ctx.beginPath();
            ctx.arc(w / 2, h / 2, 38, 0, Math.PI * 2);
            ctx.stroke();
            ctx.fillStyle = '#000080';
            ctx.beginPath();
            ctx.arc(w / 2, h / 2, 10, 0, Math.PI * 2);
            ctx.fill();
          }
          break;
        case 'es':
          ctx.fillStyle = '#aa151b';
          ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = '#f1bf00';
          ctx.fillRect(0, h * 0.25, w, h * 0.5);
          ctx.fillStyle = '#aa151b';
          ctx.fillRect(112, h * 0.35, 58, 92);
          break;
        case 'jp':
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = '#bc002d';
          ctx.beginPath();
          ctx.arc(w / 2, h / 2, 95, 0, Math.PI * 2);
          ctx.fill();
          break;
        case 'kr':
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = '#cd2e3a';
          ctx.beginPath();
          ctx.arc(w / 2, h / 2, 82, Math.PI, 0);
          ctx.fill();
          ctx.fillStyle = '#0047a0';
          ctx.beginPath();
          ctx.arc(w / 2, h / 2, 82, 0, Math.PI);
          ctx.fill();
          ctx.fillStyle = '#cd2e3a';
          ctx.beginPath();
          ctx.arc(w / 2 - 41, h / 2, 41, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#0047a0';
          ctx.beginPath();
          ctx.arc(w / 2 + 41, h / 2, 41, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#111827';
          for (const [bx, by, rot] of [[105, 76, -0.58], [407, 264, -0.58], [407, 76, 0.58], [105, 264, 0.58]]) {
            ctx.save();
            ctx.translate(bx, by);
            ctx.rotate(rot);
            for (const oy of [-18, 0, 18]) ctx.fillRect(-36, oy - 5, 72, 10);
            ctx.restore();
          }
          break;
        case 'uk':
          this.drawUnionJack(ctx, 0, 0, w, h);
          break;
        case 'au':
          ctx.fillStyle = '#00008b';
          ctx.fillRect(0, 0, w, h);
          this.drawUnionJack(ctx, 0, 0, w * 0.48, h * 0.5);
          this.drawStar(ctx, w * 0.24, h * 0.75, 7, 28, 13, '#ffffff');
          for (const [sx, sy] of [[0.72, 0.26], [0.85, 0.42], [0.74, 0.72], [0.64, 0.45]]) {
            this.drawStar(ctx, w * sx, h * sy, 7, 15, 7, '#ffffff');
          }
          break;
        case 'gr':
          ctx.fillStyle = '#0d5eaf';
          ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = '#ffffff';
          for (let i = 1; i < 9; i += 2) {
            ctx.fillRect(0, (h / 9) * i, w, h / 9 + 1);
          }
          ctx.fillStyle = '#0d5eaf';
          ctx.fillRect(0, 0, w * 0.39, (h * 5) / 9);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(w * 0.16, 0, w * 0.07, (h * 5) / 9);
          ctx.fillRect(0, (h * 2) / 9, w * 0.39, h / 9);
          break;
        case 'us':
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = '#b22234';
          for (let i = 0; i < 13; i += 2) {
            ctx.fillRect(0, (h / 13) * i, w, h / 13 + 1);
          }
          ctx.fillStyle = '#3c3b6e';
          ctx.fillRect(0, 0, w * 0.42, (h * 7) / 13);
          for (let r = 0; r < 4; r++) {
            for (let c = 0; c < 5; c++) {
              this.drawStar(ctx, 22 + c * 42, 22 + r * 42, 5, 9, 4, '#ffffff');
            }
          }
          break;
        case 'br':
          ctx.fillStyle = '#009c3b';
          ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = '#ffdf00';
          ctx.beginPath();
          ctx.moveTo(w / 2, 30);
          ctx.lineTo(w - 42, h / 2);
          ctx.lineTo(w / 2, h - 30);
          ctx.lineTo(42, h / 2);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#002776';
          ctx.beginPath();
          ctx.arc(w / 2, h / 2, 74, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 14;
          ctx.beginPath();
          ctx.moveTo(w / 2 - 70, h / 2 - 12);
          ctx.quadraticCurveTo(w / 2, h / 2 - 28, w / 2 + 70, h / 2 + 16);
          ctx.stroke();
          break;
        case 'cn':
        default:
          ctx.fillStyle = '#de2910';
          ctx.fillRect(0, 0, w, h);
          this.drawStar(ctx, 118, 108, 5, 44, 17, '#ffde00');
          for (const [sx, sy] of [[204, 58], [232, 96], [232, 144], [204, 182]]) {
            this.drawStar(ctx, sx, sy, 5, 16, 6.5, '#ffde00');
          }
          break;
      }

      // Yumuşak kumaş dalga ışığı
      const wave = ctx.createLinearGradient(0, 0, w, 0);
      wave.addColorStop(0.0, 'rgba(0,0,0,0.12)');
      wave.addColorStop(0.28, 'rgba(255,255,255,0.10)');
      wave.addColorStop(0.60, 'rgba(0,0,0,0.10)');
      wave.addColorStop(0.85, 'rgba(255,255,255,0.08)');
      wave.addColorStop(1.0, 'rgba(0,0,0,0.12)');
      ctx.fillStyle = wave;
      ctx.fillRect(0, 0, w, h);

      return this.toTexture(canvas, { isColor: true });
    });
  }

  drawUnionJack(ctx, x, y, w, h) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    ctx.fillStyle = '#012169';
    ctx.fillRect(x, y, w, h);

    const diag = Math.max(w, h) * 0.14;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = diag;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + w, y + h);
    ctx.moveTo(x + w, y);
    ctx.lineTo(x, y + h);
    ctx.stroke();

    ctx.strokeStyle = '#c8102e';
    ctx.lineWidth = diag * 0.55;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + w, y + h);
    ctx.moveTo(x + w, y);
    ctx.lineTo(x, y + h);
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x + w / 2 - w * 0.11, y, w * 0.22, h);
    ctx.fillRect(x, y + h / 2 - h * 0.16, w, h * 0.32);

    ctx.fillStyle = '#c8102e';
    ctx.fillRect(x + w / 2 - w * 0.065, y, w * 0.13, h);
    ctx.fillRect(x, y + h / 2 - h * 0.095, w, h * 0.19);
    ctx.restore();
  }

  createFaceTexture(variant = 'runner') {
    return this.getCached(`face_v2_${variant}`, () => {
      const w = 512;
      const h = 256;
      const { canvas, ctx } = this.makeCanvas(w, h);

      // Doğal sıcak ten rengi ve elmacık/çene derinlik gradyanı
      const skinTop = variant === 'guard' ? '#e8b38c' : '#f4c6a4';
      const skinBot = variant === 'guard' ? '#d49870' : '#e5b08a';
      const baseGrad = ctx.createLinearGradient(0, 0, 0, h);
      baseGrad.addColorStop(0, skinTop);
      baseGrad.addColorStop(0.55, skinTop);
      baseGrad.addColorStop(1, skinBot);
      ctx.fillStyle = baseGrad;
      ctx.fillRect(0, 0, w, h);

      // Arka ve yan saç tabanı (yumuşak geçişli favori çizgisi)
      const hairColor = variant === 'guard' ? '#241c18' : '#2f1e13';
      ctx.fillStyle = hairColor;
      ctx.fillRect(0, 0, 136, h * 0.66);
      ctx.fillRect(w - 136, 0, 136, h * 0.66);
      ctx.fillRect(0, 0, w, 54);

      // Favori uzantıları (kulak önü)
      ctx.fillRect(136, 54, 24, 62);
      ctx.fillRect(w - 160, 54, 24, 62);

      // Yüz kontürü ve elmacık altı yumuşak gölgeleme
      for (const cx of [200, 312]) {
        const cheek = ctx.createRadialGradient(cx, 152, 4, cx, 152, 34);
        cheek.addColorStop(0, 'rgba(206, 98, 74, 0.22)');
        cheek.addColorStop(1, 'rgba(206, 98, 74, 0)');
        ctx.fillStyle = cheek;
        ctx.fillRect(cx - 36, 116, 72, 72);
      }

      // 3D gözlerin arkasına doğal göz çukuru derinliği (göz yuvası AO gölgesi)
      for (const ex of [224, 288]) {
        const socket = ctx.createRadialGradient(ex, 124, 3, ex, 124, 22);
        socket.addColorStop(0, 'rgba(92, 54, 40, 0.34)');
        socket.addColorStop(1, 'rgba(92, 54, 40, 0)');
        ctx.fillStyle = socket;
        ctx.fillRect(ex - 24, 100, 48, 48);
      }

      // Bekçi için hafif kirli sakal gölgesi + gerçekçi dudak tonu
      if (variant === 'guard') {
        const beardGrad = ctx.createRadialGradient(256, 182, 10, 256, 182, 74);
        beardGrad.addColorStop(0, 'rgba(30, 22, 18, 0.22)');
        beardGrad.addColorStop(1, 'rgba(30, 22, 18, 0)');
        ctx.fillStyle = beardGrad;
        ctx.fillRect(180, 140, 152, 90);
      }

      // Doğal üst ve alt dudak kıvrımı
      ctx.fillStyle = variant === 'guard' ? '#b86c58' : '#c97865';
      ctx.beginPath();
      ctx.ellipse(256, 174, 18, 5.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(110, 48, 36, 0.55)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(239, 174);
      ctx.quadraticCurveTo(256, 177, 273, 174);
      ctx.stroke();

      return this.toTexture(canvas, { isColor: true });
    });
  }

  createBekciVestTexture() {
    return this.getCached('bekciVest', () => {
      const w = 512;
      const h = 128;
      const { canvas, ctx } = this.makeCanvas(w, h);
      ctx.fillStyle = '#eab308';
      ctx.fillRect(0, 0, w, h);

      // Reflektör gümüş şeritler
      ctx.fillStyle = '#f1f5f9';
      ctx.fillRect(0, 14, w, 14);
      ctx.fillRect(0, h - 28, w, 14);

      ctx.fillStyle = '#0f172a';
      ctx.font = '900 38px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('BEKÇİ', w * 0.25, h / 2);
      ctx.fillText('BEKÇİ', w * 0.75, h / 2);
      return this.toTexture(canvas, { isColor: true });
    });
  }

  createSoftParticleTexture() {
    return this.getCached('softParticle', () => {
      const size = 64;
      const { canvas, ctx } = this.makeCanvas(size, size);
      const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
      grad.addColorStop(0, 'rgba(255,255,255,1)');
      grad.addColorStop(0.5, 'rgba(255,255,255,0.6)');
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);
      return this.toTexture(canvas, { isColor: true });
    });
  }

  createLaneDashTexture() {
    return this.getCached('laneDash', () => {
      const { canvas, ctx } = this.makeCanvas(16, 64);
      ctx.clearRect(0, 0, 16, 64);
      ctx.fillStyle = 'rgba(248, 250, 252, 0.72)';
      ctx.fillRect(0, 12, 16, 36);
      return this.toTexture(canvas, { repeatX: 1, repeatY: 5, isColor: true });
    });
  }

  createFabricBumpTexture() {
    return this.getCached('fabricBump_v2', () => {
      const size = 128;
      const { canvas, ctx } = this.makeCanvas(size, size);
      ctx.fillStyle = '#7f7f7f';
      ctx.fillRect(0, 0, size, size);
      for (let y = 0; y < size; y += 3) {
        for (let x = 0; x < size; x += 3) {
          const weave = ((x + y) % 6 === 0) ? 168 : ((x % 6 === 0) ? 132 : 96);
          ctx.fillStyle = `rgb(${weave},${weave},${weave})`;
          ctx.fillRect(x, y, 2, 2);
        }
      }
      return this.toTexture(canvas, { repeatX: 6, repeatY: 6, isColor: false });
    });
  }

  createSneakerUpperTexture() {
    return this.getCached('sneakerUpper', () => {
      const size = 256;
      const { canvas, ctx } = this.makeCanvas(size, size);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(0, 0, size, size);

      // Nefes alabilen file (mesh) dokusu
      ctx.fillStyle = 'rgba(100, 116, 139, 0.14)';
      for (let y = 0; y < size; y += 8) {
        for (let x = (y % 16 === 0 ? 0 : 4); x < size; x += 8) {
          ctx.fillRect(x, y, 3, 3);
        }
      }

      // Yan hız şeridi ve dikiş hatları
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.20)';
      ctx.lineWidth = 4;
      ctx.strokeRect(12, 18, size - 24, size - 36);
      return this.toTexture(canvas, { isColor: true });
    });
  }

  createTunnelWallTextures() {
    return this.getCached('tunnelWall', () => {
      const size = 256;
      const { canvas: mapC, ctx: mapCtx } = this.makeCanvas(size, size);
      const { canvas: emC, ctx: emCtx } = this.makeCanvas(size, size);
      const { canvas: bumpC, ctx: bumpCtx } = this.makeCanvas(size, size);

      mapCtx.fillStyle = '#475569';
      mapCtx.fillRect(0, 0, size, size);
      emCtx.fillStyle = '#000000';
      emCtx.fillRect(0, 0, size, size);
      bumpCtx.fillStyle = '#707070';
      bumpCtx.fillRect(0, 0, size, size);

      // Alt koyu beton kaide
      mapCtx.fillStyle = '#1e293b';
      mapCtx.fillRect(0, 184, size, 72);
      bumpCtx.fillStyle = '#a0a0a0';
      bumpCtx.fillRect(0, 184, size, 72);

      // Tünel içi parlak beyaz-gri fayans karoları
      mapCtx.fillStyle = '#cbd5e1';
      mapCtx.fillRect(0, 38, size, 126);
      bumpCtx.fillStyle = '#c8c8c8';
      bumpCtx.fillRect(0, 38, size, 126);

      mapCtx.strokeStyle = 'rgba(15, 23, 42, 0.16)';
      mapCtx.lineWidth = 2;
      bumpCtx.strokeStyle = '#383838';
      bumpCtx.lineWidth = 2;
      for (let y = 38; y <= 164; y += 21) {
        mapCtx.beginPath();
        mapCtx.moveTo(0, y);
        mapCtx.lineTo(size, y);
        mapCtx.stroke();
        bumpCtx.beginPath();
        bumpCtx.moveTo(0, y);
        bumpCtx.lineTo(size, y);
        bumpCtx.stroke();
      }
      for (let x = 0; x <= size; x += 42) {
        mapCtx.beginPath();
        mapCtx.moveTo(x, 38);
        mapCtx.lineTo(x, 164);
        mapCtx.stroke();
      }

      // Parlayan turuncu-sarı tünel güvenlik reflektörü şeridi
      mapCtx.fillStyle = '#f59e0b';
      mapCtx.fillRect(0, 166, size, 14);
      emCtx.fillStyle = '#fb923c';
      emCtx.fillRect(8, 169, size - 16, 8);

      return {
        map: this.toTexture(mapC, { repeatX: 6, repeatY: 1, isColor: true }),
        emissiveMap: this.toTexture(emC, { repeatX: 6, repeatY: 1, isColor: true }),
        bumpMap: this.toTexture(bumpC, { repeatX: 6, repeatY: 1, isColor: false })
      };
    });
  }

  createTunnelSignTexture() {
    return this.getCached('tunnelSign', () => {
      const w = 512;
      const h = 128;
      const { canvas, ctx } = this.makeCanvas(w, h);

      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, w, h);

      // Sol ve sağ sarı-siyah ikaz şeritleri
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(8, 8, w - 16, h - 16);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(16, 16, w - 32, h - 32);

      for (const sx of [24, w - 58]) {
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(sx, 28, 34, 72);
        ctx.fillStyle = '#0f172a';
        ctx.font = 'bold 42px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('!', sx + 17, 66);
      }

      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 40px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('TÜNEL GEÇİDİ', w / 2, 50);

      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 24px sans-serif';
      ctx.fillText('4.5m  •  BALONLA ÜSTTEN UÇ!', w / 2, 88);

      return this.toTexture(canvas, { isColor: true });
    });
  }

  createEnvironmentReflectionMap(renderer) {
    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();

    const envScene = new THREE.Scene();
    const skyGeo = new THREE.SphereGeometry(20, 24, 16);
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      uniforms: {},
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vWorldPos = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec3 vWorldPos;
        void main() {
          float h = normalize(vWorldPos).y;
          vec3 skyTop = vec3(0.22, 0.54, 0.92);
          vec3 horizon = vec3(0.95, 0.90, 0.80);
          vec3 ground = vec3(0.28, 0.25, 0.22);
          vec3 col = h > 0.0
            ? mix(horizon, skyTop, pow(h, 0.55))
            : mix(horizon, ground, pow(-h, 0.5));
          gl_FragColor = vec4(col, 1.0);
        }
      `
    });

    envScene.add(new THREE.Mesh(skyGeo, skyMat));
    const renderTarget = pmrem.fromScene(envScene, 0.04);
    pmrem.dispose();
    skyGeo.dispose();
    skyMat.dispose();
    return renderTarget.texture;
  }

  /**
   * Gerçekçi cam Nazar Boncuğu ve her ülkenin kültürel koruma tılsımı madalyon dokusunu üretir.
   */
  createCharmBadgeTexture(countryId = 'tr') {
    const jokers = getCountryJokers(countryId);
    const style = jokers.nazar.shieldStyle || 'nazar';
    return this.getCached(`charm_${countryId}_${style}`, () => {
      const size = 512;
      const cx = size / 2;
      const cy = size / 2;
      const { canvas, ctx } = this.makeCanvas(size, size);

      const drawConcentricRings = (rings) => {
        for (const [r, color] of rings) {
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.fill();
        }
      };

      switch (style) {
        case 'nazar':
        case 'nazar_mati': {
          // Gerçek el dökümü cam Nazar Boncuğu katmanları
          const glassGrad = ctx.createRadialGradient(cx - 42, cy - 42, 30, cx, cy, 250);
          glassGrad.addColorStop(0, style === 'nazar_mati' ? '#1d4ed8' : '#0369a1');
          glassGrad.addColorStop(0.75, style === 'nazar_mati' ? '#0f3c91' : '#023e8a');
          glassGrad.addColorStop(1, '#081b4b');
          ctx.fillStyle = glassGrad;
          ctx.fillRect(0, 0, size, size);

          // Dış koyu cam kenar parıltısı ve kalın beyaz / turkuaz / siyah göz katmanları
          drawConcentricRings([
            [216, '#024594'],
            [168, '#ffffff'],
            [118, '#38bdf8'],
            [92, '#0ea5e9'],
            [62, '#090d1a']
          ]);

          // Göz bebeği merkezine minik lacivert iris hare
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.arc(cx, cy, 66, 0, Math.PI * 2);
          ctx.stroke();
          break;
        }
        case 'horus': {
          ctx.fillStyle = '#0f294a';
          ctx.fillRect(0, 0, size, size);
          drawConcentricRings([[232, '#d97706'], [212, '#0284c7'], [178, '#0f172a']]);
          // Antik Mısır Horus'un Gözü sembolü
          ctx.strokeStyle = '#fbbf24';
          ctx.lineWidth = 18;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(118, 224);
          ctx.quadraticCurveTo(256, 152, 388, 220);
          ctx.moveTo(148, 248);
          ctx.quadraticCurveTo(256, 198, 366, 248);
          ctx.quadraticCurveTo(256, 304, 148, 248);
          ctx.stroke();
          ctx.fillStyle = '#38bdf8';
          ctx.beginPath();
          ctx.arc(cx, 248, 36, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#090d1a';
          ctx.beginPath();
          ctx.arc(cx, 248, 18, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(256, 294);
          ctx.lineTo(240, 382);
          ctx.moveTo(278, 292);
          ctx.quadraticCurveTo(334, 344, 356, 376);
          ctx.stroke();
          break;
        }
        case 'omamori': {
          ctx.fillStyle = '#991b1b';
          ctx.fillRect(0, 0, size, size);
          drawConcentricRings([[234, '#fbbf24'], [212, '#dc2626'], [178, '#fffbeb']]);
          ctx.fillStyle = '#bc002d';
          ctx.beginPath();
          ctx.arc(cx, cy, 88, 0, Math.PI * 2);
          ctx.fill();
          // Torii kemeri silueti
          ctx.fillStyle = '#fbbf24';
          ctx.fillRect(160, 178, 192, 22);
          ctx.fillRect(178, 220, 156, 16);
          ctx.fillRect(194, 188, 20, 134);
          ctx.fillRect(298, 188, 20, 134);
          break;
        }
        case 'jade_bi': {
          ctx.fillStyle = '#064e3b';
          ctx.fillRect(0, 0, size, size);
          drawConcentricRings([[232, '#fbbf24'], [208, '#10b981'], [150, '#047857'], [90, '#fbbf24'], [68, '#0f172a']]);
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 10;
          ctx.strokeRect(216, 216, 80, 80);
          break;
        }
        case 'taegeuk': {
          ctx.fillStyle = '#f8fafc';
          ctx.fillRect(0, 0, size, size);
          drawConcentricRings([[236, '#0047a0'], [214, '#ffffff']]);
          ctx.fillStyle = '#cd2e3a';
          ctx.beginPath();
          ctx.arc(cx, cy, 128, Math.PI, 0);
          ctx.fill();
          ctx.fillStyle = '#0047a0';
          ctx.beginPath();
          ctx.arc(cx, cy, 128, 0, Math.PI);
          ctx.fill();
          ctx.fillStyle = '#cd2e3a';
          ctx.beginPath();
          ctx.arc(cx - 64, cy, 64, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#0047a0';
          ctx.beginPath();
          ctx.arc(cx + 64, cy, 64, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case 'usa_shield': {
          drawConcentricRings([[256, '#b22234'], [205, '#ffffff'], [155, '#b22234'], [108, '#3c3b6e']]);
          this.drawStar(ctx, cx, cy, 5, 82, 33, '#ffffff');
          break;
        }
        case 'mandala': {
          drawConcentricRings([[256, '#ff9933'], [216, '#ffffff'], [178, '#138808'], [134, '#000080']]);
          for (let i = 0; i < 12; i++) {
            const ang = (i / 12) * Math.PI * 2;
            ctx.strokeStyle = '#fbbf24';
            ctx.lineWidth = 8;
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.lineTo(cx + Math.cos(ang) * 172, cy + Math.sin(ang) * 172);
            ctx.stroke();
          }
          drawConcentricRings([[64, '#fbbf24'], [34, '#ffffff']]);
          break;
        }
        case 'snowflake': {
          drawConcentricRings([[256, '#1e3a8a'], [220, '#38bdf8'], [182, '#e0f2fe']]);
          ctx.strokeStyle = '#0284c7';
          ctx.lineWidth = 18;
          ctx.lineCap = 'round';
          for (let i = 0; i < 6; i++) {
            const a = (i / 6) * Math.PI * 2;
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.lineTo(cx + Math.cos(a) * 140, cy + Math.sin(a) * 140);
            ctx.stroke();
          }
          drawConcentricRings([[44, '#d52b1e']]);
          break;
        }
        default: {
          // Kültürel arma kalkanları (Avrupa, Brezilya, Avustralya)
          const bgHex = `#${jokers.nazar.auraColor.toString(16).padStart(6, '0')}`;
          const rimHex = `#${jokers.nazar.rimColor.toString(16).padStart(6, '0')}`;
          drawConcentricRings([[256, rimHex], [220, bgHex], [176, '#0f172a']]);
          this.drawStar(ctx, cx, cy, style === 'carnival' || style === 'sun_es' ? 8 : 5, 118, 52, rimHex);
          drawConcentricRings([[46, '#ffffff'], [24, bgHex]]);
          break;
        }
      }

      // Gerçek cam / cilalı mine parıltı yansımaları (tüm madalyonlarda 3D derinlik hissi)
      ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.beginPath();
      ctx.ellipse(cx - 72, cy - 84, 34, 16, -0.58, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.beginPath();
      ctx.arc(cx - 106, cy - 42, 12, 0, Math.PI * 2);
      ctx.fill();

      return this.toTexture(canvas, { isColor: true });
    });
  }

  roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  drawStar(ctx, cx, cy, spikes, outerR, innerR, color) {
    this.drawStarRotated(ctx, cx, cy, spikes, outerR, innerR, color, (Math.PI / 2) * 3);
  }

  drawStarRotated(ctx, cx, cy, spikes, outerR, innerR, color, startAngle) {
    let rot = startAngle;
    const step = Math.PI / spikes;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
    for (let i = 0; i < spikes; i++) {
      ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
      rot += step;
      ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
      rot += step;
    }
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }
}
