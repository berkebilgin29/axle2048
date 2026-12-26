import * as THREE from 'three';
import type { BoardThemeId, Orientation, TileFinishId } from '../contracts/index.ts';

/** 8 architectural studio tabletop editions (6 sunlit daylight + 2 dark anodized studio). */
export const THEMES = {
  nordic_oak: {
    bg: '#E8E4DC',
    frame: '#CFAF87',
    dark: '#A9875E',
    light: '#E3CAA6',
    a: '#E6E0D6',
    b: '#DDD7CC',
    grout: '#B8AFA1',
    lip: '#C4B9A8',
    surface: '#FAF9F5',
    ink: '#18191D',
  },
  kyoto_slate: {
    bg: '#E0E6E1',
    frame: '#3A4340',
    dark: '#272E2C',
    light: '#525E5A',
    a: '#DCE3DD',
    b: '#D2DBD4',
    grout: '#96A39C',
    lip: '#A9B6AF',
    surface: '#F7F9F7',
    ink: '#18211E',
  },
  terracotta_sun: {
    bg: '#ECE3D9',
    frame: '#B85D43',
    dark: '#8C402B',
    light: '#CF7A60',
    a: '#EAE0D5',
    b: '#E1D5C8',
    grout: '#B9A393',
    lip: '#C7B2A2',
    surface: '#FAF7F3',
    ink: '#291A16',
  },
  walnut_brass: {
    bg: '#E8E2D8',
    frame: '#593C2A',
    dark: '#3C2618',
    light: '#78543D',
    a: '#E5DDD1',
    b: '#DCD3C5',
    grout: '#A89989',
    lip: '#B8A998',
    surface: '#FAF8F4',
    ink: '#211812',
  },
  aegean_marble: {
    bg: '#E5EBF1',
    frame: '#F2F4F7',
    dark: '#C9D2DC',
    light: '#FFFFFF',
    a: '#DDE5EE',
    b: '#D3DDE8',
    grout: '#A6B5C6',
    lip: '#BCC9D8',
    surface: '#FAFBFD',
    ink: '#17202B',
  },
  midnight_plum: {
    bg: '#221F29',
    frame: '#342F3E',
    dark: '#221E2A',
    light: '#4C455B',
    a: '#282431',
    b: '#221F2B',
    grout: '#17141E',
    lip: '#1D1A26',
    surface: '#24262E',
    ink: '#F4F3EE',
  },
  amber_sand: {
    bg: '#EBE3D3',
    frame: '#8E643E',
    dark: '#664527',
    light: '#AE8055',
    a: '#E8DFCE',
    b: '#DFD5C2',
    grout: '#B5A48B',
    lip: '#C4B39A',
    surface: '#FAF8F2',
    ink: '#241B12',
  },
  grand_obsidian: {
    bg: '#1A1B1F',
    frame: '#2B2D34',
    dark: '#191A1F',
    light: '#434650',
    a: '#1F2127',
    b: '#1A1C21',
    grout: '#111216',
    lip: '#16181D',
    surface: '#24262E',
    ink: '#F4F3EE',
  },
} as const;

export type Theme = typeof THEMES[BoardThemeId];
export const ROUGHNESS = { matte_ceramic: 0.82, brushed_porcelain: 0.52, glazed_stone: 0.30 } as const;

/** Canonical chapter -> architectural tabletop world mapping (8 chapters = 8 studio editions). */
export const CHAPTER_WORLDS: Readonly<Record<1 | 2 | 3 | 4 | 5 | 6 | 7 | 8, {
  themeId: BoardThemeId;
  worldName: string;
  chapterTitle: string;
  roman: string;
  seal: string;
  ribbon: string;
}>> = {
  1: { themeId: 'nordic_oak', worldName: 'Stüdyo Meşe', chapterTitle: 'İlk Adım', roman: '01', seal: 'compass', ribbon: '#C49F72' },
  2: { themeId: 'kyoto_slate', worldName: 'Kyoto Taş', chapterTitle: 'Kavşak', roman: '02', seal: 'cross', ribbon: '#485954' },
  3: { themeId: 'terracotta_sun', worldName: 'Kiremit Atölye', chapterTitle: 'Kesişim', roman: '03', seal: 'gate', ribbon: '#B85D43' },
  4: { themeId: 'walnut_brass', worldName: 'Ceviz & Pirinç', chapterTitle: 'Zincir', roman: '04', seal: 'chain', ribbon: '#6D4A34' },
  5: { themeId: 'aegean_marble', worldName: 'Ege Mermeri', chapterTitle: 'Düğüm', roman: '05', seal: 'knot', ribbon: '#5E82AB' },
  6: { themeId: 'midnight_plum', worldName: 'Gece Stüdyosu', chapterTitle: 'Çift Eksen', roman: '06', seal: 'twin', ribbon: '#6E5A94' },
  7: { themeId: 'amber_sand', worldName: 'Kum Taşı', chapterTitle: 'Labirent', roman: '07', seal: 'maze', ribbon: '#A67A4B' },
  8: { themeId: 'grand_obsidian', worldName: 'Anodize Grafit', chapterTitle: 'Büyük Usta', roman: '08', seal: 'crown', ribbon: '#E84C22' },
};

/** Subtle per-world 3-light studio rig tinting (+0 lights, +0 draw calls). */
export const THEME_LIGHTS: Record<BoardThemeId, { key: string; fill: string; hemiGround: string }> = {
  nordic_oak: { key: '#FFF9F0', fill: '#DDE8F5', hemiGround: '#C9C2B6' },
  kyoto_slate: { key: '#FAFDFB', fill: '#D8E8E2', hemiGround: '#B8C4BE' },
  terracotta_sun: { key: '#FFF7EE', fill: '#F0DDD1', hemiGround: '#CBB8AA' },
  walnut_brass: { key: '#FFF6E8', fill: '#E5DDD0', hemiGround: '#C2B6A8' },
  aegean_marble: { key: '#FFFFFF', fill: '#D6E4F5', hemiGround: '#BCC7D4' },
  midnight_plum: { key: '#F5EEFF', fill: '#A89CC7', hemiGround: '#3E384D' },
  amber_sand: { key: '#FFF6E6', fill: '#E6DEC8', hemiGround: '#C5B8A2' },
  grand_obsidian: { key: '#F8F9FC', fill: '#B8C2D4', hemiGround: '#353842' },
};

/** Clean photographic architectural desk surfaces per edition (+0 draw calls as scene.background). */
export const BACKDROPS: Record<BoardThemeId, { center: string; mid: string; edge: string; dark: boolean }> = {
  nordic_oak: { center: '#F2EFE8', mid: '#E8E4DC', edge: '#D8D2C6', dark: false },
  kyoto_slate: { center: '#EAEFE9', mid: '#E0E6E1', edge: '#CED7D0', dark: false },
  terracotta_sun: { center: '#F5EDE4', mid: '#ECE3D9', edge: '#DDD0C2', dark: false },
  walnut_brass: { center: '#F1ECE3', mid: '#E8E2D8', edge: '#D7CEC0', dark: false },
  aegean_marble: { center: '#EFF3F7', mid: '#E5EBF1', edge: '#D2DCE7', dark: false },
  midnight_plum: { center: '#2E2A38', mid: '#221F29', edge: '#141219', dark: true },
  amber_sand: { center: '#F4EDE0', mid: '#EBE3D3', edge: '#DBD0BC', dark: false },
  grand_obsidian: { center: '#25272E', mid: '#1A1B1F', edge: '#101114', dark: true },
};

export function createBackdropTexture(themeId: BoardThemeId): THREE.CanvasTexture {
  const { center, mid, edge, dark } = BACKDROPS[themeId];
  const ctx = surface(512, 512);
  // Soft overhead photographic softbox studio falloff (ZERO grid, ZERO floating border!)
  const grad = ctx.createRadialGradient(246, 214, 24, 256, 256, 375);
  grad.addColorStop(0, center);
  grad.addColorStop(0.55, mid);
  grad.addColorStop(1, edge);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle architectural matte paper / fine stone micro-grain
  const roll = random(themeId.length * 997 + 42);
  ctx.fillStyle = dark ? 'rgba(255, 255, 255, 0.022)' : 'rgba(24, 25, 29, 0.022)';
  for (let i = 0; i < 4200; i++) {
    ctx.fillRect(roll() * 512, roll() * 512, 1.4, 1.4);
  }
  ctx.fillStyle = dark ? 'rgba(0, 0, 0, 0.04)' : 'rgba(255, 255, 255, 0.05)';
  for (let i = 0; i < 2200; i++) {
    ctx.fillRect(roll() * 512, roll() * 512, 1.2, 1.2);
  }

  return texture(ctx, 1);
}

/** Curated designer matte-resin & painted-wood architectural tile palette (zero neon plastic). */
const TILE_COLORS: ReadonlyArray<readonly [body: string, top: string, ink: string]> = [
  ['#D8D1C4', '#F7F4ED', '#1E1F24'], // 2    — Warm Matte Bone
  ['#537D61', '#73A282', '#FFFFFF'], // 4    — Eucalyptus Sage
  ['#B84B2D', '#E26C48', '#FFFFFF'], // 8    — Signal Terracotta
  ['#28528A', '#3E74BA', '#FFFFFF'], // 16   — Cobalt Ceramic
  ['#AB7316', '#D99A2B', '#FFFFFF'], // 32   — Warm Ochre
  ['#1E6666', '#2F8C8B', '#FFFFFF'], // 64   — Deep Slate Teal
  ['#5B3875', '#7E549C', '#FFFFFF'], // 128  — Muted Plum
  ['#962724', '#C6413C', '#FFFFFF'], // 256  — Crimson Lacquer
  ['#222F57', '#394B80', '#FFFFFF'], // 512  — Midnight Indigo
  ['#181A20', '#2D303A', '#F0C44D'], // 1024 — Anodized Graphite Gold
];

export function getBlockPalette(value: number, target = false) {
  if (target) {
    return { body: '#C48E1A', top: '#F2BE42', ink: '#231908' };
  }
  const exp = Math.max(1, Math.round(Math.log2(Math.max(2, value))));
  const idx = (exp - 1) % TILE_COLORS.length;
  const [body, top, ink] = TILE_COLORS[idx];
  return { body, top, ink };
}

type Pen = CanvasRenderingContext2D;

function surface(width: number, height = width): Pen {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas.getContext('2d')!;
}

function texture(ctx: Pen, anisotropy = 4): THREE.CanvasTexture {
  const map = new THREE.CanvasTexture(ctx.canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = anisotropy;
  return map;
}

function random(seed: number) {
  return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
}

/** 1024×1024 architectural milled wood / honed stone / anodized frame texture. */
export function createOakTexture(theme: Theme, anisotropy = 4): THREE.CanvasTexture {
  const size = 1024;
  const ctx = surface(size);
  const roll = random(2048);
  ctx.fillStyle = theme.frame;
  ctx.fillRect(0, 0, size, size);

  // Subtle natural tonal banding
  for (let i = 0; i < 8; i++) {
    const y = roll() * size;
    const bandH = 36 + roll() * 68;
    ctx.fillStyle = i % 2 === 0 ? theme.light : theme.dark;
    ctx.globalAlpha = 0.032 + roll() * 0.02;
    ctx.fillRect(0, y, size, bandH);
  }

  // Fine directional grain fibers (restrained, natural)
  for (let i = 0; i < 56; i++) {
    const baseY = (i / 56) * size + (roll() - 0.5) * 12;
    const phase = roll() * Math.PI * 2;
    ctx.beginPath();
    for (let x = 0; x <= size; x += 14) {
      const t = (x / size) * Math.PI * 2;
      const y = baseY + 3.2 * Math.sin(t + phase) + 1.1 * Math.cos(2 * t - phase);
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = i % 3 === 0 ? theme.light : theme.dark;
    ctx.globalAlpha = 0.042 + roll() * 0.038;
    ctx.lineWidth = 1.0 + roll() * 1.4;
    ctx.stroke();
  }

  // Fine satin micro-texture speckle
  ctx.globalAlpha = 0.025;
  ctx.fillStyle = theme.dark;
  for (let i = 0; i < 2200; i++) {
    ctx.fillRect(roll() * size, roll() * size, 1.8, 1.8);
  }
  ctx.globalAlpha = 1;

  const map = texture(ctx, anisotropy);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  return map;
}

/** 256×256 procedural tileable bump map per finish. */
export function createSurfaceBumpTexture(finish: TileFinishId): THREE.CanvasTexture {
  const ctx = surface(256);
  const roll = random(finish === 'matte_ceramic' ? 101 : finish === 'brushed_porcelain' ? 202 : 303);
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);

  if (finish === 'matte_ceramic') {
    for (let i = 0; i < 2400; i++) {
      const v = 120 + Math.floor(roll() * 16);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(roll() * 256, roll() * 256, 1.8, 1.8);
    }
  } else if (finish === 'brushed_porcelain') {
    for (let i = 0; i < 320; i++) {
      const v = 114 + Math.floor(roll() * 28);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(0, roll() * 256, 256, 1.0);
    }
  } else {
    const g = ctx.createRadialGradient(128, 128, 10, 128, 128, 150);
    g.addColorStop(0, '#848484');
    g.addColorStop(1, '#7C7C7C');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
  }

  const map = new THREE.CanvasTexture(ctx.canvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  return map;
}

/** Harmonious milled architectural track pocket (neutral tintable base — zero harsh white glare). */
export function trackTexture(anisotropy = 4): THREE.CanvasTexture {
  const ctx = surface(256);
  // Subtle recessed directional shade (tinted by instanced theme.a / theme.b)
  const g = ctx.createLinearGradient(0, 0, 256, 256);
  g.addColorStop(0, '#F0F0F0');
  g.addColorStop(0.55, '#FAFAFA');
  g.addColorStop(1, '#FFFFFF');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);

  // Delicate top-left recessed pocket lip shadow
  ctx.strokeStyle = 'rgba(20, 22, 26, 0.08)';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, 250, 250);

  // Precision milled center alignment dot (Muji / Braun tabletop craft)
  ctx.fillStyle = 'rgba(20, 22, 26, 0.09)';
  ctx.beginPath();
  ctx.arc(128, 128, 5, 0, Math.PI * 2);
  ctx.fill();

  return texture(ctx, anisotropy);
}

/** Two-layer studio ambient occlusion + soft directional drop shadow beneath board & pieces. */
export function shadowTexture(board: boolean): THREE.CanvasTexture {
  const ctx = surface(256);
  ctx.clearRect(0, 0, 256, 256);

  // Layer 1: Wide soft studio ambient penumbra
  ctx.save();
  ctx.shadowColor = board ? 'rgba(18, 19, 24, 0.34)' : 'rgba(18, 19, 24, 0.36)';
  ctx.shadowBlur = board ? 28 : 16;
  ctx.fillStyle = board ? 'rgba(18, 19, 24, 0.24)' : 'rgba(18, 19, 24, 0.28)';
  ctx.beginPath();
  ctx.roundRect(34, 34, 188, 188, board ? 24 : 34);
  ctx.fill();
  ctx.restore();

  // Layer 2: Tight dark contact AO right under the object footprint
  ctx.save();
  ctx.shadowColor = board ? 'rgba(14, 15, 20, 0.44)' : 'rgba(14, 15, 20, 0.48)';
  ctx.shadowBlur = board ? 10 : 7;
  ctx.fillStyle = board ? 'rgba(14, 15, 20, 0.38)' : 'rgba(14, 15, 20, 0.40)';
  ctx.beginPath();
  ctx.roundRect(44, 44, 168, 168, board ? 20 : 30);
  ctx.fill();
  ctx.restore();

  return texture(ctx, 1);
}

function crown(ctx: Pen, x: number, y: number, ink: string, sweep: number) {
  ctx.save();
  ctx.translate(x, y);
  // Minimal geometric studio crown (3 crisp peaks + base bar, no cartoon stroke)
  ctx.beginPath();
  ctx.moveTo(-15, 7);
  ctx.lineTo(-17, -7);
  ctx.lineTo(-7, 0);
  ctx.lineTo(0, -11);
  ctx.lineTo(7, 0);
  ctx.lineTo(17, -7);
  ctx.lineTo(15, 7);
  ctx.closePath();
  ctx.fillStyle = ink;
  ctx.fill();

  ctx.fillRect(-15, 10, 30, 3);

  if (sweep >= 0) {
    ctx.clip();
    ctx.globalAlpha = 0.45 * Math.sin(sweep * Math.PI);
    ctx.fillStyle = '#FFFDF5';
    ctx.transform(1, 0, -0.25, 1, sweep * 56 - 28, 0);
    ctx.fillRect(-3, -14, 6, 28);
  }
  ctx.restore();
}

/** Minimalist machined exit channel with crisp signal-orange/gold directional chevron. */
export function createGateSpillTexture(): THREE.CanvasTexture {
  const ctx = surface(256, 256);
  ctx.clearRect(0, 0, 256, 256);

  // Subtle recessed exit track fade
  const runway = ctx.createLinearGradient(0, 24, 0, 256);
  runway.addColorStop(0, 'rgba(232, 76, 34, 0)');
  runway.addColorStop(0.55, 'rgba(232, 76, 34, 0.08)');
  runway.addColorStop(1, 'rgba(232, 76, 34, 0.18)');
  ctx.fillStyle = runway;
  ctx.beginPath();
  ctx.roundRect(30, 24, 196, 224, 18);
  ctx.fill();

  // Crisp precision threshold hairline
  ctx.fillStyle = 'rgba(232, 76, 34, 0.72)';
  ctx.beginPath();
  ctx.roundRect(38, 226, 180, 6, 3);
  ctx.fill();

  // Precision double minimalist chevron pointing UP out of the exit slot
  ctx.strokeStyle = '#E84C22';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  ctx.beginPath();
  ctx.moveTo(92, 168);
  ctx.lineTo(128, 132);
  ctx.lineTo(164, 168);
  ctx.stroke();

  ctx.globalAlpha = 0.45;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(104, 126);
  ctx.lineTo(128, 102);
  ctx.lineTo(152, 126);
  ctx.stroke();
  ctx.globalAlpha = 1;

  return texture(ctx, 4);
}

export function gateTexture(): THREE.CanvasTexture {
  return createGateSpillTexture();
}

/** Crisp warm studio starburst flare for merge impact. */
export function createStarburstTexture(): THREE.CanvasTexture {
  const ctx = surface(256, 256);
  ctx.clearRect(0, 0, 256, 256);

  const halo = ctx.createRadialGradient(128, 128, 4, 128, 128, 120);
  halo.addColorStop(0, 'rgba(255, 253, 245, 0.96)');
  halo.addColorStop(0.22, 'rgba(255, 222, 130, 0.78)');
  halo.addColorStop(0.5, 'rgba(232, 124, 52, 0.22)');
  halo.addColorStop(1, 'rgba(232, 124, 52, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, 256, 256);

  ctx.save();
  ctx.translate(128, 128);
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    const len = 108;
    const width = 4.5;
    const ray = ctx.createLinearGradient(0, 0, len, 0);
    ray.addColorStop(0, 'rgba(255, 253, 245, 0.95)');
    ray.addColorStop(0.45, 'rgba(255, 215, 110, 0.42)');
    ray.addColorStop(1, 'rgba(255, 190, 60, 0)');
    ctx.fillStyle = ray;
    ctx.beginPath();
    ctx.moveTo(0, -width);
    ctx.lineTo(len, 0);
    ctx.lineTo(0, width);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  return texture(ctx, 1);
}

/** Paints an architectural matte-resin / painted-wood block face with Plus Jakarta Sans numerals & milled notches. */
export function paintFace(
  ctx: Pen,
  value: number,
  axis: Orientation,
  target: boolean,
  finish: TileFinishId,
  sweep = -1,
) {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  const { top, body, ink } = getBlockPalette(value, target);
  const isLightInk = ink.startsWith('#F') || ink.startsWith('#f');

  // Subtle matte studio illumination falloff (no cartoon plastic gloss!)
  const baseGrad = ctx.createLinearGradient(0, 0, 0, h);
  baseGrad.addColorStop(0, top);
  baseGrad.addColorStop(0.84, top);
  baseGrad.addColorStop(1, body);
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, w, h);

  // Subtle physical surface micro-grain so tiles read as tactile matte resin/wood
  const roll = random(value * 31 + (axis === 'H' ? 7 : 13));
  ctx.fillStyle = isLightInk ? 'rgba(255, 255, 255, 0.025)' : 'rgba(20, 22, 26, 0.022)';
  for (let i = 0; i < 650; i++) {
    ctx.fillRect(roll() * w, roll() * h, 1.5, 1.5);
  }

  ctx.save();
  if (axis === 'V') ctx.transform(0, 1, -1, 0, 256, 0);

  // Hairline precision chamfer highlight around top perimeter
  ctx.strokeStyle = isLightInk ? 'rgba(255, 255, 255, 0.16)' : 'rgba(255, 255, 255, 0.45)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(14, 14, 484, 228, 34);
  ctx.stroke();

  // Target piece: refined precision inlaid bronze accent bars near ends (replaces loud red racing stripes)
  if (target) {
    ctx.fillStyle = 'rgba(35, 25, 8, 0.22)';
    ctx.beginPath();
    ctx.roundRect(96, 36, 5, 184, 2.5);
    ctx.roundRect(411, 36, 5, 184, 2.5);
    ctx.fill();
  }

  // Minimal machined directional chevron notches at axis ends (clear axis-lock affordance, industrial craft)
  ctx.strokeStyle = isLightInk ? 'rgba(255, 255, 255, 0.62)' : 'rgba(30, 31, 36, 0.42)';
  ctx.lineWidth = 6.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Left chevron ‹
  ctx.beginPath();
  ctx.moveTo(68, 108);
  ctx.lineTo(48, 128);
  ctx.lineTo(68, 148);
  ctx.stroke();

  // Right chevron ›
  ctx.beginPath();
  ctx.moveTo(444, 108);
  ctx.lineTo(464, 128);
  ctx.lineTo(444, 148);
  ctx.stroke();

  if (finish === 'brushed_porcelain') {
    const brushRoll = random(42);
    for (let i = 0; i < 110; i++) {
      ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.035)';
      ctx.fillRect(brushRoll() * 240, brushRoll() * 256, 54 + brushRoll() * 360, 1.1);
    }
  }
  ctx.restore();

  // Crisp architectural Plus Jakarta Sans numeral (ZERO cartoon black stroke!)
  const label = String(value);
  let size = label.length <= 2 ? 116 : label.length === 3 ? 92 : 70;
  do {
    ctx.font = `700 ${size--}px "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif`;
  } while (ctx.measureText(label).width > (axis === 'H' ? 512 * 0.46 : 256 * 0.68) && size > 1);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  const m = ctx.measureText(label);
  const cx = w / 2;
  const cy = (h + m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2 + (target ? 14 : 2);

  // Ultra-subtle engraved/inlaid micro-depth shadow (1.5px, completely clean)
  ctx.fillStyle = isLightInk ? 'rgba(14, 16, 22, 0.18)' : 'rgba(255, 255, 255, 0.45)';
  ctx.fillText(label, cx, cy + 2);
  ctx.fillStyle = ink;
  ctx.fillText(label, cx, cy);

  if (target) {
    crown(ctx, w / 2, h / 2 - 74, ink, sweep);
  }
}

export function createBlockTopTexture(
  value: number,
  axis: Orientation,
  target: boolean,
  finish: TileFinishId,
  anisotropy = 4,
): THREE.CanvasTexture {
  const ctx = axis === 'H' ? surface(512, 256) : surface(256, 512);
  paintFace(ctx, value, axis, target, finish);
  return texture(ctx, anisotropy);
}
