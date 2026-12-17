import * as THREE from 'three';
import type { PieceColor, PieceType } from '../types/chess';
import type { ProceduralTextureSet } from './textures';

export interface PieceRig {
  id: string;
  type: PieceType;
  color: PieceColor;
  square: string;
  root: THREE.Group;
  bodyPivot: THREE.Group;
  headPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  leftArmPivot: THREE.Group;
  eyeMat: THREE.MeshStandardMaterial;
  eyeFlares: THREE.Sprite[];
  staffCrystalMat?: THREE.MeshPhysicalMaterial;
  selectionRing: THREE.Mesh;
  contactShadow: THREE.Mesh;
  baseYaw: number;
  eyeIntensity: number;
  targetEyeIntensity: number;
  dispose: () => void;
}

export interface PieceMaterialLibrary {
  whiteStone: THREE.MeshPhysicalMaterial;
  blackStone: THREE.MeshPhysicalMaterial;
  whiteTrim: THREE.MeshPhysicalMaterial;
  blackTrim: THREE.MeshPhysicalMaterial;
  whiteBlade: THREE.MeshPhysicalMaterial;
  blackBlade: THREE.MeshPhysicalMaterial;
  whiteRobe: THREE.MeshPhysicalMaterial;
  blackRobe: THREE.MeshPhysicalMaterial;
  whiteCape: THREE.MeshPhysicalMaterial;
  blackCape: THREE.MeshPhysicalMaterial;
  visorInner: THREE.MeshPhysicalMaterial;
  rubyVelvet: THREE.MeshStandardMaterial;
  rubyGem: THREE.MeshPhysicalMaterial;
  dispose: () => void;
}

export function createPieceMaterialLibrary(textures: ProceduralTextureSet): PieceMaterialLibrary {
  const whiteStone = new THREE.MeshPhysicalMaterial({
    color: 0xe2d8c8,
    map: textures.whiteStoneMap,
    roughness: 0.3,
    metalness: 0.03,
    clearcoat: 0.46,
    clearcoatRoughness: 0.2,
    envMapIntensity: 0.74,
  });

  const blackStone = new THREE.MeshPhysicalMaterial({
    color: 0x161924,
    map: textures.blackStoneMap,
    roughness: 0.24,
    metalness: 0.08,
    clearcoat: 0.62,
    clearcoatRoughness: 0.15,
    envMapIntensity: 0.92,
  });

  const whiteTrim = new THREE.MeshPhysicalMaterial({
    color: 0xd1a742,
    normalMap: textures.filigreeNormalMap,
    normalScale: new THREE.Vector2(0.65, 0.65),
    roughness: 0.21,
    metalness: 0.92,
    clearcoat: 0.28,
    clearcoatRoughness: 0.18,
    envMapIntensity: 0.98,
  });

  const blackTrim = new THREE.MeshPhysicalMaterial({
    color: 0xbe8f35,
    normalMap: textures.filigreeNormalMap,
    normalScale: new THREE.Vector2(0.65, 0.65),
    roughness: 0.22,
    metalness: 0.9,
    clearcoat: 0.28,
    clearcoatRoughness: 0.18,
    envMapIntensity: 0.96,
  });

  const whiteBlade = new THREE.MeshPhysicalMaterial({
    color: 0xd0d8e2,
    roughness: 0.2,
    metalness: 0.92,
    anisotropy: 0.65,
    clearcoat: 0.2,
    envMapIntensity: 0.95,
  });

  const blackBlade = new THREE.MeshPhysicalMaterial({
    color: 0x727c8c,
    roughness: 0.22,
    metalness: 0.9,
    anisotropy: 0.65,
    clearcoat: 0.2,
    envMapIntensity: 0.9,
  });

  const whiteRobe = new THREE.MeshPhysicalMaterial({
    color: 0xe2d8c8,
    map: textures.whiteRobeMap,
    roughness: 0.36,
    metalness: 0.04,
    clearcoat: 0.32,
    clearcoatRoughness: 0.22,
    envMapIntensity: 0.65,
  });

  const blackRobe = new THREE.MeshPhysicalMaterial({
    color: 0x171923,
    map: textures.blackRobeMap,
    roughness: 0.34,
    metalness: 0.06,
    clearcoat: 0.38,
    clearcoatRoughness: 0.2,
    envMapIntensity: 0.72,
  });

  const whiteCape = new THREE.MeshPhysicalMaterial({
    color: 0xdcd2c2,
    map: textures.whiteStoneMap,
    roughness: 0.42,
    metalness: 0.03,
    clearcoat: 0.2,
    side: THREE.DoubleSide,
  });

  const blackCape = new THREE.MeshPhysicalMaterial({
    color: 0x14161f,
    map: textures.blackStoneMap,
    roughness: 0.4,
    metalness: 0.05,
    clearcoat: 0.25,
    side: THREE.DoubleSide,
  });

  const visorInner = new THREE.MeshPhysicalMaterial({
    color: 0x06080c,
    roughness: 0.22,
    metalness: 0.35,
    clearcoat: 0.55,
  });

  const rubyVelvet = new THREE.MeshStandardMaterial({
    color: 0x7b111c,
    roughness: 0.78,
    metalness: 0.04,
  });

  const rubyGem = new THREE.MeshPhysicalMaterial({
    color: 0xb91c1c,
    emissive: 0x450a0a,
    emissiveIntensity: 0.35,
    roughness: 0.14,
    metalness: 0.1,
    clearcoat: 0.8,
  });

  return {
    whiteStone,
    blackStone,
    whiteTrim,
    blackTrim,
    whiteBlade,
    blackBlade,
    whiteRobe,
    blackRobe,
    whiteCape,
    blackCape,
    visorInner,
    rubyVelvet,
    rubyGem,
    dispose: () => {
      whiteStone.dispose();
      blackStone.dispose();
      whiteTrim.dispose();
      blackTrim.dispose();
      whiteBlade.dispose();
      blackBlade.dispose();
      whiteRobe.dispose();
      blackRobe.dispose();
      whiteCape.dispose();
      blackCape.dispose();
      visorInner.dispose();
      rubyVelvet.dispose();
      rubyGem.dispose();
    },
  };
}

function createFlutedSkirtGeometry(
  yBottom: number,
  yTop: number,
  rBottom: number,
  rTop: number,
  pleats = 14,
  radialSegs = 56,
  heightSegs = 8,
): THREE.BufferGeometry {
  const geo = new THREE.CylinderGeometry(rTop, rBottom, yTop - yBottom, radialSegs, heightSegs, false);
  geo.translate(0, (yTop + yBottom) * 0.5, 0);

  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z);
    if (r < 0.001) continue;

    const t = THREE.MathUtils.clamp((y - yBottom) / (yTop - yBottom), 0, 1);
    const theta = Math.atan2(x, z);
    const foldAmp = 0.017 * (1 - t * 0.68);
    const bell = Math.sin(t * Math.PI) * -0.014;
    const newR = r + Math.cos(theta * pleats) * foldAmp + bell;
    const scale = newR / r;
    pos.setX(i, x * scale);
    pos.setZ(i, z * scale);
  }
  geo.computeVertexNormals();
  return geo;
}

function createFleurDeLisGeometry(scale = 1): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(-0.022 * scale, 0);
  s.lineTo(0.022 * scale, 0);
  s.quadraticCurveTo(0.048 * scale, 0.03 * scale, 0.036 * scale, 0.056 * scale);
  s.quadraticCurveTo(0.022 * scale, 0.042 * scale, 0.014 * scale, 0.058 * scale);
  s.quadraticCurveTo(0.024 * scale, 0.088 * scale, 0, 0.118 * scale);
  s.quadraticCurveTo(-0.024 * scale, 0.088 * scale, -0.014 * scale, 0.058 * scale);
  s.quadraticCurveTo(-0.022 * scale, 0.042 * scale, -0.036 * scale, 0.056 * scale);
  s.quadraticCurveTo(-0.048 * scale, 0.03 * scale, -0.022 * scale, 0);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.012 * scale,
    bevelEnabled: true,
    bevelThickness: 0.004 * scale,
    bevelSize: 0.004 * scale,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

function createPlinth(
  stoneMat: THREE.Material,
  trimMat: THREE.Material,
  radius: number,
  height = 0.24,
): THREE.Group {
  const g = new THREE.Group();
  const points = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(radius * 0.96, 0),
    new THREE.Vector2(radius * 1.02, height * 0.16),
    new THREE.Vector2(radius * 0.99, height * 0.34),
    new THREE.Vector2(radius * 0.91, height * 0.48),
    new THREE.Vector2(radius * 0.87, height * 0.64),
    new THREE.Vector2(radius * 0.78, height * 0.84),
    new THREE.Vector2(radius * 0.71, height),
    new THREE.Vector2(0, height),
  ];
  const baseGeo = new THREE.LatheGeometry(points, 36);
  const baseMesh = new THREE.Mesh(baseGeo, stoneMat);
  baseMesh.castShadow = true;
  baseMesh.receiveShadow = true;
  g.add(baseMesh);

  const ringLower = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.915, 0.026, 14, 40), trimMat);
  ringLower.rotation.x = Math.PI / 2;
  ringLower.position.y = height * 0.48;
  ringLower.castShadow = true;
  g.add(ringLower);

  const ringUpper = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.75, 0.013, 10, 36), trimMat);
  ringUpper.rotation.x = Math.PI / 2;
  ringUpper.position.y = height * 0.89;
  g.add(ringUpper);

  return g;
}

function createArmoredTorsoBase(
  bodyPivot: THREE.Group,
  stoneMat: THREE.Material,
  trimMat: THREE.Material,
  robeMat: THREE.Material,
  capeMat: THREE.Material,
  scale = 1,
  withDoubleTassets = true,
) {
  const s = scale;
  const skirtBottom = 0.22 * s;
  const skirtTop = 0.61 * s;

  const skirt = new THREE.Mesh(
    createFlutedSkirtGeometry(skirtBottom, skirtTop, 0.35 * s, 0.245 * s, 14, 52, 8),
    robeMat,
  );
  skirt.castShadow = true;
  skirt.receiveShadow = true;
  bodyPivot.add(skirt);

  const tabShape = new THREE.Shape();
  tabShape.moveTo(-0.088 * s, 0.19 * s);
  tabShape.lineTo(0.088 * s, 0.19 * s);
  tabShape.lineTo(0.112 * s, -0.14 * s);
  tabShape.lineTo(0, -0.21 * s);
  tabShape.lineTo(-0.112 * s, -0.14 * s);
  tabShape.closePath();

  const tabGeo = new THREE.ExtrudeGeometry(tabShape, {
    depth: 0.022 * s,
    bevelEnabled: true,
    bevelThickness: 0.008 * s,
    bevelSize: 0.008 * s,
    bevelSegments: 2,
  });
  tabGeo.center();
  const tabard = new THREE.Mesh(tabGeo, robeMat);
  tabard.position.set(0, 0.405 * s, 0.275 * s);
  tabard.rotation.x = -0.21;
  tabard.castShadow = true;
  bodyPivot.add(tabard);

  const tabTrimGeo = new THREE.ExtrudeGeometry(tabShape, {
    depth: 0.016 * s,
    bevelEnabled: true,
    bevelThickness: 0.008 * s,
    bevelSize: 0.012 * s,
    bevelSegments: 2,
  });
  tabTrimGeo.center();
  const tabardTrim = new THREE.Mesh(tabTrimGeo, trimMat);
  tabardTrim.position.set(0, 0.405 * s, 0.266 * s);
  tabardTrim.rotation.x = -0.21;
  bodyPivot.add(tabardTrim);

  const tiers = withDoubleTassets ? 2 : 1;
  const tassetShape = new THREE.Shape();
  tassetShape.moveTo(-0.105 * s, 0.075 * s);
  tassetShape.lineTo(0.105 * s, 0.075 * s);
  tassetShape.lineTo(0.125 * s, -0.055 * s);
  tassetShape.quadraticCurveTo(0, -0.095 * s, -0.125 * s, -0.055 * s);
  tassetShape.closePath();

  const tassetGeo = new THREE.ExtrudeGeometry(tassetShape, {
    depth: 0.024 * s,
    bevelEnabled: true,
    bevelThickness: 0.009 * s,
    bevelSize: 0.008 * s,
    bevelSegments: 2,
  });
  tassetGeo.center();

  const tassetTrimGeo = new THREE.ExtrudeGeometry(tassetShape, {
    depth: 0.014 * s,
    bevelEnabled: true,
    bevelThickness: 0.009 * s,
    bevelSize: 0.013 * s,
    bevelSegments: 2,
  });
  tassetTrimGeo.center();

  [-1, 1].forEach((side) => {
    for (let t = 0; t < tiers; t++) {
      const grp = new THREE.Group();
      const plate = new THREE.Mesh(tassetGeo, stoneMat);
      plate.castShadow = true;
      const rim = new THREE.Mesh(tassetTrimGeo, trimMat);
      rim.position.z = -0.006 * s;
      grp.add(plate, rim);

      grp.position.set(
        side * (0.245 + t * 0.032) * s,
        (0.51 - t * 0.115) * s,
        (0.135 - t * 0.015) * s,
      );
      grp.rotation.y = side * 0.92;
      grp.rotation.x = -0.26;
      bodyPivot.add(grp);
    }
  });

  const belt = new THREE.Mesh(
    new THREE.TorusGeometry(0.242 * s, 0.036 * s, 12, 32),
    trimMat,
  );
  belt.rotation.x = Math.PI / 2;
  belt.scale.set(1, 1, 0.82);
  belt.position.y = 0.615 * s;
  belt.castShadow = true;
  bodyPivot.add(belt);

  const buckleOuter = new THREE.Mesh(
    new THREE.TorusGeometry(0.052 * s, 0.014 * s, 8, 16),
    trimMat,
  );
  buckleOuter.position.set(0, 0.615 * s, 0.275 * s);
  buckleOuter.scale.set(1.22, 0.92, 0.7);
  bodyPivot.add(buckleOuter);

  const buckleCenter = new THREE.Mesh(new THREE.CylinderGeometry(0.008 * s, 0.008 * s, 0.08 * s, 8), trimMat);
  buckleCenter.position.set(0, 0.615 * s, 0.275 * s);
  bodyPivot.add(buckleCenter);

  const torsoPts = [
    new THREE.Vector2(0, 0.62 * s),
    new THREE.Vector2(0.238 * s, 0.62 * s),
    new THREE.Vector2(0.262 * s, 0.78 * s),
    new THREE.Vector2(0.225 * s, 0.93 * s),
    new THREE.Vector2(0.155 * s, 0.96 * s),
    new THREE.Vector2(0, 0.96 * s),
  ];
  const cuirass = new THREE.Mesh(new THREE.LatheGeometry(torsoPts, 28), stoneMat);
  cuirass.castShadow = true;
  cuirass.receiveShadow = true;
  bodyPivot.add(cuirass);

  const gorget = new THREE.Mesh(new THREE.TorusGeometry(0.165 * s, 0.022 * s, 10, 28), trimMat);
  gorget.rotation.x = Math.PI / 2;
  gorget.position.y = 0.945 * s;
  bodyPivot.add(gorget);

  const emblemShape = new THREE.Shape();
  emblemShape.moveTo(0, 0.068 * s);
  emblemShape.lineTo(0.068 * s, 0);
  emblemShape.lineTo(0, -0.068 * s);
  emblemShape.lineTo(-0.068 * s, 0);
  emblemShape.closePath();
  const emblemGeo = new THREE.ExtrudeGeometry(emblemShape, {
    depth: 0.015 * s,
    bevelEnabled: true,
    bevelThickness: 0.005 * s,
    bevelSize: 0.005 * s,
    bevelSegments: 2,
  });
  emblemGeo.center();
  const chestCrest = new THREE.Mesh(emblemGeo, trimMat);
  chestCrest.position.set(0, 0.81 * s, 0.252 * s);
  chestCrest.rotation.x = -0.14;
  bodyPivot.add(chestCrest);

  [-0.145 * s, 0.145 * s].forEach((cx) => {
    const clasp = new THREE.Mesh(new THREE.CylinderGeometry(0.038 * s, 0.042 * s, 0.024 * s, 16), trimMat);
    clasp.rotation.x = Math.PI / 2 - 0.18;
    clasp.position.set(cx, 0.895 * s, 0.205 * s);
    bodyPivot.add(clasp);

    const claspGem = new THREE.Mesh(new THREE.SphereGeometry(0.022 * s, 10, 10), trimMat);
    claspGem.position.set(cx, 0.897 * s, 0.218 * s);
    bodyPivot.add(claspGem);
  });

  const capeGeo = new THREE.CylinderGeometry(
    0.20 * s,
    0.37 * s,
    0.72 * s,
    24,
    4,
    true,
    Math.PI * 0.66,
    Math.PI * 0.68,
  );
  const cape = new THREE.Mesh(capeGeo, capeMat);
  cape.position.set(0, 0.56 * s, -0.065 * s);
  cape.castShadow = true;
  bodyPivot.add(cape);

  [-1, 1].forEach((side) => {
    const p1 = new THREE.Mesh(
      new THREE.SphereGeometry(0.145 * s, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.58),
      trimMat,
    );
    p1.position.set(side * 0.265 * s, 0.89 * s, 0);
    p1.rotation.z = side * -0.46;
    p1.castShadow = true;
    bodyPivot.add(p1);

    const p1Rim = new THREE.Mesh(new THREE.TorusGeometry(0.142 * s, 0.014 * s, 8, 22), trimMat);
    p1Rim.rotation.x = Math.PI / 2;
    p1Rim.rotation.y = side * 0.46;
    p1Rim.position.set(side * 0.278 * s, 0.862 * s, 0);
    bodyPivot.add(p1Rim);

    const p2 = new THREE.Mesh(
      new THREE.SphereGeometry(0.125 * s, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.52),
      trimMat,
    );
    p2.position.set(side * 0.29 * s, 0.815 * s, 0);
    p2.rotation.z = side * -0.58;
    p2.castShadow = true;
    bodyPivot.add(p2);
  });
}

function createVisoredHelmHead(
  headPivot: THREE.Group,
  stoneMat: THREE.Material,
  trimMat: THREE.Material,
  visorInnerMat: THREE.Material,
  eyeMat: THREE.MeshStandardMaterial,
  sparkMap: THREE.CanvasTexture,
  isWhite: boolean,
  eyeFlares: THREE.Sprite[],
  scale = 1,
) {
  const s = scale;

  const helm = new THREE.Mesh(new THREE.SphereGeometry(0.205 * s, 26, 22), stoneMat);
  helm.position.y = 0.165 * s;
  helm.castShadow = true;
  headPivot.add(helm);

  const chinPts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.155 * s, 0.015 * s),
    new THREE.Vector2(0.192 * s, 0.075 * s),
    new THREE.Vector2(0.204 * s, 0.135 * s),
    new THREE.Vector2(0, 0.135 * s),
  ];
  const chinGuard = new THREE.Mesh(new THREE.LatheGeometry(chinPts, 28), stoneMat);
  chinGuard.castShadow = true;
  headPivot.add(chinGuard);

  const visorCavity = new THREE.Mesh(
    new THREE.CylinderGeometry(0.208 * s, 0.206 * s, 0.072 * s, 24, 1, false, -Math.PI * 0.36, Math.PI * 0.72),
    visorInnerMat,
  );
  visorCavity.position.set(0, 0.155 * s, 0.004 * s);
  headPivot.add(visorCavity);

  const browTrim = new THREE.Mesh(
    new THREE.TorusGeometry(0.207 * s, 0.015 * s, 10, 28, Math.PI * 0.76),
    trimMat,
  );
  browTrim.rotation.x = Math.PI / 2;
  browTrim.rotation.z = -Math.PI * 0.38 + Math.PI / 2;
  browTrim.position.set(0, 0.193 * s, 0.005 * s);
  headPivot.add(browTrim);

  const lowerVisorTrim = new THREE.Mesh(
    new THREE.TorusGeometry(0.205 * s, 0.011 * s, 8, 28, Math.PI * 0.74),
    trimMat,
  );
  lowerVisorTrim.rotation.x = Math.PI / 2;
  lowerVisorTrim.rotation.z = -Math.PI * 0.37 + Math.PI / 2;
  lowerVisorTrim.position.set(0, 0.12 * s, 0.004 * s);
  headPivot.add(lowerVisorTrim);

  const noseShape = new THREE.Shape();
  noseShape.moveTo(-0.02 * s, 0.105 * s);
  noseShape.lineTo(0.02 * s, 0.105 * s);
  noseShape.lineTo(0.014 * s, -0.07 * s);
  noseShape.lineTo(0, -0.095 * s);
  noseShape.lineTo(-0.014 * s, -0.07 * s);
  noseShape.closePath();

  const noseGeo = new THREE.ExtrudeGeometry(noseShape, {
    depth: 0.024 * s,
    bevelEnabled: true,
    bevelThickness: 0.007 * s,
    bevelSize: 0.006 * s,
    bevelSegments: 2,
  });
  noseGeo.center();
  const noseBridge = new THREE.Mesh(noseGeo, stoneMat);
  noseBridge.position.set(0, 0.108 * s, 0.198 * s);
  noseBridge.rotation.x = 0.08;
  headPivot.add(noseBridge);

  const noseTrimGeo = new THREE.ExtrudeGeometry(noseShape, {
    depth: 0.014 * s,
    bevelEnabled: true,
    bevelThickness: 0.007 * s,
    bevelSize: 0.01 * s,
    bevelSegments: 2,
  });
  noseTrimGeo.center();
  const noseTrim = new THREE.Mesh(noseTrimGeo, trimMat);
  noseTrim.position.set(0, 0.108 * s, 0.192 * s);
  noseTrim.rotation.x = 0.08;
  headPivot.add(noseTrim);

  const browFleur = new THREE.Mesh(createFleurDeLisGeometry(0.55 * s), trimMat);
  browFleur.position.set(0, 0.228 * s, 0.203 * s);
  browFleur.rotation.x = -0.18;
  headPivot.add(browFleur);

  [-1, 1].forEach((side) => {
    for (let i = 0; i < 3; i++) {
      const slit = new THREE.Mesh(new THREE.CapsuleGeometry(0.0055 * s, 0.032 * s, 3, 6), visorInnerMat);
      const angle = side * (0.28 + i * 0.13);
      slit.position.set(Math.sin(angle) * 0.186 * s, 0.068 * s, Math.cos(angle) * 0.186 * s);
      slit.rotation.y = angle;
      slit.rotation.x = 0.18;
      headPivot.add(slit);
    }
  });

  const eyes = createEyePair(eyeMat, sparkMap, isWhite, 0.072 * s, 0.156 * s, 0.188 * s, 0.032 * s);
  eyes.meshes[0].scale.set(1.65, 0.7, 0.52);
  eyes.meshes[0].rotation.z = 0.17;
  eyes.meshes[0].rotation.y = -0.22;
  eyes.meshes[1].scale.set(1.65, 0.7, 0.52);
  eyes.meshes[1].rotation.z = -0.17;
  eyes.meshes[1].rotation.y = 0.22;
  eyes.meshes.forEach((m) => headPivot.add(m));
  eyes.flares.forEach((f) => {
    headPivot.add(f);
    eyeFlares.push(f);
  });
}

/**
 * Royal Sovereign Crowned Golden Scepter ("xassa") matching the user's attached reference image:
 * engraved golden shaft with sculpted collars, fluted chalice capital, ruby-studded crown band,
 * crimson velvet dome, 4 pearled golden crown arches, and jeweled cross finial.
 */
function createRoyalScepter(
  trimMat: THREE.Material,
  velvetMat: THREE.Material,
  rubyMat: THREE.Material,
  pearlMat: THREE.Material,
): THREE.Group {
  const scepter = new THREE.Group();

  // Long ornate golden staff shaft (extends below and above the gauntlet grip at y=0)
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.029, 0.92, 16), trimMat);
  shaft.position.y = 0.12;
  shaft.castShadow = true;
  scepter.add(shaft);

  // Bottom golden ferrule finial
  const baseCap = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 10), trimMat);
  baseCap.position.y = -0.35;
  scepter.add(baseCap);

  // Sculpted golden grip knops & collars along shaft
  [-0.12, 0.14, 0.44].forEach((ry, idx) => {
    const knop = new THREE.Mesh(
      new THREE.SphereGeometry(idx === 2 ? 0.044 : 0.035, 14, 12),
      trimMat,
    );
    knop.scale.set(1, 0.72, 1);
    knop.position.y = ry;
    scepter.add(knop);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.008, 8, 18), trimMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = ry + 0.026;
    scepter.add(ring);
  });

  // Fluted golden chalice / capital beneath the crown head
  const chalicePts = [
    new THREE.Vector2(0, 0.49),
    new THREE.Vector2(0.042, 0.49),
    new THREE.Vector2(0.068, 0.56),
    new THREE.Vector2(0.095, 0.62),
    new THREE.Vector2(0.088, 0.64),
    new THREE.Vector2(0, 0.64),
  ];
  const chalice = new THREE.Mesh(new THREE.LatheGeometry(chalicePts, 20), trimMat);
  chalice.castShadow = true;
  scepter.add(chalice);

  // Studded Crown Circlet Band + Ruby Gems
  const crownBaseY = 0.65;
  const crownBand = new THREE.Mesh(new THREE.CylinderGeometry(0.112, 0.096, 0.048, 22), trimMat);
  crownBand.position.y = crownBaseY;
  crownBand.castShadow = true;
  scepter.add(crownBand);

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const gem = new THREE.Mesh(new THREE.SphereGeometry(0.013, 8, 8), rubyMat);
    gem.position.set(Math.sin(a) * 0.106, crownBaseY, Math.cos(a) * 0.106);
    scepter.add(gem);
  }

  // Deep Crimson Velvet Dome Cushion inside Crown
  const velvetDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.105, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.62),
    velvetMat,
  );
  velvetDome.position.y = crownBaseY + 0.022;
  velvetDome.scale.set(1, 0.94, 1);
  scepter.add(velvetDome);

  // 4 Arched Golden Crown Straps studded with pearl beads
  for (let i = 0; i < 4; i++) {
    const angle = (i / 4) * Math.PI * 2;
    const arch = new THREE.Mesh(
      new THREE.TorusGeometry(0.11, 0.011, 8, 20, Math.PI),
      trimMat,
    );
    arch.position.y = crownBaseY + 0.024;
    arch.rotation.y = angle;
    scepter.add(arch);

    // Small pearl beads along arch
    for (let b = 1; b <= 3; b++) {
      const phi = (b / 4) * Math.PI;
      const r = 0.116;
      const px = Math.cos(phi) * r * Math.cos(angle);
      const pz = -Math.cos(phi) * r * Math.sin(angle);
      const py = crownBaseY + 0.024 + Math.sin(phi) * r;
      const bead = new THREE.Mesh(new THREE.SphereGeometry(0.008, 6, 6), pearlMat);
      bead.position.set(px, py, pz);
      scepter.add(bead);
    }
  }

  // Top Sovereign Orb + Cross Finial
  const topOrb = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 12), trimMat);
  topOrb.position.y = crownBaseY + 0.155;
  topOrb.castShadow = true;
  scepter.add(topOrb);

  const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.078, 0.016), trimMat);
  crossV.position.y = crownBaseY + 0.215;
  scepter.add(crossV);

  const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.016, 0.016), trimMat);
  crossH.position.y = crownBaseY + 0.222;
  scepter.add(crossH);

  const centerRuby = new THREE.Mesh(new THREE.SphereGeometry(0.01, 8, 8), rubyMat);
  centerRuby.position.set(0, crownBaseY + 0.222, 0.009);
  scepter.add(centerRuby);

  return scepter;
}

function createSword(bladeMat: THREE.Material, trimMat: THREE.Material, length = 0.72): THREE.Group {
  const sword = new THREE.Group();

  // Fluted grip with raised wire-wrap rings
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.165, 14), trimMat);
  grip.position.y = 0.038;
  sword.add(grip);

  [-0.015, 0.02, 0.055, 0.09].forEach((ry) => {
    const wrapRing = new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.0055, 8, 16), trimMat);
    wrapRing.rotation.x = Math.PI / 2;
    wrapRing.position.y = ry;
    sword.add(wrapRing);
  });

  // Faceted Wheel Pommel + bottom finial spike
  const pommelDisk = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.026, 8), trimMat);
  pommelDisk.rotation.x = Math.PI / 2;
  pommelDisk.position.y = -0.058;
  pommelDisk.castShadow = true;
  sword.add(pommelDisk);

  const pommelBoss = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 10), bladeMat);
  pommelBoss.scale.set(1, 1, 1.35);
  pommelBoss.position.y = -0.058;
  sword.add(pommelBoss);

  const pommelTang = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.028, 6), trimMat);
  pommelTang.rotation.x = Math.PI;
  pommelTang.position.y = -0.102;
  sword.add(pommelTang);

  // Swept Gothic Wing Crossguard + Finial Tips + Central Escutcheon
  const guardShape = new THREE.Shape();
  guardShape.moveTo(-0.155, 0.028);
  guardShape.quadraticCurveTo(-0.075, -0.01, 0, -0.006);
  guardShape.quadraticCurveTo(0.075, -0.01, 0.155, 0.028);
  guardShape.lineTo(0.142, -0.008);
  guardShape.quadraticCurveTo(0.068, -0.036, 0, -0.046);
  guardShape.quadraticCurveTo(-0.068, -0.036, -0.142, -0.008);
  guardShape.closePath();

  const guardGeo = new THREE.ExtrudeGeometry(guardShape, {
    depth: 0.034,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.007,
    bevelSegments: 2,
  });
  guardGeo.center();
  const guard = new THREE.Mesh(guardGeo, trimMat);
  guard.position.y = 0.128;
  guard.castShadow = true;
  sword.add(guard);

  [-0.148, 0.148].forEach((qx) => {
    const quillonTip = new THREE.Mesh(new THREE.OctahedronGeometry(0.019, 0), trimMat);
    quillonTip.position.set(qx, 0.14, 0);
    sword.add(quillonTip);
  });

  const locket = new THREE.Mesh(new THREE.OctahedronGeometry(0.026, 0), trimMat);
  locket.scale.set(1.1, 1.35, 0.9);
  locket.position.set(0, 0.128, 0);
  sword.add(locket);

  // Double-edged Diamond-Section Broadsword Blade (sharp central ridge + beveled edges)
  const segs = 12;
  const positions: number[] = [];
  const indices: number[] = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const y = 0.142 + t * length;
    const halfW = t < 0.8 ? THREE.MathUtils.lerp(0.044, 0.03, t / 0.8) : THREE.MathUtils.lerp(0.03, 0.001, (t - 0.8) / 0.2);
    const halfZ = t < 0.85 ? THREE.MathUtils.lerp(0.017, 0.011, t / 0.85) : THREE.MathUtils.lerp(0.011, 0.001, (t - 0.85) / 0.15);

    // 4 diamond cross-section vertices per ring: LeftEdge, FrontRidge, RightEdge, BackRidge
    positions.push(
      -halfW, y, 0,
      0, y, halfZ,
      halfW, y, 0,
      0, y, -halfZ,
    );
  }
  for (let i = 0; i < segs; i++) {
    const r0 = i * 4;
    const r1 = (i + 1) * 4;
    for (let k = 0; k < 4; k++) {
      const kNext = (k + 1) % 4;
      indices.push(r0 + k, r0 + kNext, r1 + kNext);
      indices.push(r0 + k, r1 + kNext, r1 + k);
    }
  }
  const bladeGeo = new THREE.BufferGeometry();
  bladeGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  bladeGeo.setIndex(indices);
  bladeGeo.computeVertexNormals();

  const blade = new THREE.Mesh(bladeGeo, bladeMat);
  blade.castShadow = true;
  sword.add(blade);

  // Golden fuller channel inlay along upper central spine
  const fullerGeo = new THREE.BoxGeometry(0.013, length * 0.64, 0.029);
  const fuller = new THREE.Mesh(fullerGeo, trimMat);
  fuller.position.y = 0.142 + length * 0.35;
  sword.add(fuller);

  return sword;
}

function createKiteShield(stoneMat: THREE.Material, trimMat: THREE.Material, scale = 1): THREE.Group {
  const g = new THREE.Group();

  // Arched Norman/Heater Shield silhouette
  const shape = new THREE.Shape();
  shape.moveTo(-0.168 * scale, 0.21 * scale);
  shape.quadraticCurveTo(0, 0.258 * scale, 0.168 * scale, 0.21 * scale);
  shape.quadraticCurveTo(0.172 * scale, 0.02 * scale, 0.132 * scale, -0.09 * scale);
  shape.quadraticCurveTo(0.078 * scale, -0.205 * scale, 0, -0.275 * scale);
  shape.quadraticCurveTo(-0.078 * scale, -0.205 * scale, -0.132 * scale, -0.09 * scale);
  shape.quadraticCurveTo(-0.172 * scale, 0.02 * scale, -0.168 * scale, 0.21 * scale);
  shape.closePath();

  const curveGeometry = (geo: THREE.ExtrudeGeometry, amount = 0.16) => {
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const bend = -Math.pow(x / (0.18 * scale), 2) * 0.042 * scale * (amount / 0.16);
      pos.setZ(i, z + bend);
    }
    geo.computeVertexNormals();
  };

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.026 * scale,
    bevelEnabled: true,
    bevelThickness: 0.011 * scale,
    bevelSize: 0.009 * scale,
    bevelSegments: 2,
    curveSegments: 12,
  });
  geo.center();
  curveGeometry(geo);
  const body = new THREE.Mesh(geo, stoneMat);
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Raised Beveled Gold Perimeter Trim
  const rimGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.018 * scale,
    bevelEnabled: true,
    bevelThickness: 0.012 * scale,
    bevelSize: 0.021 * scale,
    bevelSegments: 2,
    curveSegments: 12,
  });
  rimGeo.center();
  curveGeometry(rimGeo);
  const rim = new THREE.Mesh(rimGeo, trimMat);
  rim.position.z = -0.006 * scale;
  rim.castShadow = true;
  g.add(rim);

  // Heraldic Raised Cross Ribs across Shield Face
  const crossV = new THREE.Mesh(
    new THREE.BoxGeometry(0.024 * scale, 0.44 * scale, 0.014 * scale),
    trimMat,
  );
  crossV.position.set(0, -0.015 * scale, 0.022 * scale);
  g.add(crossV);

  const crossH = new THREE.Mesh(
    new THREE.BoxGeometry(0.285 * scale, 0.024 * scale, 0.014 * scale),
    trimMat,
  );
  crossH.position.set(0, 0.055 * scale, 0.016 * scale);
  g.add(crossH);

  // Sculpted Central Shield Boss (Umbo) + Collar Ring + Diamond Stud
  const bossCollar = new THREE.Mesh(
    new THREE.TorusGeometry(0.054 * scale, 0.011 * scale, 8, 20),
    trimMat,
  );
  bossCollar.position.set(0, 0.055 * scale, 0.024 * scale);
  g.add(bossCollar);

  const boss = new THREE.Mesh(
    new THREE.SphereGeometry(0.048 * scale, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
    trimMat,
  );
  boss.rotation.x = Math.PI / 2;
  boss.position.set(0, 0.055 * scale, 0.024 * scale);
  boss.castShadow = true;
  g.add(boss);

  const bossSpike = new THREE.Mesh(
    new THREE.ConeGeometry(0.016 * scale, 0.038 * scale, 6),
    trimMat,
  );
  bossSpike.rotation.x = Math.PI / 2;
  bossSpike.position.set(0, 0.055 * scale, 0.072 * scale);
  g.add(bossSpike);

  // Perimeter Armor Rivets along the arched frame
  const rivetCoords: [number, number, number][] = [
    [-0.145, 0.185, 0.008],
    [0, 0.222, 0.026],
    [0.145, 0.185, 0.008],
    [-0.145, 0.04, 0.008],
    [0.145, 0.04, 0.008],
    [-0.105, -0.105, 0.014],
    [0.105, -0.105, 0.014],
    [0, -0.235, 0.022],
  ];
  const rivetGeo = new THREE.SphereGeometry(0.011 * scale, 8, 8);
  rivetCoords.forEach(([rx, ry, rz]) => {
    const rivet = new THREE.Mesh(rivetGeo, trimMat);
    rivet.position.set(rx * scale, ry * scale, rz * scale);
    g.add(rivet);
  });

  return g;
}

function createEyePair(
  eyeMat: THREE.MeshStandardMaterial,
  sparkMap: THREE.CanvasTexture,
  isWhite: boolean,
  xOffset: number,
  y: number,
  z: number,
  size = 0.03,
): { meshes: THREE.Mesh[]; flares: THREE.Sprite[] } {
  const meshes: THREE.Mesh[] = [];
  const flares: THREE.Sprite[] = [];
  const flareColor = isWhite ? 0x38bdf8 : 0xff4d24;

  [-1, 1].forEach((side) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(size, 14, 12), eyeMat);
    eye.position.set(side * xOffset, y, z);
    meshes.push(eye);

    const spriteMat = new THREE.SpriteMaterial({
      map: sparkMap,
      color: flareColor,
      transparent: true,
      opacity: 0.25,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const flare = new THREE.Sprite(spriteMat);
    flare.position.set(side * xOffset, y, z + 0.024);
    flare.scale.set(size * 5.2, size * 3.8, 1);
    flares.push(flare);
  });

  return { meshes, flares };
}

function createRoyalOrb(stoneMat: THREE.Material, trimMat: THREE.Material, radius = 0.13): THREE.Group {
  const orbGroup = new THREE.Group();
  const orbCore = new THREE.Mesh(new THREE.SphereGeometry(radius, 22, 18), stoneMat);
  orbCore.castShadow = true;
  orbGroup.add(orbCore);

  const bandH = new THREE.Mesh(new THREE.TorusGeometry(radius * 1.01, 0.017, 10, 28), trimMat);
  bandH.rotation.x = Math.PI / 2;
  orbGroup.add(bandH);

  const bandV = new THREE.Mesh(new THREE.TorusGeometry(radius * 1.01, 0.017, 10, 28), trimMat);
  orbGroup.add(bandV);

  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const stud = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 8), stoneMat);
    stud.position.set(Math.sin(a) * (radius * 1.07), 0, Math.cos(a) * (radius * 1.07));
    orbGroup.add(stud);
  }

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.026, 0.032, 10), trimMat);
  neck.position.y = radius * 1.06;
  orbGroup.add(neck);

  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 12), trimMat);
  finial.position.y = radius * 1.24;
  orbGroup.add(finial);

  return orbGroup;
}

export function buildWizardChessPiece(
  id: string,
  type: PieceType,
  color: PieceColor,
  square: string,
  mats: PieceMaterialLibrary,
  textures: ProceduralTextureSet,
  _isSoftwareGl: boolean,
): PieceRig {
  const isWhite = color === 'w';
  const stoneMat = isWhite ? mats.whiteStone : mats.blackStone;
  const trimMat = isWhite ? mats.whiteTrim : mats.blackTrim;
  const bladeMat = isWhite ? mats.whiteBlade : mats.blackBlade;
  const robeMat = isWhite ? mats.whiteRobe : mats.blackRobe;
  const capeMat = isWhite ? mats.whiteCape : mats.blackCape;

  const eyeBaseColor = isWhite ? 0x67e8f9 : 0xff5a2c;
  const eyeMap = isWhite ? textures.whiteEyeMap : textures.blackEyeMap;
  const eyeMat = new THREE.MeshStandardMaterial({
    color: eyeBaseColor,
    map: eyeMap,
    emissive: isWhite ? 0x0ea5e9 : 0xea3815,
    emissiveMap: eyeMap,
    emissiveIntensity: 1.45,
    roughness: 0.16,
    metalness: 0.05,
  });

  const root = new THREE.Group();
  const baseYaw = isWhite ? Math.PI : 0;
  root.rotation.y = baseYaw;

  const bodyPivot = new THREE.Group();
  const headPivot = new THREE.Group();
  const rightArmPivot = new THREE.Group();
  const leftArmPivot = new THREE.Group();

  root.add(bodyPivot);

  const eyeFlares: THREE.Sprite[] = [];
  let staffCrystalMat: THREE.MeshPhysicalMaterial | undefined;

  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.02, 1.02),
    new THREE.MeshBasicMaterial({
      map: textures.contactShadowMap,
      transparent: true,
      depthWrite: false,
      opacity: 0.7,
    }),
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.006;
  root.add(contactShadow);

  const selectionRing = new THREE.Mesh(
    new THREE.PlaneGeometry(1.12, 1.12),
    new THREE.MeshBasicMaterial({
      map: textures.runeRingMap,
      color: isWhite ? 0x38bdf8 : 0xf87171,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  selectionRing.rotation.x = -Math.PI / 2;
  selectionRing.position.y = 0.015;
  root.add(selectionRing);

  if (type === 'p') {
    // PAWN (Piyoda)
    bodyPivot.add(createPlinth(stoneMat, trimMat, 0.37, 0.2));
    createArmoredTorsoBase(bodyPivot, stoneMat, trimMat, robeMat, capeMat, 0.8, false);

    headPivot.position.set(0, 0.77, 0);
    createVisoredHelmHead(
      headPivot,
      stoneMat,
      trimMat,
      mats.visorInner,
      eyeMat,
      textures.sparkMap,
      isWhite,
      eyeFlares,
      0.88,
    );

    const crestArc = new THREE.Mesh(
      new THREE.TorusGeometry(0.185, 0.02, 8, 20, Math.PI * 0.72),
      trimMat,
    );
    crestArc.rotation.y = Math.PI / 2;
    crestArc.rotation.z = Math.PI * 0.14;
    crestArc.position.y = 0.165;
    headPivot.add(crestArc);
    bodyPivot.add(headPivot);

    rightArmPivot.position.set(-0.23, 0.68, 0.03);
    const armR = new THREE.Mesh(new THREE.CapsuleGeometry(0.044, 0.11, 6, 10), stoneMat);
    armR.position.set(-0.01, -0.06, 0.06);
    armR.rotation.x = -Math.PI * 0.32;
    rightArmPivot.add(armR);
    const gauntletR = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 12), stoneMat);
    gauntletR.position.set(-0.01, -0.1, 0.14);
    rightArmPivot.add(gauntletR);
    const sword = createSword(bladeMat, trimMat, 0.56);
    sword.position.set(-0.01, -0.14, 0.16);
    rightArmPivot.add(sword);
    bodyPivot.add(rightArmPivot);

    leftArmPivot.position.set(0.23, 0.66, 0.03);
    const armL = new THREE.Mesh(new THREE.CapsuleGeometry(0.044, 0.11, 6, 10), stoneMat);
    armL.position.set(0.01, -0.06, 0.06);
    armL.rotation.x = -Math.PI * 0.32;
    leftArmPivot.add(armL);
    const shield = createKiteShield(stoneMat, trimMat, 0.78);
    shield.position.set(0.045, -0.08, 0.14);
    shield.rotation.y = 0.45;
    leftArmPivot.add(shield);
    bodyPivot.add(leftArmPivot);
  } else if (type === 'r') {
    // ROOK (Ruh)
    bodyPivot.add(createPlinth(stoneMat, trimMat, 0.43, 0.23));
    createArmoredTorsoBase(bodyPivot, stoneMat, trimMat, robeMat, capeMat, 0.94, true);

    headPivot.position.set(0, 0.91, 0);
    createVisoredHelmHead(
      headPivot,
      stoneMat,
      trimMat,
      mats.visorInner,
      eyeMat,
      textures.sparkMap,
      isWhite,
      eyeFlares,
      0.96,
    );

    const turretBand = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.188, 0.072, 24), trimMat);
    turretBand.position.y = 0.265;
    turretBand.castShadow = true;
    headPivot.add(turretBand);

    const turretDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.178, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.45),
      stoneMat,
    );
    turretDome.position.y = 0.275;
    headPivot.add(turretDome);

    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const merlonShape = new THREE.Shape();
      merlonShape.moveTo(-0.04, 0);
      merlonShape.lineTo(0.04, 0);
      merlonShape.lineTo(0.036, 0.082);
      merlonShape.lineTo(-0.036, 0.082);
      merlonShape.closePath();
      const merlonGeo = new THREE.ExtrudeGeometry(merlonShape, {
        depth: 0.034,
        bevelEnabled: true,
        bevelThickness: 0.006,
        bevelSize: 0.006,
        bevelSegments: 2,
      });
      merlonGeo.center();
      const merlon = new THREE.Mesh(merlonGeo, trimMat);
      merlon.position.set(Math.sin(a) * 0.184, 0.33, Math.cos(a) * 0.184);
      merlon.rotation.y = a;
      merlon.castShadow = true;
      headPivot.add(merlon);
    }
    bodyPivot.add(headPivot);

    rightArmPivot.position.set(-0.28, 0.81, 0.04);
    const armR = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.13, 6, 10), stoneMat);
    armR.position.set(-0.02, -0.08, 0.07);
    armR.rotation.x = -Math.PI * 0.32;
    rightArmPivot.add(armR);
    const hammerShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.72, 12), trimMat);
    hammerShaft.position.set(-0.02, 0.15, 0.17);
    rightArmPivot.add(hammerShaft);
    const hammerHead = new THREE.Mesh(
      new THREE.CylinderGeometry(0.072, 0.072, 0.24, 12),
      stoneMat,
    );
    hammerHead.rotation.x = Math.PI / 2;
    hammerHead.position.set(-0.02, 0.5, 0.17);
    hammerHead.castShadow = true;
    rightArmPivot.add(hammerHead);
    [-0.1, 0, 0.1].forEach((zOff) => {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.076, 0.012, 8, 18), trimMat);
      band.position.set(-0.02, 0.5, 0.17 + zOff);
      rightArmPivot.add(band);
    });
    bodyPivot.add(rightArmPivot);

    leftArmPivot.position.set(0.28, 0.79, 0.04);
    const towerShield = createKiteShield(stoneMat, trimMat, 1.08);
    towerShield.position.set(0.05, -0.06, 0.14);
    towerShield.rotation.y = 0.4;
    leftArmPivot.add(towerShield);
    bodyPivot.add(leftArmPivot);
  } else if (type === 'n') {
    // KNIGHT (Ot) — Classic Carved Staunton Stallion Bust matching the reference silhouette, facing +Z
    bodyPivot.add(createPlinth(stoneMat, trimMat, 0.44, 0.25));

    // Refined turned neck-collar molding where the equestrian bust seats cleanly
    const collarBase = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.32, 0.045, 32), stoneMat);
    collarBase.position.y = 0.26;
    collarBase.castShadow = true;
    collarBase.receiveShadow = true;
    bodyPivot.add(collarBase);

    const collarRing = new THREE.Mesh(new THREE.TorusGeometry(0.285, 0.02, 12, 36), trimMat);
    collarRing.rotation.x = Math.PI / 2;
    collarRing.position.y = 0.282;
    collarRing.castShadow = true;
    bodyPivot.add(collarRing);

    // Keep lightweight arm pivots attached for ChessSceneManager leap/rear-up kinematics
    rightArmPivot.position.set(-0.2, 0.45, 0);
    leftArmPivot.position.set(0.2, 0.45, 0);
    bodyPivot.add(rightArmPivot, leftArmPivot);

    // Head & Sweeping Arched Neck seated directly on the Staunton collar (y = 0.275)
    headPivot.position.set(0, 0.275, 0);

    // 2D Side Silhouette (+X -> +Z forward, +Y -> +Y up) modeled closely on the Staunton reference
    const knightProfile = new THREE.Shape();
    knightProfile.moveTo(-0.24, -0.01); // back of neck anchored flush on collar
    knightProfile.bezierCurveTo(-0.33, 0.24, -0.3, 0.68, -0.03, 0.89); // full sweeping arched crest
    knightProfile.quadraticCurveTo(0.06, 0.93, 0.16, 0.81); // poll -> forehead brow
    knightProfile.bezierCurveTo(0.27, 0.72, 0.37, 0.59, 0.44, 0.49); // sculpted Roman nasal bridge -> muzzle tip
    knightProfile.quadraticCurveTo(0.465, 0.44, 0.415, 0.395); // rounded upper lip / nostrils
    knightProfile.quadraticCurveTo(0.365, 0.385, 0.325, 0.415); // clean parted mouth notch
    knightProfile.quadraticCurveTo(0.355, 0.35, 0.305, 0.34); // distinct lower jaw / chin
    knightProfile.quadraticCurveTo(0.20, 0.37, 0.12, 0.46); // sleek underside of jaw
    knightProfile.quadraticCurveTo(0.06, 0.49, 0.085, 0.41); // deep tucked throatlatch curve
    knightProfile.bezierCurveTo(0.18, 0.28, 0.29, 0.14, 0.255, -0.01); // proud bowed chest down to collar
    knightProfile.closePath();

    const extrudeDepth = 0.24;
    const bustGeo = new THREE.ExtrudeGeometry(knightProfile, {
      depth: extrudeDepth,
      bevelEnabled: true,
      bevelThickness: 0.085,
      bevelSize: 0.048,
      bevelSegments: 7,
      curveSegments: 26,
    });
    bustGeo.translate(0, 0, -extrudeDepth * 0.5);
    bustGeo.rotateY(-Math.PI / 2);

    // Sculpt true 3D anatomical proportions: wide rounded neck base tapering smoothly to head/muzzle + neck hollow
    const bPos = bustGeo.attributes.position;
    for (let i = 0; i < bPos.count; i++) {
      const vx = bPos.getX(i);
      const vy = bPos.getY(i);
      const vz = bPos.getZ(i);

      const heightT = THREE.MathUtils.clamp(vy / 0.92, 0, 1);
      const snoutT = THREE.MathUtils.clamp((vz - 0.12) / 0.34, 0, 1);
      const baseBlend = Math.max(0, 1 - vy / 0.22);

      // Taper smoothly from circular base (~0.27 half-width) up toward neck/cheek (~0.13) and muzzle (~0.068)
      const baseScale = 1 + baseBlend * 0.26;
      const heightTaper = 1 - heightT * 0.32;
      const snoutTaper = 1 - snoutT * 0.48;

      // Subtle carved anatomical hollow along lower side of neck under the cheek (as seen in reference)
      const hollowY = Math.exp(-Math.pow((vy - 0.26) / 0.18, 2));
      const hollowZ = Math.exp(-Math.pow((vz - 0.06) / 0.14, 2));
      const neckHollow = 1 - 0.18 * hollowY * hollowZ;

      bPos.setX(i, vx * baseScale * heightTaper * snoutTaper * neckHollow);
    }
    bustGeo.computeVertexNormals();

    const horseBust = new THREE.Mesh(bustGeo, stoneMat);
    horseBust.castShadow = true;
    horseBust.receiveShadow = true;
    headPivot.add(horseBust);

    // Sculpted Cheek Jowls, Orbital Brow Ridges, Flared Nostrils & Alert Pricked Ears
    [-1, 1].forEach((side) => {
      // Rounded masseter cheek muscle blending smoothly into jawline
      const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.088, 16, 14), stoneMat);
      cheek.scale.set(0.54, 0.96, 1.05);
      cheek.position.set(side * 0.072, 0.56, 0.095);
      cheek.rotation.x = -0.35;
      cheek.castShadow = true;
      headPivot.add(cheek);

      // Sculpted orbital brow ridge above the eye
      const browRidge = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.056, 5, 10), stoneMat);
      browRidge.rotation.x = Math.PI / 2 + 0.55;
      browRidge.rotation.z = side * -0.22;
      browRidge.position.set(side * 0.092, 0.705, 0.165);
      headPivot.add(browRidge);

      // Recessed orbital eye socket under the brow
      const socket = new THREE.Mesh(new THREE.CapsuleGeometry(0.017, 0.044, 4, 8), mats.visorInner);
      socket.rotation.x = Math.PI / 2 + 0.52;
      socket.rotation.z = side * -0.22;
      socket.position.set(side * 0.088, 0.682, 0.17);
      headPivot.add(socket);

      // Sculpted Nostril Wing Ridge + Recessed Dark Nostril Cavity
      const nostrilWing = new THREE.Mesh(new THREE.SphereGeometry(0.026, 12, 10), stoneMat);
      nostrilWing.scale.set(0.62, 0.88, 1.25);
      nostrilWing.position.set(side * 0.048, 0.468, 0.41);
      headPivot.add(nostrilWing);

      const nostrilHole = new THREE.Mesh(new THREE.SphereGeometry(0.015, 10, 8), mats.visorInner);
      nostrilHole.scale.set(0.52, 0.82, 1.15);
      nostrilHole.position.set(side * 0.058, 0.464, 0.422);
      headPivot.add(nostrilHole);

      // Alert Forward-Pricked Sculpted Horse Ears
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.044, 0.17, 14), stoneMat);
      ear.scale.set(0.82, 1, 1.18);
      ear.position.set(side * 0.068, 0.945, 0.03);
      ear.rotation.x = 0.28;
      ear.rotation.z = side * -0.14;
      ear.castShadow = true;
      headPivot.add(ear);

      const earInner = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.115, 10), mats.visorInner);
      earInner.position.set(side * 0.068, 0.94, 0.052);
      earInner.rotation.x = 0.28;
      earInner.rotation.z = side * -0.14;
      headPivot.add(earInner);
    });

    // Continuous Carved Staunton Mane Spine + Fine Radial Comb Ridges (just like reference!)
    const maneCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.04, -0.275),
      new THREE.Vector3(0, 0.24, -0.32),
      new THREE.Vector3(0, 0.46, -0.325),
      new THREE.Vector3(0, 0.68, -0.27),
      new THREE.Vector3(0, 0.855, -0.155),
      new THREE.Vector3(0, 0.92, -0.02),
      new THREE.Vector3(0, 0.885, 0.105),
      new THREE.Vector3(0, 0.815, 0.175), // neat forelock sweeping onto the brow!
    ]);

    const maneSpineGeo = new THREE.TubeGeometry(maneCurve, 32, 0.042, 10, false);
    const maneSpinePos = maneSpineGeo.attributes.position;
    for (let i = 0; i < maneSpinePos.count; i++) {
      // Compress X slightly into a crisp vertical mane crest
      maneSpinePos.setX(i, maneSpinePos.getX(i) * 0.72);
    }
    maneSpineGeo.computeVertexNormals();
    const maneSpine = new THREE.Mesh(maneSpineGeo, stoneMat);
    maneSpine.castShadow = true;
    headPivot.add(maneSpine);

    // 22 finely carved comb ridges along the mane spine (exact ribbed carved wood look)
    const ridgeCount = 22;
    const ridgeGeo = new THREE.CapsuleGeometry(0.011, 0.056, 3, 6);
    for (let r = 0; r < ridgeCount; r++) {
      const t = r / (ridgeCount - 1);
      const pt = maneCurve.getPoint(t);
      const tan = maneCurve.getTangent(t);
      const ridge = new THREE.Mesh(ridgeGeo, r % 5 === 0 ? trimMat : stoneMat);
      ridge.position.copy(pt);
      // Orient rib perpendicular across the mane spine
      ridge.rotation.z = Math.PI / 2;
      ridge.rotation.y = Math.atan2(tan.z, tan.y) * 0.15;
      ridge.scale.set(0.85, 1.05 - t * 0.25, 1);
      headPivot.add(ridge);
    }

    // Glowing warhorse eyes nestled cleanly beneath the sculpted brow ridges
    const eyes = createEyePair(eyeMat, textures.sparkMap, isWhite, 0.09, 0.682, 0.184, 0.024);
    eyes.meshes[0].scale.set(0.5, 0.64, 1.45);
    eyes.meshes[0].rotation.y = -0.26;
    eyes.meshes[0].rotation.x = 0.24;
    eyes.meshes[1].scale.set(0.5, 0.64, 1.45);
    eyes.meshes[1].rotation.y = 0.26;
    eyes.meshes[1].rotation.x = 0.24;
    eyes.meshes.forEach((m) => headPivot.add(m));
    eyes.flares.forEach((f) => {
      headPivot.add(f);
      eyeFlares.push(f);
    });

    bodyPivot.add(headPivot);
  } else if (type === 'b') {
    // BISHOP (Fil) — Regal Mitre-Knight with CLEAN EMPTY GAUNTLETS (asboblarsiz!)
    bodyPivot.add(createPlinth(stoneMat, trimMat, 0.41, 0.22));
    createArmoredTorsoBase(bodyPivot, stoneMat, trimMat, robeMat, capeMat, 0.91, true);

    headPivot.position.set(0, 0.89, 0);
    createVisoredHelmHead(
      headPivot,
      stoneMat,
      trimMat,
      mats.visorInner,
      eyeMat,
      textures.sparkMap,
      isWhite,
      eyeFlares,
      0.94,
    );

    const mitreBand = new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.182, 0.062, 24), trimMat);
    mitreBand.position.y = 0.255;
    headPivot.add(mitreBand);

    const mitrePts = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.175, 0.02),
      new THREE.Vector2(0.185, 0.12),
      new THREE.Vector2(0.12, 0.24),
      new THREE.Vector2(0.03, 0.31),
      new THREE.Vector2(0, 0.32),
    ];
    const mitreDome = new THREE.Mesh(new THREE.LatheGeometry(mitrePts, 24), stoneMat);
    mitreDome.position.y = 0.265;
    mitreDome.scale.set(0.9, 1, 0.78);
    mitreDome.castShadow = true;
    headPivot.add(mitreDome);

    const mitreFinial = new THREE.Mesh(new THREE.SphereGeometry(0.038, 12, 12), trimMat);
    mitreFinial.position.y = 0.6;
    headPivot.add(mitreFinial);
    bodyPivot.add(headPivot);

    // Clean resting armored arms & empty porcelain gauntlets (no staff, no tome!)
    rightArmPivot.position.set(-0.27, 0.8, 0.04);
    const armR = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.22, 6, 10), stoneMat);
    armR.position.set(-0.02, -0.14, 0.04);
    armR.rotation.z = -0.08;
    armR.rotation.x = -0.14;
    armR.castShadow = true;
    rightArmPivot.add(armR);
    const cuffR = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.012, 8, 16), trimMat);
    cuffR.rotation.x = Math.PI / 2 - 0.14;
    cuffR.position.set(-0.03, -0.23, 0.06);
    rightArmPivot.add(cuffR);
    const gauntletR = new THREE.Mesh(new THREE.SphereGeometry(0.054, 12, 12), stoneMat);
    gauntletR.position.set(-0.03, -0.28, 0.075);
    rightArmPivot.add(gauntletR);
    bodyPivot.add(rightArmPivot);

    leftArmPivot.position.set(0.27, 0.8, 0.04);
    const armL = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.22, 6, 10), stoneMat);
    armL.position.set(0.02, -0.14, 0.04);
    armL.rotation.z = 0.08;
    armL.rotation.x = -0.14;
    armL.castShadow = true;
    leftArmPivot.add(armL);
    const cuffL = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.012, 8, 16), trimMat);
    cuffL.rotation.x = Math.PI / 2 - 0.14;
    cuffL.position.set(0.03, -0.23, 0.06);
    leftArmPivot.add(cuffL);
    const gauntletL = new THREE.Mesh(new THREE.SphereGeometry(0.054, 12, 12), stoneMat);
    gauntletL.position.set(0.03, -0.28, 0.075);
    leftArmPivot.add(gauntletL);
    bodyPivot.add(leftArmPivot);
  } else if (type === 'q') {
    // QUEEN (Farzin)
    bodyPivot.add(createPlinth(stoneMat, trimMat, 0.45, 0.24));
    createArmoredTorsoBase(bodyPivot, stoneMat, trimMat, robeMat, capeMat, 0.97, true);

    headPivot.position.set(0, 0.95, 0);
    createVisoredHelmHead(
      headPivot,
      stoneMat,
      trimMat,
      mats.visorInner,
      eyeMat,
      textures.sparkMap,
      isWhite,
      eyeFlares,
      0.98,
    );

    const crownBand = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.19, 0.068, 28), trimMat);
    crownBand.position.y = 0.26;
    crownBand.castShadow = true;
    headPivot.add(crownBand);

    const spireGeo = createFleurDeLisGeometry(0.88);
    for (let s = 0; s < 8; s++) {
      const a = (s / 8) * Math.PI * 2;
      const spire = new THREE.Mesh(spireGeo, trimMat);
      spire.position.set(Math.sin(a) * 0.19, 0.325, Math.cos(a) * 0.19);
      spire.rotation.y = a;
      spire.rotation.x = -0.14;
      spire.castShadow = true;
      headPivot.add(spire);
    }

    const queenDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.172, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.52),
      stoneMat,
    );
    queenDome.position.y = 0.275;
    headPivot.add(queenDome);

    const crownGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.052, 0), eyeMat);
    crownGem.position.y = 0.46;
    headPivot.add(crownGem);
    bodyPivot.add(headPivot);

    rightArmPivot.position.set(-0.29, 0.85, 0.04);
    const armR = new THREE.Mesh(new THREE.CapsuleGeometry(0.054, 0.14, 6, 10), stoneMat);
    armR.position.set(-0.02, -0.08, 0.08);
    armR.rotation.x = -Math.PI * 0.32;
    rightArmPivot.add(armR);
    const gauntletR = new THREE.Mesh(new THREE.SphereGeometry(0.058, 12, 12), stoneMat);
    gauntletR.position.set(-0.02, -0.13, 0.17);
    rightArmPivot.add(gauntletR);
    const royalSword = createSword(bladeMat, trimMat, 0.8);
    royalSword.position.set(-0.02, -0.16, 0.19);
    rightArmPivot.add(royalSword);
    bodyPivot.add(rightArmPivot);

    leftArmPivot.position.set(0.29, 0.83, 0.04);
    const armL = new THREE.Mesh(new THREE.CapsuleGeometry(0.054, 0.14, 6, 10), stoneMat);
    armL.position.set(0.02, -0.08, 0.08);
    armL.rotation.x = -Math.PI * 0.32;
    leftArmPivot.add(armL);
    const scepterShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.022, 0.42, 10), trimMat);
    scepterShaft.position.set(0.02, 0.05, 0.18);
    leftArmPivot.add(scepterShaft);
    const scepterOrb = createRoyalOrb(stoneMat, trimMat, 0.078);
    scepterOrb.position.set(0.02, 0.28, 0.18);
    leftArmPivot.add(scepterOrb);
    bodyPivot.add(leftArmPivot);
  } else {
    // KING (Shoh) — Both White & Black Kings wield the Royal Crowned Golden Scepter ("xassa")!
    bodyPivot.add(createPlinth(stoneMat, trimMat, 0.47, 0.25));
    createArmoredTorsoBase(bodyPivot, stoneMat, trimMat, robeMat, capeMat, 1.02, true);

    headPivot.position.set(0, 0.99, 0);
    createVisoredHelmHead(
      headPivot,
      stoneMat,
      trimMat,
      mats.visorInner,
      eyeMat,
      textures.sparkMap,
      isWhite,
      eyeFlares,
      1.04,
    );

    const crownBand = new THREE.Mesh(new THREE.CylinderGeometry(0.214, 0.198, 0.072, 28), trimMat);
    crownBand.position.y = 0.278;
    crownBand.castShadow = true;
    headPivot.add(crownBand);

    const crownRim = new THREE.Mesh(new THREE.TorusGeometry(0.205, 0.012, 8, 28), trimMat);
    crownRim.rotation.x = Math.PI / 2;
    crownRim.position.y = 0.246;
    headPivot.add(crownRim);

    const fleurGeo = createFleurDeLisGeometry(0.95);
    for (let s = 0; s < 8; s++) {
      const a = (s / 8) * Math.PI * 2;
      const spire = new THREE.Mesh(fleurGeo, trimMat);
      spire.position.set(Math.sin(a) * 0.202, 0.345, Math.cos(a) * 0.202);
      spire.rotation.y = a;
      spire.rotation.x = -0.14;
      spire.castShadow = true;
      headPivot.add(spire);
    }

    const crownDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.56),
      stoneMat,
    );
    crownDome.position.y = 0.295;
    crownDome.castShadow = true;
    headPivot.add(crownDome);

    const finialNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.038, 0.044, 12), trimMat);
    finialNeck.position.y = 0.475;
    headPivot.add(finialNeck);

    const finialOrb = new THREE.Mesh(new THREE.SphereGeometry(0.048, 16, 16), trimMat);
    finialOrb.position.y = 0.522;
    finialOrb.castShadow = true;
    headPivot.add(finialOrb);

    const finialTip = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.045, 10), trimMat);
    finialTip.position.y = 0.578;
    headPivot.add(finialTip);

    bodyPivot.add(headPivot);

    // Right Arm (viewer's left): Royal Crowned Golden Scepter ("xassa")!
    rightArmPivot.position.set(-0.31, 0.89, 0.04);
    const armR = new THREE.Mesh(new THREE.CapsuleGeometry(0.058, 0.14, 6, 10), stoneMat);
    armR.position.set(-0.02, -0.08, 0.08);
    armR.rotation.x = -Math.PI * 0.32;
    rightArmPivot.add(armR);

    const gauntletR = new THREE.Mesh(new THREE.SphereGeometry(0.064, 14, 14), stoneMat);
    gauntletR.position.set(-0.02, -0.13, 0.18);
    rightArmPivot.add(gauntletR);

    const royalScepter = createRoyalScepter(trimMat, mats.rubyVelvet, mats.rubyGem, mats.whiteStone);
    royalScepter.position.set(-0.02, -0.15, 0.2);
    rightArmPivot.add(royalScepter);
    bodyPivot.add(rightArmPivot);

    // Left Arm (viewer's right): Jeweled Royal Orb
    leftArmPivot.position.set(0.31, 0.87, 0.04);
    const armL = new THREE.Mesh(new THREE.CapsuleGeometry(0.058, 0.14, 6, 10), stoneMat);
    armL.position.set(0.02, -0.08, 0.08);
    armL.rotation.x = -Math.PI * 0.32;
    leftArmPivot.add(armL);

    const gauntletL = new THREE.Mesh(new THREE.SphereGeometry(0.064, 14, 14), stoneMat);
    gauntletL.position.set(0.02, -0.14, 0.19);
    leftArmPivot.add(gauntletL);

    const royalOrb = createRoyalOrb(stoneMat, trimMat, 0.132);
    royalOrb.position.set(0.01, -0.03, 0.21);
    leftArmPivot.add(royalOrb);
    bodyPivot.add(leftArmPivot);
  }

  const rig: PieceRig = {
    id,
    type,
    color,
    square,
    root,
    bodyPivot,
    headPivot,
    rightArmPivot,
    leftArmPivot,
    eyeMat,
    eyeFlares,
    staffCrystalMat,
    selectionRing,
    contactShadow,
    baseYaw,
    eyeIntensity: 1.45,
    targetEyeIntensity: 1.45,
    dispose: () => {
      eyeMat.dispose();
      staffCrystalMat?.dispose();
      (selectionRing.material as THREE.Material).dispose();
      (contactShadow.material as THREE.Material).dispose();
      eyeFlares.forEach((f) => (f.material as THREE.Material).dispose());
      root.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          (obj as THREE.Mesh).geometry.dispose();
        }
      });
    },
  };

  return rig;
}
