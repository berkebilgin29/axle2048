import * as THREE from 'three';
import type { BoardThemeId, Orientation, TileFinishId } from '../contracts/index.ts';

/** 5 rich Hasbro-inspired physical tabletop board editions. */
export const THEMES = {
  nordic_oak: {
    bg: '#14355E',
    frame: '#2B3442',
    dark: '#1A212B',
    light: '#49586E',
    a: '#EEF2F6',
    b: '#E1E7EF',
    grout: '#9AA8BA',
    lip: '#1D2530',
    surface: '#FFF9EC',
    ink: '#1E2B3A',
  },
  kyoto_slate: {
    bg: '#134632',
    frame: '#273A33',
    dark: '#172520',
    light: '#436156',
    a: '#ECF3EE',
    b: '#DDE9E1',
    grout: '#8CA696',
    lip: '#1A2A24',
    surface: '#FFF9EC',
    ink: '#1B3128',
  },
  terracotta_sun: {
    bg: '#8A1918',
    frame: '#F2E6D2',
    dark: '#CBB99B',
    light: '#FFFDF7',
    a: '#EAE0CE',
    b: '#DFD3BC',
    grout: '#AE9C82',
    lip: '#B39F82',
    surface: '#FFF9EC',
    ink: '#3C1D18',
  },
  walnut_brass: {
    bg: '#331F15',
    frame: '#7D5031',
    dark: '#4D2E19',
    light: '#AB744B',
    a: '#F2E7D8',
    b: '#E6D7C3',
    grout: '#B29B80',
    lip: '#4F311C',
    surface: '#FFF8EC',
    ink: '#2E1D13',
  },
  aegean_marble: {
    bg: '#154587',
    frame: '#EBF1F7',
    dark: '#C1D0E0',
    light: '#FFFFFF',
    a: '#DCE6F2',
    b: '#CEDCEB',
    grout: '#8FA5BF',
    lip: '#B0C2D6',
    surface: '#FFFDF8',
    ink: '#1A2E47',
  },
  midnight_plum: {
    bg: '#24143D',
    frame: '#332A45',
    dark: '#1D162B',
    light: '#5A4A75',
    a: '#F2EDF7',
    b: '#E6DDF0',
    grout: '#9B8AB5',
    lip: '#231A33',
    surface: '#FFF8F5',
    ink: '#2A1842',
  },
  amber_sand: {
    bg: '#704616',
    frame: '#5E341D',
    dark: '#3B1E0E',
    light: '#8F5634',
    a: '#F6EFE2',
    b: '#EBE0CC',
    grout: '#B89E7A',
    lip: '#452412',
    surface: '#FFF9EC',
    ink: '#3B2210',
  },
  grand_obsidian: {
    bg: '#181A20',
    frame: '#21242C',
    dark: '#101217',
    light: '#D4AF37',
    a: '#F0F1F4',
    b: '#E3E5EB',
    grout: '#8B909E',
    lip: '#14161B',
    surface: '#FFFBF0',
    ink: '#1B1D24',
  },
} as const;

export type Theme = typeof THEMES[BoardThemeId];
export const ROUGHNESS = { matte_ceramic: 0.82, brushed_porcelain: 0.52, glazed_stone: 0.30 } as const;

/** Canonical chapter -> physical tabletop world mapping (8 chapters = 8 unique boards!). */
export const CHAPTER_WORLDS: Readonly<Record<1 | 2 | 3 | 4 | 5 | 6 | 7 | 8, {
  themeId: BoardThemeId;
  worldName: string;
  chapterTitle: string;
  roman: string;
  seal: string;
  ribbon: string;
}>> = {
  1: { themeId: 'nordic_oak', worldName: 'Klasik Kutu', chapterTitle: 'İlk Adım', roman: 'I', seal: 'compass', ribbon: '#1F5694' },
  2: { themeId: 'kyoto_slate', worldName: 'Yeşim Masa', chapterTitle: 'Kavşak', roman: 'II', seal: 'cross', ribbon: '#1A6B4A' },
  3: { themeId: 'terracotta_sun', worldName: 'Kırmızı Kutu', chapterTitle: 'Kesişim', roman: 'III', seal: 'gate', ribbon: '#B82522' },
  4: { themeId: 'walnut_brass', worldName: 'Ceviz Atölye', chapterTitle: 'Zincir', roman: 'IV', seal: 'chain', ribbon: '#6E4226' },
  5: { themeId: 'aegean_marble', worldName: 'Kraliyet Mavisi', chapterTitle: 'Düğüm', roman: 'V', seal: 'knot', ribbon: '#1F62B5' },
  6: { themeId: 'midnight_plum', worldName: 'Gece Kulübü', chapterTitle: 'Çift Eksen', roman: 'VI', seal: 'twin', ribbon: '#56298A' },
  7: { themeId: 'amber_sand', worldName: 'Antik Kum', chapterTitle: 'Labirent', roman: 'VII', seal: 'maze', ribbon: '#9C5E1A' },
  8: { themeId: 'grand_obsidian', worldName: 'Şampiyonluk Arenası', chapterTitle: 'Büyük Usta', roman: 'VIII', seal: 'crown', ribbon: '#2A2D36' },
};

/** Subtle per-world 3-light rig tinting (+0 lights, +0 draw calls). */
export const THEME_LIGHTS: Record<BoardThemeId, { key: string; fill: string; hemiGround: string }> = {
  nordic_oak: { key: '#FFF8EC', fill: '#CBE4FF', hemiGround: '#8B9CB5' },
  kyoto_slate: { key: '#F8FFF8', fill: '#C8F0DF', hemiGround: '#7FA394' },
  terracotta_sun: { key: '#FFF5E6', fill: '#FFD8CC', hemiGround: '#A87D75' },
  walnut_brass: { key: '#FFF0D6', fill: '#E8D2BA', hemiGround: '#99806B' },
  aegean_marble: { key: '#FFFFFF', fill: '#C2E0FF', hemiGround: '#8EA6C2' },
  midnight_plum: { key: '#FFF2FF', fill: '#D5C2FF', hemiGround: '#8776A3' },
  amber_sand: { key: '#FFF2D4', fill: '#C8EAE6', hemiGround: '#A38B6D' },
  grand_obsidian: { key: '#FFF7DF', fill: '#D6DEEB', hemiGround: '#7B808C' },
};

/** Rich woven game-table felt / tabletop backdrops per edition (+0 draw calls as scene.background). */
export const BACKDROPS: Record<BoardThemeId, { center: string; mid: string; edge: string; weave: string }> = {
  nordic_oak: { center: '#235996', mid: '#163B69', edge: '#0B1E38', weave: 'rgba(255,255,255,0.032)' },
  kyoto_slate: { center: '#217051', mid: '#144B36', edge: '#0A291D', weave: 'rgba(255,255,255,0.030)' },
  terracotta_sun: { center: '#BF2C28', mid: '#8C1A19', edge: '#520D0D', weave: 'rgba(255,240,215,0.034)' },
  walnut_brass: { center: '#543524', mid: '#362116', edge: '#1C100A', weave: 'rgba(255,228,196,0.030)' },
  aegean_marble: { center: '#256EC9', mid: '#174B91', edge: '#0B2752', weave: 'rgba(255,255,255,0.035)' },
  midnight_plum: { center: '#482873', mid: '#2B174A', edge: '#140926', weave: 'rgba(245,225,255,0.032)' },
  amber_sand: { center: '#A86F2A', mid: '#784A17', edge: '#3F2409', weave: 'rgba(255,242,210,0.034)' },
  grand_obsidian: { center: '#2E313B', mid: '#1B1E26', edge: '#0B0C10', weave: 'rgba(255,220,120,0.036)' },
};

export function createBackdropTexture(themeId: BoardThemeId): THREE.CanvasTexture {
  const { center, mid, edge, weave } = BACKDROPS[themeId];
  const ctx = surface(512, 512);
  // Warm overhead game-table lamp radial pool
  const grad = ctx.createRadialGradient(256, 232, 32, 256, 256, 355);
  grad.addColorStop(0, center);
  grad.addColorStop(0.56, mid);
  grad.addColorStop(1, edge);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle woven baize / game-mat diagonal cloth pattern
  ctx.strokeStyle = weave;
  ctx.lineWidth = 1;
  for (let i = -512; i < 1024; i += 10) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 512, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(i, 512);
    ctx.lineTo(i + 512, 0);
    ctx.stroke();
  }

  // Subtle classic tabletop double-stitched playmat vignette border
  ctx.strokeStyle = 'rgba(255, 240, 200, 0.08)';
  ctx.lineWidth = 2;
  ctx.strokeRect(18, 18, 476, 476);

  return texture(ctx, 1);
}

/** Vibrant glossy molded ABS toy-box colors (Hasbro / ThinkFun Rush Hour palette). */
const TILE_COLORS: ReadonlyArray<readonly [body: string, top: string, ink: string]> = [
  ['#D1BF9F', '#FFF8E8', '#3B2816'], // 2    — Warm Toy Ivory
  ['#168538', '#2EC95A', '#FFFFFF'], // 4    — Hasbro Emerald Green
  ['#C85200', '#FF8A1F', '#FFFFFF'], // 8    — Punchy Tangerine Orange
  ['#1152B3', '#2E8BFF', '#FFFFFF'], // 16   — Connect-4 Cobalt Blue
  ['#6622BF', '#9C52FF', '#FFFFFF'], // 32   — Royal Toy Purple
  ['#007A70', '#00C2B2', '#FFFFFF'], // 64   — Bright Teal Aqua
  ['#A61A18', '#F03E3A', '#FFFFFF'], // 128  — Hasbro Cherry Red
  ['#243288', '#4A5FE0', '#FFFFFF'], // 256  — Deep Indigo
  ['#A41A57', '#F0418C', '#FFFFFF'], // 512  — Berry Magenta
  ['#161A21', '#313946', '#FFD54F'], // 1024 — Obsidian Chrome Gold
];

export function getBlockPalette(value: number, target = false) {
  if (target) {
    return { body: '#C27D00', top: '#FFD038', ink: '#4A2800' };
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

/** 1024×1024 molded ABS / lacquered wood tray texture for world-space frame UVs. */
export function createOakTexture(theme: Theme, anisotropy = 4): THREE.CanvasTexture {
  const size = 1024;
  const ctx = surface(size);
  const roll = random(2048);
  ctx.fillStyle = theme.frame;
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 6; i++) {
    const y = roll() * size;
    const bandH = 44 + roll() * 72;
    ctx.fillStyle = i % 2 === 0 ? theme.light : theme.dark;
    ctx.globalAlpha = 0.045 + roll() * 0.025;
    ctx.fillRect(0, y, size, bandH);
  }

  for (let i = 0; i < 42; i++) {
    const baseY = (i / 42) * size + (roll() - 0.5) * 16;
    const phase = roll() * Math.PI * 2;
    ctx.beginPath();
    for (let x = 0; x <= size; x += 12) {
      const t = (x / size) * Math.PI * 2;
      const y = baseY + 4 * Math.sin(t + phase) + 1.5 * Math.cos(2 * t - phase);
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = i % 3 === 0 ? theme.light : theme.dark;
    ctx.globalAlpha = 0.055 + roll() * 0.05;
    ctx.lineWidth = 1.2 + roll() * 1.8;
    ctx.stroke();
  }

  // Fine injection-molded micro-pebble grain
  ctx.globalAlpha = 0.03;
  ctx.fillStyle = theme.dark;
  for (let i = 0; i < 1600; i++) {
    ctx.fillRect(roll() * size, roll() * size, 2, 2);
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
    for (let i = 0; i < 1800; i++) {
      const v = 118 + Math.floor(roll() * 20);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(roll() * 256, roll() * 256, 2, 2);
    }
  } else if (finish === 'brushed_porcelain') {
    for (let i = 0; i < 280; i++) {
      const v = 112 + Math.floor(roll() * 32);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(0, roll() * 256, 256, 1.1);
    }
  } else {
    const g = ctx.createRadialGradient(128, 128, 10, 128, 128, 150);
    g.addColorStop(0, '#858585');
    g.addColorStop(1, '#7B7B7B');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
  }

  const map = new THREE.CanvasTexture(ctx.canvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  return map;
}

/** Crisp molded recessed track well shading (Rush Hour mechanical pocket look). */
export function trackTexture(anisotropy = 4): THREE.CanvasTexture {
  const ctx = surface(256);
  const g = ctx.createLinearGradient(0, 0, 256, 256);
  g.addColorStop(0, '#FFFFFF');
  g.addColorStop(0.6, '#F7F9FC');
  g.addColorStop(1, '#E6ECF3');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle mechanical cross-rail grooves inside each grid pocket
  ctx.fillStyle = 'rgba(28, 42, 60, 0.055)';
  ctx.fillRect(114, 16, 28, 224);
  ctx.fillRect(16, 114, 224, 28);

  // Crisp recessed rim shadow
  ctx.strokeStyle = 'rgba(22, 34, 52, 0.14)';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 246, 246);
  return texture(ctx, anisotropy);
}

/** Grounded contact shadow beneath board & molded pieces. */
export function shadowTexture(board: boolean): THREE.CanvasTexture {
  const ctx = surface(256);
  ctx.clearRect(0, 0, 256, 256);
  ctx.shadowColor = board ? 'rgba(6, 12, 24, 0.65)' : 'rgba(8, 16, 28, 0.58)';
  ctx.shadowBlur = board ? 22 : 12;
  ctx.fillStyle = board ? 'rgba(6, 12, 24, 0.55)' : 'rgba(8, 16, 28, 0.52)';
  ctx.beginPath();
  ctx.roundRect(32, 32, 192, 192, board ? 24 : 34);
  ctx.fill();
  return texture(ctx, 1);
}

function crown(ctx: Pen, x: number, y: number, ink: string, sweep: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.moveTo(-18, 8);
  for (const [a, b] of [[-21, -11], [-8, -2], [0, -15], [8, -2], [21, -11], [18, 8]]) {
    ctx.lineTo(a, b);
  }
  ctx.closePath();
  ctx.rect(-18, 10, 36, 4.5);
  ctx.fillStyle = ink;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 248, 210, 0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.clip();
  if (sweep >= 0) {
    ctx.globalAlpha = 0.5 * Math.sin(sweep * Math.PI);
    ctx.fillStyle = '#FFF9D6';
    ctx.transform(1, 0, -0.28, 1, sweep * 60 - 30, 0);
    ctx.fillRect(-3, -16, 6, 32);
  }
  ctx.restore();
}

/** Crisp Hasbro Racing / Rush Hour checkered finish-line exit chute (zero blown-out white blur!). */
export function createGateSpillTexture(): THREE.CanvasTexture {
  const ctx = surface(256, 256);
  ctx.clearRect(0, 0, 256, 256);

  // Tapered exit chute runway plate
  const runway = ctx.createLinearGradient(0, 36, 0, 256);
  runway.addColorStop(0, 'rgba(255, 210, 56, 0)');
  runway.addColorStop(0.28, 'rgba(255, 210, 56, 0.25)');
  runway.addColorStop(0.62, 'rgba(30, 42, 58, 0.92)');
  runway.addColorStop(1, 'rgba(30, 42, 58, 0.98)');
  ctx.fillStyle = runway;
  ctx.beginPath();
  ctx.roundRect(18, 36, 220, 220, 20);
  ctx.fill();

  // Crisp 2-row checkered finish line right at the notch threshold
  const sq = 26;
  const startX = 24;
  const startY = 194;
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 8; col++) {
      ctx.fillStyle = (row + col) % 2 === 0 ? '#FFF9EC' : '#1E2A3A';
      ctx.fillRect(startX + col * sq, startY + row * sq, sq, sq);
    }
  }

  // Championship gold threshold trim bars
  ctx.fillStyle = '#FFD038';
  ctx.fillRect(20, 186, 216, 8);
  ctx.fillRect(20, 246, 216, 8);

  // Bold bright gold directional exit chevron pointing UP out of the gate
  ctx.fillStyle = '#FFD038';
  ctx.strokeStyle = '#6B3E00';
  ctx.lineWidth = 5;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(128, 92);
  ctx.lineTo(176, 146);
  ctx.lineTo(150, 146);
  ctx.lineTo(128, 122);
  ctx.lineTo(106, 146);
  ctx.lineTo(80, 146);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  return texture(ctx, 4);
}

export function gateTexture(): THREE.CanvasTexture {
  return createGateSpillTexture();
}

/** Warm golden radial starburst lens-flare for head-on merge collision. */
export function createStarburstTexture(): THREE.CanvasTexture {
  const ctx = surface(256, 256);
  ctx.clearRect(0, 0, 256, 256);

  const halo = ctx.createRadialGradient(128, 128, 4, 128, 128, 122);
  halo.addColorStop(0, 'rgba(255, 254, 240, 1)');
  halo.addColorStop(0.20, 'rgba(255, 224, 112, 0.92)');
  halo.addColorStop(0.48, 'rgba(255, 174, 42, 0.36)');
  halo.addColorStop(1, 'rgba(255, 174, 42, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, 256, 256);

  ctx.save();
  ctx.translate(128, 128);
  for (let i = 0; i < 8; i++) {
    ctx.rotate(Math.PI / 4);
    const len = i % 2 === 0 ? 116 : 78;
    const width = i % 2 === 0 ? 6 : 3.5;
    const ray = ctx.createLinearGradient(0, 0, len, 0);
    ray.addColorStop(0, 'rgba(255, 254, 238, 0.98)');
    ray.addColorStop(0.45, 'rgba(255, 218, 96, 0.5)');
    ray.addColorStop(1, 'rgba(255, 190, 50, 0)');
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

/** Paints an injection-molded glossy Hasbro toy block face with Fredoka numerals & grip details. */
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

  // Rich molded plastic gradient (brighter top specular zone -> rich saturated body tone)
  const baseGrad = ctx.createLinearGradient(0, 0, 0, h);
  baseGrad.addColorStop(0, top);
  baseGrad.addColorStop(0.72, top);
  baseGrad.addColorStop(1, body);
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, w, h);

  ctx.save();
  if (axis === 'V') ctx.transform(0, 1, -1, 0, 256, 0);

  // Glossy curved injection-molded top specular highlight pill
  const gloss = ctx.createLinearGradient(0, 8, 0, 118);
  gloss.addColorStop(0, finish === 'glazed_stone' ? 'rgba(255,255,255,0.42)' : 'rgba(255,255,255,0.26)');
  gloss.addColorStop(0.65, 'rgba(255,255,255,0.06)');
  gloss.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gloss;
  ctx.beginPath();
  ctx.roundRect(18, 12, 476, 102, 42);
  ctx.fill();

  // Molded recessed perimeter trim groove (signature toy-block craft!)
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.14)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(18, 18, 476, 220, 36);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(21, 21, 470, 214, 33);
  ctx.stroke();

  // Target piece: bold Hasbro ruby-red racing accents at the ends!
  if (target) {
    ctx.fillStyle = '#D92626';
    ctx.fillRect(102, 22, 16, 212);
    ctx.fillRect(394, 22, 16, 212);
    ctx.fillStyle = '#FFF9EC';
    ctx.fillRect(118, 22, 5, 212);
    ctx.fillRect(389, 22, 5, 212);
  }

  // Tactile molded end grip ribs + bold filled triangular directional arrows (◀ ▶)
  ctx.fillStyle = isLightInk ? 'rgba(255, 255, 255, 0.88)' : 'rgba(58, 40, 22, 0.78)';
  const drawTri = (tipX: number, baseX: number) => {
    ctx.beginPath();
    ctx.moveTo(tipX, 128);
    ctx.lineTo(baseX, 102);
    ctx.lineTo(baseX, 154);
    ctx.closePath();
    ctx.fill();
  };
  // Subtle dark shadow under arrows
  ctx.save();
  ctx.translate(0, 3);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
  drawTri(42, 74);
  drawTri(470, 438);
  ctx.restore();

  ctx.fillStyle = isLightInk ? 'rgba(255, 255, 255, 0.92)' : 'rgba(58, 40, 22, 0.84)';
  drawTri(42, 74);
  drawTri(470, 438);

  if (finish === 'brushed_porcelain') {
    const roll = random(42);
    for (let i = 0; i < 120; i++) {
      ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)';
      ctx.fillRect(roll() * 240, roll() * 256, 54 + roll() * 360, 1.2);
    }
  }
  ctx.restore();

  // Chunky Fredoka toy-box numeral with crisp dark outline + drop shadow
  const label = String(value);
  let size = label.length <= 2 ? 124 : label.length === 3 ? 100 : 76;
  do {
    ctx.font = `700 ${size--}px "Fredoka", "Nunito", ui-rounded, sans-serif`;
  } while (ctx.measureText(label).width > (axis === 'H' ? 512 * 0.48 : 256 * 0.7) && size > 1);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  const m = ctx.measureText(label);
  const cx = w / 2;
  const cy = (h + m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2 + (target ? 14 : 2);

  if (isLightInk) {
    // Bold board-game drop shadow & crisp dark rim for white/gold numerals
    ctx.lineJoin = 'round';
    ctx.lineWidth = 10;
    ctx.strokeStyle = 'rgba(12, 20, 36, 0.42)';
    ctx.strokeText(label, cx, cy + 4);
    ctx.fillStyle = 'rgba(12, 20, 36, 0.34)';
    ctx.fillText(label, cx, cy + 5);
  } else {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.48)';
    ctx.fillText(label, cx, cy + 3);
  }
  ctx.fillStyle = ink;
  ctx.fillText(label, cx, cy);

  if (target) {
    crown(ctx, w / 2, h / 2 - 78, ink, sweep);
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
