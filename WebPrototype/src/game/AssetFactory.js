import * as THREE from '../../vendor/three.module.min.js';
import { GLTFLoader } from '../../vendor/GLTFLoader.js';
import { getCountryJokers } from '../config/countries.js';
import { CHUNK_LENGTH, LANE_WIDTH } from '../config/regions.js';
import { TextureFactory } from './TextureFactory.js';

/**
 * Prosedürel PBR dokuları, yansımalı MeshPhysicalMaterial yüzeyler ve yüksek detaylı
 * 3D modeller ile karakter, engeller, güçlendiriciler ve 7 bölge çevresini üretir.
 */
export class AssetFactory {
  constructor() {
    this.materials = new Map();
    this.geometries = new Map();
    this.textures = new TextureFactory();
    this.gltfLoader = new GLTFLoader();
    this.activeFlagCountryId = 'tr';
    this.sharedFlagMat = this.stdMat(0xffffff, {
      map: this.textures.createFlagTexture('tr'),
      roughness: 0.62,
      emissive: 0x111111,
      emissiveIntensity: 0.14,
      texKey: 'sharedCountryFlag'
    });

    // Ülke kültürüne göre canlı değişen paylaşılan joker materyalleri
    const trJokers = getCountryJokers('tr');
    this.activeFlyStyle = 'balloon';
    this.flyStyleGroups = [];
    this.sharedCharmFaceMat = this.physMat('sharedCharmFace', {
      map: this.textures.createCharmBadgeTexture('tr'),
      roughness: 0.08,
      metalness: 0.06,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.16
    });
    this.sharedCharmRimMat = this.stdMat(trJokers.nazar.rimColor, {
      metalness: 0.8,
      roughness: 0.22,
      texKey: 'sharedCharmRim'
    });
    this.sharedAuraMat = this.physMat('nazarAuraMat', {
      color: trJokers.nazar.auraColor,
      emissive: trJokers.nazar.auraColor,
      emissiveIntensity: 0.45,
      roughness: 0.05,
      metalness: 0.1,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.24
    });
    this.sharedBalloonMats = trJokers.balloon.colors.map((c, idx) =>
      this.stdMat(c, {
        roughness: 0.48,
        metalness: 0.05,
        emissive: c,
        emissiveIntensity: 0.1,
        texKey: `sharedBal_${idx}`
      })
    );
    this.sharedMagnetBodyMat = this.physMat('magRed', {
      color: trJokers.magnet.color,
      roughness: 0.25,
      metalness: 0.3,
      clearcoat: 0.8
    });
    this.sharedMultGemMat = this.physMat('multGemMat', {
      color: trJokers.multiplier.color,
      emissive: trJokers.multiplier.color,
      emissiveIntensity: 0.48,
      roughness: 0.1,
      metalness: 0.25,
      clearcoat: 1.0
    });
  }

  setActiveFlag(countryId) {
    const nextId = countryId || 'tr';
    this.activeFlagCountryId = nextId;
    this.sharedFlagMat.map = this.textures.createFlagTexture(nextId);
    this.sharedFlagMat.needsUpdate = true;
  }

  applyCountryJokers(country) {
    const cid = country?.id || 'tr';
    const j = country?.jokers || getCountryJokers(cid);

    this.sharedCharmFaceMat.map = this.textures.createCharmBadgeTexture(cid);
    this.sharedCharmFaceMat.emissive.setHex(j.nazar.auraColor);
    this.sharedCharmFaceMat.needsUpdate = true;
    this.sharedCharmRimMat.color.setHex(j.nazar.rimColor);

    this.sharedAuraMat.color.setHex(j.nazar.auraColor);
    this.sharedAuraMat.emissive.setHex(j.nazar.auraColor);

    this.sharedMagnetBodyMat.color.setHex(j.magnet.color);
    this.sharedMultGemMat.color.setHex(j.multiplier.color);
    this.sharedMultGemMat.emissive.setHex(j.multiplier.color);

    const bColors = j.balloon.colors || [0xd63031, 0xf59e0b, 0x0284c7];
    for (let i = 0; i < this.sharedBalloonMats.length; i++) {
      const hex = bColors[i % bColors.length];
      this.sharedBalloonMats[i].color.setHex(hex);
      this.sharedBalloonMats[i].emissive.setHex(hex);
    }

    const activeFlyStyle = j.balloon.flyStyle || 'balloon';
    this.activeFlyStyle = activeFlyStyle;
    for (const fg of this.flyStyleGroups) {
      fg.visible = fg.userData.flyStyle === activeFlyStyle;
    }
  }

  createCharmMedallionMesh(withGlow = true) {
    const group = new THREE.Group();
    // Ön ve arka düz cam yüzeyi olan kalın kenarlı madalyon (Nazar Boncuğu / Kültür Tılsımı)
    const disc = new THREE.Mesh(
      this.geo('nz_disc', () => new THREE.CylinderGeometry(0.46, 0.46, 0.14, 28)),
      [this.sharedCharmRimMat, this.sharedCharmFaceMat, this.sharedCharmFaceMat]
    );
    disc.rotation.x = Math.PI / 2;

    const ring = new THREE.Mesh(
      this.geo('nz_loop', () => new THREE.TorusGeometry(0.11, 0.028, 8, 16)),
      this.sharedCharmRimMat
    );
    ring.position.y = 0.49;

    group.add(disc, ring);
    if (withGlow) {
      const glow = this.createGlowSprite(0xffffff, 1.38, 0.28);
      group.add(glow);
    }
    return group;
  }

  mat(key, props) {
    if (!this.materials.has(key)) {
      let m;
      if (props.sprite) {
        const { sprite, ...spriteProps } = props;
        m = new THREE.SpriteMaterial(spriteProps);
      } else {
        m = props.physical
          ? new THREE.MeshPhysicalMaterial(props.physical)
          : new THREE.MeshStandardMaterial(props);
      }
      this.materials.set(key, m);
    }
    return this.materials.get(key);
  }

  stdMat(color, options = {}) {
    const key = `std_${color}_${options.emissive || 0}_${options.opacity ?? 1}_${options.roughness ?? 0.65}_${options.metalness ?? 0.08}_${options.texKey || ''}`;
    return this.mat(key, {
      color,
      roughness: options.roughness ?? 0.65,
      metalness: options.metalness ?? 0.08,
      emissive: options.emissive ?? 0x000000,
      emissiveIntensity: options.emissiveIntensity ?? 0.4,
      transparent: options.opacity !== undefined && options.opacity < 1,
      opacity: options.opacity ?? 1,
      map: options.map ?? null,
      bumpMap: options.bumpMap ?? null,
      bumpScale: options.bumpScale ?? 0.04,
      roughnessMap: options.roughnessMap ?? null,
      emissiveMap: options.emissiveMap ?? null,
      envMapIntensity: options.envMapIntensity ?? 1.0
    });
  }

  physMat(key, options) {
    return this.mat(`phys_${key}`, { physical: options });
  }

  geo(key, factory) {
    if (!this.geometries.has(key)) {
      this.geometries.set(key, factory());
    }
    return this.geometries.get(key);
  }

  createFootSoleShape(wScale = 1.0, lScale = 1.0) {
    const s = new THREE.Shape();
    const w = 0.080 * wScale;
    const arch = 0.060 * wScale;
    const heel = 0.066 * wScale;
    const toeZ = -0.165 * lScale;
    const ballZ = -0.062 * lScale;
    const archZ = 0.025 * lScale;
    const heelZ = 0.132 * lScale;

    s.moveTo(0, toeZ);
    s.bezierCurveTo(w * 0.86, toeZ, w, ballZ - 0.04, w, ballZ);
    s.bezierCurveTo(w * 0.96, -0.01 * lScale, arch, archZ - 0.02, arch, archZ);
    s.bezierCurveTo(arch, archZ + 0.04, heel, heelZ - 0.04, heel, heelZ * 0.72);
    s.bezierCurveTo(heel, heelZ, 0.028 * wScale, heelZ + 0.015, 0, heelZ + 0.015);
    s.bezierCurveTo(-0.028 * wScale, heelZ + 0.015, -heel, heelZ, -heel, heelZ * 0.72);
    s.bezierCurveTo(-heel, heelZ - 0.04, -arch, archZ + 0.04, -arch, archZ);
    s.bezierCurveTo(-arch, archZ - 0.02, -w * 0.96, -0.01 * lScale, -w, ballZ);
    s.bezierCurveTo(-w, ballZ - 0.04, -w * 0.86, toeZ, 0, toeZ);
    return s;
  }

  createHumanHeadGroup({ faceMat, skinMat, hairMat, isGuard = false }) {
    const headGroup = new THREE.Group();

    // Doğal atletik kafa oranları (oval kafatası + daralan alt çene hattı)
    const cranium = new THREE.Mesh(
      this.geo('hm_cran', () => new THREE.SphereGeometry(0.134, 24, 18)),
      faceMat
    );
    cranium.scale.set(0.90, 1.04, 0.98);
    cranium.rotation.y = Math.PI / 2;
    cranium.castShadow = true;

    const jaw = new THREE.Mesh(
      this.geo('hm_jaw', () => new THREE.CylinderGeometry(0.098, 0.062, 0.105, 16)),
      skinMat
    );
    jaw.scale.set(0.92, 1.0, 0.96);
    jaw.position.set(0, -0.092, -0.018);

    const chin = new THREE.Mesh(
      this.geo('hm_chin', () => new THREE.SphereGeometry(0.052, 12, 10)),
      skinMat
    );
    chin.scale.set(0.95, 0.62, 0.92);
    chin.position.set(0, -0.136, -0.048);

    // Kaş çıkıntısı (göz yuvalarına derinlik gölgesi verir)
    const browRidge = new THREE.Mesh(
      this.geo('hm_browRidge', () => new THREE.BoxGeometry(0.132, 0.022, 0.042)),
      skinMat
    );
    browRidge.position.set(0, 0.028, -0.114);

    // 3D şekilli burun köprüsü ve ucu
    const noseBridge = new THREE.Mesh(
      this.geo('hm_noseBr', () => new THREE.CylinderGeometry(0.012, 0.019, 0.066, 8)),
      skinMat
    );
    noseBridge.position.set(0, -0.014, -0.132);
    noseBridge.rotation.x = 0.36;

    const noseTip = new THREE.Mesh(
      this.geo('hm_noseTip', () => new THREE.SphereGeometry(0.019, 10, 8)),
      skinMat
    );
    noseTip.position.set(0, -0.042, -0.145);

    headGroup.add(cranium, jaw, chin, browRidge, noseBridge, noseTip);

    // 3D katmanlı gözler (sklera, iris, göz bebeği, parıltı, göz kapağı ve kaş)
    const scleraMat = this.physMat('eyeSclera', { color: 0xf8fafc, roughness: 0.12, clearcoat: 1.0 });
    const irisMat = this.physMat(isGuard ? 'eyeIrisGd' : 'eyeIrisRn', {
      color: isGuard ? 0x3b281c : 0x4b2f1d,
      roughness: 0.15,
      clearcoat: 0.9
    });
    const pupilMat = this.physMat('eyePupil', { color: 0x090d16, roughness: 0.05, clearcoat: 1.0 });
    const specMat = this.stdMat(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.9 });
    const browMat = hairMat;

    const scleraGeo = this.geo('hm_sclera', () => new THREE.SphereGeometry(0.019, 12, 10));
    const irisGeo = this.geo('hm_iris', () => new THREE.SphereGeometry(0.0115, 10, 8));
    const pupilGeo = this.geo('hm_pupil', () => new THREE.SphereGeometry(0.0068, 8, 8));
    const specGeo = this.geo('hm_spec', () => new THREE.SphereGeometry(0.0028, 6, 6));
    const lidGeo = this.geo('hm_lid', () => new THREE.BoxGeometry(0.042, 0.0065, 0.016));
    const browGeo = this.geo('hm_eyebrow', () => new THREE.BoxGeometry(0.046, 0.012, 0.016));
    const earGeo = this.geo('hm_ear', () => new THREE.SphereGeometry(0.028, 10, 8));

    for (const side of [-1, 1]) {
      const eyeGroup = new THREE.Group();
      eyeGroup.position.set(side * 0.042, 0.006, -0.118);

      const sclera = new THREE.Mesh(scleraGeo, scleraMat);
      sclera.scale.set(1.12, 0.84, 0.55);

      const iris = new THREE.Mesh(irisGeo, irisMat);
      iris.position.set(0, 0, -0.0065);
      iris.scale.set(1, 1, 0.6);

      const pupil = new THREE.Mesh(pupilGeo, pupilMat);
      pupil.position.set(0, 0, -0.0095);

      const spec = new THREE.Mesh(specGeo, specMat);
      spec.position.set(0.004, 0.004, -0.0118);

      const lid = new THREE.Mesh(lidGeo, browMat);
      lid.position.set(0, 0.013, -0.006);

      eyeGroup.add(sclera, iris, pupil, spec, lid);
      headGroup.add(eyeGroup);

      const eyebrow = new THREE.Mesh(browGeo, browMat);
      eyebrow.position.set(side * 0.043, 0.036, -0.125);
      eyebrow.rotation.z = side * (isGuard ? -0.16 : 0.08);
      headGroup.add(eyebrow);

      const ear = new THREE.Mesh(earGeo, skinMat);
      ear.scale.set(0.45, 1.15, 0.75);
      ear.position.set(side * 0.120, -0.018, 0.005);
      headGroup.add(ear);
    }

    if (isGuard) {
      // Gür 3D Türk bekçisi bıyığı
      const mGeo = this.geo('hm_must', () => new THREE.CapsuleGeometry(0.013, 0.036, 4, 8));
      for (const side of [-1, 1]) {
        const halfM = new THREE.Mesh(mGeo, hairMat);
        halfM.position.set(side * 0.021, -0.068, -0.126);
        halfM.rotation.z = Math.PI / 2 + side * -0.22;
        headGroup.add(halfM);
      }
    }

    return headGroup;
  }

  createHandMesh(skinMat, trimMat = null, hasWatch = false) {
    const hand = new THREE.Group();
    const palm = new THREE.Mesh(
      this.geo('hm_palm', () => new THREE.BoxGeometry(0.034, 0.064, 0.052)),
      skinMat
    );
    const fingers = new THREE.Mesh(
      this.geo('hm_fing', () => new THREE.BoxGeometry(0.028, 0.052, 0.044)),
      skinMat
    );
    fingers.position.set(0, -0.050, -0.004);
    fingers.rotation.z = 0.08;

    const thumb = new THREE.Mesh(
      this.geo('hm_thumb', () => new THREE.CapsuleGeometry(0.011, 0.024, 4, 8)),
      skinMat
    );
    thumb.position.set(0, -0.014, -0.032);
    thumb.rotation.x = -0.52;

    hand.add(palm, fingers, thumb);

    if (hasWatch && trimMat) {
      const watch = new THREE.Mesh(
        this.geo('hm_watch', () => new THREE.CylinderGeometry(0.039, 0.039, 0.022, 12)),
        trimMat
      );
      watch.position.set(0, 0.048, 0);
      hand.add(watch);
    }
    return hand;
  }

  createRunnerRig() {
    const root = new THREE.Group();
    const visual = new THREE.Group();
    root.add(visual);

    const fabricBump = this.textures.createFabricBumpTexture();
    const sneakerTex = this.textures.createSneakerUpperTexture();

    // Canlı cilt yansıması (sheen) ve tekstil dokulu PBR kumaşlar
    const skinMat = this.physMat('rSkin', {
      color: 0xf4c29f,
      roughness: 0.48,
      metalness: 0.01,
      sheen: 0.38,
      sheenColor: 0xffb4a2,
      sheenRoughness: 0.65
    });
    const hairMat = this.stdMat(0x281a10, { roughness: 0.85, metalness: 0.04 });
    const runnerFaceMat = this.physMat('rFaceMat', {
      map: this.textures.createFaceTexture('runner'),
      roughness: 0.50,
      metalness: 0.01,
      sheen: 0.35,
      sheenColor: 0xffb4a2
    });
    const hoodieMat = this.physMat('rHoodie', {
      color: 0x1687e8,
      bumpMap: fabricBump,
      bumpScale: 0.018,
      roughness: 0.78,
      metalness: 0.03,
      sheen: 0.45,
      sheenRoughness: 0.72,
      sheenColor: 0x93c5fd
    });
    const pantsMat = this.physMat('rPants', {
      color: 0x1f2a37,
      bumpMap: fabricBump,
      bumpScale: 0.015,
      roughness: 0.86,
      metalness: 0.02,
      sheen: 0.25,
      sheenRoughness: 0.85
    });
    const shoeMat = this.stdMat(0xf8fafc, { map: sneakerTex, roughness: 0.36, metalness: 0.06, texKey: 'rShoeUp' });
    const midsoleMat = this.stdMat(0xffffff, { roughness: 0.28, metalness: 0.05 });
    const airPodMat = this.stdMat(0x38bdf8, { emissive: 0x0284c7, emissiveIntensity: 0.35, roughness: 0.15, metalness: 0.2 });
    const soleMat = this.stdMat(0xe84118, { roughness: 0.62 });
    const capMat = this.stdMat(0xd93829, { bumpMap: fabricBump, bumpScale: 0.012, roughness: 0.64, texKey: 'rCap' });
    const packMat = this.stdMat(0x374151, { bumpMap: fabricBump, bumpScale: 0.016, roughness: 0.78, texKey: 'rPack' });
    const trimMat = this.stdMat(0xe2e8f0, { roughness: 0.32, metalness: 0.38 });
    const watchMat = this.stdMat(0x0f172a, { roughness: 0.22, metalness: 0.65 });
    const teeMat = this.stdMat(0xf8fafc, { roughness: 0.82 });
    const flagMat = this.sharedFlagMat;

    // Yumuşak zemin temas gölgesi (karakter yüksekliği arttıkça küçülür)
    const contactShadow = new THREE.Mesh(
      this.geo('contactShadow', () => new THREE.PlaneGeometry(1.45, 1.45)),
      new THREE.MeshBasicMaterial({
        map: this.textures.createSoftParticleTexture(),
        color: 0x000000,
        transparent: true,
        opacity: 0.42,
        depthWrite: false
      })
    );
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = 0.02;
    root.add(contactShadow);

    // Atletik V-formunda anatomik gövde: Kalça -> İnce Bel -> Geniş Omuzlar
    const pelvis = new THREE.Mesh(
      this.geo('r_pelvis', () => new THREE.CylinderGeometry(0.155, 0.164, 0.16, 16)),
      pantsMat
    );
    pelvis.scale.set(1.12, 1.0, 0.72);
    pelvis.position.y = 0.87;
    pelvis.castShadow = true;

    const waistBand = new THREE.Mesh(
      this.geo('r_waist', () => new THREE.CylinderGeometry(0.168, 0.160, 0.08, 16)),
      hoodieMat
    );
    waistBand.scale.set(1.13, 1.0, 0.72);
    waistBand.position.y = 0.94;

    const lowerTorso = new THREE.Mesh(
      this.geo('r_lTorso', () => new THREE.CylinderGeometry(0.174, 0.156, 0.24, 16)),
      hoodieMat
    );
    lowerTorso.scale.set(1.16, 1.0, 0.72);
    lowerTorso.position.y = 1.06;
    lowerTorso.castShadow = true;

    const upperChest = new THREE.Mesh(
      this.geo('r_uChest', () => new THREE.CylinderGeometry(0.210, 0.172, 0.28, 18)),
      hoodieMat
    );
    upperChest.scale.set(1.18, 1.0, 0.74);
    upperChest.position.y = 1.26;
    upperChest.castShadow = true;

    const shoulderSlope = new THREE.Mesh(
      this.geo('r_shSlope', () => new THREE.SphereGeometry(0.18, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5)),
      hoodieMat
    );
    shoulderSlope.scale.set(1.36, 0.42, 0.86);
    shoulderSlope.position.y = 1.38;

    const chestTee = new THREE.Mesh(this.geo('r_tee', () => new THREE.CylinderGeometry(0.075, 0.032, 0.14, 10)), teeMat);
    chestTee.position.set(0, 1.37, -0.115);
    chestTee.rotation.x = 0.24;

    const hoodCollar = new THREE.Mesh(
      this.geo('r_collar', () => new THREE.TorusGeometry(0.11, 0.036, 8, 16)),
      hoodieMat
    );
    hoodCollar.rotation.x = Math.PI / 2 + 0.18;
    hoodCollar.position.set(0, 1.42, 0.015);

    // Arkada sarkan gerçek 3D katlı kapüşon ve ön kapüşon kordonları
    const hoodBack = new THREE.Mesh(
      this.geo('r_hoodBk', () => new THREE.CapsuleGeometry(0.085, 0.10, 5, 10)),
      hoodieMat
    );
    hoodBack.scale.set(1.3, 0.8, 0.7);
    hoodBack.position.set(0, 1.38, 0.145);
    hoodBack.rotation.x = -0.35;

    const zipper = new THREE.Mesh(this.geo('r_zip', () => new THREE.BoxGeometry(0.022, 0.44, 0.024)), trimMat);
    zipper.position.set(0, 1.15, -0.148);

    const cordGeo = this.geo('r_cord', () => new THREE.CylinderGeometry(0.006, 0.006, 0.16, 6));
    for (const cx of [-0.042, 0.042]) {
      const cord = new THREE.Mesh(cordGeo, trimMat);
      cord.position.set(cx, 1.31, -0.145);
      visual.add(cord);
    }

    visual.add(pelvis, waistBand, lowerTorso, upperChest, shoulderSlope, chestTee, hoodCollar, hoodBack, zipper);

    const strapGeo = this.geo('r_strap', () => new THREE.BoxGeometry(0.044, 0.40, 0.038));
    for (const sx of [-0.125, 0.125]) {
      const strap = new THREE.Mesh(strapGeo, packMat);
      strap.position.set(sx, 1.21, -0.132);
      visual.add(strap);
    }

    // Ergonomik sırt çantası ve seçili ülke bayrağı arması
    const backpack = new THREE.Mesh(
      this.geo('r_pack', () => new THREE.CapsuleGeometry(0.145, 0.22, 5, 12)),
      packMat
    );
    backpack.scale.set(1.12, 1.0, 0.62);
    backpack.position.set(0, 1.19, 0.185);
    backpack.castShadow = true;
    visual.add(backpack);

    const packPocket = new THREE.Mesh(
      this.geo('r_packPock', () => new THREE.BoxGeometry(0.25, 0.17, 0.065)),
      packMat
    );
    packPocket.position.set(0, 1.07, 0.265);
    visual.add(packPocket);

    const packHandle = new THREE.Mesh(
      this.geo('r_packHnd', () => new THREE.TorusGeometry(0.048, 0.012, 6, 10, Math.PI)),
      trimMat
    );
    packHandle.position.set(0, 1.43, 0.185);
    visual.add(packHandle);

    const flagPatch = new THREE.Mesh(
      this.geo('r_patch', () => new THREE.BoxGeometry(0.19, 0.125, 0.018)),
      flagMat
    );
    flagPatch.position.set(0, 1.24, 0.285);
    visual.add(flagPatch);

    // Anatomik Boyun, 3D Yüzlü Kafa, Dalgalı Saç ve Ters Kep Şapka
    const neck = new THREE.Mesh(
      this.geo('r_neck', () => new THREE.CylinderGeometry(0.052, 0.064, 0.14, 14)),
      skinMat
    );
    neck.position.set(0, 1.47, 0);
    visual.add(neck);

    const headGroup = this.createHumanHeadGroup({
      faceMat: runnerFaceMat,
      skinMat,
      hairMat,
      isGuard: false
    });
    headGroup.position.set(0, 1.62, 0);

    // Kafa çapına orantılı 3D katmanlı saç ve ters kep şapka
    const hairSweep = new THREE.Mesh(
      this.geo('r_hairSweep', () => new THREE.CapsuleGeometry(0.036, 0.11, 5, 8)),
      hairMat
    );
    hairSweep.rotation.z = Math.PI / 2 + 0.16;
    hairSweep.position.set(-0.01, 0.062, -0.115);

    const hairLock = new THREE.Mesh(
      this.geo('r_hairLock', () => new THREE.ConeGeometry(0.032, 0.075, 8)),
      hairMat
    );
    hairLock.position.set(0.045, 0.052, -0.128);
    hairLock.rotation.set(-0.55, 0, -0.35);

    const capDome = new THREE.Mesh(
      this.geo('r_capDome', () => new THREE.SphereGeometry(0.142, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.54)),
      capMat
    );
    capDome.scale.set(0.92, 1.0, 1.0);
    capDome.position.set(0, 0.025, 0);
    capDome.castShadow = true;

    const capButton = new THREE.Mesh(this.geo('r_capBtn', () => new THREE.SphereGeometry(0.016, 8, 8)), trimMat);
    capButton.position.set(0, 0.168, 0);

    const capVisor = new THREE.Mesh(
      this.geo('r_capVisor', () => new THREE.CylinderGeometry(0.14, 0.14, 0.026, 14, 1, false, -0.8, 1.6)),
      capMat
    );
    capVisor.position.set(0, 0.044, 0.095);
    capVisor.rotation.x = 0.22;

    headGroup.add(hairSweep, hairLock, capDome, capButton, capVisor);
    visual.add(headGroup);

    // Anatomik Eklemli Kollar (omuz deltoidi -> pazı -> dirsek -> incelen önkol -> saat -> parmaklı el)
    const shoulderGeo = this.geo('r_shld', () => new THREE.SphereGeometry(0.066, 12, 10));
    const upperArmGeo = this.geo('r_uArm', () => new THREE.CylinderGeometry(0.058, 0.046, 0.25, 12));
    const elbowJointGeo = this.geo('r_elb', () => new THREE.SphereGeometry(0.046, 10, 8));
    const foreArmGeo = this.geo('r_fArm', () => new THREE.CylinderGeometry(0.047, 0.034, 0.24, 12));
    const cuffGeo = this.geo('r_cuff', () => new THREE.TorusGeometry(0.036, 0.010, 6, 12));

    const makeArm = (xPos, isLeft) => {
      const arm = new THREE.Group();
      arm.position.set(xPos, 1.35, 0);

      const shoulder = new THREE.Mesh(shoulderGeo, hoodieMat);
      const upper = new THREE.Mesh(upperArmGeo, hoodieMat);
      upper.position.y = -0.135;
      upper.castShadow = true;

      const elbow = new THREE.Group();
      elbow.position.y = -0.265;

      const elbowCap = new THREE.Mesh(elbowJointGeo, hoodieMat);
      const lower = new THREE.Mesh(foreArmGeo, hoodieMat);
      lower.position.y = -0.125;
      lower.castShadow = true;

      const cuff = new THREE.Mesh(cuffGeo, trimMat);
      cuff.rotation.x = Math.PI / 2;
      cuff.position.y = -0.24;

      const hand = this.createHandMesh(skinMat, watchMat, isLeft);
      hand.position.y = -0.285;

      elbow.add(elbowCap, lower, cuff, hand);
      arm.add(shoulder, upper, elbow);
      return { arm, elbow };
    };

    const leftArmRig = makeArm(-0.248, true);
    const rightArmRig = makeArm(0.248, false);
    const leftArm = leftArmRig.arm;
    const rightArm = rightArmRig.arm;
    const leftForearm = leftArmRig.elbow;
    const rightForearm = rightArmRig.elbow;
    visual.add(leftArm, rightArm);

    // Anatomik Uzun Atletik Bacaklar (konik uyluk -> diz -> bileğe incelen baldır -> çorap -> sneaker)
    const thighGeo = this.geo('r_thigh', () => new THREE.CylinderGeometry(0.088, 0.062, 0.36, 14));
    const kneeGeo = this.geo('r_knee', () => new THREE.SphereGeometry(0.062, 12, 10));
    const shinGeo = this.geo('r_shin', () => new THREE.CylinderGeometry(0.064, 0.042, 0.36, 14));
    const ankleSockGeo = this.geo('r_sock', () => new THREE.CylinderGeometry(0.044, 0.042, 0.075, 12));

    const footSoleShape = this.createFootSoleShape(1.0, 1.0);
    const outsoleGeo = this.geo('r_outsole_ext', () => new THREE.ExtrudeGeometry(footSoleShape, {
      depth: 0.018,
      bevelEnabled: true,
      bevelThickness: 0.005,
      bevelSize: 0.005,
      bevelSegments: 3,
      curveSegments: 16
    }));
    const midsoleGeo = this.geo('r_midsole_ext', () => new THREE.ExtrudeGeometry(this.createFootSoleShape(0.98, 0.99), {
      depth: 0.036,
      bevelEnabled: true,
      bevelThickness: 0.006,
      bevelSize: 0.005,
      bevelSegments: 3,
      curveSegments: 16
    }));

    const shoeUpperGeo = this.geo('r_shUp_v2', () => new THREE.CylinderGeometry(0.056, 0.072, 0.21, 16));
    const shoeToeGeo = this.geo('r_shToe_v2', () => new THREE.SphereGeometry(0.074, 16, 12));
    const shoeHeelGeo = this.geo('r_shHeel_v2', () => new THREE.CylinderGeometry(0.068, 0.073, 0.095, 16, 1, false, -Math.PI * 0.58, Math.PI * 1.16));
    const shoeCollarGeo = this.geo('r_shCollar', () => new THREE.TorusGeometry(0.060, 0.019, 8, 16));
    const shoeTongueGeo = this.geo('r_shTongue_v2', () => new THREE.CapsuleGeometry(0.026, 0.048, 4, 8));
    const shoeLaceGeo = this.geo('r_shLace_v2', () => new THREE.CapsuleGeometry(0.007, 0.052, 4, 8));
    const shoeStripeGeo = this.geo('r_shStripe_v2', () => new THREE.CapsuleGeometry(0.011, 0.115, 4, 8));
    const airPodGeo = this.geo('r_airPod_v2', () => new THREE.CapsuleGeometry(0.013, 0.055, 6, 10));

    const makeLeg = (xPos) => {
      const leg = new THREE.Group();
      leg.position.set(xPos, 0.86, 0);

      const thigh = new THREE.Mesh(thighGeo, pantsMat);
      thigh.position.y = -0.18;
      thigh.castShadow = true;

      const knee = new THREE.Group();
      knee.position.y = -0.38;

      const kneeCap = new THREE.Mesh(kneeGeo, pantsMat);
      const shin = new THREE.Mesh(shinGeo, pantsMat);
      shin.position.y = -0.18;
      shin.castShadow = true;

      const ankleSock = new THREE.Mesh(ankleSockGeo, teeMat);
      ankleSock.position.y = -0.35;

      // Gerçekçi kavisli tabanlı, yuvarlak burunlu spor ayakkabı (zemine y=0.00m oturur)
      const shoeGroup = new THREE.Group();
      shoeGroup.position.set(0, -0.411, -0.028);

      const shoeUpper = new THREE.Mesh(shoeUpperGeo, shoeMat);
      shoeUpper.rotation.x = Math.PI / 2;
      shoeUpper.scale.set(1.02, 1.0, 0.72);
      shoeUpper.position.set(0, 0.036, 0.008);
      shoeUpper.castShadow = true;

      const toeCap = new THREE.Mesh(shoeToeGeo, shoeMat);
      toeCap.scale.set(1.00, 0.56, 1.24);
      toeCap.position.set(0, 0.018, -0.088);
      toeCap.castShadow = true;

      const toeGuard = new THREE.Mesh(shoeToeGeo, soleMat);
      toeGuard.scale.set(1.03, 0.34, 0.92);
      toeGuard.position.set(0, 0.006, -0.118);

      const heelCounter = new THREE.Mesh(shoeHeelGeo, soleMat);
      heelCounter.position.set(0, 0.040, 0.072);

      const ankleCollar = new THREE.Mesh(shoeCollarGeo, soleMat);
      ankleCollar.rotation.x = Math.PI / 2 - 0.16;
      ankleCollar.position.set(0, 0.076, 0.056);

      for (const side of [-1, 1]) {
        const stripe = new THREE.Mesh(shoeStripeGeo, soleMat);
        stripe.rotation.set(Math.PI / 2 + 0.16, 0, side * 0.12);
        stripe.position.set(side * 0.068, 0.034, -0.005);
        shoeGroup.add(stripe);

        const pod = new THREE.Mesh(airPodGeo, airPodMat);
        pod.rotation.x = Math.PI / 2;
        pod.position.set(side * 0.068, -0.026, 0.075);
        shoeGroup.add(pod);
      }

      const tongue = new THREE.Mesh(shoeTongueGeo, shoeMat);
      tongue.scale.set(1.5, 1.0, 0.5);
      tongue.position.set(0, 0.078, -0.002);
      tongue.rotation.x = -0.58;

      for (const lz of [-0.025, -0.055, -0.085]) {
        const lace = new THREE.Mesh(shoeLaceGeo, midsoleMat);
        lace.rotation.z = Math.PI / 2;
        lace.position.set(0, 0.072 + (lz + 0.025) * 0.36, lz);
        shoeGroup.add(lace);
      }

      const midsole = new THREE.Mesh(midsoleGeo, midsoleMat);
      midsole.rotation.x = Math.PI / 2;
      midsole.position.set(0, -0.006, 0);
      midsole.castShadow = true;

      const outsole = new THREE.Mesh(outsoleGeo, soleMat);
      outsole.rotation.x = Math.PI / 2;
      outsole.position.set(0, -0.046, 0);

      shoeGroup.add(shoeUpper, toeCap, toeGuard, heelCounter, ankleCollar, tongue, midsole, outsole);
      knee.add(kneeCap, shin, ankleSock, shoeGroup);
      leg.add(thigh, knee);
      return { leg, knee };
    };

    const leftLegRig = makeLeg(-0.114);
    const rightLegRig = makeLeg(0.114);
    const leftLeg = leftLegRig.leg;
    const rightLeg = rightLegRig.leg;
    const leftKnee = leftLegRig.knee;
    const rightKnee = rightLegRig.knee;
    visual.add(leftLeg, rightLeg);

    // Uçan Halı (Anadolu kilim dokulu)
    const hoverCarpet = this.createCarpetGeometryGroup();
    hoverCarpet.position.set(0, 0.14, 0);
    hoverCarpet.visible = false;
    root.add(hoverCarpet);

    // Kapadokya Sıcak Hava Balonu
    const balloonRig = this.createBalloonMesh(true);
    balloonRig.position.set(0, 2.85, 0);
    balloonRig.visible = false;
    root.add(balloonRig);

    // Nazar Boncuğu / Kültür Kalkanı Aurası ve yörüngede dönen tılsım rozeti
    const nazarAura = new THREE.Mesh(
      this.geo('nazarAura', () => new THREE.SphereGeometry(1.18, 24, 18)),
      this.sharedAuraMat
    );
    nazarAura.position.y = 1.02;
    nazarAura.visible = false;

    const nazarOrbit = new THREE.Group();
    const orbitBadge = this.createCharmMedallionMesh(false);
    orbitBadge.scale.setScalar(0.56);
    orbitBadge.position.set(1.06, 0.18, 0);
    nazarOrbit.add(orbitBadge);
    nazarAura.add(nazarOrbit);
    root.add(nazarAura);

    return {
      root,
      visual,
      contactShadow,
      leftArm,
      rightArm,
      leftForearm,
      rightForearm,
      leftLeg,
      rightLeg,
      leftKnee,
      rightKnee,
      headGroup,
      hoverCarpet,
      balloonRig,
      nazarAura,
      nazarOrbit,
      materials: {
        hoodie: hoodieMat,
        pants: pantsMat,
        cap: capMat,
        shoeUpper: shoeMat,
        sole: soleMat,
        pack: packMat,
        carpet: hoverCarpet.userData.carpetMat
      }
    };
  }

  applyRunnerSkins(rig, outfitSkin, carpetSkin) {
    if (!rig?.materials) {
      return;
    }

    if (outfitSkin?.colors) {
      const c = outfitSkin.colors;
      rig.materials.hoodie.color.setHex(c.hoodie);
      rig.materials.hoodie.emissive.setHex(c.emissive || 0x000000);
      rig.materials.hoodie.emissiveIntensity = c.emissive ? 0.28 : 0;
      rig.materials.hoodie.metalness = c.metalness ?? 0.04;
      rig.materials.pants.color.setHex(c.pants);
      rig.materials.cap.color.setHex(c.cap);
      rig.materials.shoeUpper.color.setHex(c.shoeUpper);
      rig.materials.sole.color.setHex(c.shoeSole);
      rig.materials.pack.color.setHex(c.pack);

      if (rig.glbMaterials) {
        if (rig.glbMaterials.body) {
          rig.glbMaterials.body.color.setHex(c.hoodie);
          rig.glbMaterials.body.emissive.setHex(c.emissive || 0x000000);
          rig.glbMaterials.body.emissiveIntensity = c.emissive ? 0.28 : 0;
          rig.glbMaterials.body.metalness = c.metalness ?? 0.22;
          rig.glbMaterials.body.roughness = 0.42;
        }
        if (rig.glbMaterials.accent) {
          rig.glbMaterials.accent.color.setHex(c.cap);
          rig.glbMaterials.accent.roughness = 0.35;
          rig.glbMaterials.accent.metalness = 0.35;
        }
      }
    }

    if (carpetSkin?.palette && rig.materials.carpet) {
      rig.materials.carpet.map = this.textures.createKilimTexture(carpetSkin.palette);
      rig.materials.carpet.emissive.setHex(carpetSkin.palette.emissive || 0x000000);
      rig.materials.carpet.needsUpdate = true;
    }
  }

  /**
   * Açık kaynak animasyonlu 3D GLB insan karakterlerini (Xbot & Soldier) arka planda yükler,
   * -Z ileri yönüne ve hedef boya hizalar; kıyafet/bayrak materyalleriyle entegre eder.
   */
  loadGltfCharacterModels(runnerRig, guardRig, useGlb = true, onReady = null) {
    const setupRigFromGltf = (rig, gltf, targetHeight, idleClipName, clipMapFn) => {
      const model = gltf.scene;
      model.traverse((obj) => {
        if (obj.isMesh) {
          obj.castShadow = true;
          obj.receiveShadow = true;
        }
      });

      const wrapper = new THREE.Group();
      wrapper.add(model);

      const mixer = new THREE.AnimationMixer(model);
      const actions = {};
      for (const clip of gltf.animations) {
        const mappedKey = clipMapFn(clip.name);
        if (mappedKey) {
          actions[mappedKey] = mixer.clipAction(clip);
        }
      }

      const startAction = actions[idleClipName] || Object.values(actions)[0];
      if (startAction) {
        startAction.play();
        mixer.update(0.016);
      }

      wrapper.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(wrapper);
      const size = new THREE.Vector3();
      box.getSize(size);
      const scaleFactor = targetHeight / Math.max(0.1, size.y);
      wrapper.scale.setScalar(scaleFactor);
      wrapper.updateMatrixWorld(true);

      // Sol ve sağ omuz konumundan ileri yön (-Z) otomatik tespiti
      const lShoulder = model.getObjectByName('mixamorig:LeftShoulder') || model.getObjectByName('mixamorigLeftShoulder');
      const rShoulder = model.getObjectByName('mixamorig:RightShoulder') || model.getObjectByName('mixamorigRightShoulder');
      if (lShoulder && rShoulder) {
        const lp = new THREE.Vector3();
        const rp = new THREE.Vector3();
        lShoulder.getWorldPosition(lp);
        rShoulder.getWorldPosition(rp);
        if (lp.x > rp.x) {
          wrapper.rotation.y = Math.PI;
        }
      } else {
        wrapper.rotation.y = Math.PI;
      }

      wrapper.updateMatrixWorld(true);
      const groundBox = new THREE.Box3().setFromObject(wrapper);
      wrapper.position.y -= groundBox.min.y;

      rig.glbModel = wrapper;
      rig.glbMixer = mixer;
      rig.glbActions = actions;
      rig.glbActiveAction = startAction || null;
      rig.glbActiveName = idleClipName;
      rig.visual.add(wrapper);
      return { model, wrapper };
    };

    let doneCount = 0;
    const markOneDone = () => {
      doneCount += 1;
      if (doneCount >= 2) {
        onReady?.();
      }
    };

    this.gltfLoader.load('./assets/models/Xbot.glb', (gltf) => {
      const { model } = setupRigFromGltf(runnerRig, gltf, 1.78, 'idle', (name) => {
        const lower = name.toLowerCase();
        if (lower.includes('run')) return 'run';
        if (lower.includes('walk')) return 'walk';
        if (lower.includes('sneak')) return 'sneak';
        if (lower.includes('sad')) return 'sad';
        if (lower.includes('idle')) return 'idle';
        return null;
      });

      const glbMaterials = { body: null, accent: null };
      model.traverse((obj) => {
        if (!obj.isMesh || !obj.material) return;
        const mName = obj.material.name || '';
        if (mName.includes('HighLimbs') || mName.includes('Beta_Surface')) {
          glbMaterials.body = obj.material;
        } else if (mName.includes('Joints')) {
          glbMaterials.accent = obj.material;
        }
      });
      runnerRig.glbMaterials = glbMaterials;

      // Sırt kemiğine ülkenin bayrak armasını iliştir
      const spineBone = model.getObjectByName('mixamorig:Spine2') || model.getObjectByName('mixamorigSpine2');
      if (spineBone) {
        const ws = new THREE.Vector3(1, 1, 1);
        spineBone.getWorldScale(ws);
        const inv = 1 / Math.max(0.005, ws.y);
        const flagBadge = new THREE.Mesh(
          this.geo('glb_flag', () => new THREE.BoxGeometry(0.24, 0.16, 0.02)),
          this.sharedFlagMat
        );
        flagBadge.scale.setScalar(inv);
        flagBadge.position.set(0, 0.04 * inv, -0.14 * inv);
        spineBone.add(flagBadge);
      }

      this.setRigGlbVisible(runnerRig, useGlb);
      markOneDone();
    }, undefined, () => markOneDone());

    if (guardRig) {
      this.gltfLoader.load('./assets/models/Soldier.glb', (gltf) => {
        const { model } = setupRigFromGltf(guardRig, gltf, 1.84, 'idle', (name) => {
          const lower = name.toLowerCase();
          if (lower.includes('run')) return 'run';
          if (lower.includes('walk')) return 'walk';
          if (lower.includes('idle')) return 'idle';
          return null;
        });

        // Bekçi sağ eline parlayan fener ekle
        const rightHand = model.getObjectByName('mixamorig:RightHand') || model.getObjectByName('mixamorigRightHand');
        if (rightHand && guardRig.torchConeMat) {
          const ws = new THREE.Vector3(1, 1, 1);
          rightHand.getWorldScale(ws);
          const inv = 1 / Math.max(0.005, ws.y);
          const torchHolder = new THREE.Group();
          torchHolder.scale.setScalar(inv);
          const torchBody = new THREE.Mesh(this.geo('gd_torch', () => new THREE.CylinderGeometry(0.038, 0.032, 0.22, 10)), this.stdMat(0x111827, { roughness: 0.3 }));
          torchBody.rotation.x = Math.PI / 2;
          const torchGlow = this.createGlowSprite(0xfef08a, 1.0, 0.72);
          torchGlow.position.z = -0.15;
          const cone = new THREE.Mesh(this.geo('gd_beam', () => new THREE.ConeGeometry(0.75, 3.2, 16, 1, true)), guardRig.torchConeMat);
          cone.rotation.x = Math.PI / 2;
          cone.position.z = -1.75;
          torchHolder.add(torchBody, torchGlow, cone);
          rightHand.add(torchHolder);
        }

        this.setRigGlbVisible(guardRig, useGlb);
        markOneDone();
      }, undefined, () => markOneDone());
    } else {
      markOneDone();
    }
  }

  setRigGlbVisible(rig, useGlb) {
    if (!rig?.glbModel) {
      return;
    }
    const active = Boolean(useGlb);
    for (const child of rig.visual.children) {
      if (child !== rig.glbModel) {
        child.visible = !active;
      }
    }
    rig.glbModel.visible = active;
  }

  playGlbAnimation(rig, actionKey, fadeSec = 0.16, timeScale = 1.0) {
    if (!rig?.glbActions || !rig.glbModel?.visible) {
      return;
    }
    const next = rig.glbActions[actionKey] || rig.glbActions.idle;
    if (!next) {
      return;
    }
    next.timeScale = timeScale;
    if (rig.glbActiveAction === next) {
      return;
    }
    if (rig.glbActiveAction) {
      rig.glbActiveAction.fadeOut(fadeSec);
    }
    next.reset().setEffectiveTimeScale(timeScale).setEffectiveWeight(1).fadeIn(fadeSec).play();
    rig.glbActiveAction = next;
    rig.glbActiveName = actionKey;
  }

  createGlowSprite(colorHex, size = 1.6, opacity = 0.72) {
    const mat = this.mat(`glow_${colorHex}_${opacity}`, {
      sprite: true,
      color: colorHex,
      map: this.textures.createSoftParticleTexture(),
      transparent: true,
      opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const sprite = new THREE.Sprite(mat);
    sprite.scale.set(size, size, 1);
    return sprite;
  }

  createGuardRig() {
    const root = new THREE.Group();
    const visual = new THREE.Group();
    visual.scale.set(1.06, 1.04, 1.06);
    root.add(visual);

    const fabricBump = this.textures.createFabricBumpTexture();
    const skinMat = this.physMat('gdSkin', {
      color: 0xeeb892,
      roughness: 0.50,
      sheen: 0.32,
      sheenColor: 0xffb4a2
    });
    const hairMat = this.stdMat(0x221814, { roughness: 0.88 });
    const guardFaceMat = this.physMat('gdFaceMat', {
      map: this.textures.createFaceTexture('guard'),
      roughness: 0.52,
      sheen: 0.30,
      sheenColor: 0xffb4a2
    });
    const navyMat = this.physMat('gdNavy', {
      color: 0x172554,
      bumpMap: fabricBump,
      bumpScale: 0.015,
      roughness: 0.72,
      sheen: 0.25
    });
    const vestMat = this.stdMat(0xffffff, {
      map: this.textures.createBekciVestTexture(),
      emissive: 0xca8a04,
      emissiveIntensity: 0.22,
      roughness: 0.4,
      texKey: 'bekciVest'
    });
    const pantsMat = this.physMat('gdPants', {
      color: 0x0f172a,
      bumpMap: fabricBump,
      bumpScale: 0.014,
      roughness: 0.84
    });
    const bootMat = this.stdMat(0x111827, { roughness: 0.25, metalness: 0.15 });
    const silverMat = this.stdMat(0xe2e8f0, { metalness: 0.9, roughness: 0.2 });
    const goldMat = this.stdMat(0xfbbf24, { metalness: 0.85, roughness: 0.25 });

    const contactShadow = new THREE.Mesh(
      this.geo('contactShadow', () => new THREE.PlaneGeometry(1.45, 1.45)),
      new THREE.MeshBasicMaterial({
        map: this.textures.createSoftParticleTexture(),
        color: 0x000000,
        transparent: true,
        opacity: 0.44,
        depthWrite: false
      })
    );
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = 0.025;
    root.add(contactShadow);

    // Gerçekçi Bekçi anatomik gövdesi (kalça -> bel -> omuzlu üniforma + reflektör yelek + kemer/telsiz)
    const pelvis = new THREE.Mesh(this.geo('gd_pelvis', () => new THREE.CylinderGeometry(0.172, 0.176, 0.16, 16)), pantsMat);
    pelvis.scale.set(1.14, 1.0, 0.78);
    pelvis.position.y = 0.87;
    pelvis.castShadow = true;

    const lowerTorso = new THREE.Mesh(this.geo('gd_lTorso', () => new THREE.CylinderGeometry(0.194, 0.176, 0.24, 16)), navyMat);
    lowerTorso.scale.set(1.15, 1.0, 0.78);
    lowerTorso.position.y = 1.05;
    lowerTorso.castShadow = true;

    const upperChest = new THREE.Mesh(this.geo('gd_uChest', () => new THREE.CylinderGeometry(0.226, 0.194, 0.28, 16)), navyMat);
    upperChest.scale.set(1.18, 1.0, 0.80);
    upperChest.position.y = 1.26;
    upperChest.castShadow = true;

    const collar = new THREE.Mesh(this.geo('gd_collar', () => new THREE.TorusGeometry(0.088, 0.028, 8, 14)), navyMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 1.40, 0);

    const vestBand = new THREE.Mesh(this.geo('gd_vest', () => new THREE.CylinderGeometry(0.228, 0.202, 0.26, 18)), vestMat);
    vestBand.scale.set(1.16, 1.0, 0.80);
    vestBand.position.y = 1.18;
    vestBand.rotation.y = Math.PI / 2;

    const belt = new THREE.Mesh(this.geo('gd_belt', () => new THREE.CylinderGeometry(0.188, 0.188, 0.075, 16)), bootMat);
    belt.scale.set(1.14, 1.0, 0.79);
    belt.position.y = 0.92;
    const buckle = new THREE.Mesh(this.geo('gd_buckle', () => new THREE.BoxGeometry(0.085, 0.072, 0.032)), goldMat);
    buckle.position.set(0, 0.92, -0.155);

    const radio = new THREE.Mesh(this.geo('gd_radio', () => new THREE.BoxGeometry(0.048, 0.10, 0.036)), bootMat);
    radio.position.set(-0.145, 1.24, -0.135);
    const whistle = new THREE.Mesh(this.geo('gd_whistle', () => new THREE.BoxGeometry(0.055, 0.055, 0.10)), silverMat);
    whistle.position.set(0.065, 1.32, -0.165);

    const epauletteGeo = this.geo('gd_epaul', () => new THREE.BoxGeometry(0.11, 0.022, 0.052));
    for (const sx of [-0.175, 0.175]) {
      const ep = new THREE.Mesh(epauletteGeo, goldMat);
      ep.position.set(sx, 1.39, 0);
      ep.rotation.z = sx > 0 ? -0.16 : 0.16;
      visual.add(ep);
    }

    visual.add(pelvis, lowerTorso, upperChest, collar, vestBand, belt, buckle, radio, whistle);

    // Boyun, 3D yüz + bıyık + polis/bekçi şapkası
    const neck = new THREE.Mesh(this.geo('r_neck', () => new THREE.CylinderGeometry(0.054, 0.066, 0.14, 14)), skinMat);
    neck.position.set(0, 1.47, 0);
    visual.add(neck);

    const headGroup = this.createHumanHeadGroup({
      faceMat: guardFaceMat,
      skinMat,
      hairMat,
      isGuard: true
    });
    headGroup.position.set(0, 1.62, 0);

    const capCrown = new THREE.Mesh(this.geo('gd_capTop', () => new THREE.CylinderGeometry(0.165, 0.138, 0.105, 16)), navyMat);
    capCrown.position.set(0, 0.125, 0.01);
    const capBand = new THREE.Mesh(this.geo('gd_capBand', () => new THREE.CylinderGeometry(0.140, 0.140, 0.042, 16)), goldMat);
    capBand.position.y = 0.062;
    const capVisor = new THREE.Mesh(
      this.geo('gd_capVisor', () => new THREE.CylinderGeometry(0.148, 0.148, 0.026, 14, 1, false, Math.PI - 0.8, 1.6)),
      bootMat
    );
    capVisor.position.set(0, 0.044, -0.092);
    capVisor.rotation.x = -0.20;
    const crest = new THREE.Mesh(this.geo('gd_crest', () => new THREE.SphereGeometry(0.026, 10, 8)), goldMat);
    crest.position.set(0, 0.115, -0.145);
    headGroup.add(capCrown, capBand, capVisor, crest);
    visual.add(headGroup);

    // Eklemli Bekçi Kolları + Parmaklı Eller + El Feneri
    const shoulderGeo = this.geo('gd_shld', () => new THREE.SphereGeometry(0.068, 12, 10));
    const upperArmGeo = this.geo('gd_uArm', () => new THREE.CylinderGeometry(0.062, 0.050, 0.25, 12));
    const elbowGeo = this.geo('gd_elb', () => new THREE.SphereGeometry(0.048, 10, 8));
    const foreArmGeo = this.geo('gd_fArm', () => new THREE.CylinderGeometry(0.050, 0.036, 0.24, 12));

    const makeGuardArm = (xPos, withTorch) => {
      const arm = new THREE.Group();
      arm.position.set(xPos, 1.35, 0);

      const shoulder = new THREE.Mesh(shoulderGeo, navyMat);
      const upper = new THREE.Mesh(upperArmGeo, navyMat);
      upper.position.y = -0.135;
      upper.castShadow = true;

      const elbow = new THREE.Group();
      elbow.position.y = -0.265;

      const elbowCap = new THREE.Mesh(elbowGeo, navyMat);
      const lower = new THREE.Mesh(foreArmGeo, navyMat);
      lower.position.y = -0.125;
      lower.castShadow = true;

      const hand = this.createHandMesh(skinMat);
      hand.position.y = -0.285;
      elbow.add(elbowCap, lower, hand);

      if (withTorch) {
        const torchBody = new THREE.Mesh(this.geo('gd_torch', () => new THREE.CylinderGeometry(0.038, 0.032, 0.22, 10)), bootMat);
        torchBody.rotation.x = Math.PI / 2;
        torchBody.position.set(0, -0.295, -0.10);

        const torchLens = new THREE.Mesh(
          this.geo('gd_lens', () => new THREE.SphereGeometry(0.038, 10, 8)),
          this.stdMat(0xfffbeb, { emissive: 0xfef08a, emissiveIntensity: 2.0 })
        );
        torchLens.position.set(0, -0.295, -0.21);

        const torchConeMat = new THREE.MeshBasicMaterial({
          color: 0xfef3c7,
          transparent: true,
          opacity: 0.16,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide
        });
        const torchCone = new THREE.Mesh(
          this.geo('gd_beam', () => new THREE.ConeGeometry(0.75, 3.2, 16, 1, true)),
          torchConeMat
        );
        torchCone.rotation.x = Math.PI / 2;
        torchCone.position.set(0, -0.295, -1.80);

        const torchGlow = this.createGlowSprite(0xfef08a, 1.1, 0.75);
        torchGlow.position.set(0, -0.295, -0.23);

        elbow.add(torchBody, torchLens, torchCone, torchGlow);
        arm.userData.torchConeMat = torchConeMat;
      }

      arm.add(shoulder, upper, elbow);
      return { arm, elbow };
    };

    const leftArmRig = makeGuardArm(-0.268, false);
    const rightArmRig = makeGuardArm(0.268, true);
    const leftArm = leftArmRig.arm;
    const rightArm = rightArmRig.arm;
    const leftForearm = leftArmRig.elbow;
    const rightForearm = rightArmRig.elbow;
    const torchConeMat = rightArm.userData.torchConeMat;
    visual.add(leftArm, rightArm);

    // Eklemli Bekçi Bacakları & Deri Botlar
    const thighGeo = this.geo('gd_thigh', () => new THREE.CylinderGeometry(0.092, 0.068, 0.36, 14));
    const kneeGeo = this.geo('gd_knee', () => new THREE.SphereGeometry(0.066, 12, 10));
    const shinGeo = this.geo('gd_shin', () => new THREE.CylinderGeometry(0.068, 0.048, 0.36, 14));
    const bootShaftGeo = this.geo('gd_bShaft', () => new THREE.CylinderGeometry(0.056, 0.056, 0.11, 12));
    const bootSoleGeo = this.geo('gd_bootSole', () => new THREE.ExtrudeGeometry(this.createFootSoleShape(1.04, 1.02), {
      depth: 0.034,
      bevelEnabled: true,
      bevelThickness: 0.006,
      bevelSize: 0.005,
      bevelSegments: 2,
      curveSegments: 14
    }));
    const bootUpperGeo = this.geo('gd_bootUp', () => new THREE.CylinderGeometry(0.058, 0.072, 0.21, 14));
    const bootToeGeo = this.geo('gd_bootToe', () => new THREE.SphereGeometry(0.074, 14, 10));

    const makeGuardLeg = (xPos) => {
      const leg = new THREE.Group();
      leg.position.set(xPos, 0.86, 0);

      const thigh = new THREE.Mesh(thighGeo, pantsMat);
      thigh.position.y = -0.18;
      thigh.castShadow = true;

      const knee = new THREE.Group();
      knee.position.y = -0.38;

      const kneeCap = new THREE.Mesh(kneeGeo, pantsMat);
      const shin = new THREE.Mesh(shinGeo, pantsMat);
      shin.position.y = -0.18;
      shin.castShadow = true;

      const bootShaft = new THREE.Mesh(bootShaftGeo, bootMat);
      bootShaft.position.y = -0.34;

      const bootGroup = new THREE.Group();
      bootGroup.position.set(0, -0.440, -0.028);

      const bootSole = new THREE.Mesh(bootSoleGeo, bootMat);
      bootSole.rotation.x = Math.PI / 2;
      bootSole.castShadow = true;

      const bootUpper = new THREE.Mesh(bootUpperGeo, bootMat);
      bootUpper.rotation.x = Math.PI / 2;
      bootUpper.scale.set(1.04, 1.0, 0.78);
      bootUpper.position.set(0, 0.042, 0.006);
      bootUpper.castShadow = true;

      const bootToe = new THREE.Mesh(bootToeGeo, bootMat);
      bootToe.scale.set(1.02, 0.62, 1.24);
      bootToe.position.set(0, 0.022, -0.088);

      bootGroup.add(bootSole, bootUpper, bootToe);
      knee.add(kneeCap, shin, bootShaft, bootGroup);
      leg.add(thigh, knee);
      return { leg, knee };
    };

    const leftLegRig = makeGuardLeg(-0.124);
    const rightLegRig = makeGuardLeg(0.124);
    const leftLeg = leftLegRig.leg;
    const rightLeg = rightLegRig.leg;
    const leftKnee = leftLegRig.knee;
    const rightKnee = rightLegRig.knee;
    visual.add(leftLeg, rightLeg);

    return {
      root,
      visual,
      contactShadow,
      leftArm,
      rightArm,
      leftForearm,
      rightForearm,
      leftLeg,
      rightLeg,
      leftKnee,
      rightKnee,
      torchConeMat
    };
  }

  createCarpetGeometryGroup(palette = null) {
    const group = new THREE.Group();
    const kilimTex = this.textures.createKilimTexture(palette);
    const carpetMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: kilimTex,
      roughness: 0.85,
      metalness: 0.04,
      emissive: palette?.emissive ?? 0x240505,
      emissiveIntensity: 0.3
    });
    const mesh = new THREE.Mesh(
      this.geo('carpetDeck', () => new THREE.BoxGeometry(1.26, 0.08, 2.15)),
      carpetMat
    );
    mesh.castShadow = true;
    group.userData.carpetMat = carpetMat;
    group.add(mesh);
    return group;
  }

  createBalloonMesh(withRopes = false) {
    const group = new THREE.Group();

    // 1) Klasik Sıcak Hava Balonu kubbesi
    const balloonDome = new THREE.Group();
    balloonDome.userData.flyStyle = 'balloon';
    balloonDome.visible = this.activeFlyStyle === 'balloon';
    const slice = (Math.PI * 2) / 6;
    for (let i = 0; i < 6; i++) {
      const band = new THREE.Mesh(
        this.geo(`bGore_${i}`, () => new THREE.SphereGeometry(0.9, 14, 10, i * slice, slice + 0.02)),
        this.sharedBalloonMats[i % this.sharedBalloonMats.length]
      );
      band.scale.set(1, 1.24, 1);
      balloonDome.add(band);
    }
    group.add(balloonDome);
    this.flyStyleGroups.push(balloonDome);

    // 2) Uzak Doğu Gökyüzü Feneri (Japonya, Çin, Güney Kore)
    const lanternDome = new THREE.Group();
    lanternDome.userData.flyStyle = 'sky_lantern';
    lanternDome.visible = this.activeFlyStyle === 'sky_lantern';
    const lanternBody = new THREE.Mesh(
      this.geo('flyLantern', () => new THREE.CylinderGeometry(0.84, 0.62, 1.72, 6)),
      this.sharedBalloonMats[0]
    );
    lanternBody.position.y = 0.08;
    const lanternFrameMat = this.sharedBalloonMats[2];
    const lanternCap = new THREE.Mesh(
      this.geo('flyLantCap', () => new THREE.CylinderGeometry(0.88, 0.88, 0.14, 6)),
      lanternFrameMat
    );
    lanternCap.position.y = 0.94;
    const lanternBase = new THREE.Mesh(
      this.geo('flyLantBase', () => new THREE.CylinderGeometry(0.65, 0.65, 0.12, 6)),
      lanternFrameMat
    );
    lanternBase.position.y = -0.78;
    lanternDome.add(lanternBody, lanternCap, lanternBase);
    group.add(lanternDome);
    this.flyStyleGroups.push(lanternDome);

    // 3) Avrupa Zeplini (Almanya, İngiltere, Rusya)
    const zeppelinDome = new THREE.Group();
    zeppelinDome.userData.flyStyle = 'zeppelin';
    zeppelinDome.visible = this.activeFlyStyle === 'zeppelin';
    const zepHull = new THREE.Mesh(
      this.geo('flyZepHull', () => new THREE.SphereGeometry(0.76, 18, 12)),
      this.sharedBalloonMats[0]
    );
    zepHull.scale.set(0.82, 0.82, 1.92);
    const zepStripe = new THREE.Mesh(
      this.geo('flyZepStr', () => new THREE.TorusGeometry(0.64, 0.07, 8, 18)),
      this.sharedBalloonMats[1]
    );
    const zepFin = new THREE.Mesh(
      this.geo('flyZepFin', () => new THREE.BoxGeometry(1.45, 0.08, 0.45)),
      this.sharedBalloonMats[2]
    );
    zepFin.position.set(0, 0.06, 1.15);
    zeppelinDome.add(zepHull, zepStripe, zepFin);
    group.add(zeppelinDome);
    this.flyStyleGroups.push(zeppelinDome);

    // 4) Güneş Küresi / Çakra Diski (Mısır, Hindistan)
    const sunOrbDome = new THREE.Group();
    sunOrbDome.userData.flyStyle = 'sun_orb';
    sunOrbDome.visible = this.activeFlyStyle === 'sun_orb';
    const sunCore = new THREE.Mesh(
      this.geo('flySunCore', () => new THREE.SphereGeometry(0.78, 18, 14)),
      this.sharedBalloonMats[0]
    );
    const sunRing = new THREE.Mesh(
      this.geo('flySunRing', () => new THREE.TorusGeometry(1.06, 0.08, 8, 24)),
      this.sharedBalloonMats[1]
    );
    sunRing.rotation.x = Math.PI / 3;
    const sunRing2 = new THREE.Mesh(
      this.geo('flySunRing', () => new THREE.TorusGeometry(1.06, 0.08, 8, 24)),
      this.sharedBalloonMats[2]
    );
    sunRing2.rotation.y = Math.PI / 3;
    sunOrbDome.add(sunCore, sunRing, sunRing2);
    group.add(sunOrbDome);
    this.flyStyleGroups.push(sunOrbDome);

    const crownRing = new THREE.Mesh(
      this.geo('bRing', () => new THREE.TorusGeometry(0.28, 0.05, 8, 16)),
      this.stdMat(0x334155, { metalness: 0.7, roughness: 0.3 })
    );
    crownRing.rotation.x = Math.PI / 2;
    crownRing.position.y = -0.96;
    group.add(crownRing);

    const flame = new THREE.Mesh(
      this.geo('bFlame', () => new THREE.ConeGeometry(0.11, 0.28, 8)),
      this.stdMat(0xff9f1a, { emissive: 0xff6b00, emissiveIntensity: 1.6 })
    );
    flame.position.y = -0.82;
    group.add(flame);

    if (withRopes) {
      const ropeMat = this.stdMat(0x78553a, { roughness: 0.9 });
      const ropeGeo = this.geo('bRope', () => new THREE.CylinderGeometry(0.018, 0.018, 1.3, 6));
      for (const [rx, rz] of [[-0.32, 0.2], [0.32, 0.2], [-0.32, -0.2], [0.32, -0.2]]) {
        const rope = new THREE.Mesh(ropeGeo, ropeMat);
        rope.position.set(rx, -1.25, rz);
        group.add(rope);
      }
    } else {
      const basket = new THREE.Mesh(
        this.geo('bBasket', () => new THREE.CylinderGeometry(0.28, 0.24, 0.36, 8)),
        this.stdMat(0x8d6e63, { roughness: 0.9 })
      );
      basket.position.y = -1.38;
      group.add(basket);
    }
    return group;
  }

  createObstacle(type) {
    const group = new THREE.Group();
    let collider;

    switch (type) {
      case 'tram': {
        const redPaint = this.physMat('tramRed', { color: 0xb91c1c, roughness: 0.25, metalness: 0.15, clearcoat: 0.85, clearcoatRoughness: 0.15 });
        const creamPaint = this.physMat('tramCream', { color: 0xfaf3e0, roughness: 0.3, clearcoat: 0.65 });
        const roofMat = this.stdMat(0x334155, { roughness: 0.65, metalness: 0.3 });
        const brassMat = this.stdMat(0xd4af37, { metalness: 0.85, roughness: 0.25 });
        const glassMat = this.physMat('tramGlass', { color: 0x0f172a, roughness: 0.05, metalness: 0.2, clearcoat: 1.0, opacity: 0.85, transparent: true });
        const signMat = this.stdMat(0xffffff, { map: this.textures.createTramSignTexture(), roughness: 0.35, texKey: 'tramSign' });

        // Alt gövde + tamponlar
        const lower = new THREE.Mesh(this.geo('t_low', () => new THREE.BoxGeometry(1.94, 1.25, 8.1)), redPaint);
        lower.position.y = 0.82;
        lower.castShadow = true;
        lower.receiveShadow = true;

        const brassBelt = new THREE.Mesh(this.geo('t_belt', () => new THREE.BoxGeometry(1.98, 0.08, 8.14)), brassMat);
        brassBelt.position.y = 1.44;

        const upper = new THREE.Mesh(this.geo('t_up', () => new THREE.BoxGeometry(1.86, 1.15, 7.92)), creamPaint);
        upper.position.y = 2.02;
        upper.castShadow = true;

        // Kavisli çatı
        const roof = new THREE.Mesh(this.geo('t_roof', () => new THREE.CylinderGeometry(0.93, 0.93, 7.9, 12, 1, false, -Math.PI / 2, Math.PI)), roofMat);
        roof.rotation.x = -Math.PI / 2;
        roof.scale.set(1, 1, 0.35);
        roof.position.y = 2.60;
        roof.castShadow = true;

        // Ön / yan pencereler
        const frontGlass = new THREE.Mesh(this.geo('t_fGlass', () => new THREE.BoxGeometry(1.52, 0.72, 8.0)), glassMat);
        frontGlass.position.y = 2.04;
        const sideGlass = new THREE.Mesh(this.geo('t_sGlass', () => new THREE.BoxGeometry(1.90, 0.72, 6.8)), glassMat);
        sideGlass.position.y = 2.04;

        // TAKSİM - TÜNEL tabelası
        const signFront = new THREE.Mesh(this.geo('t_sign', () => new THREE.BoxGeometry(1.32, 0.28, 0.08)), signMat);
        signFront.position.set(0, 2.55, 3.98);

        // Parlayan pirinç far
        const bezel = new THREE.Mesh(this.geo('t_bezel', () => new THREE.CylinderGeometry(0.22, 0.22, 0.12, 14)), brassMat);
        bezel.rotation.x = Math.PI / 2;
        bezel.position.set(0, 0.92, 4.06);

        const bulb = new THREE.Mesh(
          this.geo('t_bulb', () => new THREE.CylinderGeometry(0.16, 0.16, 0.14, 14)),
          this.stdMat(0xfffbeb, { emissive: 0xfde047, emissiveIntensity: 1.8 })
        );
        bulb.rotation.x = Math.PI / 2;
        bulb.position.set(0, 0.92, 4.07);

        const tramHalo = this.createGlowSprite(0xfde047, 1.8, 0.65);
        tramHalo.position.set(0, 0.92, 4.18);
        group.add(tramHalo);

        // Tekerlek boğumları + Pantograf
        const bogieGeo = this.geo('t_wheel', () => new THREE.CylinderGeometry(0.28, 0.28, 1.98, 12));
        for (const wz of [-2.4, -1.3, 1.3, 2.4]) {
          const w = new THREE.Mesh(bogieGeo, roofMat);
          w.rotation.z = Math.PI / 2;
          w.position.set(0, 0.28, wz);
          group.add(w);
        }

        const panto = new THREE.Mesh(this.geo('t_panto', () => new THREE.BoxGeometry(0.95, 0.42, 0.95)), roofMat);
        panto.position.y = 3.05;

        group.add(lower, brassBelt, upper, roof, frontGlass, sideGlass, signFront, bezel, bulb, panto);
        collider = { halfW: 0.92, minY: 0, maxY: 2.95, halfD: 4.05, passRule: 'lane' };
        break;
      }

      case 'double_decker': {
        const busRed = this.physMat('busRed', { color: 0xc8102e, roughness: 0.28, metalness: 0.14, clearcoat: 0.8 });
        const trimGold = this.stdMat(0xfbbf24, { metalness: 0.5, roughness: 0.35 });
        const darkTire = this.stdMat(0x111827, { roughness: 0.85 });
        const glassMat = this.physMat('tramGlass', { color: 0x0f172a, roughness: 0.05, metalness: 0.2, clearcoat: 1.0, opacity: 0.86, transparent: true });

        const lower = new THREE.Mesh(this.geo('dd_low', () => new THREE.BoxGeometry(1.94, 1.55, 7.9)), busRed);
        lower.position.y = 1.05;
        lower.castShadow = true;
        lower.receiveShadow = true;

        const upper = new THREE.Mesh(this.geo('dd_up', () => new THREE.BoxGeometry(1.90, 1.48, 7.7)), busRed);
        upper.position.y = 2.62;
        upper.castShadow = true;

        const stripe = new THREE.Mesh(this.geo('dd_str', () => new THREE.BoxGeometry(1.98, 0.14, 7.95)), trimGold);
        stripe.position.y = 1.84;

        const glassLow = new THREE.Mesh(this.geo('dd_g1', () => new THREE.BoxGeometry(1.96, 0.65, 6.8)), glassMat);
        glassLow.position.y = 1.25;
        const glassUp = new THREE.Mesh(this.geo('dd_g2', () => new THREE.BoxGeometry(1.93, 0.72, 6.8)), glassMat);
        glassUp.position.y = 2.74;

        const frontGlass = new THREE.Mesh(this.geo('dd_fg', () => new THREE.BoxGeometry(1.56, 0.76, 7.82)), glassMat);
        frontGlass.position.y = 2.74;

        const tireGeo = this.geo('t_wheel', () => new THREE.CylinderGeometry(0.28, 0.28, 1.98, 12));
        for (const wz of [-2.3, 2.3]) {
          const w = new THREE.Mesh(tireGeo, darkTire);
          w.rotation.z = Math.PI / 2;
          w.scale.set(1.2, 1, 1.2);
          w.position.set(0, 0.34, wz);
          group.add(w);
        }

        group.add(lower, upper, stripe, glassLow, glassUp, frontGlass);
        collider = { halfW: 0.94, minY: 0, maxY: 3.38, halfD: 3.95, passRule: 'lane' };
        break;
      }

      case 'taxi': {
        const taxiTex = this.textures.createTaxiSideTexture();
        const yellowBody = this.physMat('taxiPaint', {
          color: 0xffffff,
          map: taxiTex,
          roughness: 0.22,
          metalness: 0.18,
          clearcoat: 0.92,
          clearcoatRoughness: 0.12
        });
        const pureYellow = this.physMat('taxiHood', { color: 0xf5b800, roughness: 0.22, metalness: 0.18, clearcoat: 0.92 });
        const glassMat = this.physMat('carGlass', { color: 0x0f172a, roughness: 0.06, metalness: 0.25, clearcoat: 1.0, opacity: 0.88, transparent: true });
        const tireMat = this.stdMat(0x111827, { roughness: 0.9 });
        const rimMat = this.stdMat(0xd1d5db, { metalness: 0.85, roughness: 0.22 });
        const bumperMat = this.stdMat(0x1f2937, { roughness: 0.5 });

        const lower = new THREE.Mesh(this.geo('tx_low', () => new THREE.BoxGeometry(1.86, 0.68, 4.2)), yellowBody);
        lower.position.y = 0.56;
        lower.castShadow = true;

        const hood = new THREE.Mesh(this.geo('tx_hood', () => new THREE.BoxGeometry(1.82, 0.12, 1.35)), pureYellow);
        hood.position.set(0, 0.92, 1.35);

        const cabin = new THREE.Mesh(this.geo('tx_cabin', () => new THREE.BoxGeometry(1.56, 0.58, 2.2)), glassMat);
        cabin.position.set(0, 1.18, -0.15);
        cabin.castShadow = true;

        const roof = new THREE.Mesh(this.geo('tx_roof', () => new THREE.BoxGeometry(1.50, 0.08, 1.95)), pureYellow);
        roof.position.set(0, 1.50, -0.15);

        const sign = new THREE.Mesh(
          this.geo('tx_sign', () => new THREE.BoxGeometry(0.60, 0.20, 0.26)),
          this.stdMat(0xfffbeb, { emissive: 0xfef08a, emissiveIntensity: 1.2 })
        );
        sign.position.set(0, 1.63, -0.15);

        const bumper = new THREE.Mesh(this.geo('tx_bumper', () => new THREE.BoxGeometry(1.90, 0.22, 4.28)), bumperMat);
        bumper.position.y = 0.26;

        // Parlayan ön farlar
        const hlMat = this.stdMat(0xffffff, { emissive: 0xfff3b0, emissiveIntensity: 1.6 });
        const hlGeo = this.geo('tx_hl', () => new THREE.BoxGeometry(0.32, 0.18, 0.06));
        for (const hx of [-0.62, 0.62]) {
          const hl = new THREE.Mesh(hlGeo, hlMat);
          hl.position.set(hx, 0.64, 2.12);
          const hlGlow = this.createGlowSprite(0xfef08a, 1.0, 0.55);
          hlGlow.position.set(hx, 0.64, 2.18);
          group.add(hl, hlGlow);
        }

        const tireGeo = this.geo('tx_tire', () => new THREE.CylinderGeometry(0.32, 0.32, 0.24, 16));
        const rimGeo = this.geo('tx_rim', () => new THREE.CylinderGeometry(0.18, 0.18, 0.26, 12));
        for (const [wx, wz] of [[-0.86, 1.32], [0.86, 1.32], [-0.86, -1.32], [0.86, -1.32]]) {
          const tire = new THREE.Mesh(tireGeo, tireMat);
          tire.rotation.z = Math.PI / 2;
          tire.position.set(wx, 0.32, wz);
          const rim = new THREE.Mesh(rimGeo, rimMat);
          rim.rotation.z = Math.PI / 2;
          rim.position.set(wx, 0.32, wz);
          group.add(tire, rim);
        }

        group.add(lower, hood, cabin, roof, sign, bumper);
        collider = { halfW: 0.90, minY: 0, maxY: 1.65, halfD: 2.1, passRule: 'lane' };
        break;
      }

      case 'simit': {
        const woodMat = this.stdMat(0x8b4513, { roughness: 0.72 });
        const brassMat = this.stdMat(0xd4af37, { metalness: 0.85, roughness: 0.25 });
        const redAwning = this.stdMat(0xc0392b, { roughness: 0.6 });
        const glassMat = this.physMat('simitGlass', { color: 0xe0f2fe, roughness: 0.05, clearcoat: 1.0, transparent: true, opacity: 0.38 });
        const simitMat = this.stdMat(0xd9822b, { roughness: 0.75 });

        const base = new THREE.Mesh(this.geo('sm_base', () => new THREE.BoxGeometry(1.56, 0.86, 2.12)), woodMat);
        base.position.y = 0.70;
        base.castShadow = true;

        const showcase = new THREE.Mesh(this.geo('sm_case', () => new THREE.BoxGeometry(1.42, 0.76, 1.92)), glassMat);
        showcase.position.y = 1.50;

        // Pirinç köşe direkleri
        const postGeo = this.geo('sm_post', () => new THREE.CylinderGeometry(0.035, 0.035, 0.82, 8));
        for (const [px, pz] of [[-0.72, -0.96], [0.72, -0.96], [-0.72, 0.96], [0.72, 0.96]]) {
          const p = new THREE.Mesh(postGeo, brassMat);
          p.position.set(px, 1.52, pz);
          group.add(p);
        }

        const roof = new THREE.Mesh(this.geo('sm_roof', () => new THREE.ConeGeometry(1.38, 0.42, 4)), redAwning);
        roof.rotation.y = Math.PI / 4;
        roof.scale.set(1.0, 1.0, 1.32);
        roof.position.y = 2.14;
        roof.castShadow = true;

        // Susamlı altın simit yığınları
        const simitGeo = this.geo('sm_ring', () => new THREE.TorusGeometry(0.15, 0.052, 8, 16));
        for (let row = 0; row < 2; row++) {
          for (let col = -1; col <= 1; col++) {
            const s = new THREE.Mesh(simitGeo, simitMat);
            s.position.set(col * 0.36, 1.28 + row * 0.11, 0.28 - row * 0.25);
            s.rotation.x = Math.PI / 2 - 0.15;
            group.add(s);
          }
        }

        const wheelGeo = this.geo('sm_wheel', () => new THREE.TorusGeometry(0.32, 0.05, 8, 16));
        for (const wx of [-0.84, 0.84]) {
          const w = new THREE.Mesh(wheelGeo, woodMat);
          w.rotation.y = Math.PI / 2;
          w.position.set(wx, 0.36, 0);
          group.add(w);
        }

        group.add(base, showcase, roof);
        collider = { halfW: 0.82, minY: 0, maxY: 2.05, halfD: 1.08, passRule: 'lane' };
        break;
      }

      case 'barrier_low': {
        const stripeMat = this.stdMat(0xffffff, { map: this.textures.createBarrierStripeTexture(), roughness: 0.45, texKey: 'bStripe' });
        const darkMetal = this.stdMat(0x334155, { metalness: 0.6, roughness: 0.4 });

        const board = new THREE.Mesh(this.geo('bl_board', () => new THREE.BoxGeometry(2.2, 0.46, 0.18)), stripeMat);
        board.position.y = 0.78;
        board.castShadow = true;

        const legGeo = this.geo('bl_leg', () => new THREE.CylinderGeometry(0.06, 0.08, 0.96, 8));
        for (const lx of [-0.90, 0.90]) {
          const leg = new THREE.Mesh(legGeo, darkMetal);
          leg.position.set(lx, 0.48, 0);
          group.add(leg);
        }

        const beacon = new THREE.Mesh(
          this.geo('bl_beacon', () => new THREE.SphereGeometry(0.11, 10, 8)),
          this.stdMat(0xff9f1a, { emissive: 0xff6b00, emissiveIntensity: 1.5 })
        );
        beacon.position.set(0, 1.08, 0);

        group.add(board, beacon);
        collider = { halfW: 1.05, minY: 0, maxY: 1.02, halfD: 0.25, passRule: 'jump' };
        break;
      }

      case 'ramp': {
        const stripeMat = this.stdMat(0xffffff, { map: this.textures.createBarrierStripeTexture(), roughness: 0.45, texKey: 'bStripe' });
        const steelMat = this.stdMat(0x334155, { metalness: 0.65, roughness: 0.38 });

        const angle = Math.atan2(2.95, 4.3);
        const deck = new THREE.Mesh(this.geo('rmp_deck', () => new THREE.BoxGeometry(1.9, 0.14, 5.22)), stripeMat);
        deck.rotation.x = angle;
        deck.position.set(0, 1.44, 0);
        deck.receiveShadow = true;
        deck.castShadow = true;

        const postGeo = this.geo('rmp_post', () => new THREE.BoxGeometry(0.16, 2.85, 0.16));
        for (const px of [-0.84, 0.84]) {
          const post = new THREE.Mesh(postGeo, steelMat);
          post.position.set(px, 1.42, -1.95);
          group.add(post);
        }

        group.add(deck);
        collider = { halfW: 0.94, minY: 0, maxY: 2.95, halfD: 2.15, passRule: 'ramp' };
        break;
      }

      case 'barrier_high':
      default: {
        const stripeMat = this.stdMat(0xffffff, { map: this.textures.createBarrierStripeTexture(), roughness: 0.45, texKey: 'bStripe' });
        const steelMat = this.stdMat(0x475569, { metalness: 0.7, roughness: 0.35 });

        const board = new THREE.Mesh(this.geo('bh_board', () => new THREE.BoxGeometry(2.26, 0.85, 0.22)), stripeMat);
        board.position.y = 2.08;
        board.castShadow = true;

        const postGeo = this.geo('bh_post', () => new THREE.CylinderGeometry(0.075, 0.09, 2.65, 8));
        for (const px of [-1.06, 1.06]) {
          const post = new THREE.Mesh(postGeo, steelMat);
          post.position.set(px, 1.32, 0);
          post.castShadow = true;
          group.add(post);
        }

        group.add(board);
        collider = { halfW: 1.0, minY: 1.48, maxY: 2.6, halfD: 0.24, passRule: 'slide' };
        break;
      }
    }

    return { group, collider };
  }

  createCollectible(kind) {
    const group = new THREE.Group();

    switch (kind) {
      case 'coin': {
        const coinTex = this.textures.createCoinTextures();
        const goldMat = this.stdMat(0xffffff, {
          map: coinTex.map,
          bumpMap: coinTex.bumpMap,
          bumpScale: 0.03,
          metalness: 0.85,
          roughness: 0.2,
          emissive: 0xb45309,
          emissiveIntensity: 0.24,
          texKey: 'goldCoin'
        });
        const rimMat = this.stdMat(0xf59e0b, { metalness: 0.9, roughness: 0.2 });

        const coin = new THREE.Mesh(
          this.geo('c_coin', () => new THREE.CylinderGeometry(0.38, 0.38, 0.08, 16)),
          [rimMat, goldMat, goldMat]
        );
        coin.rotation.x = Math.PI / 2;
        const coinGlow = this.createGlowSprite(0xfbbf24, 1.3, 0.42);
        group.add(coin, coinGlow);
        break;
      }
      case 'nazar': {
        group.add(this.createCharmMedallionMesh(true));
        break;
      }
      case 'balloon': {
        const mini = this.createBalloonMesh(false);
        mini.scale.setScalar(0.54);
        mini.position.y = 0.25;
        group.add(mini);
        break;
      }
      case 'carpet': {
        const carpet = this.createCarpetGeometryGroup();
        carpet.scale.setScalar(0.75);
        carpet.rotation.x = 0.35;
        group.add(carpet);
        break;
      }
      case 'magnet': {
        const uBody = new THREE.Mesh(
          this.geo('magArc', () => new THREE.TorusGeometry(0.34, 0.11, 12, 20, Math.PI)),
          this.sharedMagnetBodyMat
        );
        const tipGeo = this.geo('magTip', () => new THREE.BoxGeometry(0.22, 0.20, 0.22));
        const tipMat = this.stdMat(0xe2e8f0, { metalness: 0.88, roughness: 0.2 });
        for (const tx of [-0.34, 0.34]) {
          const tip = new THREE.Mesh(tipGeo, tipMat);
          tip.position.set(tx, -0.1, 0);
          group.add(tip);
        }
        group.add(uBody);
        break;
      }
      case 'multiplier': {
        const gem = new THREE.Mesh(
          this.geo('multGem', () => new THREE.OctahedronGeometry(0.46, 0)),
          this.sharedMultGemMat
        );
        group.add(gem);
        break;
      }
      case 'shoes': {
        const orangeMat = this.physMat('shJmpMat', { color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 0.38, roughness: 0.25, clearcoat: 0.85 });
        const whiteMat = this.stdMat(0xffffff, { roughness: 0.3 });
        const springMat = this.stdMat(0xfde047, { metalness: 0.85, roughness: 0.2, emissive: 0xca8a04, emissiveIntensity: 0.25 });

        const boot = new THREE.Mesh(this.geo('jp_boot', () => new THREE.CapsuleGeometry(0.16, 0.26, 6, 12)), orangeMat);
        boot.rotation.x = Math.PI / 2;
        boot.position.y = 0.20;
        const sole = new THREE.Mesh(this.geo('jp_sole', () => new THREE.CylinderGeometry(0.18, 0.19, 0.08, 14)), whiteMat);
        sole.position.y = 0.06;

        for (let i = 0; i < 3; i++) {
          const coil = new THREE.Mesh(this.geo('jp_coil', () => new THREE.TorusGeometry(0.14, 0.025, 8, 16)), springMat);
          coil.rotation.x = Math.PI / 2;
          coil.position.y = -0.02 - i * 0.085;
          group.add(coil);
        }

        const glow = this.createGlowSprite(0xfb923c, 1.45, 0.45);
        group.add(boot, sole, glow);
        break;
      }
      case 'chest': {
        const woodMat = this.stdMat(0x7c2d12, { roughness: 0.72 });
        const goldMat = this.stdMat(0xfbbf24, { metalness: 0.88, roughness: 0.2, emissive: 0xb45309, emissiveIntensity: 0.3 });
        const coreGlow = this.stdMat(0xfef08a, { emissive: 0xfde047, emissiveIntensity: 1.8 });

        const box = new THREE.Mesh(this.geo('ch_box', () => new THREE.BoxGeometry(0.76, 0.46, 0.56)), woodMat);
        box.position.y = -0.04;
        const band = new THREE.Mesh(this.geo('ch_band', () => new THREE.BoxGeometry(0.80, 0.10, 0.60)), goldMat);
        band.position.y = 0.14;
        const lid = new THREE.Mesh(this.geo('ch_lid', () => new THREE.CylinderGeometry(0.28, 0.28, 0.76, 12, 1, false, 0, Math.PI)), woodMat);
        lid.rotation.z = Math.PI / 2;
        lid.position.set(0, 0.20, 0.04);
        lid.rotation.x = -0.22;
        const seam = new THREE.Mesh(this.geo('ch_seam', () => new THREE.BoxGeometry(0.68, 0.06, 0.48)), coreGlow);
        seam.position.y = 0.18;
        const lock = new THREE.Mesh(this.geo('ch_lock', () => new THREE.BoxGeometry(0.14, 0.16, 0.08)), goldMat);
        lock.position.set(0, 0.14, -0.29);

        const glow = this.createGlowSprite(0xfde047, 1.8, 0.55);
        glow.position.y = 0.16;
        group.add(box, band, lid, seam, lock, glow);
        break;
      }
    }

    return group;
  }

  createRegionChunk(region, variantIndex) {
    const group = new THREE.Group();
    const isWet = region.weather === 'rain';
    const roadTex = this.textures.createRoadTextures(region.id, region.roadColor, isWet);
    const curbTex = this.textures.createCurbTextures(region.curbColor);

    const roadWidth = LANE_WIDTH * 3 + 1.2;
    const roadMat = this.stdMat(0xffffff, {
      map: roadTex.map,
      bumpMap: roadTex.bumpMap,
      bumpScale: 0.06,
      roughnessMap: roadTex.roughnessMap,
      roughness: isWet ? 0.45 : 0.85,
      metalness: isWet ? 0.18 : 0.04,
      texKey: `road_${region.id}`
    });

    const road = new THREE.Mesh(
      this.geo('roadMesh', () => new THREE.BoxGeometry(roadWidth, 0.4, CHUNK_LENGTH)),
      roadMat
    );
    road.position.set(0, -0.2, -CHUNK_LENGTH / 2);
    road.receiveShadow = true;
    group.add(road);

    const curbMat = this.stdMat(0xffffff, {
      map: curbTex.map,
      bumpMap: curbTex.bumpMap,
      bumpScale: 0.04,
      roughness: 0.82,
      texKey: `curb_${region.curbColor}`
    });
    const curbGeo = this.geo('curbMesh', () => new THREE.BoxGeometry(2.3, 0.56, CHUNK_LENGTH));
    for (const side of [-1, 1]) {
      const curb = new THREE.Mesh(curbGeo, curbMat);
      curb.position.set(side * (roadWidth / 2 + 1.15), -0.11, -CHUNK_LENGTH / 2);
      curb.receiveShadow = true;
      group.add(curb);

      // Kaldırım kenarı yumuşak temas gölgesi (Ambient Occlusion şeridi)
      const aoStrip = new THREE.Mesh(
        this.geo('aoStrip', () => new THREE.PlaneGeometry(0.55, CHUNK_LENGTH)),
        this.stdMat(0x0f172a, { opacity: 0.24, roughness: 1.0 })
      );
      aoStrip.rotation.x = -Math.PI / 2;
      aoStrip.position.set(side * (roadWidth / 2 - 0.25), 0.012, -CHUNK_LENGTH / 2);
      group.add(aoStrip);
    }

    const wingGeo = this.geo('wingMesh', () => new THREE.PlaneGeometry(42, CHUNK_LENGTH));
    const wingMat = this.stdMat(region.groundColor, { roughness: 0.95, metalness: 0.0 });
    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(wingGeo, wingMat);
      wing.rotation.x = -Math.PI / 2;
      wing.position.set(side * (roadWidth / 2 + 23.2), -0.22, -CHUNK_LENGTH / 2);
      wing.receiveShadow = true;
      group.add(wing);
    }

    // Raylar veya Şerit Çizgileri
    if (region.hasTramRails) {
      const railMat = this.stdMat(0x94a3b8, { metalness: 0.85, roughness: 0.25 });
      const railGeo = this.geo('rail', () => new THREE.BoxGeometry(0.08, 0.05, CHUNK_LENGTH));
      for (const laneCenter of [-LANE_WIDTH, 0, LANE_WIDTH]) {
        for (const offset of [-0.46, 0.46]) {
          const rail = new THREE.Mesh(railGeo, railMat);
          rail.position.set(laneCenter + offset, 0.025, -CHUNK_LENGTH / 2);
          group.add(rail);
        }
      }
    } else {
      const dashMat = this.stdMat(0xffffff, {
        map: this.textures.createLaneDashTexture(),
        opacity: 0.9,
        roughness: 0.7,
        texKey: 'laneDash'
      });
      const dashStripGeo = this.geo('dashStrip', () => new THREE.PlaneGeometry(0.14, CHUNK_LENGTH));
      for (const lx of [-LANE_WIDTH / 2, LANE_WIDTH / 2]) {
        const strip = new THREE.Mesh(dashStripGeo, dashMat);
        strip.rotation.x = -Math.PI / 2;
        strip.position.set(lx, 0.015, -CHUNK_LENGTH / 2);
        group.add(strip);
      }
    }

    this.populateRegionLandmarks(group, region, variantIndex);
    return group;
  }

  populateRegionLandmarks(group, region, variantIndex) {
    const style = region.propStyle || region.id;

    // Kaldırım kenarı sokak lambaları
    if (style === 'marmara' || style === 'ege' || style === 'akdeniz' || style === 'guneydoguanadolu') {
      const lamp = this.createStreetLamp();
      lamp.position.set(variantIndex === 0 ? -5.1 : 5.1, 0.17, -15);
      group.add(lamp);
    }

    for (let i = 0; i < 3; i++) {
      const z = -5 - i * 10;
      for (const side of [-1, 1]) {
        const x = side * (8.4 + ((i + variantIndex) % 2) * 1.4);
        this.addSideProp(group, region, x, z, side, i, variantIndex);
      }
    }

    if (region.id === 'marmara' && variantIndex === 0) {
      const tower = this.createGalataTower();
      tower.position.set(-13.8, 0, -18);
      group.add(tower);
    } else if (style === 'marmara' && variantIndex === 1) {
      const bridge = this.createBosphorusArch(region.accentColor);
      bridge.position.set(0, 0, -15);
      group.add(bridge);
    }

    this.addCountryLandmark(group, region, variantIndex);

    if (style === 'marmara' || style === 'ege' || style === 'guneydoguanadolu' || variantIndex === 0) {
      // Kaldırım kenarı bayrak direği (seçili ülke bayrağını dinamik gösterir)
      const flagPole = this.createTurkishFlagOnPole();
      flagPole.position.set(variantIndex === 0 ? 5.3 : -5.3, 0.17, -9);
      if (variantIndex === 0) {
        flagPole.rotation.y = Math.PI;
      }
      group.add(flagPole);
    }

    if (style === 'marmara') {
      // Üst tramvay / metro katenar hattı
      const wireMat = this.stdMat(0x1e293b, { metalness: 0.6, roughness: 0.5 });
      const spanWire = new THREE.Mesh(this.geo('catSpan', () => new THREE.CylinderGeometry(0.022, 0.022, 11.4, 6)), wireMat);
      spanWire.rotation.z = Math.PI / 2;
      spanWire.position.set(0, 5.2, -15);
      group.add(spanWire);
    } else if (style === 'icanadolu') {
      const b1 = this.createBalloonMesh(false);
      b1.scale.setScalar(1.9);
      b1.position.set(variantIndex === 0 ? 11.5 : -11.5, 13.5, -20);
      const b2 = this.createBalloonMesh(false);
      b2.scale.setScalar(1.3);
      b2.position.set(variantIndex === 0 ? -15 : 15, 16, -10);
      group.add(b1, b2);
    } else if (style === 'akdeniz') {
      const sea = new THREE.Mesh(
        this.geo('seaStrip', () => new THREE.PlaneGeometry(32, CHUNK_LENGTH)),
        this.physMat('akdenizSea', {
          color: 0x06b6d4,
          emissive: 0x0891b2,
          emissiveIntensity: 0.2,
          roughness: 0.12,
          metalness: 0.15,
          clearcoat: 1.0
        })
      );
      sea.rotation.x = -Math.PI / 2;
      sea.position.set(24, -0.16, -CHUNK_LENGTH / 2);
      group.add(sea);
    }
  }

  createStreetLamp() {
    const group = new THREE.Group();
    const iron = this.stdMat(0x1e293b, { metalness: 0.7, roughness: 0.35 });
    const pole = new THREE.Mesh(this.geo('lampPole', () => new THREE.CylinderGeometry(0.06, 0.09, 4.2, 8)), iron);
    pole.position.y = 2.1;
    pole.castShadow = true;

    const lantern = new THREE.Mesh(
      this.geo('lampBulb', () => new THREE.SphereGeometry(0.22, 10, 8)),
      this.stdMat(0xfffbeb, { emissive: 0xfde047, emissiveIntensity: 1.6 })
    );
    lantern.position.y = 4.35;
    const halo = this.createGlowSprite(0xfde68a, 2.4, 0.6);
    halo.position.y = 4.35;
    group.add(pole, lantern, halo);
    return group;
  }

  createTurkishFlagOnPole() {
    const group = new THREE.Group();
    const metal = this.stdMat(0xd1d5db, { metalness: 0.85, roughness: 0.25 });
    const gold = this.stdMat(0xfbbf24, { metalness: 0.9, roughness: 0.2 });

    const pole = new THREE.Mesh(this.geo('flagPole', () => new THREE.CylinderGeometry(0.045, 0.065, 5.2, 8)), metal);
    pole.position.y = 2.6;
    pole.castShadow = true;

    const alem = new THREE.Mesh(this.geo('flagAlem', () => new THREE.SphereGeometry(0.11, 10, 8)), gold);
    alem.position.y = 5.28;

    const cloth = new THREE.Mesh(this.geo('flagCloth', () => new THREE.BoxGeometry(1.65, 1.10, 0.03)), this.sharedFlagMat);
    cloth.position.set(0.84, 4.55, 0);
    cloth.rotation.y = 0.16;

    group.add(pole, alem, cloth);
    return group;
  }

  createCloudCluster() {
    const group = new THREE.Group();
    const cloudMat = this.stdMat(0xffffff, {
      roughness: 1.0,
      metalness: 0.0,
      texKey: 'cloudMat'
    });
    this.cloudMat = cloudMat;
    const puffGeo = this.geo('cloudPuff', () => new THREE.SphereGeometry(1.0, 10, 8));
    for (const [cx, cy, cz, sx, sy, sz] of [
      [0, 0, 0, 2.6, 1.1, 1.5],
      [-1.8, -0.2, 0.3, 1.8, 0.9, 1.2],
      [1.9, -0.25, -0.2, 1.9, 0.85, 1.3],
      [0.4, 0.55, 0.1, 1.6, 0.95, 1.1]
    ]) {
      const puff = new THREE.Mesh(puffGeo, cloudMat);
      puff.position.set(cx, cy, cz);
      puff.scale.set(sx, sy, sz);
      group.add(puff);
    }
    return group;
  }

  addSideProp(group, region, x, z, side, index, variantIndex) {
    const style = region.propStyle || region.id;
    switch (style) {
      case 'marmara': {
        const accentHex = region.accentColor || 0x991b1b;
        const palettes = [
          [0xd97757, accentHex],
          [0xe5b869, 0x1e3a8a],
          [0x6b93b8, accentHex],
          [0xd68c7c, 0x065f46]
        ];
        const [wall, accent] = palettes[(index + (side > 0 ? 1 : 0)) % palettes.length];
        const facade = this.textures.createBuildingFacadeTextures(wall, accent);
        const h = 5.8 + ((index + variantIndex) % 3) * 2.0;

        const mat = this.stdMat(0xffffff, {
          map: facade.map,
          emissiveMap: facade.emissiveMap,
          emissive: 0xffd27d,
          emissiveIntensity: 0.75,
          bumpMap: facade.bumpMap,
          bumpScale: 0.04,
          roughness: 0.78,
          texKey: `fac_${wall}_${accent}`
        });

        const bldg = new THREE.Mesh(this.geo(`mb_${h}`, () => new THREE.BoxGeometry(4.2, h, 5.6)), mat);
        bldg.position.set(x, h / 2, z);
        bldg.castShadow = true;
        bldg.receiveShadow = true;

        const cornice = new THREE.Mesh(
          this.geo('mb_cornice', () => new THREE.BoxGeometry(4.5, 0.35, 5.9)),
          this.stdMat(0x475569, { roughness: 0.7 })
        );
        cornice.position.set(x, h + 0.15, z);
        group.add(bldg, cornice);
        break;
      }
      case 'icanadolu': {
        const h = 5.2 + (index % 3) * 1.8;
        const body = new THREE.Mesh(
          this.geo(`fc_${h}`, () => new THREE.CylinderGeometry(0.95, 2.0, h, 9)),
          this.stdMat(0xd49664, { roughness: 0.92 })
        );
        body.position.set(x, h / 2, z);
        body.castShadow = true;

        const cap = new THREE.Mesh(
          this.geo('fc_cap', () => new THREE.ConeGeometry(1.18, 1.3, 9)),
          this.stdMat(0x7c4d34, { roughness: 0.95 })
        );
        cap.position.set(x, h + 0.35, z);
        cap.castShadow = true;
        group.add(body, cap);
        break;
      }
      case 'karadeniz':
      case 'doguanadolu': {
        const isSnow = style === 'doguanadolu';
        const trunk = new THREE.Mesh(
          this.geo('p_trunk', () => new THREE.CylinderGeometry(0.22, 0.34, 1.8, 7)),
          this.stdMat(0x5d4037, { roughness: 0.9 })
        );
        trunk.position.set(x, 0.9, z);
        trunk.castShadow = true;

        const leafMat = this.stdMat(isSnow ? 0xe2e8f0 : 0x166534, { roughness: 0.85 });
        for (let tier = 0; tier < 3; tier++) {
          const cone = new THREE.Mesh(
            this.geo(`p_tier_${tier}`, () => new THREE.ConeGeometry(1.75 - tier * 0.38, 2.1, 9)),
            leafMat
          );
          cone.position.set(x, 2.2 + tier * 1.15, z);
          cone.castShadow = true;
          group.add(cone);
        }
        group.add(trunk);
        break;
      }
      case 'ege': {
        const marble = this.stdMat(0xf1ece1, { roughness: 0.55, metalness: 0.04 });
        const plinth = new THREE.Mesh(this.geo('eg_plinth', () => new THREE.BoxGeometry(1.4, 0.45, 1.4)), marble);
        plinth.position.set(x, 0.22, z);
        const col = new THREE.Mesh(this.geo('eg_col', () => new THREE.CylinderGeometry(0.42, 0.48, 4.6, 16)), marble);
        col.position.set(x, 2.7, z);
        col.castShadow = true;
        const cap = new THREE.Mesh(this.geo('eg_cap', () => new THREE.BoxGeometry(1.32, 0.42, 1.32)), marble);
        cap.position.set(x, 5.15, z);
        group.add(plinth, col, cap);
        break;
      }
      case 'akdeniz': {
        const trunkMat = this.stdMat(0x7c5840, { roughness: 0.9 });
        const leafMat = this.stdMat(0x15803d, { roughness: 0.72 });
        const trunk = new THREE.Mesh(this.geo('ak_trunk', () => new THREE.CylinderGeometry(0.20, 0.34, 5.2, 8)), trunkMat);
        trunk.position.set(x, 2.55, z);
        trunk.rotation.z = side * -0.15;
        trunk.castShadow = true;

        for (let f = 0; f < 5; f++) {
          const frond = new THREE.Mesh(this.geo('ak_frond', () => new THREE.BoxGeometry(2.4, 0.12, 0.55)), leafMat);
          const angle = (f / 5) * Math.PI * 2;
          frond.position.set(x + side * 0.42 + Math.cos(angle) * 0.95, 5.1, z + Math.sin(angle) * 0.95);
          frond.rotation.y = -angle;
          frond.rotation.z = -0.28;
          group.add(frond);
        }
        group.add(trunk);
        break;
      }
      case 'guneydoguanadolu':
      default: {
        const facade = this.textures.createBuildingFacadeTextures(0xdcb47e, 0x9a3412);
        const h = 4.6 + (index % 2) * 1.8;
        const mat = this.stdMat(0xffffff, {
          map: facade.map,
          emissiveMap: facade.emissiveMap,
          emissive: 0xffc773,
          emissiveIntensity: 0.65,
          bumpMap: facade.bumpMap,
          roughness: 0.85,
          texKey: 'fac_mardin'
        });
        const house = new THREE.Mesh(this.geo(`md_${h}`, () => new THREE.BoxGeometry(3.9, h, 4.8)), mat);
        house.position.set(x, h / 2, z);
        house.castShadow = true;
        group.add(house);
        break;
      }
    }
  }

  createGalataTower() {
    const group = new THREE.Group();
    const curbTex = this.textures.createCurbTextures(0xc8bcad);
    const stone = this.stdMat(0xffffff, { map: curbTex.map, bumpMap: curbTex.bumpMap, bumpScale: 0.05, roughness: 0.85, texKey: 'galataStone' });
    const roof = this.stdMat(0x334155, { roughness: 0.55, metalness: 0.25 });

    const body = new THREE.Mesh(this.geo('g_body', () => new THREE.CylinderGeometry(1.9, 2.2, 14, 16)), stone);
    body.position.y = 7;
    body.castShadow = true;

    const balcony = new THREE.Mesh(this.geo('g_balc', () => new THREE.CylinderGeometry(2.35, 2.1, 0.7, 16)), stone);
    balcony.position.y = 13.8;

    const cone = new THREE.Mesh(this.geo('g_cone', () => new THREE.ConeGeometry(2.15, 4.8, 16)), roof);
    cone.position.y = 16.5;

    group.add(body, balcony, cone);
    return group;
  }

  createBosphorusArch(accentColor) {
    const group = new THREE.Group();
    const steel = this.stdMat(0xe2e8f0, { metalness: 0.65, roughness: 0.35 });
    const accent = this.stdMat(accentColor, { metalness: 0.3, roughness: 0.4 });
    const towerGeo = this.geo('br_tower', () => new THREE.BoxGeometry(0.85, 13, 0.85));

    for (const side of [-6.8, 6.8]) {
      const tower = new THREE.Mesh(towerGeo, steel);
      tower.position.set(side, 6.5, 0);
      tower.castShadow = true;
      group.add(tower);
    }

    const deck = new THREE.Mesh(this.geo('br_deck', () => new THREE.BoxGeometry(14.6, 0.85, 1.1)), accent);
    deck.position.y = 10.6;
    const upperBeam = new THREE.Mesh(this.geo('br_top', () => new THREE.BoxGeometry(14.2, 0.45, 0.7)), steel);
    upperBeam.position.y = 12.6;
    group.add(deck, upperBeam);
    return group;
  }

  addCountryLandmark(group, region, variantIndex) {
    const id = region.id || '';
    const prefix = id.includes('_') ? id.split('_')[0] : 'tr';
    if (prefix === 'tr') {
      return;
    }

    const sideX = variantIndex === 0 ? -14.5 : 14.5;
    switch (prefix) {
      case 'fr':
        if (variantIndex === 0) {
          const m = this.createEiffelTower();
          m.position.set(sideX, 0, -18);
          group.add(m);
        }
        break;
      case 'eg':
        if (variantIndex === 0) {
          const m = this.createPyramidPair();
          m.position.set(sideX - 2.5, 0, -20);
          group.add(m);
        }
        break;
      case 'it':
        if (variantIndex === 0) {
          const m = this.createPisaTower();
          m.position.set(sideX, 0, -18);
          group.add(m);
        }
        break;
      case 'gb':
        if (variantIndex === 0) {
          const m = this.createBigBen();
          m.position.set(sideX, 0, -18);
          group.add(m);
        }
        break;
      case 'us':
        if (variantIndex === 0) {
          const m = this.createStatueOfLiberty();
          m.position.set(sideX, 0, -18);
          group.add(m);
        }
        break;
      case 'jp':
        if (variantIndex === 0) {
          const torii = this.createToriiGate();
          torii.position.set(0, 0, -15);
          group.add(torii);
        } else {
          const sakura = this.createSakuraTree();
          sakura.position.set(sideX * 0.72, 0, -16);
          group.add(sakura);
        }
        break;
      case 'cn':
        if (variantIndex === 0) {
          const m = this.createPagoda();
          m.position.set(sideX, 0, -18);
          group.add(m);
        }
        break;
      case 'in':
        if (variantIndex === 0) {
          const m = this.createTajDome();
          m.position.set(sideX - 1.5, 0, -18);
          group.add(m);
        }
        break;
      case 'ru':
        if (variantIndex === 0) {
          const m = this.createKremlinTower();
          m.position.set(sideX, 0, -18);
          group.add(m);
        }
        break;
      case 'az':
        if (variantIndex === 0) {
          const m = this.createFlameTowers();
          m.position.set(sideX, 0, -18);
          group.add(m);
        }
        break;
      case 'gr':
        if (variantIndex === 0) {
          const m = this.createParthenon();
          m.position.set(sideX, 0, -18);
          group.add(m);
        }
        break;
      case 'br':
        if (variantIndex === 0) {
          const m = this.createRioMonument();
          m.position.set(sideX, 0, -18);
          group.add(m);
        }
        break;
    }
  }

  createEiffelTower() {
    const group = new THREE.Group();
    const iron = this.stdMat(0x475569, { metalness: 0.7, roughness: 0.4 });
    const legGeo = this.geo('ef_leg', () => new THREE.CylinderGeometry(0.32, 0.78, 8.5, 6));
    for (const [lx, lz] of [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]]) {
      const leg = new THREE.Mesh(legGeo, iron);
      leg.position.set(lx * 0.75, 4.1, lz * 0.75);
      leg.rotation.z = lx > 0 ? 0.16 : -0.16;
      leg.rotation.x = lz > 0 ? -0.16 : 0.16;
      group.add(leg);
    }
    const deck1 = new THREE.Mesh(this.geo('ef_d1', () => new THREE.BoxGeometry(3.4, 0.6, 3.4)), iron);
    deck1.position.y = 8.2;
    const mid = new THREE.Mesh(this.geo('ef_mid', () => new THREE.CylinderGeometry(0.55, 1.5, 9.5, 8)), iron);
    mid.position.y = 13.0;
    const spire = new THREE.Mesh(this.geo('ef_sp', () => new THREE.ConeGeometry(0.5, 5.2, 8)), iron);
    spire.position.y = 20.2;
    group.add(deck1, mid, spire);
    return group;
  }

  createPyramidPair() {
    const group = new THREE.Group();
    const sandStone = this.stdMat(0xd4a359, { roughness: 0.92 });
    const p1 = new THREE.Mesh(this.geo('pyr_1', () => new THREE.ConeGeometry(7.2, 11.5, 4)), sandStone);
    p1.position.set(0, 5.75, 0);
    p1.rotation.y = Math.PI / 4;
    const p2 = new THREE.Mesh(this.geo('pyr_2', () => new THREE.ConeGeometry(4.6, 7.6, 4)), sandStone);
    p2.position.set(-4.5, 3.8, -6.5);
    p2.rotation.y = Math.PI / 4;
    group.add(p1, p2);
    return group;
  }

  createPisaTower() {
    const group = new THREE.Group();
    const marble = this.stdMat(0xf5efe6, { roughness: 0.55 });
    const ringMat = this.stdMat(0xd6cfc2, { roughness: 0.65 });
    const tilt = new THREE.Group();
    tilt.rotation.z = -0.12;
    const col = new THREE.Mesh(this.geo('ps_col', () => new THREE.CylinderGeometry(1.7, 1.9, 14, 16)), marble);
    col.position.y = 7;
    tilt.add(col);
    for (let y = 3; y <= 13; y += 2.5) {
      const r = new THREE.Mesh(this.geo('ps_ring', () => new THREE.TorusGeometry(1.86, 0.14, 8, 18)), ringMat);
      r.rotation.x = Math.PI / 2;
      r.position.y = y;
      tilt.add(r);
    }
    group.add(tilt);
    return group;
  }

  createBigBen() {
    const group = new THREE.Group();
    const stone = this.stdMat(0xc49f68, { roughness: 0.78 });
    const roof = this.stdMat(0x1e293b, { roughness: 0.5, metalness: 0.35 });
    const clockMat = this.stdMat(0xfffbeb, { emissive: 0xfde047, emissiveIntensity: 0.85 });
    const shaft = new THREE.Mesh(this.geo('bb_sh', () => new THREE.BoxGeometry(2.6, 14, 2.6)), stone);
    shaft.position.y = 7;
    const clock = new THREE.Mesh(this.geo('bb_clk', () => new THREE.BoxGeometry(2.85, 2.2, 2.85)), clockMat);
    clock.position.y = 14.5;
    const spire = new THREE.Mesh(this.geo('bb_sp', () => new THREE.ConeGeometry(2.0, 5.4, 4)), roof);
    spire.position.y = 18.2;
    spire.rotation.y = Math.PI / 4;
    group.add(shaft, clock, spire);
    return group;
  }

  createStatueOfLiberty() {
    const group = new THREE.Group();
    const stone = this.stdMat(0x94a3b8, { roughness: 0.85 });
    const patina = this.stdMat(0x4fd1c5, { roughness: 0.55, metalness: 0.15 });
    const flameMat = this.stdMat(0xfbbf24, { emissive: 0xf59e0b, emissiveIntensity: 1.8 });
    const base = new THREE.Mesh(this.geo('sl_base', () => new THREE.BoxGeometry(3.8, 6.2, 3.8)), stone);
    base.position.y = 3.1;
    const robe = new THREE.Mesh(this.geo('sl_robe', () => new THREE.CylinderGeometry(0.95, 1.55, 8.2, 12)), patina);
    robe.position.y = 10.2;
    const head = new THREE.Mesh(this.geo('sl_head', () => new THREE.SphereGeometry(0.85, 12, 10)), patina);
    head.position.y = 14.9;
    const arm = new THREE.Mesh(this.geo('sl_arm', () => new THREE.CylinderGeometry(0.24, 0.3, 4.2, 8)), patina);
    arm.position.set(1.2, 15.6, 0);
    arm.rotation.z = -0.25;
    const torch = new THREE.Mesh(this.geo('sl_tr', () => new THREE.SphereGeometry(0.45, 10, 8)), flameMat);
    torch.position.set(1.75, 17.8, 0);
    group.add(base, robe, head, arm, torch);
    return group;
  }

  createToriiGate() {
    const group = new THREE.Group();
    const red = this.stdMat(0xdc2626, { roughness: 0.45 });
    const dark = this.stdMat(0x0f172a, { roughness: 0.6 });
    const postGeo = this.geo('tor_p', () => new THREE.CylinderGeometry(0.32, 0.38, 8.4, 12));
    for (const px of [-5.2, 5.2]) {
      const p = new THREE.Mesh(postGeo, red);
      p.position.set(px, 4.2, 0);
      group.add(p);
    }
    const kasagi = new THREE.Mesh(this.geo('tor_top', () => new THREE.BoxGeometry(13.6, 0.65, 0.85)), dark);
    kasagi.position.y = 8.45;
    const nuki = new THREE.Mesh(this.geo('tor_sub', () => new THREE.BoxGeometry(11.8, 0.45, 0.55)), red);
    nuki.position.y = 7.1;
    group.add(kasagi, nuki);
    return group;
  }

  createSakuraTree() {
    const group = new THREE.Group();
    const trunk = new THREE.Mesh(this.geo('sak_tr', () => new THREE.CylinderGeometry(0.26, 0.42, 3.6, 8)), this.stdMat(0x4a3428, { roughness: 0.9 }));
    trunk.position.y = 1.8;
    const pinkMat = this.stdMat(0xf9a8d4, { roughness: 0.72, emissive: 0xdb2777, emissiveIntensity: 0.14 });
    const puffGeo = this.geo('sak_pf', () => new THREE.SphereGeometry(1.5, 10, 8));
    for (const [bx, by, bz] of [[0, 4.6, 0], [-1.2, 4.1, 0.4], [1.2, 4.2, -0.3]]) {
      const p = new THREE.Mesh(puffGeo, pinkMat);
      p.position.set(bx, by, bz);
      group.add(p);
    }
    group.add(trunk);
    return group;
  }

  createPagoda() {
    const group = new THREE.Group();
    const red = this.stdMat(0xb91c1c, { roughness: 0.6 });
    const goldRoof = this.stdMat(0xca8a04, { roughness: 0.45, metalness: 0.2 });
    for (let lvl = 0; lvl < 3; lvl++) {
      const w = 3.6 - lvl * 0.65;
      const y = 1.5 + lvl * 3.1;
      const body = new THREE.Mesh(this.geo(`pg_b_${lvl}`, () => new THREE.BoxGeometry(w, 2.4, w)), red);
      body.position.y = y;
      const roof = new THREE.Mesh(this.geo(`pg_r_${lvl}`, () => new THREE.ConeGeometry(w * 0.95, 1.35, 4)), goldRoof);
      roof.position.y = y + 1.55;
      roof.rotation.y = Math.PI / 4;
      group.add(body, roof);
    }
    return group;
  }

  createTajDome() {
    const group = new THREE.Group();
    const marble = this.stdMat(0xf8fafc, { roughness: 0.4, metalness: 0.05 });
    const base = new THREE.Mesh(this.geo('tj_base', () => new THREE.BoxGeometry(6.8, 5.0, 6.8)), marble);
    base.position.y = 2.5;
    const dome = new THREE.Mesh(this.geo('tj_dome', () => new THREE.SphereGeometry(2.4, 16, 12)), marble);
    dome.position.y = 6.2;
    const spire = new THREE.Mesh(this.geo('tj_sp', () => new THREE.ConeGeometry(0.32, 2.2, 8)), this.stdMat(0xfbbf24, { metalness: 0.85 }));
    spire.position.y = 9.2;
    group.add(base, dome, spire);
    return group;
  }

  createKremlinTower() {
    const group = new THREE.Group();
    const brick = this.stdMat(0x991b1b, { roughness: 0.78 });
    const onionMat = this.stdMat(0xf59e0b, { metalness: 0.7, roughness: 0.25, emissive: 0x78350f, emissiveIntensity: 0.2 });
    const body = new THREE.Mesh(this.geo('kr_b', () => new THREE.BoxGeometry(3.2, 10.5, 3.2)), brick);
    body.position.y = 5.25;
    const dome = new THREE.Mesh(this.geo('kr_d', () => new THREE.SphereGeometry(1.75, 14, 12)), onionMat);
    dome.scale.set(1, 1.35, 1);
    dome.position.y = 11.8;
    const spire = new THREE.Mesh(this.geo('kr_s', () => new THREE.ConeGeometry(0.45, 2.8, 8)), onionMat);
    spire.position.y = 14.5;
    group.add(body, dome, spire);
    return group;
  }

  createFlameTowers() {
    const group = new THREE.Group();
    const glassMat = this.physMat('flGlass', { color: 0x0284c7, emissive: 0xf97316, emissiveIntensity: 0.32, roughness: 0.12, metalness: 0.4, clearcoat: 1.0 });
    const towerGeo = this.geo('az_fl', () => new THREE.ConeGeometry(1.6, 16.5, 12));
    for (const [fx, fz, hScale] of [[-1.8, 0, 1.0], [1.6, -1.2, 0.88], [0.2, 2.0, 0.94]]) {
      const t = new THREE.Mesh(towerGeo, glassMat);
      t.scale.set(1, hScale, 0.55);
      t.position.set(fx, 8.2 * hScale, fz);
      group.add(t);
    }
    return group;
  }

  createParthenon() {
    const group = new THREE.Group();
    const marble = this.stdMat(0xf5f0e6, { roughness: 0.52 });
    const base = new THREE.Mesh(this.geo('pt_base', () => new THREE.BoxGeometry(6.8, 0.8, 5.2)), marble);
    base.position.y = 0.4;
    const colGeo = this.geo('pt_col', () => new THREE.CylinderGeometry(0.28, 0.34, 5.2, 12));
    for (const px of [-2.4, -0.8, 0.8, 2.4]) {
      const c = new THREE.Mesh(colGeo, marble);
      c.position.set(px, 3.4, 0);
      group.add(c);
    }
    const roof = new THREE.Mesh(this.geo('pt_rf', () => new THREE.ConeGeometry(4.6, 2.0, 4)), marble);
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(1.1, 1, 0.75);
    roof.position.y = 6.9;
    group.add(base, roof);
    return group;
  }

  createRioMonument() {
    const group = new THREE.Group();
    const hill = new THREE.Mesh(this.geo('rio_hl', () => new THREE.ConeGeometry(4.8, 8.2, 10)), this.stdMat(0x166534, { roughness: 0.9 }));
    hill.position.y = 4.1;
    const white = this.stdMat(0xf8fafc, { roughness: 0.5 });
    const statue = new THREE.Mesh(this.geo('rio_st', () => new THREE.CylinderGeometry(0.45, 0.7, 6.2, 10)), white);
    statue.position.y = 10.6;
    const arms = new THREE.Mesh(this.geo('rio_arm', () => new THREE.BoxGeometry(5.8, 0.55, 0.55)), white);
    arms.position.y = 12.6;
    const head = new THREE.Mesh(this.geo('rio_hd', () => new THREE.SphereGeometry(0.55, 10, 8)), white);
    head.position.y = 14.0;
    group.add(hill, statue, arms, head);
    return group;
  }

  createTunnelModule() {
    const group = new THREE.Group();
    const wallTex = this.textures.createTunnelWallTextures();
    const wallMat = this.stdMat(0xffffff, {
      map: wallTex.map,
      emissiveMap: wallTex.emissiveMap,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.9,
      bumpMap: wallTex.bumpMap,
      bumpScale: 0.04,
      roughness: 0.65,
      texKey: 'tunnelWall'
    });
    const concreteMat = this.stdMat(0x334155, { roughness: 0.85, metalness: 0.06 });
    const roofRoadMat = this.stdMat(0x1f2937, { roughness: 0.88, metalness: 0.05 });
    const dashMat = this.stdMat(0xfbbf24, { roughness: 0.6, emissive: 0x78350f, emissiveIntensity: 0.2 });
    const steelMat = this.stdMat(0x94a3b8, { metalness: 0.72, roughness: 0.32 });
    const signMat = this.stdMat(0xffffff, {
      map: this.textures.createTunnelSignTexture(),
      emissive: 0xfef3c7,
      emissiveMap: this.textures.createTunnelSignTexture(),
      emissiveIntensity: 0.35,
      roughness: 0.35,
      texKey: 'tunnelSign'
    });
    const sodiumLampMat = this.stdMat(0xffedd5, { emissive: 0xfb923c, emissiveIntensity: 2.2, roughness: 0.2 });
    const beaconGreenMat = this.stdMat(0x4ade80, { emissive: 0x22c55e, emissiveIntensity: 1.8 });

    const midZ = -CHUNK_LENGTH / 2;

    // Sol ve sağ tünel duvarları + iç üst tonoz pahları
    const wallGeo = this.geo('tun_wall', () => new THREE.BoxGeometry(0.66, 5.55, CHUNK_LENGTH));
    const haunchGeo = this.geo('tun_haunch', () => new THREE.BoxGeometry(1.05, 0.32, CHUNK_LENGTH));
    const guardPostGeo = this.geo('tun_gpost', () => new THREE.BoxGeometry(0.12, 0.62, 0.14));
    const guardRailGeo = this.geo('tun_grail', () => new THREE.BoxGeometry(0.1, 0.14, CHUNK_LENGTH));

    for (const side of [-1, 1]) {
      const wall = new THREE.Mesh(wallGeo, wallMat);
      wall.position.set(side * 4.68, 2.775, midZ);
      wall.receiveShadow = true;
      group.add(wall);

      const haunch = new THREE.Mesh(haunchGeo, concreteMat);
      haunch.position.set(side * 4.02, 4.92, midZ);
      haunch.rotation.z = side * 0.68;
      group.add(haunch);

      // Çatı üstü kenar korkuluk rayı ve direkleri (balonla üstten uçarken görünür)
      const rail = new THREE.Mesh(guardRailGeo, steelMat);
      rail.position.set(side * 4.74, 6.08, midZ);
      group.add(rail);

      for (let gz = -2; gz >= -CHUNK_LENGTH + 2; gz -= 7) {
        const post = new THREE.Mesh(guardPostGeo, steelMat);
        post.position.set(side * 4.74, 5.86, gz);
        group.add(post);
      }
    }

    // Tünel tavan döşemesi (altı 5.13m, üst yürünebilir çatı yüzeyi 5.55m)
    const ceiling = new THREE.Mesh(
      this.geo('tun_ceil', () => new THREE.BoxGeometry(10.02, 0.42, CHUNK_LENGTH)),
      [concreteMat, concreteMat, roofRoadMat, concreteMat, concreteMat, concreteMat]
    );
    ceiling.position.set(0, 5.34, midZ);
    ceiling.receiveShadow = true;
    group.add(ceiling);

    // Tünel üst terası sarı orta şerit çizgileri (balonla üstünden geçerken rehber)
    const roofLineGeo = this.geo('tun_rline', () => new THREE.BoxGeometry(0.24, 0.02, 2.6));
    for (let lz = -3; lz >= -CHUNK_LENGTH + 3; lz -= 5.4) {
      const dash = new THREE.Mesh(roofLineGeo, dashMat);
      dash.position.set(0, 5.56, lz);
      group.add(dash);
    }

    // Giriş ve çıkış portal kemer alınlıkları
    const headerGeo = this.geo('tun_head', () => new THREE.BoxGeometry(10.16, 0.72, 0.72));
    for (const pz of [-0.36, -CHUNK_LENGTH + 0.36]) {
      const header = new THREE.Mesh(headerGeo, concreteMat);
      header.position.set(0, 5.42, pz);
      group.add(header);
    }

    // Giriş portalında ışıklı 'TÜNEL GEÇİDİ' uyarı levhası + yeşil yön okları
    const signBoard = new THREE.Mesh(
      this.geo('tun_sign', () => new THREE.BoxGeometry(5.6, 1.18, 0.14)),
      [concreteMat, concreteMat, concreteMat, concreteMat, signMat, concreteMat]
    );
    signBoard.position.set(0, 5.72, 0.06);
    group.add(signBoard);

    const lightDotGeo = this.geo('tun_dot', () => new THREE.BoxGeometry(0.32, 0.24, 0.1));
    for (const lx of [-3.4, 3.4]) {
      const greenBeacon = new THREE.Mesh(lightDotGeo, beaconGreenMat);
      greenBeacon.position.set(lx, 5.42, 0.05);
      group.add(greenBeacon);
    }

    // Tünel içi tavan sodyum lambaları
    const lampStripGeo = this.geo('tun_lamp', () => new THREE.BoxGeometry(0.34, 0.08, 2.4));
    for (let lz = -5; lz >= -CHUNK_LENGTH + 5; lz -= 10) {
      for (const lx of [-2.45, 2.45]) {
        const lamp = new THREE.Mesh(lampStripGeo, sodiumLampMat);
        lamp.position.set(lx, 5.09, lz);
        group.add(lamp);
      }
    }

    return group;
  }

  createTransitionGate(region) {
    const group = new THREE.Group();
    const stone = this.stdMat(0xf1f5f9, { roughness: 0.55 });
    const pillarGeo = this.geo('gt_pil', () => new THREE.CylinderGeometry(0.45, 0.55, 6.8, 12));
    for (const side of [-5.4, 5.4]) {
      const p = new THREE.Mesh(pillarGeo, stone);
      p.position.set(side, 3.4, 0);
      p.castShadow = true;
      group.add(p);
    }
    const banner = new THREE.Mesh(
      this.geo('gt_ban', () => new THREE.BoxGeometry(11.8, 1.4, 0.65)),
      this.physMat(`gt_mat_${region.id}`, {
        color: region.accentColor,
        emissive: region.accentColor,
        emissiveIntensity: 0.35,
        roughness: 0.25,
        clearcoat: 0.6
      })
    );
    banner.position.y = 6.4;
    group.add(banner);
    return group;
  }
}
