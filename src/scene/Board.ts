import * as T from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Block, BoardThemeId, Orientation, TileFinishId } from '../contracts/index.ts';
import {
  ROUGHNESS,
  THEMES,
  createBlockTopTexture,
  createGateSpillTexture,
  createOakTexture,
  createSurfaceBumpTexture,
  getBlockPalette,
  paintFace,
  shadowTexture,
  trackTexture,
} from './textures.ts';

const CAPACITY = 25;
const BLOCK_H = 0.44;

function rounded(width: number, depth: number, radius: number) {
  const x = width / 2;
  const z = depth / 2;
  const r = Math.min(radius, x * 0.9, z * 0.9);
  const s = new T.Shape();
  s.moveTo(r - x, -z);
  s.lineTo(x - r, -z);
  s.quadraticCurveTo(x, -z, x, r - z);
  s.lineTo(x, z - r);
  s.quadraticCurveTo(x, z, x - r, z);
  s.lineTo(r - x, z);
  s.quadraticCurveTo(-x, z, -x, z - r);
  s.lineTo(-x, r - z);
  s.quadraticCurveTo(-x, -z, r - x, -z);
  return s;
}

/** Smooth beveled solid with welded vertices & averaged bevel normals (zero faceted seams). */
function solid(
  w: number,
  d: number,
  h: number,
  radius: number,
  opts: { bevelSize?: number; bevelThickness?: number; curveSegments?: number; bevelSegments?: number; worldUv?: boolean } = {},
) {
  const b = opts.bevelSize ?? 0.056;
  const thickness = opts.bevelThickness ?? 0.068;
  const raw = new T.ExtrudeGeometry(rounded(w - b * 2, d - b * 2, Math.max(0.02, radius - b)), {
    depth: Math.max(0.01, h - thickness * 2),
    bevelThickness: thickness,
    bevelSize: b,
    bevelSegments: opts.bevelSegments ?? 4,
    curveSegments: opts.curveSegments ?? 10,
    steps: 1,
  });
  raw.rotateX(-Math.PI / 2).translate(0, thickness, 0);
  raw.deleteAttribute('normal');
  const geo = mergeVertices(raw, 1e-4);
  raw.dispose();
  geo.computeVertexNormals();

  const { position, uv } = geo.attributes;
  if (opts.worldUv) {
    for (let i = 0; i < position.count; i++) {
      uv.setXY(i, position.getX(i) * 0.22, position.getZ(i) * 0.22);
    }
  } else {
    for (let i = 0; i < position.count; i++) {
      uv.setXY(i, 0.5 + position.getX(i) / w, 0.5 - position.getZ(i) / d);
    }
  }
  return geo;
}

function faceGeometry(w: number, d: number) {
  const geo = new T.ShapeGeometry(rounded(w, d, 0.13), 10);
  const { position, uv } = geo.attributes;
  for (let i = 0; i < position.count; i++) {
    uv.setXY(i, 0.5 + position.getX(i) / w, 0.5 + position.getY(i) / d);
  }
  return geo.rotateX(-Math.PI / 2);
}

/** Continuous molded board-game tray frame with carved top exit notch. */
function buildTrayFrame() {
  const outerShape = rounded(5.72, 5.72, 0.28);
  const innerHole = rounded(5.02, 5.02, 0.08);
  outerShape.holes.push(innerHole);

  const baseRingRaw = new T.ExtrudeGeometry(outerShape, {
    depth: 0.28,
    bevelThickness: 0.04,
    bevelSize: 0.04,
    bevelSegments: 3,
    curveSegments: 10,
    steps: 1,
  });
  baseRingRaw.rotateX(-Math.PI / 2).translate(0, -0.34, 0);
  baseRingRaw.deleteAttribute('normal');
  const baseRing = mergeVertices(baseRingRaw, 1e-4);
  baseRingRaw.dispose();
  baseRing.computeVertexNormals();

  const outer = 2.86;
  const inner = 2.51;
  const notchHalf = 0.54;
  const cShape = new T.Shape();
  cShape.moveTo(notchHalf, outer);
  cShape.lineTo(outer - 0.26, outer);
  cShape.quadraticCurveTo(outer, outer, outer, outer - 0.26);
  cShape.lineTo(outer, -outer + 0.26);
  cShape.quadraticCurveTo(outer, -outer, outer - 0.26, -outer);
  cShape.lineTo(-outer + 0.26, -outer);
  cShape.quadraticCurveTo(-outer, -outer, -outer, -outer + 0.26);
  cShape.lineTo(-outer, outer - 0.26);
  cShape.quadraticCurveTo(-outer, outer, -outer + 0.26, outer);
  cShape.lineTo(-notchHalf, outer);
  cShape.lineTo(-notchHalf, inner);
  cShape.lineTo(-inner + 0.06, inner);
  cShape.quadraticCurveTo(-inner, inner, -inner, inner - 0.06);
  cShape.lineTo(-inner, -inner + 0.06);
  cShape.quadraticCurveTo(-inner, -inner, -inner + 0.06, -inner);
  cShape.lineTo(inner - 0.06, -inner);
  cShape.quadraticCurveTo(inner, -inner, inner, -inner + 0.06);
  cShape.lineTo(inner, inner - 0.06);
  cShape.quadraticCurveTo(inner, inner, inner - 0.06, inner);
  cShape.lineTo(notchHalf, inner);
  cShape.closePath();

  const upperRaw = new T.ExtrudeGeometry(cShape, {
    depth: 0.34,
    bevelThickness: 0.048,
    bevelSize: 0.042,
    bevelSegments: 4,
    curveSegments: 10,
    steps: 1,
  });
  upperRaw.rotateX(-Math.PI / 2).translate(0, -0.24, 0);
  upperRaw.deleteAttribute('normal');
  const upper = mergeVertices(upperRaw, 1e-4);
  upperRaw.dispose();
  upper.computeVertexNormals();

  const merged = mergeGeometries([baseRing, upper]);
  baseRing.dispose();
  upper.dispose();
  const { position, uv } = merged.attributes;
  for (let i = 0; i < position.count; i++) {
    uv.setXY(i, position.getX(i) * 0.22 + 0.5, position.getZ(i) * 0.22 + 0.5);
  }
  return merged;
}

const plane = (w: number, d: number) => new T.PlaneGeometry(w, d).rotateX(-Math.PI / 2);

const basicShadow = (board: boolean) =>
  new T.MeshBasicMaterial({
    map: shadowTexture(board),
    transparent: true,
    depthWrite: false,
    opacity: board ? 0.54 : 0.62,
  });

export function anchor(b: Pick<Block, 'row' | 'col' | 'orientation'>) {
  return new T.Vector3(
    b.col - 2 + (b.orientation === 'H' ? 0.5 : 0),
    0.012,
    b.row - 2 + (b.orientation === 'V' ? 0.5 : 0),
  );
}

export interface Pose {
  block: Block;
  at: T.Vector3;
  x: number;
  z: number;
  flash: boolean;
  tiltX?: number;
  tiltZ?: number;
}

interface LabelEntry {
  mat: T.MeshPhysicalMaterial;
  value: number;
  axis: Orientation;
  target: boolean;
}

export class Board {
  readonly root = new T.Group();
  readonly gate = new T.Group();
  readonly glow: T.MeshBasicMaterial;
  private readonly oak = new T.MeshPhysicalMaterial({
    roughness: 0.64,
    metalness: 0.02,
    clearcoat: 0.08,
    clearcoatRoughness: 0.45,
    envMapIntensity: 0.58,
    bumpScale: 0.0024,
  });
  private readonly cap: T.Mesh;
  private readonly grout = new T.MeshStandardMaterial({ roughness: 0.88, envMapIntensity: 0.30 });
  private readonly lip = new T.MeshStandardMaterial({ roughness: 0.80, envMapIntensity: 0.38 });
  private readonly trackMat: T.MeshPhysicalMaterial;
  private readonly track: T.InstancedMesh;
  private readonly ceramic = new T.MeshPhysicalMaterial({
    roughness: 0.82,
    metalness: 0,
    clearcoat: 0.12,
    clearcoatRoughness: 0.42,
    envMapIntensity: 0.65,
    bumpScale: 0.0035,
  });
  private readonly bodies: { H: T.InstancedMesh; V: T.InstancedMesh };
  private readonly shadows = new T.InstancedMesh(plane(1, 1), basicShadow(false), CAPACITY);
  private readonly tops = { H: faceGeometry(1.78, 0.78), V: faceGeometry(0.78, 1.78) };
  private readonly faces: T.Mesh<T.BufferGeometry, T.MeshPhysicalMaterial>[] = [];
  private readonly labels = new Map<string, LabelEntry>();
  private readonly dummy = new T.Object3D();
  private readonly color = new T.Color();
  private readonly pylonMat = new T.MeshPhysicalMaterial({
    color: '#E84C22',
    roughness: 0.42,
    metalness: 0.04,
    clearcoat: 0.18,
    clearcoatRoughness: 0.38,
  });
  private readonly brassMat = new T.MeshPhysicalMaterial({
    color: '#A7ABB3',
    emissive: '#000000',
    emissiveIntensity: 0,
    roughness: 0.36,
    metalness: 0.55,
    clearcoat: 0.25,
  });
  private readonly maxAnisotropy: number;
  private finish?: TileFinishId;
  private theme?: BoardThemeId;
  private lastSweep = -1;
  private crown?: { map: T.CanvasTexture; value: number; axis: Orientation };

  constructor(maxAnisotropy = 4) {
    this.maxAnisotropy = maxAnisotropy;

    // Grounded architectural studio drop shadow
    const shadow = new T.Mesh(plane(7.15, 7.15), basicShadow(true));
    shadow.position.set(0.10, -0.39, 0.18);

    // Subtle matte grain bump on board frame
    this.oak.bumpMap = createSurfaceBumpTexture('matte_ceramic');

    // Continuous milled tray frame
    const frame = new T.Mesh(buildTrayFrame(), this.oak);

    // 4 tiny flush machined stainless alignment pins (Dieter Rams / Teenage Engineering craft)
    const rivetGeo = new T.CylinderGeometry(0.042, 0.042, 0.022, 16);
    const rivets = new T.InstancedMesh(rivetGeo, this.brassMat, 4);
    const rm = new T.Matrix4();
    const cornerCoords = [
      [-2.69, -2.69],
      [2.69, -2.69],
      [-2.69, 2.69],
      [2.69, 2.69],
    ] as const;
    cornerCoords.forEach(([rx, rz], idx) => {
      rm.makeTranslation(rx, 0.142, rz);
      rivets.setMatrixAt(idx, rm);
    });
    rivets.instanceMatrix.needsUpdate = true;

    // Seamless closing cap for Endless mode
    const capGeo = solid(1.16, 0.35, 0.44, 0.08, {
      bevelSize: 0.036,
      bevelThickness: 0.044,
      bevelSegments: 3,
      curveSegments: 6,
      worldUv: true,
    });
    this.cap = new T.Mesh(capGeo, this.oak);
    this.cap.position.set(0, -0.28, -2.685);

    const bed = new T.Mesh(new T.BoxGeometry(5.12, 0.32, 5.12), this.grout);
    bed.position.y = -0.21;
    const edge = new T.Mesh(plane(5.02, 5.02), this.lip);
    edge.position.y = -0.048;

    // 25 sculpted 3D molded track wells
    const cushionGeo = solid(0.92, 0.92, 0.065, 0.13, {
      bevelSize: 0.036,
      bevelThickness: 0.022,
      bevelSegments: 3,
      curveSegments: 6,
    });
    this.trackMat = new T.MeshPhysicalMaterial({
      map: trackTexture(this.maxAnisotropy),
      roughness: 0.78,
      metalness: 0,
      clearcoat: 0.04,
      clearcoatRoughness: 0.55,
      envMapIntensity: 0.42,
    });
    this.track = new T.InstancedMesh(cushionGeo, this.trackMat, 25);

    // Sculpted matte-resin architectural domino bodies (H & V instanced)
    this.bodies = {
      H: new T.InstancedMesh(solid(1.91, 0.91, BLOCK_H, 0.16), this.ceramic, CAPACITY),
      V: new T.InstancedMesh(solid(0.91, 1.91, BLOCK_H, 0.16), this.ceramic, CAPACITY),
    };

    // Precision machined signal-orange exit channel rails (low-profile industrial design)
    const pylonGeo = solid(0.075, 0.34, 0.24, 0.025, {
      bevelSize: 0.014,
      bevelThickness: 0.016,
      bevelSegments: 3,
      curveSegments: 6,
    });
    const pylons = new T.InstancedMesh(pylonGeo, this.pylonMat, 2);
    const pm = new T.Matrix4();
    pm.makeTranslation(-0.555, -0.02, -2.68);
    pylons.setMatrixAt(0, pm);
    pm.makeTranslation(0.555, -0.02, -2.68);
    pylons.setMatrixAt(1, pm);
    pylons.instanceMatrix.needsUpdate = true;

    const pylonCapGeo = new T.CylinderGeometry(0.026, 0.026, 0.02, 14);
    const pylonCaps = new T.InstancedMesh(pylonCapGeo, this.brassMat, 2);
    pm.makeTranslation(-0.555, 0.225, -2.68);
    pylonCaps.setMatrixAt(0, pm);
    pm.makeTranslation(0.555, 0.225, -2.68);
    pylonCaps.setMatrixAt(1, pm);
    pylonCaps.instanceMatrix.needsUpdate = true;

    this.glow = new T.MeshBasicMaterial({
      map: createGateSpillTexture(),
      transparent: true,
      opacity: 0.96,
      depthWrite: false,
    });
    const chute = new T.Mesh(plane(1.16, 1.04), this.glow);
    chute.position.set(0, -0.012, -2.96);
    chute.renderOrder = 3;

    this.gate.add(pylons, pylonCaps, chute);
    this.root.add(shadow, bed, edge, frame, rivets, this.cap, this.track, this.gate);

    for (const mesh of [this.bodies.H, this.bodies.V, this.shadows]) {
      mesh.frustumCulled = false;
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      this.root.add(mesh);
    }

    for (let i = 0; i < CAPACITY; i++) {
      const face = new T.Mesh<T.BufferGeometry, T.MeshPhysicalMaterial>(this.tops.H, this.ceramic);
      face.visible = false;
      this.faces.push(face);
      this.root.add(face);
    }
  }

  style(theme: BoardThemeId, finish: TileFinishId) {
    if (theme !== this.theme) {
      this.theme = theme;
      const p = THEMES[theme];
      this.oak.map?.dispose();
      this.oak.map = createOakTexture(p, this.maxAnisotropy);
      this.oak.needsUpdate = true;
      this.grout.color.set(p.grout);
      this.lip.color.set(p.lip);

      const m = new T.Matrix4();
      for (let i = 0; i < 25; i++) {
        const x = (i % 5) - 2;
        const z = Math.floor(i / 5) - 2;
        m.makeTranslation(x, -0.055, z);
        this.track.setMatrixAt(i, m);
        this.track.setColorAt(i, this.color.set(i % 2 ? p.a : p.b));
      }
      this.track.instanceColor!.needsUpdate = true;
      this.track.instanceMatrix.needsUpdate = true;
    }

    if (finish !== this.finish) {
      this.clearLabels();
      this.finish = finish;
      this.ceramic.roughness = ROUGHNESS[finish];
      this.ceramic.clearcoat = finish === 'glazed_stone' ? 0.68 : finish === 'brushed_porcelain' ? 0.30 : 0.10;
      this.ceramic.clearcoatRoughness = finish === 'glazed_stone' ? 0.14 : finish === 'brushed_porcelain' ? 0.28 : 0.42;
      this.ceramic.envMapIntensity = finish === 'glazed_stone' ? 0.92 : 0.62;
      this.ceramic.bumpMap?.dispose();
      this.ceramic.bumpMap = createSurfaceBumpTexture(finish);
      this.ceramic.bumpScale = finish === 'glazed_stone' ? 0.0012 : 0.0032;
      this.ceramic.needsUpdate = true;
    }
  }

  /** Repaints all cached tile top canvases (called once self-hosted Fredoka font finishes loading). */
  refreshLabels() {
    if (!this.finish) return;
    for (const entry of this.labels.values()) {
      const map = entry.mat.map as T.CanvasTexture | null;
      if (!map) continue;
      const ctx = (map.image as HTMLCanvasElement).getContext('2d');
      if (!ctx) continue;
      paintFace(ctx, entry.value, entry.axis, entry.target, this.finish, -1);
      map.needsUpdate = true;
    }
    this.lastSweep = -1;
  }

  private clearLabels() {
    this.crown = undefined;
    for (const entry of this.labels.values()) {
      entry.mat.map?.dispose();
      entry.mat.dispose();
    }
    this.labels.clear();
  }

  private label(b: Block) {
    const key = b.orientation + b.value + (b.isTarget ? '*' : '');
    let entry = this.labels.get(key);
    if (!entry) {
      const map = createBlockTopTexture(b.value, b.orientation, !!b.isTarget, this.finish!, this.maxAnisotropy);
      const isTarget = Boolean(b.isTarget);
      const mat = new T.MeshPhysicalMaterial({
        map,
        roughness: isTarget ? 0.42 : Math.min(0.68, this.ceramic.roughness),
        metalness: isTarget ? 0.16 : 0.01,
        clearcoat: isTarget ? 0.32 : this.ceramic.clearcoat,
        clearcoatRoughness: isTarget ? 0.28 : this.ceramic.clearcoatRoughness,
        envMapIntensity: isTarget ? 0.82 : this.ceramic.envMapIntensity,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      });
      entry = { mat, value: b.value, axis: b.orientation, target: isTarget };
      this.labels.set(key, entry);
    }
    if (b.isTarget && this.crown?.map !== entry.mat.map) {
      this.crown = { map: entry.mat.map as T.CanvasTexture, value: b.value, axis: b.orientation };
      this.lastSweep = -1;
    }
    return entry.mat;
  }

  light(time: number, reduced: boolean) {
    const pulse = reduced ? 0 : Math.sin((time * Math.PI) / 1.6);
    this.glow.opacity = 0.84 + 0.12 * pulse;

    const t = time % 4;
    if (!this.crown || !this.gate.visible || time - this.lastSweep < 1 / 15) return;
    if ((reduced && this.lastSweep >= 0) || (!reduced && t > 0.7 && this.lastSweep % 4 > 0.7)) return;
    const { map, value, axis } = this.crown;
    const ctx = (map.image as HTMLCanvasElement).getContext('2d')!;
    paintFace(ctx, value, axis, true, this.finish!, reduced ? 0.5 : t / 0.7 <= 1 ? t / 0.7 : -1);
    map.needsUpdate = true;
    this.lastSweep = time;
  }

  setGate(open: boolean) {
    this.gate.visible = open;
    this.cap.visible = !open;
    this.lastSweep = -1;
  }

  draw(poses: Pose[]) {
    const dummy = this.dummy;
    this.bodies.H.count = this.bodies.V.count = 0;
    this.shadows.count = poses.length;

    for (let i = 0; i < this.faces.length; i++) {
      const face = this.faces[i];
      const pose = poses[i];
      face.visible = !!pose;
      if (!pose) continue;

      const { block: b, at, x, z, flash, tiltX = 0, tiltZ = 0 } = pose;
      const bodies = this.bodies[b.orientation];
      dummy.position.copy(at);
      dummy.rotation.set(tiltX, 0, tiltZ);
      dummy.scale.set(x, 1, z);
      dummy.updateMatrix();
      bodies.setMatrixAt(bodies.count, dummy.matrix);
      bodies.setColorAt(
        bodies.count++,
        this.color.set(flash ? '#FFF5B8' : getBlockPalette(b.value, b.isTarget).body),
      );

      face.geometry = this.tops[b.orientation];
      face.material = this.label(b);
      face.position.copy(at);
      face.position.y += BLOCK_H + 0.004;
      face.rotation.set(tiltX, 0, tiltZ);
      face.scale.copy(dummy.scale);

      const lift = Math.max(0, at.y - 0.012);
      const liftScale = 1 + lift * 0.35;
      dummy.rotation.set(0, 0, 0);
      dummy.position.set(at.x - 0.042 - lift * 0.14, 0.011, at.z + 0.062 + lift * 0.16);
      dummy.scale.set(
        x * liftScale * (b.orientation === 'H' ? 2.28 : 1.18),
        1,
        z * liftScale * (b.orientation === 'H' ? 1.18 : 2.28),
      );
      dummy.updateMatrix();
      this.shadows.setMatrixAt(i, dummy.matrix);
    }

    for (const mesh of [this.bodies.H, this.bodies.V, this.shadows]) {
      mesh.visible = mesh.count > 0;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
  }

  dispose() {
    for (const face of this.faces) this.root.remove(face);
    this.clearLabels();
    this.oak.bumpMap?.dispose();
    this.ceramic.bumpMap?.dispose();
    this.ceramic.dispose();
    this.trackMat.map?.dispose();
    this.trackMat.dispose();
    this.pylonMat.dispose();
    this.brassMat.dispose();
    this.tops.H.dispose();
    this.tops.V.dispose();
  }
}

// Shared resources, including hidden pools, are released exactly once.
export function disposeTree(root: T.Object3D) {
  const resources = new Set<{ dispose(): void }>();
  root.traverse((obj) => {
    if (obj instanceof T.InstancedMesh) resources.add(obj);
    if (!(obj instanceof T.Mesh)) return;
    resources.add(obj.geometry);
    resources.add(obj.material);
    if (obj.material.map) resources.add(obj.material.map);
  });
  resources.forEach((resource) => resource.dispose());
  root.clear();
}
