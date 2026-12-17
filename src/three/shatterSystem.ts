import * as THREE from 'three';
import type { PieceColor } from '../types/chess';
import type { ProceduralTextureSet } from './textures';

const MAX_SHARDS = 2800;
const MAX_SAND = 7500;
const MAX_SPARKS = 1400;
const MAX_SHOCKWAVES = 6;

const _dummy = new THREE.Object3D();
const _tempColor = new THREE.Color();

interface Shockwave {
  mesh: THREE.Mesh;
  active: boolean;
  life: number;
  maxLife: number;
}

export class ShatterSystem {
  private group = new THREE.Group();

  // 1. Instanced micro-splinters (tiny stone chips)
  private shardMesh: THREE.InstancedMesh;
  private shardActive = new Uint8Array(MAX_SHARDS);
  private shardPos = new Float32Array(MAX_SHARDS * 3);
  private shardVel = new Float32Array(MAX_SHARDS * 3);
  private shardRot = new Float32Array(MAX_SHARDS * 3);
  private shardAngVel = new Float32Array(MAX_SHARDS * 3);
  private shardBaseScale = new Float32Array(MAX_SHARDS);
  private shardLife = new Float32Array(MAX_SHARDS);
  private shardMaxLife = new Float32Array(MAX_SHARDS);
  private shardCenterX = new Float32Array(MAX_SHARDS);
  private shardCenterZ = new Float32Array(MAX_SHARDS);
  private shardCursor = 0;

  // 2. Ultra-fine Sand-Grain Particle Cloud ("qum zarrachasidek")
  private sandPoints: THREE.Points;
  private sandGeo: THREE.BufferGeometry;
  private sandPositions = new Float32Array(MAX_SAND * 3);
  private sandColors = new Float32Array(MAX_SAND * 4);
  private sandVel = new Float32Array(MAX_SAND * 3);
  private sandLife = new Float32Array(MAX_SAND);
  private sandMaxLife = new Float32Array(MAX_SAND);
  private sandCenterX = new Float32Array(MAX_SAND);
  private sandCenterZ = new Float32Array(MAX_SAND);
  private sandSwirlSign = new Float32Array(MAX_SAND);
  private sandActive = new Uint8Array(MAX_SAND);
  private sandCursor = 0;

  // 3. Fine glowing magic embers soaring skyward
  private sparkPoints: THREE.Points;
  private sparkGeo: THREE.BufferGeometry;
  private sparkPositions = new Float32Array(MAX_SPARKS * 3);
  private sparkColors = new Float32Array(MAX_SPARKS * 3);
  private sparkVel = new Float32Array(MAX_SPARKS * 3);
  private sparkLife = new Float32Array(MAX_SPARKS);
  private sparkMaxLife = new Float32Array(MAX_SPARKS);
  private sparkActive = new Uint8Array(MAX_SPARKS);
  private sparkCursor = 0;

  // 4. Shockwave rings on impact
  private shockwaves: Shockwave[] = [];

  constructor(scene: THREE.Scene, textures: ProceduralTextureSet) {
    // 1. Micro Stone Splinter InstancedMesh
    const shardGeo = new THREE.TetrahedronGeometry(0.036, 0);
    shardGeo.scale(1.0, 1.35, 0.72);
    const shardMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.62,
      metalness: 0.22,
    });
    this.shardMesh = new THREE.InstancedMesh(shardGeo, shardMat, MAX_SHARDS);
    this.shardMesh.frustumCulled = false;
    this.shardMesh.castShadow = false;

    _dummy.scale.set(0, 0, 0);
    _dummy.updateMatrix();
    for (let i = 0; i < MAX_SHARDS; i++) {
      this.shardMesh.setMatrixAt(i, _dummy.matrix);
      this.shardMesh.setColorAt(i, _tempColor.setHex(0xffffff));
    }
    this.shardMesh.instanceMatrix.needsUpdate = true;
    if (this.shardMesh.instanceColor) this.shardMesh.instanceColor.needsUpdate = true;
    this.group.add(this.shardMesh);

    // 2. Fine Mineral Sand-Grain Points Cloud
    for (let i = 0; i < MAX_SAND; i++) {
      this.sandPositions[i * 3 + 1] = -999;
    }
    this.sandGeo = new THREE.BufferGeometry();
    this.sandGeo.setAttribute('position', new THREE.BufferAttribute(this.sandPositions, 3));
    this.sandGeo.setAttribute('color', new THREE.BufferAttribute(this.sandColors, 4));
    const sandMat = new THREE.PointsMaterial({
      size: 0.055,
      vertexColors: true,
      transparent: true,
      opacity: 1,
      depthWrite: false,
      sizeAttenuation: true,
    });
    this.sandPoints = new THREE.Points(this.sandGeo, sandMat);
    this.sandPoints.frustumCulled = false;
    this.group.add(this.sandPoints);

    // 3. Fine Glowing Sparks Points
    for (let i = 0; i < MAX_SPARKS; i++) {
      this.sparkPositions[i * 3 + 1] = -999;
    }
    this.sparkGeo = new THREE.BufferGeometry();
    this.sparkGeo.setAttribute('position', new THREE.BufferAttribute(this.sparkPositions, 3));
    this.sparkGeo.setAttribute('color', new THREE.BufferAttribute(this.sparkColors, 3));
    const sparkMat = new THREE.PointsMaterial({
      size: 0.13,
      map: textures.sparkMap,
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    });
    this.sparkPoints = new THREE.Points(this.sparkGeo, sparkMat);
    this.sparkPoints.frustumCulled = false;
    this.group.add(this.sparkPoints);

    // 4. Shockwave Rings
    for (let i = 0; i < MAX_SHOCKWAVES; i++) {
      const geo = new THREE.RingGeometry(0.18, 0.44, 36);
      const mat = new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.visible = false;
      this.group.add(mesh);
      this.shockwaves.push({ mesh, active: false, life: 0, maxLife: 0.65 });
    }

    scene.add(this.group);
  }

  public spawnShockwave(x: number, z: number, colorHex: number) {
    const sw = this.shockwaves.find((s) => !s.active) ?? this.shockwaves[0];
    sw.active = true;
    sw.life = 0;
    sw.maxLife = 0.65;
    sw.mesh.position.set(x, 0.04, z);
    sw.mesh.scale.set(0.4, 0.4, 0.4);
    sw.mesh.visible = true;
    const mat = sw.mesh.material as THREE.MeshBasicMaterial;
    mat.color.setHex(colorHex);
    mat.opacity = 0.9;
  }

  public spawnStepDust(x: number, z: number, colorHex = 0xd6cfc2) {
    for (let i = 0; i < 36; i++) {
      const idx = this.sandCursor;
      this.sandCursor = (this.sandCursor + 1) % MAX_SAND;
      const a = Math.random() * Math.PI * 2;
      const r = 0.08 + Math.random() * 0.24;
      this.sandActive[idx] = 1;
      this.sandLife[idx] = 0;
      this.sandMaxLife[idx] = 0.42 + Math.random() * 0.28;
      this.sandCenterX[idx] = x;
      this.sandCenterZ[idx] = z;
      this.sandSwirlSign[idx] = 0.3;

      const i3 = idx * 3;
      this.sandPositions[i3] = x + Math.cos(a) * r;
      this.sandPositions[i3 + 1] = 0.04 + Math.random() * 0.06;
      this.sandPositions[i3 + 2] = z + Math.sin(a) * r;

      const speed = 0.45 + Math.random() * 0.85;
      this.sandVel[i3] = Math.cos(a) * speed;
      this.sandVel[i3 + 1] = 0.35 + Math.random() * 0.6;
      this.sandVel[i3 + 2] = Math.sin(a) * speed;

      _tempColor.setHex(colorHex);
      const i4 = idx * 4;
      this.sandColors[i4] = _tempColor.r;
      this.sandColors[i4 + 1] = _tempColor.g;
      this.sandColors[i4 + 2] = _tempColor.b;
      this.sandColors[i4 + 3] = 0.9;
    }
    this.sandGeo.attributes.position.needsUpdate = true;
    this.sandGeo.attributes.color.needsUpdate = true;
  }

  /**
   * Disintegrates a defeated chess piece into thousands of sand-fine mineral grains,
   * micro stone chips, and fine embers that swirl skyward.
   */
  public explodeSkyward(x: number, z: number, defeatedColor: PieceColor, attackerColor: PieceColor) {
    const shardCount = 1100;
    const sandCount = 2600;
    const sparkCount = 600;

    const stonePrimary = defeatedColor === 'w' ? 0xdcd3c3 : 0x242632;
    const stoneSecondary = defeatedColor === 'w' ? 0xb5a894 : 0x3b3e4f;
    const sandLight = defeatedColor === 'w' ? 0xcac0ae : 0x45495c;
    const trimHex = defeatedColor === 'w' ? 0xc99f38 : 0x9b7038;
    const magicHex = attackerColor === 'w' ? 0x67e8f9 : 0xff5a2c;
    const emberHex = attackerColor === 'w' ? 0xfbbf24 : 0xff3b1f;

    this.spawnShockwave(x, z, emberHex);

    // 1. Micro stone chips (1100 fine fragments)
    for (let i = 0; i < shardCount; i++) {
      const idx = this.shardCursor;
      this.shardCursor = (this.shardCursor + 1) % MAX_SHARDS;

      const i3 = idx * 3;
      const angle = Math.random() * Math.PI * 2;
      const height = 0.06 + Math.random() * 1.48;
      // Taper radius along piece silhouette (wider base, narrower crown)
      const silhouetteRadius = (0.36 - height * 0.14) * (0.25 + Math.random() * 0.85);

      this.shardActive[idx] = 1;
      this.shardLife[idx] = 0;
      this.shardMaxLife[idx] = 1.55 + Math.random() * 1.15;
      this.shardCenterX[idx] = x;
      this.shardCenterZ[idx] = z;

      this.shardPos[i3] = x + Math.cos(angle) * silhouetteRadius;
      this.shardPos[i3 + 1] = height;
      this.shardPos[i3 + 2] = z + Math.sin(angle) * silhouetteRadius;

      const outSpeed = 1.1 + Math.random() * 3.4;
      this.shardVel[i3] = Math.cos(angle) * outSpeed;
      this.shardVel[i3 + 1] = 3.2 + Math.random() * 6.5 + height * 1.25;
      this.shardVel[i3 + 2] = Math.sin(angle) * outSpeed;

      this.shardRot[i3] = Math.random() * Math.PI * 2;
      this.shardRot[i3 + 1] = Math.random() * Math.PI * 2;
      this.shardRot[i3 + 2] = Math.random() * Math.PI * 2;

      this.shardAngVel[i3] = (Math.random() - 0.5) * 24;
      this.shardAngVel[i3 + 1] = (Math.random() - 0.5) * 24;
      this.shardAngVel[i3 + 2] = (Math.random() - 0.5) * 24;

      this.shardBaseScale[idx] = 0.35 + Math.random() * 0.72;

      const r = Math.random();
      const hex = r < 0.55 ? stonePrimary : r < 0.82 ? stoneSecondary : r < 0.94 ? trimHex : emberHex;
      _tempColor.setHex(hex);
      this.shardMesh.setColorAt(idx, _tempColor);
    }
    if (this.shardMesh.instanceColor) this.shardMesh.instanceColor.needsUpdate = true;

    // 2. Dense Sand-Grain Cloud (2600 fine sand-sized particles)
    for (let i = 0; i < sandCount; i++) {
      const idx = this.sandCursor;
      this.sandCursor = (this.sandCursor + 1) % MAX_SAND;

      const i3 = idx * 3;
      const angle = Math.random() * Math.PI * 2;
      const height = 0.04 + Math.random() * 1.54;
      const silhouetteRadius = (0.38 - height * 0.14) * Math.random();

      this.sandActive[idx] = 1;
      this.sandLife[idx] = 0;
      this.sandMaxLife[idx] = 1.45 + Math.random() * 1.35;
      this.sandCenterX[idx] = x;
      this.sandCenterZ[idx] = z;
      this.sandSwirlSign[idx] = Math.random() < 0.85 ? 1 : -0.6;

      this.sandPositions[i3] = x + Math.cos(angle) * silhouetteRadius;
      this.sandPositions[i3 + 1] = height;
      this.sandPositions[i3 + 2] = z + Math.sin(angle) * silhouetteRadius;

      const out = 0.75 + Math.random() * 2.95;
      this.sandVel[i3] = Math.cos(angle) * out + (Math.random() - 0.5) * 0.6;
      this.sandVel[i3 + 1] = 2.4 + Math.random() * 5.8 + height * 1.1;
      this.sandVel[i3 + 2] = Math.sin(angle) * out + (Math.random() - 0.5) * 0.6;

      const r = Math.random();
      const hex =
        r < 0.45
          ? stonePrimary
          : r < 0.75
            ? stoneSecondary
            : r < 0.9
              ? sandLight
              : trimHex;
      _tempColor.setHex(hex);
      // Slight grain-by-grain brightness variation like natural sand
      const jitter = 0.88 + Math.random() * 0.24;
      const i4 = idx * 4;
      this.sandColors[i4] = Math.min(1, _tempColor.r * jitter);
      this.sandColors[i4 + 1] = Math.min(1, _tempColor.g * jitter);
      this.sandColors[i4 + 2] = Math.min(1, _tempColor.b * jitter);
      this.sandColors[i4 + 3] = 0.95;
    }
    this.sandGeo.attributes.position.needsUpdate = true;
    this.sandGeo.attributes.color.needsUpdate = true;

    // 3. Fine Glowing Arcane Embers (600 fine sparks)
    for (let i = 0; i < sparkCount; i++) {
      const idx = this.sparkCursor;
      this.sparkCursor = (this.sparkCursor + 1) % MAX_SPARKS;
      const i3 = idx * 3;
      const angle = Math.random() * Math.PI * 2;
      const radial = Math.random() * 0.36;
      const height = 0.08 + Math.random() * 1.45;

      this.sparkActive[idx] = 1;
      this.sparkLife[idx] = 0;
      this.sparkMaxLife[idx] = 1.2 + Math.random() * 0.95;

      this.sparkPositions[i3] = x + Math.cos(angle) * radial;
      this.sparkPositions[i3 + 1] = height;
      this.sparkPositions[i3 + 2] = z + Math.sin(angle) * radial;

      const out = 0.9 + Math.random() * 2.8;
      this.sparkVel[i3] = Math.cos(angle) * out;
      this.sparkVel[i3 + 1] = 3.6 + Math.random() * 6.8;
      this.sparkVel[i3 + 2] = Math.sin(angle) * out;

      _tempColor.setHex(Math.random() < 0.55 ? emberHex : magicHex);
      this.sparkColors[i3] = _tempColor.r;
      this.sparkColors[i3 + 1] = _tempColor.g;
      this.sparkColors[i3 + 2] = _tempColor.b;
    }
    this.sparkGeo.attributes.position.needsUpdate = true;
    this.sparkGeo.attributes.color.needsUpdate = true;
  }

  public update(dt: number) {
    let shardsDirty = false;
    let sandDirty = false;
    let sparksDirty = false;

    // 1. Update micro stone splinters
    for (let i = 0; i < MAX_SHARDS; i++) {
      if (!this.shardActive[i]) continue;
      shardsDirty = true;
      this.shardLife[i] += dt;
      const t = this.shardLife[i] / this.shardMaxLife[i];

      if (t >= 1) {
        this.shardActive[i] = 0;
        _dummy.scale.set(0, 0, 0);
        _dummy.updateMatrix();
        this.shardMesh.setMatrixAt(i, _dummy.matrix);
        continue;
      }

      const i3 = i * 3;
      const dx = this.shardPos[i3] - this.shardCenterX[i];
      const dz = this.shardPos[i3 + 2] - this.shardCenterZ[i];
      const swirlForce = 2.8 * (1 - t * 0.5);
      this.shardVel[i3] += -dz * swirlForce * 0.35 * dt;
      this.shardVel[i3 + 2] += dx * swirlForce * 0.35 * dt;
      this.shardVel[i3 + 1] += 4.0 * dt;

      const drag = Math.exp(-1.25 * dt);
      this.shardVel[i3] *= drag;
      this.shardVel[i3 + 2] *= drag;

      this.shardPos[i3] += this.shardVel[i3] * dt;
      this.shardPos[i3 + 1] += this.shardVel[i3 + 1] * dt;
      this.shardPos[i3 + 2] += this.shardVel[i3 + 2] * dt;

      this.shardRot[i3] += this.shardAngVel[i3] * dt;
      this.shardRot[i3 + 1] += this.shardAngVel[i3 + 1] * dt;
      this.shardRot[i3 + 2] += this.shardAngVel[i3 + 2] * dt;

      const scaleFade = t < 0.6 ? 1 : Math.max(0, 1 - (t - 0.6) / 0.4);
      const s = this.shardBaseScale[i] * scaleFade;

      _dummy.position.set(this.shardPos[i3], this.shardPos[i3 + 1], this.shardPos[i3 + 2]);
      _dummy.rotation.set(this.shardRot[i3], this.shardRot[i3 + 1], this.shardRot[i3 + 2]);
      _dummy.scale.set(s, s, s);
      _dummy.updateMatrix();
      this.shardMesh.setMatrixAt(i, _dummy.matrix);
    }

    if (shardsDirty) {
      this.shardMesh.instanceMatrix.needsUpdate = true;
    }

    // 2. Update ultra-fine sand-grain particles swirling into the sky
    const sandDrag = Math.exp(-1.55 * dt);
    for (let i = 0; i < MAX_SAND; i++) {
      if (!this.sandActive[i]) continue;
      sandDirty = true;
      this.sandLife[i] += dt;
      const t = this.sandLife[i] / this.sandMaxLife[i];
      const i3 = i * 3;

      if (t >= 1) {
        this.sandActive[i] = 0;
        this.sandPositions[i3 + 1] = -999;
        continue;
      }

      const dx = this.sandPositions[i3] - this.sandCenterX[i];
      const dz = this.sandPositions[i3 + 2] - this.sandCenterZ[i];
      const swirl = 3.2 * this.sandSwirlSign[i] * (1 - t * 0.4);
      this.sandVel[i3] += -dz * swirl * 0.42 * dt;
      this.sandVel[i3 + 2] += dx * swirl * 0.42 * dt;
      this.sandVel[i3 + 1] += 3.1 * dt;

      this.sandVel[i3] *= sandDrag;
      this.sandVel[i3 + 2] *= sandDrag;

      this.sandPositions[i3] += this.sandVel[i3] * dt;
      this.sandPositions[i3 + 1] += this.sandVel[i3 + 1] * dt;
      this.sandPositions[i3 + 2] += this.sandVel[i3 + 2] * dt;

      if (t > 0.58) {
        const i4 = i * 4;
        this.sandColors[i4 + 3] = Math.max(0, 0.95 * (1 - (t - 0.58) / 0.42));
      }
    }

    if (sandDirty) {
      this.sandGeo.attributes.position.needsUpdate = true;
      this.sandGeo.attributes.color.needsUpdate = true;
    }

    // 3. Update fine glowing embers
    const sparkDrag = Math.exp(-1.6 * dt);
    for (let i = 0; i < MAX_SPARKS; i++) {
      if (!this.sparkActive[i]) continue;
      sparksDirty = true;
      this.sparkLife[i] += dt;
      const t = this.sparkLife[i] / this.sparkMaxLife[i];
      const i3 = i * 3;

      if (t >= 1) {
        this.sparkActive[i] = 0;
        this.sparkPositions[i3 + 1] = -999;
        continue;
      }

      this.sparkVel[i3] *= sparkDrag;
      this.sparkVel[i3 + 2] *= sparkDrag;
      this.sparkVel[i3 + 1] += 2.8 * dt;

      this.sparkPositions[i3] += this.sparkVel[i3] * dt;
      this.sparkPositions[i3 + 1] += this.sparkVel[i3 + 1] * dt;
      this.sparkPositions[i3 + 2] += this.sparkVel[i3 + 2] * dt;

      const fade = Math.max(0, 1 - t * 0.08);
      this.sparkColors[i3] *= fade;
      this.sparkColors[i3 + 1] *= fade;
      this.sparkColors[i3 + 2] *= fade;
    }

    if (sparksDirty) {
      this.sparkGeo.attributes.position.needsUpdate = true;
      this.sparkGeo.attributes.color.needsUpdate = true;
    }

    // 4. Update impact shockwaves
    for (const sw of this.shockwaves) {
      if (!sw.active) continue;
      sw.life += dt;
      const t = sw.life / sw.maxLife;
      if (t >= 1) {
        sw.active = false;
        sw.mesh.visible = false;
        continue;
      }
      const ease = 1 - Math.pow(1 - t, 3);
      const scale = 0.4 + ease * 4.5;
      sw.mesh.scale.set(scale, scale, scale);
      (sw.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.9;
    }
  }

  public dispose() {
    this.shardMesh.geometry.dispose();
    (this.shardMesh.material as THREE.Material).dispose();
    this.sandGeo.dispose();
    (this.sandPoints.material as THREE.Material).dispose();
    this.sparkGeo.dispose();
    (this.sparkPoints.material as THREE.Material).dispose();
    for (const sw of this.shockwaves) {
      sw.mesh.geometry.dispose();
      (sw.mesh.material as THREE.Material).dispose();
    }
  }
}
