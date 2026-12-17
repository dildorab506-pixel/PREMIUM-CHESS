import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Chess } from 'chess.js';
import type {
  CameraPreset,
  CombatAnimationEvent,
  PieceColor,
  PieceType,
  UndoAnimationEvent,
} from '../types/chess';
import { createProceduralTextures, type ProceduralTextureSet } from './textures';
import {
  buildWizardChessPiece,
  createPieceMaterialLibrary,
  type PieceMaterialLibrary,
  type PieceRig,
} from './pieceBuilder';
import { ShatterSystem } from './shatterSystem';
import { soundEngine } from '../audio/soundEngine';

const SQUARE_SIZE = 1.25;
const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _camGoalPos = new THREE.Vector3();
const _camGoalTarget = new THREE.Vector3();

function squareToWorld(sq: string): { x: number; z: number } {
  const file = FILES.indexOf(sq[0]);
  const rank = Number(sq[1]);
  const row = 8 - rank;
  return {
    x: (file - 3.5) * SQUARE_SIZE,
    z: (row - 3.5) * SQUARE_SIZE,
  };
}

function getCameraPresetCoords(preset: CameraPreset): { pos: [number, number, number]; target: [number, number, number] } {
  switch (preset) {
    case 'white':
      return { pos: [0, 8.6, 10.6], target: [0, 0.3, 0.2] };
    case 'black':
      return { pos: [0, 8.6, -10.6], target: [0, 0.3, -0.2] };
    case 'overhead':
      return { pos: [0, 14.2, 0.6], target: [0, 0, 0] };
    case 'cinematic':
      return { pos: [8.8, 6.2, 8.8], target: [0, 0.4, 0] };
    case 'classic':
    default:
      return { pos: [0, 9.6, 10.4], target: [0, 0.2, 0] };
  }
}

function lerpAngle(a: number, b: number, t: number): number {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}

interface ActiveMoveAnimation {
  event: CombatAnimationEvent;
  attacker: PieceRig;
  defender: PieceRig | null;
  rookRig?: PieceRig | null;
  rookFromX?: number;
  rookFromZ?: number;
  rookToX?: number;
  rookToZ?: number;
  fromX: number;
  fromZ: number;
  toX: number;
  toZ: number;
  shoveX: number;
  shoveZ: number;
  shoveYaw: number;
  elapsed: number;
  phase: 'ignite' | 'charge' | 'shove' | 'move';
  impactTriggered: boolean;
  shatterTriggered: boolean;
  soundMovePlayed: boolean;
  onComplete?: () => void;
}

interface ActiveUndoAnimation {
  event: UndoAnimationEvent;
  mover: PieceRig;
  restoredCaptured: PieceRig | null;
  capFromX: number;
  capFromZ: number;
  capToX: number;
  capToZ: number;
  rookRig?: PieceRig | null;
  rookFromX?: number;
  rookFromZ?: number;
  rookToX?: number;
  rookToZ?: number;
  fromX: number; // start of reverse movement (event.to)
  fromZ: number;
  toX: number; // end of reverse movement (event.from)
  toZ: number;
  elapsed: number;
  onComplete?: () => void;
}

export interface SceneCallbacks {
  onSquareClick: (square: string) => void;
  onWebGlError?: (msg: string) => void;
}

export class ChessSceneManager {
  private container: HTMLElement;
  private callbacks: SceneCallbacks;
  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private controls!: OrbitControls;
  private isSoftwareGl = false;

  private textures!: ProceduralTextureSet;
  private pieceMats!: PieceMaterialLibrary;
  private shatterSystem!: ShatterSystem;

  private pieces = new Map<string, PieceRig>(); // keyed by current square
  private squareHitboxes: THREE.Mesh[] = [];
  private squareMarkers = new Map<string, THREE.Mesh>();
  private selectedSquare: string | null = null;
  private validTargets = new Map<string, 'move' | 'capture'>();
  private lastMoveSquares: [string, string] | null = null;
  private checkSquare: string | null = null;
  private hintSquares: [string, string] | null = null;

  private eyeBurstLight!: THREE.PointLight;
  private keyLight!: THREE.DirectionalLight;
  private torchLights: { light: THREE.PointLight; baseIntensity: number; flame: THREE.Mesh; phase: number }[] = [];
  private ambientMotes!: THREE.Points;

  private shadowsEnabled = true;
  private effectsEnabled = true;
  private paused = false;

  private activeAnim: ActiveMoveAnimation | null = null;
  private activeUndo: ActiveUndoAnimation | null = null;
  private hitstopTimer = 0;
  private shakeIntensity = 0;

  private isTitleMode = true;
  private interactionBlocked = false;
  private currentPreset: CameraPreset = 'classic';
  private cameraTransitionActive = false;
  private autoBattleCamEnabled = false;
  private battleCamActive = false;
  private battleCamTargetPos = new THREE.Vector3();
  private battleCamTargetLook = new THREE.Vector3();

  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  private pointerDownPos = new THREE.Vector2();
  private hoveredSquare: string | null = null;
  private lastHoverCheck = 0;

  private clock = new THREE.Clock();
  private frameId = 0;
  private disposed = false;
  private contextLost = false;
  private pieceCounter = 0;

  constructor(container: HTMLElement, callbacks: SceneCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.init();
  }

  private detectSoftwareGl(): boolean {
    try {
      const probeCanvas = document.createElement('canvas');
      const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    } catch {
      return true;
    }
  }

  private init() {
    this.isSoftwareGl = this.detectSoftwareGl();

    try {
      this.renderer = new THREE.WebGLRenderer({
        antialias: !this.isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      this.callbacks.onWebGlError?.('WebGL initialization failed.');
      return;
    }

    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;

    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.9;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';

    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0c0d12);
    this.scene.fog = new THREE.FogExp2(0x0c0d12, 0.024);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 140);
    const startCam = getCameraPresetCoords('classic');
    this.camera.position.set(...startCam.pos);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.06;
    this.controls.minDistance = 6.2;
    this.controls.maxDistance = 21.0;
    this.controls.minPolarAngle = 0.14;
    this.controls.maxPolarAngle = Math.PI * 0.44;
    this.controls.enablePan = false;
    this.controls.target.set(...startCam.target);
    this.controls.addEventListener('start', () => {
      this.cameraTransitionActive = false;
      this.battleCamActive = false;
    });

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createProceduralTextures(maxAniso);
    this.pieceMats = createPieceMaterialLibrary(this.textures);
    this.shatterSystem = new ShatterSystem(this.scene, this.textures);

    this.setupLighting();
    this.buildGrandChamberAndBoard(maxAniso);

    // Dynamic PointLight attached to attacking piece's glowing eyes during battle
    this.eyeBurstLight = new THREE.PointLight(0xffaa33, 0, 5.0, 1.8);
    this.scene.add(this.eyeBurstLight);

    // Sync initial chess starting position
    this.syncBoardFromFen(new Chess().fen());

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.startLoop();
  }

  private setupLighting() {
    // Three-point studio contrast: sculptural depth on dark obsidian & warm ivory without white glare
    const hemi = new THREE.HemisphereLight(0x90a8d0, 0x15131a, 0.54);
    this.scene.add(hemi);

    this.keyLight = new THREE.DirectionalLight(0xfff1dc, 1.3);
    this.keyLight.position.set(7.5, 13.5, 8.5);
    this.keyLight.castShadow = !this.isSoftwareGl && this.shadowsEnabled;
    this.keyLight.shadow.mapSize.width = 2048;
    this.keyLight.shadow.mapSize.height = 2048;
    this.keyLight.shadow.camera.near = 1;
    this.keyLight.shadow.camera.far = 36;
    const d = 8.5;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.bias = -0.0004;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);

    // Cool steel-blue rim light from behind to carve obsidian edges cleanly
    const rimLight = new THREE.DirectionalLight(0x74a4f5, 0.78);
    rimLight.position.set(-9, 8.5, -10.5);
    this.scene.add(rimLight);

    // Subtle warm golden side-fill to catch metallic filigree and knight contours
    const goldFill = new THREE.DirectionalLight(0xffcb88, 0.38);
    goldFill.position.set(10, 5.5, -7.5);
    this.scene.add(goldFill);
  }

  private createCoordinateLabelTexture(label: string, maxAniso: number): THREE.CanvasTexture {
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;

    ctx.clearRect(0, 0, size, size);
    ctx.font = '700 72px Cinzel, Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Subtle dark recessed shadow under gold lettering for crisp legibility
    ctx.fillStyle = 'rgba(0, 0, 0, 0.72)';
    ctx.fillText(label, size / 2 + 2, size / 2 + 3);

    const grad = ctx.createLinearGradient(0, 22, 0, size - 22);
    grad.addColorStop(0, '#f3d988');
    grad.addColorStop(0.55, '#d4af37');
    grad.addColorStop(1, '#9d7620');
    ctx.fillStyle = grad;
    ctx.fillText(label, size / 2, size / 2);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAniso;
    tex.needsUpdate = true;
    return tex;
  }

  private buildGrandChamberAndBoard(maxAniso: number) {
    // 1. Vast Gothic Stone Chamber Floor (prevents void look)
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x16151c,
      map: this.textures.hallFloorMap,
      roughness: 0.78,
      metalness: 0.08,
    });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.56;
    floor.receiveShadow = true;
    this.scene.add(floor);

    // 2. Stepped Stone Chessboard Pedestal
    const pedestalMat = new THREE.MeshStandardMaterial({
      color: 0x1e1d24,
      map: this.textures.blackStoneMap,
      roughness: 0.64,
      metalness: 0.1,
    });
    const goldFrameMat = new THREE.MeshStandardMaterial({
      color: 0xd4ad46,
      roughness: 0.2,
      metalness: 0.92,
      envMapIntensity: 0.95,
    });

    const boardSpan = SQUARE_SIZE * 8;
    const lowerStep = new THREE.Mesh(
      new THREE.BoxGeometry(boardSpan + 2.4, 0.26, boardSpan + 2.4),
      pedestalMat,
    );
    lowerStep.position.y = -0.43;
    lowerStep.receiveShadow = true;
    this.scene.add(lowerStep);

    const upperBase = new THREE.Mesh(
      new THREE.BoxGeometry(boardSpan + 1.48, 0.28, boardSpan + 1.48),
      pedestalMat,
    );
    upperBase.position.y = -0.16;
    upperBase.receiveShadow = true;
    upperBase.castShadow = true;
    this.scene.add(upperBase);

    // Inner & Outer Gold border trim frames creating a dedicated coordinate track
    const trimThick = 0.09;
    const halfSpan = boardSpan / 2 + trimThick / 2;
    const northTrim = new THREE.Mesh(new THREE.BoxGeometry(boardSpan + trimThick * 2, 0.09, trimThick), goldFrameMat);
    northTrim.position.set(0, 0.01, -halfSpan);
    const southTrim = northTrim.clone();
    southTrim.position.set(0, 0.01, halfSpan);
    const eastTrim = new THREE.Mesh(new THREE.BoxGeometry(trimThick, 0.09, boardSpan), goldFrameMat);
    eastTrim.position.set(halfSpan, 0.01, 0);
    const westTrim = eastTrim.clone();
    westTrim.position.set(-halfSpan, 0.01, 0);
    this.scene.add(northTrim, southTrim, eastTrim, westTrim);

    const outerHalfSpan = boardSpan / 2 + 0.68;
    const outerNorth = new THREE.Mesh(new THREE.BoxGeometry(boardSpan + 1.46, 0.07, 0.09), goldFrameMat);
    outerNorth.position.set(0, 0.0, -outerHalfSpan);
    const outerSouth = outerNorth.clone();
    outerSouth.position.set(0, 0.0, outerHalfSpan);
    const outerEast = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.07, boardSpan + 1.38), goldFrameMat);
    outerEast.position.set(outerHalfSpan, 0.0, 0);
    const outerWest = outerEast.clone();
    outerWest.position.set(-outerHalfSpan, 0.0, 0);
    this.scene.add(outerNorth, outerSouth, outerEast, outerWest);

    // Engraved Tournament Chess Coordinates: A-H along North/South & 1-8 along West/East
    const coordGeo = new THREE.PlaneGeometry(0.42, 0.42);
    const coordTrackOffset = boardSpan / 2 + 0.37;
    const coordY = -0.004;

    FILES.forEach((fileChar, col) => {
      const letter = fileChar.toUpperCase();
      const x = (col - 3.5) * SQUARE_SIZE;
      const tex = this.createCoordinateLabelTexture(letter, maxAniso);
      const mat = new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      });

      const southPlaque = new THREE.Mesh(coordGeo, mat);
      southPlaque.rotation.x = -Math.PI / 2;
      southPlaque.position.set(x, coordY, coordTrackOffset);
      this.scene.add(southPlaque);

      const northPlaque = new THREE.Mesh(coordGeo, mat);
      northPlaque.rotation.x = -Math.PI / 2;
      northPlaque.rotation.z = Math.PI; // Readable from Black's side!
      northPlaque.position.set(x, coordY, -coordTrackOffset);
      this.scene.add(northPlaque);
    });

    for (let row = 0; row < 8; row++) {
      const rankNum = String(8 - row);
      const z = (row - 3.5) * SQUARE_SIZE;
      const tex = this.createCoordinateLabelTexture(rankNum, maxAniso);
      const mat = new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      });

      const westPlaque = new THREE.Mesh(coordGeo, mat);
      westPlaque.rotation.x = -Math.PI / 2;
      westPlaque.position.set(-coordTrackOffset, coordY, z);
      this.scene.add(westPlaque);

      const eastPlaque = new THREE.Mesh(coordGeo, mat);
      eastPlaque.rotation.x = -Math.PI / 2;
      eastPlaque.rotation.z = Math.PI; // Readable from Black's side!
      eastPlaque.position.set(coordTrackOffset, coordY, z);
      this.scene.add(eastPlaque);
    }

    // 3. 8x8 Glare-Free Marble Tiles + Gold Inlaid Grid Seams + Hitboxes + Highlight Markers
    const lightTileMat = new THREE.MeshPhysicalMaterial({
      color: 0xbeb5a3,
      map: this.textures.lightTileMap,
      roughness: 0.44,
      metalness: 0.03,
      clearcoat: 0.14,
      clearcoatRoughness: 0.34,
      envMapIntensity: 0.5,
    });
    const darkTileMat = new THREE.MeshPhysicalMaterial({
      color: 0x1a1d27,
      map: this.textures.darkTileMap,
      roughness: 0.3,
      metalness: 0.08,
      clearcoat: 0.34,
      clearcoatRoughness: 0.2,
      envMapIntensity: 0.78,
    });

    const tileGeo = new THREE.BoxGeometry(SQUARE_SIZE - 0.028, 0.07, SQUARE_SIZE - 0.028);
    const hitboxGeo = new THREE.PlaneGeometry(SQUARE_SIZE, SQUARE_SIZE);
    const hitboxMat = new THREE.MeshBasicMaterial({ visible: false });
    const markerGeo = new THREE.PlaneGeometry(SQUARE_SIZE * 0.88, SQUARE_SIZE * 0.88);

    // Gleaming 24k Gold Grid Inlay Strips between marble squares (matches reference image!)
    const inlayHorizGeo = new THREE.BoxGeometry(boardSpan, 0.072, 0.028);
    const inlayVertGeo = new THREE.BoxGeometry(0.028, 0.072, boardSpan);
    for (let i = 0; i <= 8; i++) {
      const offset = (i - 4) * SQUARE_SIZE;
      const hBar = new THREE.Mesh(inlayHorizGeo, goldFrameMat);
      hBar.position.set(0, -0.032, offset);
      hBar.receiveShadow = true;
      this.scene.add(hBar);

      const vBar = new THREE.Mesh(inlayVertGeo, goldFrameMat);
      vBar.position.set(offset, -0.032, 0);
      vBar.receiveShadow = true;
      this.scene.add(vBar);
    }

    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        const sq = `${FILES[col]}${8 - row}`;
        const isLight = (row + col) % 2 === 0;
        const { x, z } = squareToWorld(sq);

        const tile = new THREE.Mesh(tileGeo, isLight ? lightTileMat : darkTileMat);
        tile.position.set(x, -0.035, z);
        tile.receiveShadow = true;
        this.scene.add(tile);

        const hitbox = new THREE.Mesh(hitboxGeo, hitboxMat);
        hitbox.rotation.x = -Math.PI / 2;
        hitbox.position.set(x, 0.01, z);
        hitbox.userData.square = sq;
        hitbox.layers.set(1);
        this.scene.add(hitbox);
        this.squareHitboxes.push(hitbox);

        const markerMat = new THREE.MeshBasicMaterial({
          map: this.textures.runeRingMap,
          color: 0x38bdf8,
          transparent: true,
          opacity: 0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        });
        const marker = new THREE.Mesh(markerGeo, markerMat);
        marker.rotation.x = -Math.PI / 2;
        marker.position.set(x, 0.022, z);
        marker.visible = false;
        this.scene.add(marker);
        this.squareMarkers.set(sq, marker);
      }
    }

    // 4. Four Corner Gothic Torch Braziers around the Board!
    const cornerOffset = boardSpan / 2 + 1.28;
    const corners: [number, number][] = [
      [-cornerOffset, -cornerOffset],
      [cornerOffset, -cornerOffset],
      [-cornerOffset, cornerOffset],
      [cornerOffset, cornerOffset],
    ];

    corners.forEach(([cx, cz], idx) => {
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 1.35, 12), pedestalMat);
      pillar.position.set(cx, 0.12, cz);
      pillar.castShadow = true;
      pillar.receiveShadow = true;
      this.scene.add(pillar);

      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.18, 0.24, 12), goldFrameMat);
      bowl.position.set(cx, 0.88, cz);
      bowl.castShadow = true;
      this.scene.add(bowl);

      const flameMat = new THREE.MeshBasicMaterial({
        color: 0xffb35c,
        transparent: true,
        opacity: 0.9,
      });
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.4, 10), flameMat);
      flame.position.set(cx, 1.15, cz);
      this.scene.add(flame);

      const pt = new THREE.PointLight(0xffa448, 1.32, 12, 1.7);
      pt.position.set(cx, 1.45, cz);
      this.scene.add(pt);
      this.torchLights.push({ light: pt, baseIntensity: 1.32, flame, phase: idx * 1.7 });
    });

    // 5. Floating Arcane Gold Dust Motes in the Great Hall
    const moteCount = 140;
    const motePos = new Float32Array(moteCount * 3);
    for (let i = 0; i < moteCount; i++) {
      motePos[i * 3] = (Math.random() - 0.5) * 18;
      motePos[i * 3 + 1] = 0.5 + Math.random() * 8;
      motePos[i * 3 + 2] = (Math.random() - 0.5) * 18;
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
    const moteMat = new THREE.PointsMaterial({
      size: 0.11,
      map: this.textures.sparkMap,
      color: 0xfcd34d,
      transparent: true,
      opacity: 0.48,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.ambientMotes = new THREE.Points(moteGeo, moteMat);
    this.scene.add(this.ambientMotes);
  }

  private bindEvents() {
    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.onPointerDown);
    dom.addEventListener('pointerup', this.onPointerUp);
    dom.addEventListener('pointermove', this.onPointerMove);
    dom.addEventListener('webglcontextlost', this.onContextLost);
    dom.addEventListener('webglcontextrestored', this.onContextRestored);
    window.addEventListener('resize', this.onResize);
  }

  private onContextLost = (e: Event) => {
    e.preventDefault();
    this.contextLost = true;
  };

  private onContextRestored = () => {
    this.contextLost = false;
  };

  private onResize = () => {
    if (this.disposed || !this.renderer) return;
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  };

  private updatePointer(e: PointerEvent) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  }

  private raycastSquare(): string | null {
    this.raycaster.layers.set(1);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.squareHitboxes, false);
    if (hits.length > 0) {
      return hits[0].object.userData.square as string;
    }
    return null;
  }

  private onPointerDown = (e: PointerEvent) => {
    if (this.interactionBlocked) return;
    this.pointerDownPos.set(e.clientX, e.clientY);
  };

  private onPointerUp = (e: PointerEvent) => {
    if (this.isTitleMode || this.interactionBlocked) return;
    const moved = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
    if (moved > 8) return; // Was an orbit drag, not a click/tap

    this.updatePointer(e);
    const sq = this.raycastSquare();
    if (sq) {
      this.callbacks.onSquareClick(sq);
    }
  };

  private onPointerMove = (e: PointerEvent) => {
    if (this.isTitleMode || this.interactionBlocked) {
      if (this.renderer) {
        this.renderer.domElement.style.cursor = 'default';
      }
      return;
    }
    const now = performance.now();
    if (now - this.lastHoverCheck < 45) return;
    this.lastHoverCheck = now;

    this.updatePointer(e);
    const sq = this.raycastSquare();
    this.hoveredSquare = sq;
    this.renderer.domElement.style.cursor = sq ? 'pointer' : 'grab';
  };

  public setInteractionBlocked(blocked: boolean) {
    this.interactionBlocked = blocked;
    if (this.controls) {
      this.controls.enabled = !this.isTitleMode && !blocked;
    }
    if (blocked && this.renderer) {
      this.renderer.domElement.style.cursor = 'default';
    }
  }

  public setTitleMode(enabled: boolean) {
    this.isTitleMode = enabled;
    this.controls.enabled = !enabled && !this.interactionBlocked;
    if (enabled) {
      // Ensure zero selection, move, check, or hint markers bleed onto the main menu background board
      this.selectedSquare = null;
      this.validTargets.clear();
      this.lastMoveSquares = null;
      this.checkSquare = null;
      this.hintSquares = null;
      this.hoveredSquare = null;
      this.refreshSquareMarkers();
    } else {
      this.setCameraPreset(this.currentPreset, true);
    }
  }

  public setCameraPreset(preset: CameraPreset, force = false) {
    if (this.currentPreset === preset && !force) return;
    this.currentPreset = preset;
    if (!this.isTitleMode) {
      this.cameraTransitionActive = true;
    }
  }

  public setAutoBattleCam(enabled: boolean) {
    this.autoBattleCamEnabled = enabled;
    if (!enabled) {
      this.battleCamActive = false;
    }
  }

  public setShadowsEnabled(enabled: boolean) {
    this.shadowsEnabled = enabled;
    const active = enabled && !this.isSoftwareGl;
    if (this.renderer) {
      this.renderer.shadowMap.enabled = active;
      this.renderer.shadowMap.autoUpdate = active;
      this.renderer.shadowMap.needsUpdate = true;
    }
    if (this.keyLight) {
      this.keyLight.castShadow = active;
    }
  }

  public setEffectsEnabled(enabled: boolean) {
    this.effectsEnabled = enabled;
    if (this.ambientMotes) {
      this.ambientMotes.visible = enabled;
    }
    for (const t of this.torchLights) {
      t.flame.visible = enabled;
      if (!enabled) {
        t.light.intensity = t.baseIntensity;
      }
    }
    if (!enabled) {
      this.eyeBurstLight.intensity = 0;
      this.shakeIntensity = 0;
      this.hitstopTimer = 0;
    }
    if (this.renderer) {
      const targetRatio = this.isSoftwareGl ? 1 : enabled ? Math.min(window.devicePixelRatio, 2) : Math.min(window.devicePixelRatio, 1.25);
      this.renderer.setPixelRatio(targetRatio);
    }
  }

  public setPaused(paused: boolean) {
    if (this.paused === paused) return;
    this.paused = paused;
    if (this.renderer) {
      this.renderer.domElement.style.display = paused ? 'none' : 'block';
    }
    if (paused) {
      cancelAnimationFrame(this.frameId);
      clearTimeout(this.frameId);
      this.frameId = 0;
    } else if (!this.disposed) {
      this.clock.getDelta();
      this.onResize();
      this.startLoop();
    }
  }

  public setSelectionHighlights(
    selected: string | null,
    targets: Map<string, 'move' | 'capture'>,
    lastMove: [string, string] | null,
    checkSq: string | null,
    hint: [string, string] | null,
  ) {
    this.selectedSquare = selected;
    this.validTargets = targets;
    this.lastMoveSquares = lastMove;
    this.checkSquare = checkSq;
    this.hintSquares = hint;
    this.refreshSquareMarkers();
  }

  private refreshSquareMarkers() {
    for (const [sq, marker] of this.squareMarkers.entries()) {
      const mat = marker.material as THREE.MeshBasicMaterial;
      let active = false;
      let colorHex = 0x38bdf8;
      let opacity = 0;

      if (this.checkSquare === sq) {
        active = true;
        colorHex = 0xef4444;
        opacity = 0.88;
      } else if (this.hintSquares && (this.hintSquares[0] === sq || this.hintSquares[1] === sq)) {
        active = true;
        colorHex = 0x34d399;
        opacity = 0.88;
      } else if (this.selectedSquare === sq) {
        active = true;
        colorHex = 0xfbbf24;
        opacity = 0.9;
      } else if (this.validTargets.has(sq)) {
        const kind = this.validTargets.get(sq);
        active = true;
        colorHex = kind === 'capture' ? 0xf97316 : 0x38bdf8;
        opacity = kind === 'capture' ? 0.92 : 0.72;
      } else if (this.lastMoveSquares && (this.lastMoveSquares[0] === sq || this.lastMoveSquares[1] === sq)) {
        active = true;
        colorHex = 0xf59e0b;
        opacity = 0.34;
      }

      marker.visible = active;
      mat.color.setHex(colorHex);
      mat.opacity = opacity;
    }

    // Update piece selection ring & eye intensity
    for (const [sq, rig] of this.pieces.entries()) {
      const isSelected = sq === this.selectedSquare;
      const ringMat = rig.selectionRing.material as THREE.MeshBasicMaterial;
      ringMat.opacity = isSelected ? 0.95 : 0;
      if (
        (!this.activeAnim || (this.activeAnim.attacker !== rig && this.activeAnim.defender !== rig)) &&
        (!this.activeUndo || (this.activeUndo.mover !== rig && this.activeUndo.restoredCaptured !== rig))
      ) {
        rig.targetEyeIntensity = isSelected ? 3.4 : 1.45;
      }
    }
  }

  /**
   * Rebuilds all pieces cleanly from FEN (used on game start, reconnect, or full sync).
   */
  public syncBoardFromFen(fen: string) {
    this.activeAnim = null;
    this.activeUndo = null;
    this.eyeBurstLight.intensity = 0;
    this.battleCamActive = false;

    for (const rig of this.pieces.values()) {
      this.scene.remove(rig.root);
      rig.dispose();
    }
    this.pieces.clear();

    const chess = new Chess(fen);
    const board = chess.board();
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        const sqData = board[row][col];
        if (!sqData) continue;
        const sq = `${FILES[col]}${8 - row}`;
        const rig = this.spawnPieceRig(sqData.type as PieceType, sqData.color as PieceColor, sq);
        this.pieces.set(sq, rig);
      }
    }
    this.refreshSquareMarkers();
  }

  /**
   * Rebuilds board from an explicit piece list (used for isolated piece-only lessons).
   */
  public syncBoardFromPieces(items: { square: string; type: PieceType; color: PieceColor }[]) {
    this.activeAnim = null;
    this.activeUndo = null;
    this.eyeBurstLight.intensity = 0;
    this.battleCamActive = false;

    for (const rig of this.pieces.values()) {
      this.scene.remove(rig.root);
      rig.dispose();
    }
    this.pieces.clear();

    for (const item of items) {
      const rig = this.spawnPieceRig(item.type, item.color, item.square);
      this.pieces.set(item.square, rig);
    }
    this.refreshSquareMarkers();
  }

  private spawnPieceRig(type: PieceType, color: PieceColor, square: string): PieceRig {
    this.pieceCounter += 1;
    const rig = buildWizardChessPiece(
      `piece_${this.pieceCounter}`,
      type,
      color,
      square,
      this.pieceMats,
      this.textures,
      this.isSoftwareGl,
    );
    const { x, z } = squareToWorld(square);
    rig.root.position.set(x, 0, z);
    this.scene.add(rig.root);
    return rig;
  }

  /**
   * Plays full living Wizard's Chess locomotion + dramatic Capture Battle choreography!
   */
  public playMoveAnimation(event: CombatAnimationEvent, onComplete?: () => void) {
    if (this.activeUndo) {
      this.finalizeActiveUndo();
    }
    // If another animation was still running, finish it cleanly first
    if (this.activeAnim) {
      this.finalizeActiveAnimation();
    }

    const attacker = this.pieces.get(event.from);
    if (!attacker) {
      onComplete?.();
      return;
    }

    const { x: fromX, z: fromZ } = squareToWorld(event.from);
    const { x: toX, z: toZ } = squareToWorld(event.to);

    let defender: PieceRig | null = null;
    if (event.captured) {
      const capSq = event.capturedSquare || event.to;
      defender = this.pieces.get(capSq) ?? null;
      if (defender && capSq !== event.to) {
        this.pieces.delete(capSq);
      }
    }

    // Update logical map immediately for destination
    this.pieces.delete(event.from);
    this.pieces.set(event.to, attacker);
    attacker.square = event.to;

    // Handle Castling Rook simultaneous glide
    let rookRig: PieceRig | null = null;
    let rookFromX = 0;
    let rookFromZ = 0;
    let rookToX = 0;
    let rookToZ = 0;
    if (event.isCastle) {
      const rank = event.color === 'w' ? '1' : '8';
      const rFrom = event.isCastle === 'kingside' ? `h${rank}` : `a${rank}`;
      const rTo = event.isCastle === 'kingside' ? `f${rank}` : `d${rank}`;
      rookRig = this.pieces.get(rFrom) ?? null;
      if (rookRig) {
        this.pieces.delete(rFrom);
        this.pieces.set(rTo, rookRig);
        rookRig.square = rTo;
        const rf = squareToWorld(rFrom);
        const rt = squareToWorld(rTo);
        rookFromX = rf.x;
        rookFromZ = rf.z;
        rookToX = rt.x;
        rookToZ = rt.z;
      }
    }

    // Compute lateral shove direction perpendicular/away from attacker impact!
    const dx = toX - fromX;
    const dz = toZ - fromZ;
    const dist = Math.hypot(dx, dz) || 1;
    const nx = dx / dist;
    const nz = dz / dist;
    // Lateral push vector ("chetga sursin") — pushes sideways + slightly back
    const sideSign = Math.random() < 0.5 ? 1 : -1;
    const shoveX = toX + (-nz * sideSign * 0.92 + nx * 0.35);
    const shoveZ = toZ + (nx * sideSign * 0.92 + nz * 0.35);

    if (defender) {
      if (this.autoBattleCamEnabled) {
        const midX = (fromX + toX) * 0.5;
        const midZ = (fromZ + toZ) * 0.5;
        const camSide = this.camera.position.x >= 0 ? 1 : -1;
        const camZSide = this.camera.position.z >= 0 ? 1 : -1;
        this.battleCamTargetLook.set(toX, 0.75, toZ);
        this.battleCamTargetPos.set(
          THREE.MathUtils.clamp(midX + camSide * 4.2, -9, 9),
          4.6,
          THREE.MathUtils.clamp(midZ + camZSide * 5.2, -10, 10),
        );
        this.battleCamActive = !this.isTitleMode;
      }

      attacker.targetEyeIntensity = 8.5;
      defender.targetEyeIntensity = 3.5;
      if (!this.paused) {
        soundEngine.playEyeIgniteSound();
      }
    } else {
      attacker.targetEyeIntensity = 3.2;
      if (event.piece === 'n') {
        soundEngine.playKnightLeapSound();
      } else {
        soundEngine.playMoveSound(event.piece);
      }
    }

    this.activeAnim = {
      event,
      attacker,
      defender,
      rookRig,
      rookFromX,
      rookFromZ,
      rookToX,
      rookToZ,
      fromX,
      fromZ,
      toX,
      toZ,
      shoveX,
      shoveZ,
      shoveYaw: sideSign * 0.65,
      elapsed: 0,
      phase: defender ? 'ignite' : 'move',
      impactTriggered: false,
      shatterTriggered: false,
      soundMovePlayed: false,
      onComplete,
    };

    if (this.paused) {
      this.finalizeActiveAnimation();
    }
  }

  private finalizeActiveAnimation() {
    const anim = this.activeAnim;
    if (!anim) return;

    const { attacker, defender, toX, toZ, event, rookRig, rookToX, rookToZ, onComplete } = anim;

    // Reset attacker transforms cleanly to target square
    attacker.root.position.set(toX, 0, toZ);
    attacker.bodyPivot.position.set(0, 0, 0);
    attacker.bodyPivot.rotation.set(0, 0, 0);
    attacker.headPivot.rotation.set(0, 0, 0);
    attacker.rightArmPivot.rotation.set(0, 0, 0);
    attacker.leftArmPivot.rotation.set(0, 0, 0);
    attacker.targetEyeIntensity = 1.45;

    if (rookRig && rookToX !== undefined && rookToZ !== undefined) {
      rookRig.root.position.set(rookToX, 0, rookToZ);
    }

    if (defender) {
      if (!anim.shatterTriggered && this.effectsEnabled && !this.paused) {
        this.shatterSystem.explodeSkyward(anim.shoveX, anim.shoveZ, defender.color, attacker.color);
        soundEngine.playShatterSkywardSound();
      } else if (!anim.shatterTriggered) {
        soundEngine.playCaptureImpactSound();
      }
      this.scene.remove(defender.root);
      defender.dispose();
    }

    // Handle Pawn Promotion mesh upgrade!
    if (event.promotion) {
      this.scene.remove(attacker.root);
      attacker.dispose();
      const promotedRig = this.spawnPieceRig(event.promotion, event.color, event.to);
      this.pieces.set(event.to, promotedRig);
      if (this.effectsEnabled) {
        this.shatterSystem.spawnShockwave(toX, toZ, 0xfbbf24);
      }
    }

    const wasBattleCam = this.battleCamActive;
    this.eyeBurstLight.intensity = 0;
    this.battleCamActive = false;
    if (wasBattleCam && !this.isTitleMode) {
      this.cameraTransitionActive = true;
    }
    this.activeAnim = null;

    if (event.isCheckmate) {
      soundEngine.playVictorySound();
    } else if (event.isCheck) {
      soundEngine.playCheckSound();
    }

    this.refreshSquareMarkers();
    onComplete?.();
  }

  private updateActiveAnimation(dt: number) {
    const anim = this.activeAnim;
    if (!anim) return;

    anim.elapsed += dt;
    const { attacker, defender, fromX, fromZ, toX, toZ, shoveX, shoveZ, event } = anim;
    const targetYaw = Math.atan2(toX - fromX, toZ - fromZ);

    if (anim.phase === 'move') {
      const duration = event.piece === 'n' ? 0.56 : 0.48;
      const t = Math.min(1, anim.elapsed / duration);
      const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

      attacker.root.position.x = THREE.MathUtils.lerp(fromX, toX, ease);
      attacker.root.position.z = THREE.MathUtils.lerp(fromZ, toZ, ease);
      attacker.root.rotation.y = lerpAngle(attacker.root.rotation.y, targetYaw, Math.min(1, dt * 14));

      if (event.piece === 'n') {
        attacker.root.position.y = Math.sin(t * Math.PI) * 1.45;
        attacker.bodyPivot.rotation.x = Math.sin(t * Math.PI * 2) * 0.18;
        attacker.headPivot.rotation.x = -Math.sin(t * Math.PI) * 0.25;
      } else if (event.piece === 'b' || event.piece === 'q') {
        attacker.root.position.y = Math.sin(t * Math.PI) * 0.16;
        attacker.rightArmPivot.rotation.x = -0.3 * Math.sin(t * Math.PI);
      } else {
        // Marching stone stride
        attacker.bodyPivot.position.y = Math.abs(Math.sin(t * Math.PI * 3)) * 0.08;
        attacker.bodyPivot.rotation.z = Math.sin(t * Math.PI * 3) * 0.06;
        attacker.rightArmPivot.rotation.x = Math.sin(t * Math.PI * 2) * 0.35;
      }

      if (anim.rookRig && anim.rookFromX !== undefined && anim.rookFromZ !== undefined && anim.rookToX !== undefined && anim.rookToZ !== undefined) {
        anim.rookRig.root.position.x = THREE.MathUtils.lerp(anim.rookFromX, anim.rookToX, ease);
        anim.rookRig.root.position.z = THREE.MathUtils.lerp(anim.rookFromZ, anim.rookToZ, ease);
        anim.rookRig.root.position.y = Math.sin(t * Math.PI) * 0.35;
      }

      if (t >= 1) {
        if (this.effectsEnabled) {
          this.shatterSystem.spawnStepDust(toX, toZ, attacker.color === 'w' ? 0xe5dccb : 0x6b7280);
        }
        this.finalizeActiveAnimation();
      }
      return;
    }

    // ---------- COMBAT CAPTURE CHOREOGRAPHY ----------
    // Phase 1: IGNITE EYES & REAR UP (0.0s -> 0.42s)
    if (anim.phase === 'ignite') {
      const p = Math.min(1, anim.elapsed / 0.42);
      attacker.root.rotation.y = lerpAngle(attacker.root.rotation.y, targetYaw, Math.min(1, dt * 16));

      // Glowing eye point light flares right in front of attacker's face!
      if (this.effectsEnabled) {
        this.eyeBurstLight.color.setHex(attacker.color === 'w' ? 0x38bdf8 : 0xff451a);
        this.eyeBurstLight.position.set(
          attacker.root.position.x + Math.sin(targetYaw) * 0.35,
          1.15,
          attacker.root.position.z + Math.cos(targetYaw) * 0.35,
        );
        this.eyeBurstLight.intensity = p * 7.5;
      }

      // Attacker rears up / winds back weapon!
      if (event.piece === 'n') {
        attacker.bodyPivot.rotation.x = -0.34 * p; // Horse rears back!
        attacker.headPivot.rotation.x = -0.25 * p;
        attacker.rightArmPivot.rotation.x = -0.65 * p;
        attacker.leftArmPivot.rotation.x = -0.65 * p;
      } else {
        attacker.bodyPivot.rotation.x = -0.18 * p;
        attacker.rightArmPivot.rotation.x = -1.1 * p; // Raises sword/staff overhead!
      }

      if (p >= 1) {
        anim.phase = 'charge';
        anim.elapsed = 0;
        if (event.piece === 'n') {
          soundEngine.playKnightLeapSound();
        } else {
          soundEngine.playMoveSound(event.piece);
        }
      }
      return;
    }

    // Phase 2: DRAMATIC LEAP / CHARGE TOWARD TARGET (0.0s -> 0.46s)
    if (anim.phase === 'charge') {
      const p = Math.min(1, anim.elapsed / 0.46);
      const ease = p * p * (3 - 2 * p);

      attacker.root.position.x = THREE.MathUtils.lerp(fromX, toX, ease);
      attacker.root.position.z = THREE.MathUtils.lerp(fromZ, toZ, ease);
      attacker.root.rotation.y = lerpAngle(attacker.root.rotation.y, targetYaw, Math.min(1, dt * 18));

      if (this.effectsEnabled) {
        this.eyeBurstLight.position.set(
          attacker.root.position.x + Math.sin(targetYaw) * 0.35,
          attacker.root.position.y + 1.15,
          attacker.root.position.z + Math.cos(targetYaw) * 0.35,
        );
        this.eyeBurstLight.intensity = 7.5;
      }

      if (event.piece === 'n') {
        // High iconic warhorse leap!
        attacker.root.position.y = Math.sin(p * Math.PI) * 2.1;
        attacker.bodyPivot.rotation.x = THREE.MathUtils.lerp(-0.34, 0.28, p);
        attacker.headPivot.rotation.x = THREE.MathUtils.lerp(-0.25, 0.32, p);
      } else {
        attacker.root.position.y = Math.sin(p * Math.PI) * 0.72;
        attacker.bodyPivot.rotation.x = THREE.MathUtils.lerp(-0.18, 0.26, p);
        // Weapon slash downward at final 35% of charge!
        attacker.rightArmPivot.rotation.x = p < 0.65 ? -1.1 : THREE.MathUtils.lerp(-1.1, 0.85, (p - 0.65) / 0.35);
      }

      if (p >= 1) {
        anim.phase = 'shove';
        anim.elapsed = 0;
        if (!anim.impactTriggered) {
          anim.impactTriggered = true;
          if (this.effectsEnabled) {
            this.hitstopTimer = 0.055; // 55ms crisp physical impact hitstop!
            this.shakeIntensity = 0.36;
            this.shatterSystem.spawnShockwave(toX, toZ, attacker.color === 'w' ? 0x38bdf8 : 0xff451a);
          }
          soundEngine.playCaptureImpactSound();
        }
      }
      return;
    }

    // Phase 3: SHOVE DEFENDER SIDEWAYS ("chetga sursin") -> SHATTER INTO MILLION PIECES SKYWARD!
    if (anim.phase === 'shove') {
      const duration = 0.72;
      const p = Math.min(1, anim.elapsed / duration);

      // Attacker settles firmly on target square
      attacker.root.position.set(toX, 0, toZ);
      attacker.bodyPivot.rotation.x = THREE.MathUtils.lerp(0.28, 0, Math.min(1, p * 2.5));
      attacker.headPivot.rotation.x = THREE.MathUtils.lerp(0.32, 0, Math.min(1, p * 2.5));
      attacker.rightArmPivot.rotation.x = THREE.MathUtils.lerp(0.85, 0, Math.min(1, p * 2));
      attacker.leftArmPivot.rotation.x = THREE.MathUtils.lerp(-0.65, 0, Math.min(1, p * 2));

      // Defender gets knocked sideways (`chetga sursin`) during first 55% (0..0.40s)
      if (defender && p < 0.58) {
        const slideT = p / 0.58;
        const slideEase = 1 - Math.pow(1 - slideT, 2.4);
        defender.root.position.x = THREE.MathUtils.lerp(toX, shoveX, slideEase);
        defender.root.position.z = THREE.MathUtils.lerp(toZ, shoveZ, slideEase);
        defender.root.position.y = Math.sin(slideT * Math.PI) * 0.22;
        defender.bodyPivot.rotation.z = anim.shoveYaw * slideEase;
        defender.bodyPivot.rotation.x = -0.32 * slideEase;
        // Fracture glow pulses intensely right before shattering!
        defender.eyeMat.emissiveIntensity = 4 + slideT * 10;
      }

      // At p >= 0.58: EXPLODE INTO MILLION SHARDS FLYING SKYWARD!
      if (defender && p >= 0.58 && !anim.shatterTriggered) {
        anim.shatterTriggered = true;
        defender.root.visible = false;
        if (this.effectsEnabled) {
          this.shatterSystem.explodeSkyward(shoveX, shoveZ, defender.color, attacker.color);
          soundEngine.playShatterSkywardSound();
          this.shakeIntensity = 0.28;
        } else {
          soundEngine.playCaptureImpactSound();
        }
      }

      this.eyeBurstLight.intensity = this.effectsEnabled ? Math.max(0, 7.5 * (1 - p)) : 0;

      if (p >= 1) {
        this.finalizeActiveAnimation();
      }
    }
  }

  /**
   * Animates a move cleanly in reverse ("qanday yurgan bo'lsa shunday ortga qaytsin")
   * including parabolic Knight return, reverse castling, pawn demotion, and restoring captured pieces.
   */
  public playUndoAnimation(event: UndoAnimationEvent, onComplete?: () => void) {
    if (this.activeAnim) {
      this.finalizeActiveAnimation();
    }
    if (this.activeUndo) {
      this.finalizeActiveUndo();
    }

    let mover = this.pieces.get(event.to);
    if (!mover) {
      onComplete?.();
      return;
    }

    const { x: startX, z: startZ } = squareToWorld(event.to);
    const { x: endX, z: endZ } = squareToWorld(event.from);

    // If the move had promoted a pawn, demote back to pawn as reverse animation begins
    if (event.promotion) {
      this.scene.remove(mover.root);
      mover.dispose();
      mover = this.spawnPieceRig('p', event.color, event.to);
      if (this.effectsEnabled) {
        this.shatterSystem.spawnShockwave(startX, startZ, 0xfbbf24);
      }
    }

    this.pieces.delete(event.to);
    this.pieces.set(event.from, mover);
    mover.square = event.from;
    mover.targetEyeIntensity = 2.6;

    // Reverse castling Rook
    let rookRig: PieceRig | null = null;
    let rookFromX = 0;
    let rookFromZ = 0;
    let rookToX = 0;
    let rookToZ = 0;
    if (event.isCastle) {
      const rank = event.color === 'w' ? '1' : '8';
      const rCurrent = event.isCastle === 'kingside' ? `f${rank}` : `d${rank}`;
      const rOrigin = event.isCastle === 'kingside' ? `h${rank}` : `a${rank}`;
      rookRig = this.pieces.get(rCurrent) ?? null;
      if (rookRig) {
        this.pieces.delete(rCurrent);
        this.pieces.set(rOrigin, rookRig);
        rookRig.square = rOrigin;
        const rf = squareToWorld(rCurrent);
        const rt = squareToWorld(rOrigin);
        rookFromX = rf.x;
        rookFromZ = rf.z;
        rookToX = rt.x;
        rookToZ = rt.z;
      }
    }

    // Restore captured piece from sideways impact offset back onto its square
    let restoredCaptured: PieceRig | null = null;
    let capFromX = 0;
    let capFromZ = 0;
    let capToX = 0;
    let capToZ = 0;
    if (event.captured) {
      const capSq = event.capturedSquare || event.to;
      const capColor: PieceColor = event.capturedColor || (event.color === 'w' ? 'b' : 'w');
      restoredCaptured = this.spawnPieceRig(event.captured, capColor, capSq);
      this.pieces.set(capSq, restoredCaptured);
      const capTarget = squareToWorld(capSq);
      capToX = capTarget.x;
      capToZ = capTarget.z;

      const dx = startX - endX;
      const dz = startZ - endZ;
      const dist = Math.hypot(dx, dz) || 1;
      const nx = dx / dist;
      const nz = dz / dist;
      capFromX = capToX + (-nz * 0.92 + nx * 0.35);
      capFromZ = capToZ + (nx * 0.92 + nz * 0.35);
      restoredCaptured.root.position.set(capFromX, 1.35, capFromZ);
      restoredCaptured.targetEyeIntensity = 2.8;
      if (this.effectsEnabled) {
        this.shatterSystem.spawnShockwave(capToX, capToZ, 0x38bdf8);
      }
    }

    soundEngine.playUndoSound();

    this.activeUndo = {
      event,
      mover,
      restoredCaptured,
      capFromX,
      capFromZ,
      capToX,
      capToZ,
      rookRig,
      rookFromX,
      rookFromZ,
      rookToX,
      rookToZ,
      fromX: startX,
      fromZ: startZ,
      toX: endX,
      toZ: endZ,
      elapsed: 0,
      onComplete,
    };

    if (this.paused) {
      this.finalizeActiveUndo();
    }
  }

  private finalizeActiveUndo() {
    const undo = this.activeUndo;
    if (!undo) return;

    const { mover, restoredCaptured, capToX, capToZ, rookRig, rookToX, rookToZ, toX, toZ, onComplete } = undo;

    mover.root.position.set(toX, 0, toZ);
    mover.bodyPivot.position.set(0, 0, 0);
    mover.bodyPivot.rotation.set(0, 0, 0);
    mover.headPivot.rotation.set(0, 0, 0);
    mover.rightArmPivot.rotation.set(0, 0, 0);
    mover.leftArmPivot.rotation.set(0, 0, 0);
    mover.targetEyeIntensity = 1.45;

    if (rookRig && rookToX !== undefined && rookToZ !== undefined) {
      rookRig.root.position.set(rookToX, 0, rookToZ);
    }

    if (restoredCaptured) {
      restoredCaptured.root.position.set(capToX, 0, capToZ);
      restoredCaptured.bodyPivot.rotation.set(0, 0, 0);
      restoredCaptured.targetEyeIntensity = 1.45;
    }

    this.activeUndo = null;
    this.refreshSquareMarkers();
    onComplete?.();
  }

  private updateActiveUndo(dt: number) {
    const undo = this.activeUndo;
    if (!undo) return;

    const duration = undo.event.piece === 'n' ? 0.62 : 0.52;
    undo.elapsed += dt;
    const t = Math.min(1, undo.elapsed / duration);
    const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

    const { mover, fromX, fromZ, toX, toZ, event } = undo;
    // Face opposite of retreat direction (looking forward along original line of march) or retreat arc cleanly
    const reverseYaw = Math.atan2(fromX - toX, fromZ - toZ);
    mover.root.position.x = THREE.MathUtils.lerp(fromX, toX, ease);
    mover.root.position.z = THREE.MathUtils.lerp(fromZ, toZ, ease);
    mover.root.rotation.y = lerpAngle(mover.root.rotation.y, reverseYaw, Math.min(1, dt * 10));

    if (event.piece === 'n') {
      mover.root.position.y = Math.sin(t * Math.PI) * 1.45;
      mover.bodyPivot.rotation.x = -Math.sin(t * Math.PI * 2) * 0.16;
      mover.headPivot.rotation.x = Math.sin(t * Math.PI) * 0.22;
    } else if (event.piece === 'b' || event.piece === 'q') {
      mover.root.position.y = Math.sin(t * Math.PI) * 0.16;
    } else {
      mover.bodyPivot.position.y = Math.abs(Math.sin(t * Math.PI * 3)) * 0.07;
      mover.bodyPivot.rotation.z = -Math.sin(t * Math.PI * 3) * 0.05;
    }

    if (
      undo.rookRig &&
      undo.rookFromX !== undefined &&
      undo.rookFromZ !== undefined &&
      undo.rookToX !== undefined &&
      undo.rookToZ !== undefined
    ) {
      undo.rookRig.root.position.x = THREE.MathUtils.lerp(undo.rookFromX, undo.rookToX, ease);
      undo.rookRig.root.position.z = THREE.MathUtils.lerp(undo.rookFromZ, undo.rookToZ, ease);
      undo.rookRig.root.position.y = Math.sin(t * Math.PI) * 0.35;
    }

    if (undo.restoredCaptured) {
      const capEase = Math.max(0, Math.min(1, (t - 0.18) / 0.82));
      const smoothCap = 1 - Math.pow(1 - capEase, 2.2);
      undo.restoredCaptured.root.position.x = THREE.MathUtils.lerp(undo.capFromX, undo.capToX, smoothCap);
      undo.restoredCaptured.root.position.z = THREE.MathUtils.lerp(undo.capFromZ, undo.capToZ, smoothCap);
      undo.restoredCaptured.root.position.y = THREE.MathUtils.lerp(1.35, 0, smoothCap);
      undo.restoredCaptured.bodyPivot.rotation.z = (1 - smoothCap) * 0.45;
    }

    if (t >= 1) {
      if (this.effectsEnabled) {
        this.shatterSystem.spawnStepDust(toX, toZ, mover.color === 'w' ? 0xd9d0c0 : 0x5c6473);
      }
      this.finalizeActiveUndo();
    }
  }

  private startLoop() {
    if (this.frameId) return;
    const tick = () => {
      if (this.disposed || this.paused) {
        this.frameId = 0;
        return;
      }

      const rawDt = this.clock.getDelta();
      const dt = Math.min(rawDt, 0.05);
      const elapsed = this.clock.elapsedTime;

      if (!this.contextLost) {
        // Hitstop pause on heavy capture strike
        let simDt = dt;
        if (this.effectsEnabled && this.hitstopTimer > 0) {
          this.hitstopTimer -= dt;
          simDt = dt * 0.08;
        }

        // 1. Update Torch Flames & Ambient Motes
        if (this.effectsEnabled) {
          for (const t of this.torchLights) {
            const flicker =
              Math.sin(elapsed * 7.5 + t.phase) * 0.32 +
              Math.sin(elapsed * 13.2 + t.phase * 2.1) * 0.18;
            t.light.intensity = t.baseIntensity + flicker;
            const s = 0.92 + flicker * 0.28;
            t.flame.scale.set(s, 0.95 + flicker * 0.35, s);
          }
          this.ambientMotes.rotation.y += dt * 0.03;
        }

        // 2. Idle Piece Living Animations & Eye Glow Damping
        for (const [sq, rig] of this.pieces.entries()) {
          const isAnimating =
            (this.activeAnim && (this.activeAnim.attacker === rig || this.activeAnim.defender === rig)) ||
            (this.activeUndo && (this.activeUndo.mover === rig || this.activeUndo.restoredCaptured === rig));

          // Smooth eye glow transition
          rig.eyeIntensity = THREE.MathUtils.damp(rig.eyeIntensity, rig.targetEyeIntensity, 8, dt);
          rig.eyeMat.emissiveIntensity = rig.eyeIntensity;
          const flareScale = 0.16 + (rig.eyeIntensity - 1) * 0.045;
          for (const f of rig.eyeFlares) {
            f.visible = this.effectsEnabled;
            if (this.effectsEnabled) {
              (f.material as THREE.SpriteMaterial).opacity = THREE.MathUtils.clamp(
                0.22 + (rig.eyeIntensity - 1) * 0.12,
                0.2,
                0.98,
              );
              f.scale.set(flareScale, flareScale, 1);
            }
          }

          if (isAnimating) continue;

          // Subtle sentinel breathing + selected hover elevation
          const isSelected = sq === this.selectedSquare;
          const targetY = isSelected ? 0.24 + Math.sin(elapsed * 4.5) * 0.04 : 0;
          rig.root.position.y = THREE.MathUtils.damp(rig.root.position.y, targetY, 10, dt);
          rig.root.rotation.y = lerpAngle(rig.root.rotation.y, rig.baseYaw, Math.min(1, dt * 8));

          const breath = this.effectsEnabled ? Math.sin(elapsed * 1.9 + rig.root.position.x * 0.7) * 0.014 : 0;
          rig.headPivot.rotation.y = this.effectsEnabled ? Math.sin(elapsed * 0.8 + rig.root.position.z) * 0.04 : 0;
          rig.bodyPivot.position.y = breath;
          if (isSelected) {
            rig.selectionRing.rotation.z += dt * 1.1;
          }
        }

        // 3. Active Move / Undo Animation Update
        if (this.activeAnim) {
          this.updateActiveAnimation(simDt);
        } else if (this.activeUndo) {
          this.updateActiveUndo(simDt);
        }

        // 4. Shatter Shards & Shockwaves
        this.shatterSystem.update(simDt);

        // 5. Camera Choreography (Title Orbit / Battle Cam / Preset Damping + Shake)
        if (this.isTitleMode) {
          const radius = 12.6;
          const angle = elapsed * 0.16;
          this.camera.position.set(Math.sin(angle) * radius, 7.2 + Math.sin(elapsed * 0.35) * 0.6, Math.cos(angle) * radius);
          this.controls.target.set(0, 0.55, 0);
          this.controls.update();
        } else {
          if (this.battleCamActive) {
            this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, this.battleCamTargetPos.x, 4.5, dt);
            this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, this.battleCamTargetPos.y, 4.5, dt);
            this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, this.battleCamTargetPos.z, 4.5, dt);
            this.controls.target.x = THREE.MathUtils.damp(this.controls.target.x, this.battleCamTargetLook.x, 5.5, dt);
            this.controls.target.y = THREE.MathUtils.damp(this.controls.target.y, this.battleCamTargetLook.y, 5.5, dt);
            this.controls.target.z = THREE.MathUtils.damp(this.controls.target.z, this.battleCamTargetLook.z, 5.5, dt);
          } else if (this.cameraTransitionActive) {
            const preset = getCameraPresetCoords(this.currentPreset);
            _camGoalPos.set(...preset.pos);
            _camGoalTarget.set(...preset.target);
            this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _camGoalPos.x, 5.5, dt);
            this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _camGoalPos.y, 5.5, dt);
            this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _camGoalPos.z, 5.5, dt);
            this.controls.target.x = THREE.MathUtils.damp(this.controls.target.x, _camGoalTarget.x, 6.0, dt);
            this.controls.target.y = THREE.MathUtils.damp(this.controls.target.y, _camGoalTarget.y, 6.0, dt);
            this.controls.target.z = THREE.MathUtils.damp(this.controls.target.z, _camGoalTarget.z, 6.0, dt);

            if (this.camera.position.distanceTo(_camGoalPos) < 0.06) {
              this.cameraTransitionActive = false;
            }
          }
          this.controls.update();
        }

        // Apply decaying camera shake offset during heavy impacts
        let shakeOffX = 0;
        let shakeOffY = 0;
        if (this.shakeIntensity > 0.002) {
          shakeOffX = (Math.random() - 0.5) * this.shakeIntensity;
          shakeOffY = (Math.random() - 0.5) * this.shakeIntensity;
          this.camera.position.x += shakeOffX;
          this.camera.position.y += shakeOffY;
          this.shakeIntensity *= Math.exp(-8.5 * dt);
        }

        this.renderer.render(this.scene, this.camera);

        if (shakeOffX !== 0 || shakeOffY !== 0) {
          this.camera.position.x -= shakeOffX;
          this.camera.position.y -= shakeOffY;
        }
      }

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) {
      this.afterDraw(tick);
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  private afterDraw(cb: () => void) {
    if (this.disposed) return;
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } else {
      this.frameId = window.setTimeout(cb, 80);
    }
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    window.removeEventListener('resize', this.onResize);
    if (this.renderer) {
      const dom = this.renderer.domElement;
      dom.removeEventListener('pointerdown', this.onPointerDown);
      dom.removeEventListener('pointerup', this.onPointerUp);
      dom.removeEventListener('pointermove', this.onPointerMove);
      dom.removeEventListener('webglcontextlost', this.onContextLost);
      dom.removeEventListener('webglcontextrestored', this.onContextRestored);
    }

    this.controls?.dispose();
    for (const rig of this.pieces.values()) {
      rig.dispose();
    }
    this.pieces.clear();
    this.shatterSystem?.dispose();
    this.pieceMats?.dispose();
    this.textures?.dispose();

    this.scene?.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh || (obj as THREE.Points).isPoints) {
        const m = obj as THREE.Mesh;
        m.geometry?.dispose();
        if (Array.isArray(m.material)) {
          m.material.forEach((mat) => mat.dispose());
        } else {
          m.material?.dispose();
        }
      }
    });

    if (this.renderer) {
      this.renderer.dispose();
      if (this.renderer.domElement.parentNode === this.container) {
        this.container.removeChild(this.renderer.domElement);
      }
    }
  }
}
