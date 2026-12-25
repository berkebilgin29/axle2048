import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { DRAW_CALL_BUDGET } from '../contracts/index.ts';
import type {
  Block,
  BoardThemeId,
  Direction,
  GameEvent,
  Orientation,
  TileFinishId,
} from '../contracts/index.ts';
import type { GameMode } from '../contracts/types.ts';
import { Board, anchor, disposeTree } from './Board.ts';
import type { Pose } from './Board.ts';
import {
  THEME_LIGHTS,
  createBackdropTexture,
  createStarburstTexture,
  getBlockPalette,
} from './textures.ts';

export const MAX_SPARK_PARTICLES = 96;
export const MAX_DUST_PARTICLES = 32;
export const MAX_SHOCKWAVES = 3;
const MAX_STARBURSTS = 3;
const MAX_STREAKS = 12;
const MAX_CONFETTI = 64;
const MERGE_IMPACT_S = 0.11;
const MERGE_HIT_STOP_S = 0.032;
const MERGE_POP_S = 0.21;
const COLLISION_SQUASH_S = 0.14;
const BLOCKED_SQUASH_S = 0.10;
const SHAKE_DURATION_S = 0.17;
const SHAKE_PEAK_WU = 0.024;
const SHOCKWAVE_DURATION_S = 0.28;
const STARBURST_DURATION_S = 0.28;
const STREAK_DURATION_S = 0.165;
const ENTER_DROP_S = 0.24;
const BLOCK_HEIGHT = 0.44;
const MAX_PULL_MOVABLE_WU = 0.085;
const MAX_PULL_RESIST_WU = 0.015;

export type WorldCalloutFn = (
  screenX: number,
  screenY: number,
  text: string,
  accent: string,
  big: boolean,
) => void;

function dampLerp(current: number, target: number, lambda: number, dt: number): number {
  return target + (current - target) * Math.exp(-lambda * dt);
}

export const HINT_ARROW_ANCHORS: Readonly<Record<Direction, { x: number; y: number; z: number }>> = {
  up: { x: 0, y: 0.72, z: -2.02 },
  down: { x: 0, y: 0.72, z: 1.92 },
  left: { x: -1.92, y: 0.72, z: 0 },
  right: { x: 1.92, y: 0.72, z: 0 },
};

export const BOARD_FRAME_BOUNDS = {
  minX: -2.88,
  maxX: 2.88,
  minY: -0.38,
  maxY: 0.52,
  minZ: -3.02,
  maxZ: 2.88,
} as const;

export interface SafeViewportRect {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

export interface CameraFitResult {
  distance: number;
  offsetX: number;
  offsetY: number;
  lookTarget: THREE.Vector3;
  cameraPosition: THREE.Vector3;
}

const PROBE_CAM = new THREE.PerspectiveCamera(27, 1, 0.1, 80);
const PROBE_PROJ = new THREE.Vector3();
const CAM_DIR = new THREE.Vector3(0, 0.945, 0.327).normalize();
const PROBE_CORNERS: readonly THREE.Vector3[] = (() => {
  const arr: THREE.Vector3[] = [];
  for (const x of [BOARD_FRAME_BOUNDS.minX, BOARD_FRAME_BOUNDS.maxX]) {
    for (const y of [BOARD_FRAME_BOUNDS.minY, BOARD_FRAME_BOUNDS.maxY]) {
      for (const z of [BOARD_FRAME_BOUNDS.minZ, BOARD_FRAME_BOUNDS.maxZ]) {
        arr.push(new THREE.Vector3(x, y, z));
      }
    }
  }
  return arr;
})();

export function computeBoardCameraPose(
  viewportWidth: number,
  viewportHeight: number,
  safe: SafeViewportRect,
  fovDeg = 27,
): CameraFitResult {
  const w = Math.max(1, viewportWidth);
  const h = Math.max(1, viewportHeight);
  const left = Math.max(0, Math.min(w - 20, safe.left));
  const right = Math.max(0, Math.min(w - 20 - left, safe.right));
  const top = Math.max(0, Math.min(h - 20, safe.top));
  const bottom = Math.max(0, Math.min(h - 20 - top, safe.bottom));

  const usableW = Math.max(60, w - left - right);
  const usableH = Math.max(60, h - top - bottom);
  const safeCenterX = left + usableW * 0.5;
  const safeCenterY = top + usableH * 0.5;

  const offsetX = -(safeCenterX - w * 0.5);
  const offsetY = -(safeCenterY - h * 0.5);

  const ndcLeft = (left / w) * 2 - 1;
  const ndcRight = ((w - right) / w) * 2 - 1;
  const ndcTop = 1 - (top / h) * 2;
  const ndcBottom = 1 - ((h - bottom) / h) * 2;

  const centerZ = (BOARD_FRAME_BOUNDS.minZ + BOARD_FRAME_BOUNDS.maxZ) * 0.5;
  const lookTarget = new THREE.Vector3(0, 0.04, centerZ);

  PROBE_CAM.fov = fovDeg;
  PROBE_CAM.aspect = w / h;
  PROBE_CAM.setViewOffset(w, h, offsetX, offsetY, w, h);

  const fits = (dist: number): boolean => {
    PROBE_CAM.position.copy(lookTarget).addScaledVector(CAM_DIR, dist);
    PROBE_CAM.lookAt(lookTarget);
    PROBE_CAM.updateMatrixWorld(true);
    PROBE_CAM.updateProjectionMatrix();
    for (let i = 0; i < PROBE_CORNERS.length; i++) {
      PROBE_PROJ.copy(PROBE_CORNERS[i]).project(PROBE_CAM);
      if (
        PROBE_PROJ.z < -1 ||
        PROBE_PROJ.z > 1 ||
        PROBE_PROJ.x < ndcLeft ||
        PROBE_PROJ.x > ndcRight ||
        PROBE_PROJ.y < ndcBottom ||
        PROBE_PROJ.y > ndcTop
      ) {
        return false;
      }
    }
    return true;
  };

  let lo = 6.0;
  let hi = 36.0;
  for (let i = 0; i < 22; i++) {
    const mid = (lo + hi) * 0.5;
    if (fits(mid)) hi = mid;
    else lo = mid;
  }

  const distance = hi;
  const cameraPosition = lookTarget.clone().addScaledVector(CAM_DIR, distance);
  return { distance, offsetX, offsetY, lookTarget, cameraPosition };
}

interface PendingMerge {
  newValue: number;
  isTarget: boolean;
  orientation: Orientation;
  impactTime: number;
  impacted: boolean;
  sparkX: number;
  sparkZ: number;
}

interface ShockwaveRing {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  timer: number;
  x: number;
  z: number;
}

interface StarburstFlare {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  timer: number;
  x: number;
  z: number;
  rotSpeed: number;
}

interface MotionStreak {
  active: boolean;
  x: number;
  z: number;
  lenX: number;
  lenZ: number;
  age: number;
  life: number;
  color: THREE.Color;
}

interface ConfettiPiece {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  rz: number;
  vrx: number;
  vry: number;
  vrz: number;
  age: number;
  life: number;
  color: THREE.Color;
}

interface BlockMotion {
  block: Block;
  start: THREE.Vector3;
  target: THREE.Vector3;
  pos: THREE.Vector3;
  animTime: number;
  animDuration: number;
  slideSign: number;
  enterDelay: number;
  enterTimer: number;
  spawnDelay: number;
  spawnTimer: number;
  popTimer: number;
  squashTimer: number;
  squashDuration: number;
  squashStrength: number;
  squashAxis: Orientation;
  flashTimer: number;
  pendingMerge?: PendingMerge;
  removing: boolean;
  exiting: boolean;
}

interface SparkParticle {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  life: number;
  scale: number;
  rotX: number;
  rotY: number;
  color: THREE.Color;
}

interface DustParticle {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  life: number;
  baseScale: number;
}

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const CONFETTI_HEX = ['#2EC95A', '#FFD038', '#FF8A1F', '#2E8BFF', '#F03E3A', '#9C52FF', '#FFF8E8'] as const;

export class AxleScene {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly timer: THREE.Timer;
  private readonly board: Board;
  private readonly envRT: THREE.WebGLRenderTarget;
  private readonly hemiLight: THREE.HemisphereLight;
  private readonly keyLight: THREE.DirectionalLight;
  private readonly fillLight: THREE.DirectionalLight;
  private readonly hintArrowGroup: THREE.Group;
  private readonly hintArrowMat: THREE.MeshBasicMaterial;
  private readonly shockwaves: ShockwaveRing[] = [];
  private readonly starbursts: StarburstFlare[] = [];
  private readonly sparkInstanced: THREE.InstancedMesh;
  private readonly dustInstanced: THREE.InstancedMesh;
  private readonly streakInstanced: THREE.InstancedMesh;
  private readonly confettiInstanced: THREE.InstancedMesh;
  private readonly sparks: SparkParticle[] = [];
  private readonly dusts: DustParticle[] = [];
  private readonly streaks: MotionStreak[] = [];
  private readonly confetti: ConfettiPiece[] = [];
  private readonly posesBuffer: Pose[] = [];
  private readonly posePool: THREE.Vector3[] = [];
  private readonly dummy = new THREE.Object3D();
  private readonly tempVec = new THREE.Vector3();
  private readonly camTargetVec = new THREE.Vector3();
  private readonly projVec = new THREE.Vector3();
  private readonly goldA = new THREE.Color('#FFD038');
  private readonly goldB = new THREE.Color('#FFF6C2');
  private readonly scratchColor = new THREE.Color();

  private readonly motions = new Map<number, BlockMotion>();
  private readonly removing: BlockMotion[] = [];

  private themeId: BoardThemeId = 'nordic_oak';
  private finishId: TileFinishId = 'matte_ceramic';
  private backdrop: THREE.CanvasTexture;
  private mode: GameMode = 'puzzle';
  private reducedMotion = false;
  private menuMode = true;
  private renderSuspended = false;
  private documentHidden = false;
  private disposed = false;

  private elapsed = 0;
  private menuElapsed = 0;
  private moveElapsed = 0;
  private hitStopTimer = 0;
  private shakeTimer = 0;
  private kickX = 0;
  private kickZ = 0;
  private activeCombo = 1;
  private mergeImpactFired = false;
  private mergeImpactCallback: (() => void) | null = null;
  private calloutListener: WorldCalloutFn | null = null;

  private hintDirection: Direction | null = null;
  private hintHighlightIds: ReadonlySet<number> | null = null;
  private blockedAxis: Orientation | null = null;
  private blockedSign = 0;
  private blockedTimer = 0;

  private pullDir: Direction | null = null;
  private pullProgress = 0;
  private pullTarget = 0;
  private pullMovableIds: ReadonlySet<number> | null = null;

  private viewportW = 390;
  private viewportH = 844;
  private safeRect: SafeViewportRect = { top: 100, bottom: 112, left: 12, right: 12 };
  private baseCamPos = new THREE.Vector3(0, 12, 4.2);
  private baseCamLook = new THREE.Vector3(0, 0.04, -0.07);
  private fitDistance = 13;
  private vfxRand = seededRand(2048);

  private activeMoveTimer = 0;
  private pendingAnimCallback = false;
  private animationDoneCallback: (() => void) | null = null;

  private readonly onResizeBound: () => void;
  private readonly onVisibilityBound: () => void;

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, DRAW_CALL_BUDGET.maxPixelRatio));
    this.renderer.shadowMap.enabled = false;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.02;

    this.scene = new THREE.Scene();
    this.backdrop = createBackdropTexture('nordic_oak');
    this.scene.background = this.backdrop;

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const roomEnv = new RoomEnvironment();
    this.envRT = pmrem.fromScene(roomEnv, 0.04);
    this.scene.environment = this.envRT.texture;
    this.scene.environmentIntensity = 0.68;
    roomEnv.dispose();
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(27, 1, 0.1, 80);
    this.timer = new THREE.Timer();
    this.timer.connect(document);

    this.hemiLight = new THREE.HemisphereLight('#FFFDF7', '#8B9CB5', 0.92);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight('#FFF8EC', 1.35);
    this.keyLight.position.set(4.5, 11.5, 5.2);
    this.scene.add(this.keyLight);

    this.fillLight = new THREE.DirectionalLight('#CBE4FF', 0.48);
    this.fillLight.position.set(-5.5, 6.8, -3.5);
    this.scene.add(this.fillLight);

    const maxAniso = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    this.board = new Board(maxAniso);
    this.board.style(this.themeId, this.finishId);
    this.board.setGate(true);
    this.scene.add(this.board.root);

    for (let i = 0; i < 40; i++) this.posePool.push(new THREE.Vector3());

    this.hintArrowMat = new THREE.MeshBasicMaterial({
      color: '#FFD038',
      transparent: true,
      opacity: 0.88,
      depthTest: false,
    });
    this.hintArrowGroup = this.buildHintArrow();
    this.hintArrowGroup.visible = false;
    this.board.root.add(this.hintArrowGroup);

    const ringGeo = new THREE.RingGeometry(0.74, 1.0, 28);
    ringGeo.rotateX(-Math.PI / 2);
    for (let i = 0; i < MAX_SHOCKWAVES; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: '#FFE066',
        transparent: true,
        opacity: 0,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(ringGeo, mat);
      mesh.visible = false;
      mesh.position.y = 0.04;
      this.board.root.add(mesh);
      this.shockwaves.push({ mesh, mat, timer: 0, x: 0, z: 0 });
    }

    const starburstTex = createStarburstTexture();
    const starburstGeo = new THREE.PlaneGeometry(1.6, 1.6);
    starburstGeo.rotateX(-Math.PI / 2);
    for (let i = 0; i < MAX_STARBURSTS; i++) {
      const mat = new THREE.MeshBasicMaterial({
        map: starburstTex,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const mesh = new THREE.Mesh(starburstGeo, mat);
      mesh.visible = false;
      mesh.position.y = BLOCK_HEIGHT + 0.07;
      mesh.renderOrder = 16;
      this.board.root.add(mesh);
      this.starbursts.push({ mesh, mat, timer: 0, x: 0, z: 0, rotSpeed: i % 2 === 0 ? 2.2 : -2.2 });
    }

    // Additive motion streak ribbons behind sliding blocks (1 InstancedMesh draw call, cap 12)
    const streakGeo = new THREE.PlaneGeometry(1, 1);
    streakGeo.rotateX(-Math.PI / 2);
    const streakMat = new THREE.MeshBasicMaterial({
      color: '#FFFFFF',
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.streakInstanced = new THREE.InstancedMesh(streakGeo, streakMat, MAX_STREAKS);
    this.streakInstanced.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.streakInstanced.frustumCulled = false;
    for (let i = 0; i < MAX_STREAKS; i++) {
      this.streaks.push({
        active: false,
        x: 0,
        z: 0,
        lenX: 1,
        lenZ: 1,
        age: 0,
        life: STREAK_DURATION_S,
        color: new THREE.Color('#FFFFFF'),
      });
      this.streakInstanced.setColorAt(i, this.goldA);
    }
    this.streakInstanced.count = 0;
    this.streakInstanced.visible = false;
    this.board.root.add(this.streakInstanced);

    // Palette-matched merge shards (1 InstancedMesh draw call, cap 96)
    const sparkGeo = new THREE.OctahedronGeometry(0.068, 0);
    const sparkMat = new THREE.MeshBasicMaterial({
      color: '#FFFFFF',
      transparent: true,
      opacity: 0.96,
      depthWrite: false,
    });
    this.sparkInstanced = new THREE.InstancedMesh(sparkGeo, sparkMat, MAX_SPARK_PARTICLES);
    this.sparkInstanced.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.sparkInstanced.frustumCulled = false;
    for (let i = 0; i < MAX_SPARK_PARTICLES; i++) {
      this.sparks.push({
        active: false,
        x: 0,
        y: -10,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        age: 0,
        life: 0.45,
        scale: 1,
        rotX: 0,
        rotY: 0,
        color: new THREE.Color('#FFD038'),
      });
      this.sparkInstanced.setColorAt(i, this.goldA);
    }
    this.sparkInstanced.count = 0;
    this.sparkInstanced.visible = false;
    this.board.root.add(this.sparkInstanced);

    // Victory celebration confetti fountain (1 InstancedMesh draw call, cap 64)
    const confettiGeo = new THREE.PlaneGeometry(0.11, 0.20);
    const confettiMat = new THREE.MeshBasicMaterial({
      color: '#FFFFFF',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.96,
      depthWrite: false,
    });
    this.confettiInstanced = new THREE.InstancedMesh(confettiGeo, confettiMat, MAX_CONFETTI);
    this.confettiInstanced.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.confettiInstanced.frustumCulled = false;
    for (let i = 0; i < MAX_CONFETTI; i++) {
      this.confetti.push({
        active: false,
        x: 0,
        y: -10,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        rx: 0,
        ry: 0,
        rz: 0,
        vrx: 0,
        vry: 0,
        vrz: 0,
        age: 0,
        life: 1.0,
        color: new THREE.Color('#FFD038'),
      });
      this.confettiInstanced.setColorAt(i, this.goldA);
    }
    this.confettiInstanced.count = 0;
    this.confettiInstanced.visible = false;
    this.board.root.add(this.confettiInstanced);

    // Slide dust puffs (1 InstancedMesh draw call, cap 32)
    const dustGeo = new THREE.CircleGeometry(1, 10);
    dustGeo.rotateX(-Math.PI / 2);
    const dustMat = new THREE.MeshBasicMaterial({
      color: '#FFF4DC',
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    });
    this.dustInstanced = new THREE.InstancedMesh(dustGeo, dustMat, MAX_DUST_PARTICLES);
    this.dustInstanced.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.dustInstanced.frustumCulled = false;
    for (let i = 0; i < MAX_DUST_PARTICLES; i++) {
      this.dusts.push({
        active: false,
        x: 0,
        y: 0.024,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        age: 0,
        life: 0.26,
        baseScale: 0.08,
      });
    }
    this.dustInstanced.count = 0;
    this.dustInstanced.visible = false;
    this.board.root.add(this.dustInstanced);

    this.onResizeBound = () => this.resize();
    this.onVisibilityBound = () => {
      this.documentHidden = document.hidden;
      if (!this.documentHidden && !this.renderSuspended) {
        this.timer.update();
      }
    };
    window.addEventListener('resize', this.onResizeBound);
    document.addEventListener('visibilitychange', this.onVisibilityBound);

    this.resize();
    this.renderer.setAnimationLoop(() => this.tick());
  }

  private buildHintArrow(): THREE.Group {
    const group = new THREE.Group();
    const shape = new THREE.Shape();
    shape.moveTo(-0.26, -0.09);
    shape.lineTo(0, 0.22);
    shape.lineTo(0.26, -0.09);
    shape.lineTo(0.12, -0.09);
    shape.lineTo(0.12, -0.40);
    shape.lineTo(-0.12, -0.40);
    shape.lineTo(-0.12, -0.09);
    shape.closePath();

    const geo = new THREE.ShapeGeometry(shape);
    geo.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(geo, this.hintArrowMat);
    mesh.renderOrder = 25;
    group.add(mesh);
    return group;
  }

  public setCalloutListener(fn: WorldCalloutFn | null): void {
    this.calloutListener = fn;
  }

  public setStyle(themeId: BoardThemeId, finishId: TileFinishId): void {
    this.themeId = themeId;
    this.finishId = finishId;
    if (this.backdrop) this.backdrop.dispose();
    this.backdrop = createBackdropTexture(themeId);
    this.scene.background = this.backdrop;
    const lightTint = THEME_LIGHTS[themeId];
    this.keyLight.color.set(lightTint.key);
    this.fillLight.color.set(lightTint.fill);
    this.hemiLight.groundColor.set(lightTint.hemiGround);
    this.board.style(themeId, finishId);
    this.renderSingleFrame();
  }

  public refreshLabels(): void {
    this.board.refreshLabels();
    this.renderSingleFrame();
  }

  public setReducedMotion(reduced: boolean): void {
    this.reducedMotion = reduced;
    if (reduced) {
      this.shakeTimer = 0;
      this.hitStopTimer = 0;
      this.kickX = 0;
      this.kickZ = 0;
      this.camera.position.copy(this.baseCamPos);
      this.camera.lookAt(this.baseCamLook);
    }
    this.board.light(this.elapsed, this.reducedMotion);
    this.renderSingleFrame();
  }

  public setMenuMode(active: boolean): void {
    this.menuMode = active;
    if (!active) {
      this.camera.position.copy(this.baseCamPos);
      this.camera.lookAt(this.baseCamLook);
    }
    this.renderSingleFrame();
  }

  public setRenderSuspended(suspended: boolean): void {
    this.renderSuspended = suspended;
    if (!suspended && !this.documentHidden) {
      this.timer.update();
      this.renderSingleFrame();
    }
  }

  public setMode(mode: GameMode): void {
    this.mode = mode;
    const isOpenGate = mode === 'puzzle' || mode === 'daily';
    this.board.setGate(isOpenGate);
    this.applyCameraFit();
  }

  public updateSafeRect(safe: SafeViewportRect): void {
    this.safeRect = { ...safe };
    this.applyCameraFit();
    this.renderSingleFrame();
  }

  public setHint(dir: Direction | null, highlightIds?: ReadonlySet<number> | null): void {
    this.hintDirection = dir;
    this.hintHighlightIds = dir ? (highlightIds ?? null) : null;
    this.hintArrowGroup.visible = dir !== null;
    if (!dir) {
      this.flushBoardPoses();
      this.renderSingleFrame();
      return;
    }
    if (dir === 'up') this.hintArrowGroup.rotation.y = 0;
    else if (dir === 'down') this.hintArrowGroup.rotation.y = Math.PI;
    else if (dir === 'left') this.hintArrowGroup.rotation.y = Math.PI / 2;
    else this.hintArrowGroup.rotation.y = -Math.PI / 2;
    this.positionHintArrow(this.reducedMotion ? 0.5 : 0);
    this.flushBoardPoses();
    this.renderSingleFrame();
  }

  /** Instant board sync on load, undo, restart, mode change. */
  public syncInstant(blocks: readonly Block[], mode: GameMode, animateEnter = false): void {
    this.setMode(mode);
    this.motions.clear();
    this.removing.length = 0;
    this.hitStopTimer = 0;
    this.shakeTimer = 0;
    this.kickX = 0;
    this.kickZ = 0;
    this.moveElapsed = 0;
    this.mergeImpactFired = false;
    this.mergeImpactCallback = null;
    this.blockedTimer = 0;
    this.blockedAxis = null;
    this.clearPullState();
    for (const ring of this.shockwaves) {
      ring.timer = 0;
      ring.mesh.visible = false;
      ring.mat.opacity = 0;
    }
    for (const burst of this.starbursts) {
      burst.timer = 0;
      burst.mesh.visible = false;
      burst.mat.opacity = 0;
    }
    for (const s of this.streaks) s.active = false;
    this.streakInstanced.count = 0;
    this.streakInstanced.visible = false;
    for (const c of this.confetti) c.active = false;
    this.confettiInstanced.count = 0;
    this.confettiInstanced.visible = false;
    this.activeMoveTimer = 0;
    this.pendingAnimCallback = false;
    this.animationDoneCallback = null;

    let idx = 0;
    for (const block of blocks) {
      const pos = anchor(block);
      const doDrop = animateEnter && !this.reducedMotion;
      this.motions.set(block.id, {
        block: { ...block },
        start: pos.clone(),
        target: pos.clone(),
        pos: pos.clone(),
        animTime: 1,
        animDuration: 0.16,
        slideSign: 0,
        enterDelay: doDrop ? idx * 0.018 : 0,
        enterTimer: doDrop ? ENTER_DROP_S : 0,
        spawnDelay: 0,
        spawnTimer: 0,
        popTimer: 0,
        squashTimer: 0,
        squashDuration: COLLISION_SQUASH_S,
        squashStrength: 0,
        squashAxis: block.orientation,
        flashTimer: 0,
        removing: false,
        exiting: false,
      });
      idx++;
    }

    this.flushBoardPoses();
    this.renderSingleFrame();
  }

  public playEvents(
    events: readonly GameEvent[],
    nextBlocks: readonly Block[],
    onComplete?: () => void,
    onMergeImpact?: () => void,
    combo = 1,
  ): void {
    this.clearPullState();
    this.moveElapsed = 0;
    this.activeCombo = combo;
    this.mergeImpactFired = false;
    this.mergeImpactCallback = onMergeImpact ?? null;

    let maxDur = 0.16;
    const survivorMap = new Map<number, Block>();
    for (const b of nextBlocks) survivorMap.set(b.id, b);

    for (const ev of events) {
      if (ev.type === 'slide') {
        const m = this.motions.get(ev.blockId);
        if (!m) continue;
        const fromPos = anchor({ row: ev.fromRow, col: ev.fromCol, orientation: ev.orientation });
        const toPos = anchor({ row: ev.toRow, col: ev.toCol, orientation: ev.orientation });
        const delta = ev.orientation === 'H' ? toPos.x - fromPos.x : toPos.z - fromPos.z;
        m.block = { ...m.block, row: ev.toRow, col: ev.toCol, value: ev.value, isTarget: ev.isTarget || undefined };
        m.start.copy(m.pos);
        m.target.copy(toPos);
        m.animTime = 0;
        m.animDuration = 0.145;
        m.slideSign = delta >= 0 ? 1 : -1;
        m.squashAxis = ev.orientation;
        m.squashDuration = COLLISION_SQUASH_S;
        m.squashTimer = COLLISION_SQUASH_S;
        m.squashStrength = 0.055;
        if (!this.reducedMotion) {
          this.spawnDust(fromPos.x, fromPos.z, 2);
          this.spawnDust(toPos.x, toPos.z, 2);
          this.spawnStreak(fromPos, toPos, ev.orientation, getBlockPalette(ev.value, ev.isTarget).top);
        }
        maxDur = Math.max(maxDur, 0.165);
      } else if (ev.type === 'merge') {
        const absorbed = this.motions.get(ev.absorbedBlockId);
        const survivor = this.motions.get(ev.survivorBlockId);
        const targetPos = anchor({ row: ev.toRow, col: ev.toCol, orientation: ev.orientation });

        if (absorbed) {
          this.motions.delete(ev.absorbedBlockId);
          const fromPos = absorbed.pos.clone();
          const delta = ev.orientation === 'H' ? targetPos.x - fromPos.x : targetPos.z - fromPos.z;
          absorbed.start.copy(absorbed.pos);
          absorbed.target.copy(targetPos);
          absorbed.animTime = 0;
          absorbed.animDuration = MERGE_IMPACT_S;
          absorbed.slideSign = delta >= 0 ? 1 : -1;
          absorbed.removing = true;
          this.removing.push(absorbed);
          if (!this.reducedMotion) {
            this.spawnStreak(fromPos, targetPos, ev.orientation, getBlockPalette(ev.newValue / 2, ev.isTarget).top);
          }
        }

        if (survivor) {
          survivor.block = {
            ...survivor.block,
            row: ev.toRow,
            col: ev.toCol,
          };
          survivor.start.copy(survivor.pos);
          survivor.target.copy(targetPos);
          if (survivor.pos.distanceToSquared(targetPos) > 0.0001) {
            survivor.animTime = 0;
            survivor.animDuration = MERGE_IMPACT_S;
          }
          survivor.pendingMerge = {
            newValue: ev.newValue,
            isTarget: ev.isTarget,
            orientation: ev.orientation,
            impactTime: this.reducedMotion ? 0 : MERGE_IMPACT_S,
            impacted: false,
            sparkX: targetPos.x,
            sparkZ: targetPos.z,
          };
          if (this.reducedMotion) {
            this.triggerMergeImpact(survivor);
          }
        }
        maxDur = Math.max(maxDur, this.reducedMotion ? 0.18 : 0.25);
      } else if (ev.type === 'exit') {
        const m = this.motions.get(ev.blockId);
        if (m) {
          this.motions.delete(ev.blockId);
          m.start.copy(m.pos);
          m.target.copy(anchor({ row: -2.5, col: ev.toCol, orientation: 'V' }));
          m.animTime = 0;
          m.animDuration = 0.42;
          m.slideSign = -1;
          m.removing = true;
          m.exiting = true;
          this.removing.push(m);
          if (!this.reducedMotion) {
            this.spawnSparks(m.target.x, -2.65, 32, '#FFD038');
            this.spawnStarburst(m.target.x, -2.65);
            this.spawnShockwave(m.target.x, -2.65);
            this.spawnVictoryConfetti(m.target.x, -2.65);
            this.shakeTimer = SHAKE_DURATION_S;
          }
          this.emitWorldCallout(m.target.x, -2.2, 'ÇIKIŞ!', '#FFD038', true);
          maxDur = Math.max(maxDur, 0.46);
        }
      } else if (ev.type === 'spawn') {
        const pos = anchor(ev.block);
        this.motions.set(ev.block.id, {
          block: { ...ev.block },
          start: pos.clone(),
          target: pos.clone(),
          pos: pos.clone(),
          animTime: 1,
          animDuration: 0.15,
          slideSign: 0,
          enterDelay: 0,
          enterTimer: 0,
          spawnDelay: this.reducedMotion ? 0 : MERGE_IMPACT_S,
          spawnTimer: this.reducedMotion ? 0 : 0.15,
          popTimer: 0,
          squashTimer: 0,
          squashDuration: COLLISION_SQUASH_S,
          squashStrength: 0,
          squashAxis: ev.block.orientation,
          flashTimer: this.reducedMotion ? 0.10 : 0,
          removing: false,
          exiting: false,
        });
        maxDur = Math.max(maxDur, this.reducedMotion ? 0.16 : 0.27);
      }
    }

    for (const id of [...this.motions.keys()]) {
      if (!survivorMap.has(id)) this.motions.delete(id);
    }

    this.animationDoneCallback = onComplete ?? null;
    this.activeMoveTimer = maxDur;
    this.pendingAnimCallback = Boolean(onComplete);
  }

  private emitWorldCallout(wx: number, wz: number, text: string, accent: string, big: boolean): void {
    if (!this.calloutListener || this.reducedMotion) return;
    this.projVec.set(wx, BLOCK_HEIGHT + 0.35, wz).project(this.camera);
    const sx = (this.projVec.x * 0.5 + 0.5) * this.viewportW;
    const sy = (-this.projVec.y * 0.5 + 0.5) * this.viewportH;
    this.calloutListener(sx, sy, text, accent, big);
  }

  private triggerMergeImpact(survivor: BlockMotion): void {
    const pending = survivor.pendingMerge;
    if (!pending || pending.impacted) return;
    pending.impacted = true;
    survivor.block = {
      ...survivor.block,
      value: pending.newValue,
      isTarget: pending.isTarget || undefined,
    };
    survivor.flashTimer = 0.12;
    const pal = getBlockPalette(pending.newValue, pending.isTarget);
    if (!this.reducedMotion) {
      survivor.popTimer = MERGE_POP_S;
      survivor.squashAxis = pending.orientation;
      survivor.squashDuration = COLLISION_SQUASH_S;
      survivor.squashTimer = COLLISION_SQUASH_S;
      survivor.squashStrength = 0.07;
      this.spawnStarburst(pending.sparkX, pending.sparkZ);
      this.spawnSparks(pending.sparkX, pending.sparkZ, pending.isTarget ? 42 : 24, pal.top);
      this.spawnDust(pending.sparkX, pending.sparkZ, 4);
      this.spawnShockwave(pending.sparkX, pending.sparkZ);
      this.shakeTimer = SHAKE_DURATION_S;
      this.hitStopTimer = this.activeCombo >= 2 ? 0.052 : pending.isTarget ? 0.044 : MERGE_HIT_STOP_S;
    }
    const callText = this.activeCombo >= 2 ? `+${pending.newValue}  ×${this.activeCombo}!` : `+${pending.newValue}`;
    this.emitWorldCallout(pending.sparkX, pending.sparkZ, callText, pal.top, this.activeCombo >= 2 || pending.isTarget);

    survivor.pendingMerge = undefined;
    if (!this.mergeImpactFired) {
      this.mergeImpactFired = true;
      const cb = this.mergeImpactCallback;
      this.mergeImpactCallback = null;
      cb?.();
    }
  }

  private spawnStreak(from: THREE.Vector3, to: THREE.Vector3, ori: Orientation, hex: string): void {
    const dist = from.distanceTo(to);
    if (dist < 0.2) return;
    const slot = this.streaks.find((s) => !s.active) ?? this.streaks[0];
    slot.active = true;
    slot.x = (from.x + to.x) * 0.5;
    slot.z = (from.z + to.z) * 0.5;
    slot.lenX = ori === 'H' ? Math.max(0.8, dist * 0.85) : 0.72;
    slot.lenZ = ori === 'V' ? Math.max(0.8, dist * 0.85) : 0.72;
    slot.age = 0;
    slot.life = STREAK_DURATION_S;
    slot.color.set(hex);
  }

  private spawnStarburst(x: number, z: number): void {
    let slot = this.starbursts.find((s) => s.timer <= 0);
    if (!slot) slot = this.starbursts.reduce((min, cur) => (cur.timer < min.timer ? cur : min));
    slot.x = x;
    slot.z = z;
    slot.timer = STARBURST_DURATION_S;
    slot.mesh.visible = true;
    slot.mesh.position.set(x, BLOCK_HEIGHT + 0.07, z);
    slot.mesh.rotation.y = this.vfxRand() * Math.PI;
    slot.mesh.scale.setScalar(0.35);
    slot.mat.opacity = 1;
  }

  private spawnShockwave(x: number, z: number): void {
    let slot = this.shockwaves.find((s) => s.timer <= 0);
    if (!slot) slot = this.shockwaves.reduce((min, cur) => (cur.timer < min.timer ? cur : min));
    slot.x = x;
    slot.z = z;
    slot.timer = SHOCKWAVE_DURATION_S;
    slot.mesh.visible = true;
    slot.mesh.position.set(x, 0.04, z);
    slot.mesh.scale.setScalar(0.14);
    slot.mat.opacity = 0.56;
  }

  private spawnVictoryConfetti(x: number, z: number): void {
    let spawned = 0;
    for (const c of this.confetti) {
      if (c.active) continue;
      const side = spawned % 2 === 0 ? 1 : -1;
      const spreadAngle = side * (0.28 + this.vfxRand() * 0.52) + (this.vfxRand() - 0.5) * 0.25;
      const speed = 1.6 + this.vfxRand() * 2.2;
      c.active = true;
      c.x = x + (this.vfxRand() - 0.5) * 0.5;
      c.y = BLOCK_HEIGHT + 0.1;
      c.z = z + (this.vfxRand() - 0.5) * 0.3;
      c.vx = Math.sin(spreadAngle) * speed;
      c.vy = 2.6 + this.vfxRand() * 2.2;
      c.vz = Math.cos(spreadAngle) * speed * 0.85;
      c.rx = this.vfxRand() * Math.PI * 2;
      c.ry = this.vfxRand() * Math.PI * 2;
      c.rz = this.vfxRand() * Math.PI * 2;
      c.vrx = (this.vfxRand() - 0.5) * 12;
      c.vry = (this.vfxRand() - 0.5) * 12;
      c.vrz = (this.vfxRand() - 0.5) * 10;
      c.age = 0;
      c.life = 0.85 + this.vfxRand() * 0.55;
      c.color.set(CONFETTI_HEX[spawned % CONFETTI_HEX.length]);
      spawned++;
      if (spawned >= 56) break;
    }
  }

  public playBlockedNudge(dir: Direction): void {
    const axis: Orientation = dir === 'left' || dir === 'right' ? 'H' : 'V';
    const sign = dir === 'right' || dir === 'down' ? 1 : -1;
    this.blockedAxis = axis;
    this.blockedSign = sign;
    this.blockedTimer = BLOCKED_SQUASH_S;
    if (!this.reducedMotion) {
      if (axis === 'H') this.kickX = sign * 0.014;
      else this.kickZ = sign * 0.014;
    }
    for (const m of this.motions.values()) {
      if (m.block.orientation !== axis) continue;
      if (this.reducedMotion) {
        m.flashTimer = 0.10;
      } else {
        m.squashAxis = axis;
        m.squashDuration = BLOCKED_SQUASH_S;
        m.squashTimer = BLOCKED_SQUASH_S;
        m.squashStrength = 0.032;
        this.spawnDust(m.pos.x, m.pos.z, 1);
      }
    }
  }

  public setAxisPull(dir: Direction | null, progress01: number, movableIds?: ReadonlySet<number> | null): void {
    if (this.reducedMotion || this.menuMode || !dir) {
      this.clearPullState();
      return;
    }
    this.pullDir = dir;
    this.pullTarget = Math.max(0, Math.min(1, progress01));
    this.pullMovableIds = movableIds ?? null;
  }

  public releaseAxisPull(): void {
    this.pullTarget = 0;
  }

  private clearPullState(): void {
    this.pullDir = null;
    this.pullProgress = 0;
    this.pullTarget = 0;
    this.pullMovableIds = null;
  }

  public getRenderStats() {
    let activeSparks = 0;
    for (const s of this.sparks) if (s.active) activeSparks++;
    let activeDust = 0;
    for (const d of this.dusts) if (d.active) activeDust++;
    return {
      drawCalls: this.renderer.info.render.calls,
      triangles: this.renderer.info.render.triangles,
      pixelRatio: this.renderer.getPixelRatio(),
      shadowMapEnabled: this.renderer.shadowMap.enabled,
      activeSparks,
      activeDust,
      themeId: this.themeId,
      finishId: this.finishId,
    };
  }

  public getCurrentMode(): GameMode {
    return this.mode;
  }

  private spawnSparks(x: number, z: number, count: number, primaryHex = '#FFD038'): void {
    let spawned = 0;
    this.scratchColor.set(primaryHex);
    for (const p of this.sparks) {
      if (p.active) continue;
      const angle = (spawned / count) * Math.PI * 2 + this.vfxRand() * 0.45;
      const speed = 1.0 + this.vfxRand() * 0.95;
      p.active = true;
      p.x = x + (this.vfxRand() - 0.5) * 0.26;
      p.y = BLOCK_HEIGHT + 0.06;
      p.z = z + (this.vfxRand() - 0.5) * 0.26;
      p.vx = Math.cos(angle) * speed;
      p.vy = 2.0 + this.vfxRand() * 1.4;
      p.vz = Math.sin(angle) * speed;
      p.age = 0;
      p.life = 0.36 + this.vfxRand() * 0.22;
      p.scale = 0.65 + this.vfxRand() * 0.65;
      p.rotX = this.vfxRand() * Math.PI;
      p.rotY = this.vfxRand() * Math.PI;
      if (spawned % 3 === 0) p.color.copy(this.goldA);
      else if (spawned % 3 === 1) p.color.copy(this.scratchColor);
      else p.color.copy(this.goldB);
      spawned++;
      if (spawned >= count) break;
    }
  }

  private spawnDust(x: number, z: number, count: number): void {
    let spawned = 0;
    for (const d of this.dusts) {
      if (d.active) continue;
      const angle = this.vfxRand() * Math.PI * 2;
      const speed = 0.22 + this.vfxRand() * 0.28;
      d.active = true;
      d.x = x + (this.vfxRand() - 0.5) * 0.34;
      d.y = 0.024;
      d.z = z + (this.vfxRand() - 0.5) * 0.34;
      d.vx = Math.cos(angle) * speed;
      d.vy = 0.04;
      d.vz = Math.sin(angle) * speed;
      d.age = 0;
      d.life = 0.22 + this.vfxRand() * 0.10;
      d.baseScale = 0.05 + this.vfxRand() * 0.06;
      spawned++;
      if (spawned >= count) break;
    }
  }

  private resize(): void {
    this.viewportW = Math.max(1, window.innerWidth);
    this.viewportH = Math.max(1, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, DRAW_CALL_BUDGET.maxPixelRatio));
    this.renderer.setSize(this.viewportW, this.viewportH);
    this.applyCameraFit();
  }

  private applyCameraFit(): void {
    const fit = computeBoardCameraPose(this.viewportW, this.viewportH, this.safeRect, 27);
    this.fitDistance = fit.distance;
    this.baseCamPos.copy(fit.cameraPosition);
    this.baseCamLook.copy(fit.lookTarget);

    this.camera.aspect = this.viewportW / this.viewportH;
    this.camera.setViewOffset(this.viewportW, this.viewportH, fit.offsetX, fit.offsetY, this.viewportW, this.viewportH);
    this.camera.position.copy(this.baseCamPos);
    this.camera.lookAt(this.baseCamLook);
    this.camera.updateProjectionMatrix();
  }

  private positionHintArrow(phase01: number): void {
    const dir = this.hintDirection;
    if (!dir) return;
    const pulse = this.reducedMotion ? 0.5 : 0.5 - 0.5 * Math.cos(phase01 * Math.PI * 2);
    this.hintArrowMat.opacity = 0.72 + 0.28 * pulse;
    const scale = 1.0 + 0.10 * pulse;
    this.hintArrowGroup.scale.setScalar(scale);

    const base = HINT_ARROW_ANCHORS[dir];
    const drift = (pulse - 0.5) * 0.20;
    if (dir === 'up') this.hintArrowGroup.position.set(base.x, base.y, base.z - drift);
    else if (dir === 'down') this.hintArrowGroup.position.set(base.x, base.y, base.z + drift);
    else if (dir === 'left') this.hintArrowGroup.position.set(base.x - drift, base.y, base.z);
    else this.hintArrowGroup.position.set(base.x + drift, base.y, base.z);
  }

  private flushBoardPoses(): void {
    this.posesBuffer.length = 0;
    let poolIdx = 0;

    let blockedOffset = 0;
    if (this.blockedTimer > 0 && !this.reducedMotion) {
      const t = 1 - this.blockedTimer / BLOCKED_SQUASH_S;
      blockedOffset = Math.sin(t * Math.PI) * 0.055 * this.blockedSign;
    }

    const menuBob = this.menuMode && !this.reducedMotion;
    const hintLiftBase =
      this.hintArrowGroup.visible && !this.reducedMotion
        ? 0.015 + 0.02 * (0.5 - 0.5 * Math.cos(((this.elapsed % 0.9) / 0.9) * Math.PI * 2))
        : this.hintArrowGroup.visible
          ? 0.028
          : 0;

    const pullAxis: Orientation | null = this.pullDir
      ? this.pullDir === 'left' || this.pullDir === 'right'
        ? 'H'
        : 'V'
      : null;
    const pullSign = this.pullDir === 'right' || this.pullDir === 'down' ? 1 : -1;

    for (const m of this.motions.values()) {
      if (m.spawnDelay > 0) continue;

      const out = (this.posePool[poolIdx++] ?? new THREE.Vector3()).copy(m.pos);
      let sx = 1;
      let sz = 1;
      let tiltX = 0;
      let tiltZ = 0;

      // Staggered level-enter drop-in settle
      if (m.enterTimer > 0 || m.enterDelay > 0) {
        if (m.enterDelay > 0) {
          out.y += 0.36;
          sx = sz = 0.84;
        } else {
          const t = 1 - m.enterTimer / ENTER_DROP_S;
          const drop = Math.pow(1 - t, 2.2) * 0.36;
          const bounce = t > 0.72 ? Math.sin(((t - 0.72) / 0.28) * Math.PI) * 0.04 : 0;
          out.y += drop;
          sx = sz = 0.84 + 0.16 * Math.min(1, t * 1.4) + bounce;
        }
      }

      // Slide banking & velocity stretch (lands completely flat by 85% of slide)
      if (m.animTime < 0.88 && m.slideSign !== 0 && !this.reducedMotion) {
        const bankEnv = Math.sin((m.animTime / 0.88) * Math.PI);
        const bankAngle = 0.075 * bankEnv * m.slideSign;
        out.y += 0.026 * bankEnv;
        if (m.block.orientation === 'H') {
          tiltZ = -bankAngle;
          sx *= 1 + 0.042 * bankEnv;
          sz *= 1 - 0.028 * bankEnv;
        } else {
          tiltX = bankAngle;
          sz *= 1 + 0.042 * bankEnv;
          sx *= 1 - 0.028 * bankEnv;
        }
      }

      if (this.blockedAxis && m.block.orientation === this.blockedAxis) {
        if (this.blockedAxis === 'H') out.x += blockedOffset;
        else out.z += blockedOffset;
      }
      if (pullAxis && m.block.orientation === pullAxis && this.pullProgress > 0.002) {
        const isMovable = this.pullMovableIds ? this.pullMovableIds.has(m.block.id) : false;
        const dist = (isMovable ? MAX_PULL_MOVABLE_WU : MAX_PULL_RESIST_WU) * this.pullProgress * pullSign;
        if (pullAxis === 'H') out.x += dist;
        else out.z += dist;
      }
      if (this.hintHighlightIds?.has(m.block.id)) {
        out.y += hintLiftBase;
      }
      if (menuBob) {
        out.y += Math.sin((this.menuElapsed / 3.0) * Math.PI * 2 + m.block.id * 0.65) * 0.018;
      }

      if (m.spawnTimer > 0) {
        const t = 1 - m.spawnTimer / 0.15;
        const pop = t < 0.7 ? 0.25 + (t / 0.7) * 0.82 : 1.07 - ((t - 0.7) / 0.3) * 0.07;
        sx *= pop;
        sz *= pop;
      }
      if (m.popTimer > 0) {
        const t = 1 - m.popTimer / MERGE_POP_S;
        const p = 1 + Math.sin(t * Math.PI) * 0.10;
        sx *= p;
        sz *= p;
        out.y += Math.sin(t * Math.PI) * 0.068;
      }
      if (m.squashTimer > 0) {
        const t = 1 - m.squashTimer / m.squashDuration;
        const env = (1 - t) * (1 - t);
        const squash = 1 - m.squashStrength * env;
        const stretch = 1 + m.squashStrength * 0.5 * env;
        if (m.squashAxis === 'H') {
          sx *= squash;
          sz *= stretch;
        } else {
          sz *= squash;
          sx *= stretch;
        }
      }

      this.posesBuffer.push({
        block: m.block,
        at: out,
        x: sx,
        z: sz,
        flash: m.flashTimer > 0,
        tiltX,
        tiltZ,
      });
    }

    for (const m of this.removing) {
      const out = (this.posePool[poolIdx++] ?? new THREE.Vector3()).copy(m.pos);
      let scale = 1;
      if (m.exiting) {
        out.y += Math.sin(m.animTime * Math.PI) * 0.18;
      } else {
        scale = Math.max(0.2, 1 - m.animTime * 0.55);
      }
      this.posesBuffer.push({
        block: m.block,
        at: out,
        x: scale,
        z: scale,
        flash: false,
      });
    }

    this.board.draw(this.posesBuffer);
  }

  private renderSingleFrame(): void {
    if (this.disposed || this.documentHidden || this.renderSuspended) return;
    this.renderer.render(this.scene, this.camera);
  }

  private tick(): void {
    if (this.disposed) return;
    this.timer.update();
    if (this.documentHidden || this.renderSuspended) return;

    const dt = Math.min(Math.max(this.timer.getDelta(), 0), 0.05);
    this.elapsed += dt;
    if (this.menuMode) this.menuElapsed += dt;

    this.board.light(this.elapsed, this.reducedMotion);

    if (this.hintArrowGroup.visible && this.hintDirection) {
      this.positionHintArrow((this.elapsed % 0.9) / 0.9);
    }

    const blockDt = this.hitStopTimer > 0 ? 0 : dt;
    if (this.hitStopTimer > 0) {
      this.hitStopTimer = Math.max(0, this.hitStopTimer - dt);
    }

    if (this.pullDir) {
      this.pullProgress = dampLerp(this.pullProgress, this.pullTarget, this.pullTarget > 0 ? 28 : 22, dt);
      if (this.pullTarget === 0 && this.pullProgress < 0.003) {
        this.clearPullState();
      }
    }

    if (this.blockedTimer > 0) {
      this.blockedTimer = Math.max(0, this.blockedTimer - dt);
      if (this.blockedTimer === 0) this.blockedAxis = null;
    }

    this.kickX = dampLerp(this.kickX, 0, 26, dt);
    this.kickZ = dampLerp(this.kickZ, 0, 26, dt);

    if (this.pendingAnimCallback) {
      this.moveElapsed += blockDt;
    }

    for (const m of this.motions.values()) {
      if (m.enterDelay > 0) {
        m.enterDelay = Math.max(0, m.enterDelay - dt);
      } else if (m.enterTimer > 0) {
        m.enterTimer = Math.max(0, m.enterTimer - dt);
      }
      if (m.animTime < 1) {
        m.animTime = Math.min(1, m.animTime + blockDt / m.animDuration);
        const eased = 1 - Math.pow(1 - m.animTime, 4);
        m.pos.lerpVectors(m.start, m.target, eased);
      } else {
        m.pos.copy(m.target);
      }
      if (m.pendingMerge && !m.pendingMerge.impacted && this.moveElapsed >= m.pendingMerge.impactTime) {
        this.triggerMergeImpact(m);
      }
      if (m.spawnDelay > 0) {
        m.spawnDelay = Math.max(0, m.spawnDelay - blockDt);
      } else if (m.spawnTimer > 0) {
        m.spawnTimer = Math.max(0, m.spawnTimer - blockDt);
      }
      if (m.popTimer > 0) m.popTimer = Math.max(0, m.popTimer - blockDt);
      if (m.squashTimer > 0) m.squashTimer = Math.max(0, m.squashTimer - blockDt);
      if (m.flashTimer > 0) m.flashTimer = Math.max(0, m.flashTimer - dt);
    }

    for (let i = this.removing.length - 1; i >= 0; i--) {
      const m = this.removing[i];
      m.animTime = Math.min(1, m.animTime + blockDt / m.animDuration);
      const eased = m.exiting
        ? m.animTime * m.animTime * (3 - 2 * m.animTime)
        : 1 - Math.pow(1 - m.animTime, 3);
      m.pos.lerpVectors(m.start, m.target, eased);
      if (m.animTime >= 1) this.removing.splice(i, 1);
    }

    this.flushBoardPoses();

    // Update motion streak ribbons
    let activeStreaks = 0;
    for (const s of this.streaks) {
      if (!s.active) continue;
      s.age += dt;
      if (s.age >= s.life) {
        s.active = false;
        continue;
      }
      const fade = 1 - s.age / s.life;
      this.dummy.position.set(s.x, 0.036, s.z);
      this.dummy.rotation.set(0, 0, 0);
      this.dummy.scale.set(s.lenX * fade, 1, s.lenZ * fade);
      this.dummy.updateMatrix();
      this.streakInstanced.setMatrixAt(activeStreaks, this.dummy.matrix);
      this.streakInstanced.setColorAt(activeStreaks, s.color);
      activeStreaks++;
    }
    this.streakInstanced.count = activeStreaks;
    this.streakInstanced.visible = activeStreaks > 0;
    if (activeStreaks > 0) {
      this.streakInstanced.instanceMatrix.needsUpdate = true;
      if (this.streakInstanced.instanceColor) this.streakInstanced.instanceColor.needsUpdate = true;
    }

    // Update pooled shockwave rings
    for (const ring of this.shockwaves) {
      if (ring.timer <= 0) continue;
      ring.timer = Math.max(0, ring.timer - dt);
      const t = 1 - ring.timer / SHOCKWAVE_DURATION_S;
      const radius = 0.14 + (0.78 - 0.14) * (1 - (1 - t) * (1 - t));
      ring.mesh.visible = true;
      ring.mesh.position.set(ring.x, 0.04, ring.z);
      ring.mesh.scale.setScalar(radius);
      ring.mat.opacity = 0.56 * (1 - t);
      if (ring.timer === 0) ring.mesh.visible = false;
    }

    // Update pooled starburst flares
    for (const burst of this.starbursts) {
      if (burst.timer <= 0) continue;
      burst.timer = Math.max(0, burst.timer - dt);
      const t = 1 - burst.timer / STARBURST_DURATION_S;
      const scale = 0.38 + Math.sin(t * Math.PI * 0.85) * 0.96;
      burst.mesh.visible = true;
      burst.mesh.position.set(burst.x, BLOCK_HEIGHT + 0.07, burst.z);
      burst.mesh.scale.setScalar(scale);
      burst.mesh.rotation.y += burst.rotSpeed * dt;
      burst.mat.opacity = Math.max(0, (1 - t) * (1 - t * 0.4));
      if (burst.timer === 0) burst.mesh.visible = false;
    }

    // Update palette-matched merge shards
    let activeSparkCount = 0;
    for (const p of this.sparks) {
      if (!p.active) continue;
      p.age += dt;
      if (p.age >= p.life) {
        p.active = false;
        continue;
      }
      p.vy -= 8.8 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.rotX += dt * 7.2;
      p.rotY += dt * 5.8;

      const fade = 1 - p.age / p.life;
      this.dummy.position.set(p.x, Math.max(0.05, p.y), p.z);
      this.dummy.rotation.set(p.rotX, p.rotY, 0);
      this.dummy.scale.setScalar(Math.max(0.001, p.scale * fade));
      this.dummy.updateMatrix();
      this.sparkInstanced.setMatrixAt(activeSparkCount, this.dummy.matrix);
      this.sparkInstanced.setColorAt(activeSparkCount, p.color);
      activeSparkCount++;
    }
    this.sparkInstanced.count = activeSparkCount;
    this.sparkInstanced.visible = activeSparkCount > 0;
    if (activeSparkCount > 0) {
      this.sparkInstanced.instanceMatrix.needsUpdate = true;
      if (this.sparkInstanced.instanceColor) this.sparkInstanced.instanceColor.needsUpdate = true;
    }

    // Update victory confetti fountain
    let activeConfetti = 0;
    for (const c of this.confetti) {
      if (!c.active) continue;
      c.age += dt;
      if (c.age >= c.life) {
        c.active = false;
        continue;
      }
      c.vy -= 5.8 * dt;
      c.vx *= 1 - 0.9 * dt;
      c.vz *= 1 - 0.9 * dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.z += c.vz * dt;
      c.rx += c.vrx * dt;
      c.ry += c.vry * dt;
      c.rz += c.vrz * dt;

      const fade = Math.min(1, (1 - c.age / c.life) * 2.2);
      this.dummy.position.set(c.x, Math.max(0.06, c.y), c.z);
      this.dummy.rotation.set(c.rx, c.ry, c.rz);
      this.dummy.scale.setScalar(Math.max(0.001, fade));
      this.dummy.updateMatrix();
      this.confettiInstanced.setMatrixAt(activeConfetti, this.dummy.matrix);
      this.confettiInstanced.setColorAt(activeConfetti, c.color);
      activeConfetti++;
    }
    this.confettiInstanced.count = activeConfetti;
    this.confettiInstanced.visible = activeConfetti > 0;
    if (activeConfetti > 0) {
      this.confettiInstanced.instanceMatrix.needsUpdate = true;
      if (this.confettiInstanced.instanceColor) this.confettiInstanced.instanceColor.needsUpdate = true;
    }

    // Update dust puffs
    let activeDustCount = 0;
    for (const d of this.dusts) {
      if (!d.active) continue;
      d.age += dt;
      if (d.age >= d.life) {
        d.active = false;
        continue;
      }
      const t = d.age / d.life;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.z += d.vz * dt;
      const scale = d.baseScale * (0.7 + t * 0.9) * (1 - t * 0.35);
      this.dummy.position.set(d.x, d.y, d.z);
      this.dummy.rotation.set(0, 0, 0);
      this.dummy.scale.setScalar(Math.max(0.001, scale));
      this.dummy.updateMatrix();
      this.dustInstanced.setMatrixAt(activeDustCount, this.dummy.matrix);
      activeDustCount++;
    }
    this.dustInstanced.count = activeDustCount;
    this.dustInstanced.visible = activeDustCount > 0;
    if (activeDustCount > 0) {
      this.dustInstanced.instanceMatrix.needsUpdate = true;
    }

    // Camera pose
    this.tempVec.copy(this.baseCamPos);
    this.camTargetVec.copy(this.baseCamLook);

    if (this.menuMode && !this.reducedMotion) {
      const orbitAngle = Math.sin((this.menuElapsed / 12.0) * Math.PI * 2) * (Math.PI / 180) * 1.65;
      const dx = this.tempVec.x - this.camTargetVec.x;
      const dz = this.tempVec.z - this.camTargetVec.z;
      const cosA = Math.cos(orbitAngle);
      const sinA = Math.sin(orbitAngle);
      this.tempVec.x = this.camTargetVec.x + dx * cosA - dz * sinA;
      this.tempVec.z = this.camTargetVec.z + dx * sinA + dz * cosA;
      void this.fitDistance;
    } else if (!this.reducedMotion) {
      if (this.shakeTimer > 0) {
        this.shakeTimer = Math.max(0, this.shakeTimer - dt);
        const progress = 1 - this.shakeTimer / SHAKE_DURATION_S;
        const decay = Math.exp(-progress * 5.2);
        const amp = SHAKE_PEAK_WU * decay;
        const ox = Math.sin(progress * Math.PI * 9) * amp;
        const oz = Math.cos(progress * Math.PI * 7.5) * amp * 0.75;
        this.tempVec.x += ox;
        this.tempVec.z += oz;
        this.camTargetVec.x += ox * 0.35;
        this.camTargetVec.z += oz * 0.35;
      }
      this.tempVec.x += this.kickX;
      this.tempVec.z += this.kickZ;
    }

    this.camera.position.copy(this.tempVec);
    this.camera.lookAt(this.camTargetVec);

    if (this.pendingAnimCallback) {
      this.activeMoveTimer -= dt;
      if (this.activeMoveTimer <= 0) {
        for (const m of this.motions.values()) {
          if (m.pendingMerge && !m.pendingMerge.impacted) {
            this.triggerMergeImpact(m);
          }
        }
        this.pendingAnimCallback = false;
        this.mergeImpactCallback = null;
        const cb = this.animationDoneCallback;
        this.animationDoneCallback = null;
        cb?.();
      }
    }

    this.renderer.render(this.scene, this.camera);
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.animationDoneCallback = null;
    this.pendingAnimCallback = false;
    this.calloutListener = null;
    this.renderer.setAnimationLoop(null);
    window.removeEventListener('resize', this.onResizeBound);
    document.removeEventListener('visibilitychange', this.onVisibilityBound);
    this.timer.dispose();
    this.board.dispose();
    disposeTree(this.scene);
    this.envRT.dispose();
    this.backdrop.dispose();
    this.renderer.dispose();
  }
}
