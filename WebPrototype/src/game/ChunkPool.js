import { CHUNK_LENGTH, LANE_WIDTH, REGIONS } from '../config/regions.js';

/**
 * Yol parçaları, engeller ve toplanabilir öğeler için sıfır çöp toplayıcı (Zero-GC)
 * hedefli Object Pooling yöneticisi.
 */
export class ChunkPool {
  constructor(scene, assetFactory, initialRegions = REGIONS) {
    this.scene = scene;
    this.factory = assetFactory;

    this.chunkPools = new Map();
    this.obstaclePools = new Map();
    this.collectiblePools = new Map();
    this.gatePools = new Map();
    this.tunnelPool = [];
    this.lastStaticZByLane = { '-1': 999, '0': 999, '1': 999 };

    this.warmUp(initialRegions);
  }

  ensureRegionPool(region) {
    if (!region || this.chunkPools.has(region.id)) {
      return;
    }

    const variants = [];
    for (let v = 0; v < 2; v++) {
      const queue = [];
      for (let copy = 0; copy < 2; copy++) {
        const mesh = this.factory.createRegionChunk(region, v);
        mesh.visible = false;
        this.scene.add(mesh);
        queue.push({ regionId: region.id, variant: v, mesh });
      }
      variants.push(queue);
    }
    this.chunkPools.set(region.id, variants);

    const gate = this.factory.createTransitionGate(region);
    gate.visible = false;
    this.scene.add(gate);
    this.gatePools.set(region.id, [gate]);
  }

  warmUpRegions(regions) {
    for (const region of regions || []) {
      this.ensureRegionPool(region);
    }
  }

  warmUp(initialRegions = REGIONS) {
    this.warmUpRegions(initialRegions);

    const obstacleTypes = ['tram', 'double_decker', 'taxi', 'simit', 'barrier_low', 'barrier_high', 'ramp'];
    for (const type of obstacleTypes) {
      const list = [];
      for (let i = 0; i < 6; i++) {
        const obs = this.factory.createObstacle(type);
        obs.group.visible = false;
        this.scene.add(obs.group);
        list.push({ type, moveSpeed: 0, nearMissAwarded: false, ...obs });
      }
      this.obstaclePools.set(type, list);
    }

    const collectibleCounts = {
      coin: 60,
      balloon: 3,
      carpet: 3,
      nazar: 3,
      magnet: 3,
      multiplier: 3,
      shoes: 3,
      chest: 2
    };
    for (const [kind, count] of Object.entries(collectibleCounts)) {
      const list = [];
      for (let i = 0; i < count; i++) {
        const mesh = this.factory.createCollectible(kind);
        mesh.visible = false;
        this.scene.add(mesh);
        list.push({ kind, mesh, active: false });
      }
      this.collectiblePools.set(kind, list);
    }

    for (let i = 0; i < 4; i++) {
      const tunnel = this.factory.createTunnelModule();
      tunnel.visible = false;
      this.scene.add(tunnel);
      this.tunnelPool.push(tunnel);
    }
  }

  acquireChunk(region, zPosition, isSafeStartChunk = false, spawnGate = false, hasTunnel = false) {
    this.ensureRegionPool(region);
    const variant = Math.floor(Math.random() * 2);
    const variants = this.chunkPools.get(region.id);
    const queue = variants[variant];

    const chunkItem = queue.length > 0
      ? queue.pop()
      : (() => {
          const mesh = this.factory.createRegionChunk(region, variant);
          this.scene.add(mesh);
          return { regionId: region.id, variant, mesh };
        })();

    chunkItem.mesh.position.set(0, 0, zPosition);
    chunkItem.mesh.visible = true;

    const obstacles = [];
    const collectibles = [];
    let gateMesh = null;
    let tunnelMesh = null;
    const activeTunnel = Boolean(hasTunnel && !spawnGate && !isSafeStartChunk);

    if (spawnGate) {
      gateMesh = this.acquireGate(region);
      gateMesh.position.set(0, 0, zPosition - CHUNK_LENGTH * 0.5);
    } else if (!isSafeStartChunk) {
      if (activeTunnel) {
        tunnelMesh = this.acquireTunnel();
        tunnelMesh.position.set(0, 0, zPosition);
      }
      this.populateChunkContent(region, zPosition, obstacles, collectibles, activeTunnel);
    } else {
      // Başlangıç parçalarında sadece Altın Lira sırası
      this.spawnCoinLine(0, zPosition - 10, zPosition - 24, 0.95, collectibles);
    }

    return {
      chunkItem,
      zStart: zPosition,
      zEnd: zPosition - CHUNK_LENGTH,
      obstacles,
      collectibles,
      gateMesh,
      tunnelMesh,
      hasTunnel: activeTunnel,
      tunnelBonusAwarded: false,
      regionId: region.id
    };
  }

  releaseChunk(record) {
    record.chunkItem.mesh.visible = false;
    this.chunkPools.get(record.chunkItem.regionId)[record.chunkItem.variant].push(record.chunkItem);

    if (record.gateMesh) {
      record.gateMesh.visible = false;
      this.gatePools.get(record.regionId).push(record.gateMesh);
    }

    if (record.tunnelMesh) {
      record.tunnelMesh.visible = false;
      this.tunnelPool.push(record.tunnelMesh);
    }

    for (const obs of record.obstacles) {
      obs.group.visible = false;
      obs.moveSpeed = 0;
      obs.nearMissAwarded = false;
      this.obstaclePools.get(obs.type).push(obs);
    }

    for (const col of record.collectibles) {
      col.mesh.visible = false;
      col.active = false;
      this.collectiblePools.get(col.kind).push(col);
    }
  }

  acquireGate(region) {
    this.ensureRegionPool(region);
    const pool = this.gatePools.get(region.id);
    const gate = pool.length > 0 ? pool.pop() : (() => {
      const g = this.factory.createTransitionGate(region);
      this.scene.add(g);
      return g;
    })();
    gate.visible = true;
    return gate;
  }

  acquireTunnel() {
    const tunnel = this.tunnelPool.length > 0
      ? this.tunnelPool.pop()
      : (() => {
          const t = this.factory.createTunnelModule();
          this.scene.add(t);
          return t;
        })();
    tunnel.visible = true;
    return tunnel;
  }

  acquireObstacle(type) {
    const pool = this.obstaclePools.get(type);
    const item = pool.length > 0
      ? pool.pop()
      : (() => {
          const created = this.factory.createObstacle(type);
          this.scene.add(created.group);
          return { type, moveSpeed: 0, nearMissAwarded: false, ...created };
        })();
    item.moveSpeed = 0;
    item.nearMissAwarded = false;
    item.group.visible = true;
    return item;
  }

  acquireCollectible(kind) {
    const pool = this.collectiblePools.get(kind);
    const item = pool.length > 0
      ? pool.pop()
      : (() => {
          const mesh = this.factory.createCollectible(kind);
          this.scene.add(mesh);
          return { kind, mesh, active: false };
        })();
    item.mesh.visible = true;
    item.active = true;
    return item;
  }

  populateChunkContent(region, zStart, obstacles, collectibles, inTunnel = false) {
    const openIdx = Math.floor(Math.random() * 3);
    const openLane = openIdx - 1;
    const laneA = ((openIdx + 1) % 3) - 1;
    const laneB = ((openIdx + 2) % 3) - 1;

    // En az 1 şerit her zaman geçilebilir bırakılır; dinamik trafik ve rampa üretimi
    for (const lane of [laneA, laneB]) {
      if (Math.random() >= (inTunnel ? 0.62 : 0.72)) {
        continue;
      }

      const typeList = region.obstacles;
      let type = typeList[Math.floor(Math.random() * typeList.length)];
      if (type === 'tram' && ((region.id || '').startsWith('gb_') || Math.random() < 0.25)) {
        type = 'double_decker';
      }
      const obs = this.acquireObstacle(type);
      const zOffset = -10 - Math.random() * 10;
      const laneX = lane * LANE_WIDTH;
      obs.group.position.set(laneX, 0, zStart + zOffset);

      if (!inTunnel && type === 'tram' && Math.random() < 0.42) {
        // Tramvay önüne çıkılabilir rampa ve çatıya Altın Liralar yerleştir
        const ramp = this.acquireObstacle('ramp');
        ramp.group.position.set(laneX, 0, zStart + zOffset + 6.2);
        obstacles.push(ramp);
        this.spawnCoinLine(lane, zStart + zOffset + 3.0, zStart + zOffset - 3.4, 3.65, collectibles);
        this.lastStaticZByLane[lane] = zStart + zOffset;
      } else if (
        (type === 'taxi' || type === 'tram' || type === 'double_decker') &&
        Math.random() < 0.45 &&
        Math.abs((zStart + zOffset) - this.lastStaticZByLane[lane]) > 42
      ) {
        // Önü açık şeritte karşıdan gelen hareketli trafik
        obs.moveSpeed = type === 'taxi' ? 7.5 : 5.2;
      } else {
        this.lastStaticZByLane[lane] = zStart + zOffset;
        if (type === 'barrier_low') {
          const coin = this.acquireCollectible('coin');
          coin.mesh.position.set(laneX, 2.35, zStart + zOffset);
          collectibles.push(coin);
        }
      }

      obstacles.push(obs);
    }

    // Açık şeritte Altın Lira hattı ve güçlendirici / hazine sandığı üret
    this.spawnCoinLine(openLane, zStart - 6, zStart - 24, 0.95, collectibles);

    if (inTunnel) {
      // Tünel üst çatısında balonla geçiş için bonus Altın Lira sırası
      const roofLane = [-1, 0, 1][Math.floor(Math.random() * 3)];
      this.spawnCoinLine(roofLane, zStart - 4, zStart - 26, 7.05, collectibles);
    }

    const powerChance = inTunnel ? 0.24 : 0.36;
    if (Math.random() < powerChance) {
      const powerKinds = inTunnel
        ? ['carpet', 'nazar', 'magnet', 'multiplier']
        : ['balloon', 'balloon', 'shoes', 'shoes', 'carpet', 'nazar', 'magnet', 'multiplier'];
      const chosen = powerKinds[Math.floor(Math.random() * powerKinds.length)];
      const p = this.acquireCollectible(chosen);
      p.mesh.position.set(openLane * LANE_WIDTH, 1.25, zStart - 15);
      collectibles.push(p);
    } else if (!inTunnel && Math.random() < 0.16) {
      const chest = this.acquireCollectible('chest');
      chest.mesh.position.set(openLane * LANE_WIDTH, 1.15, zStart - 15);
      collectibles.push(chest);
    }
  }

  spawnCoinLine(lane, zFrom, zTo, yHeight, collectibles) {
    for (let z = zFrom; z >= zTo; z -= 3.2) {
      const coin = this.acquireCollectible('coin');
      coin.mesh.position.set(lane * LANE_WIDTH, yHeight, z);
      collectibles.push(coin);
    }
  }

  spawnAerialCoins(zStart, collectibles) {
    const lane = [-1, 0, 1][Math.floor(Math.random() * 3)];
    this.spawnCoinLine(lane, zStart - 4, zStart - 26, 6.8, collectibles);
  }
}
