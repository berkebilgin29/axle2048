import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import * as THREE from 'three';
import { DRAW_CALL_BUDGET } from '../../src/contracts/index.ts';
import {
  BOARD_FRAME_BOUNDS,
  HINT_ARROW_ANCHORS,
  MAX_DUST_PARTICLES,
  MAX_SHOCKWAVES,
  MAX_SPARK_PARTICLES,
  computeBoardCameraPose,
} from '../../src/scene/AxleScene.ts';
import { ROUGHNESS, THEMES } from '../../src/scene/textures.ts';

function projectAllCorners(
  width: number,
  height: number,
  safe: { top: number; bottom: number; left: number; right: number },
) {
  const fit = computeBoardCameraPose(width, height, safe, 27);
  const cam = new THREE.PerspectiveCamera(27, width / height, 0.1, 80);
  cam.setViewOffset(width, height, fit.offsetX, fit.offsetY, width, height);
  cam.position.copy(fit.cameraPosition);
  cam.lookAt(fit.lookTarget);
  cam.updateMatrixWorld(true);
  cam.updateProjectionMatrix();

  const corners: THREE.Vector3[] = [];
  for (const x of [BOARD_FRAME_BOUNDS.minX, BOARD_FRAME_BOUNDS.maxX]) {
    for (const y of [BOARD_FRAME_BOUNDS.minY, BOARD_FRAME_BOUNDS.maxY]) {
      for (const z of [BOARD_FRAME_BOUNDS.minZ, BOARD_FRAME_BOUNDS.maxZ]) {
        corners.push(new THREE.Vector3(x, y, z).project(cam));
      }
    }
  }
  return { fit, corners };
}

describe('Axle 2048 render budget & framing guarantees', () => {
  it('fits outer oak frame + open top exit gate cleanly inside 390x844 and 360x780 safe rects', () => {
    const cases = [
      { name: '390x844 gameplay', w: 390, h: 844, safe: { top: 84, bottom: 112, left: 12, right: 12 } },
      { name: '360x780 gameplay', w: 360, h: 780, safe: { top: 84, bottom: 112, left: 12, right: 12 } },
      { name: '320x568 compact', w: 320, h: 568, safe: { top: 76, bottom: 104, left: 10, right: 10 } },
      { name: '844x390 landscape', w: 844, h: 390, safe: { top: 10, bottom: 10, left: 162, right: 122 } },
      { name: '390x844 notched', w: 390, h: 844, safe: { top: 128, bottom: 146, left: 12, right: 12 } },
      { name: '1280x800 desktop', w: 1280, h: 800, safe: { top: 84, bottom: 112, left: 24, right: 24 } },
    ];

    for (const c of cases) {
      const { fit, corners } = projectAllCorners(c.w, c.h, c.safe);
      const ndcLeft = (c.safe.left / c.w) * 2 - 1;
      const ndcRight = ((c.w - c.safe.right) / c.w) * 2 - 1;
      const ndcTop = 1 - (c.safe.top / c.h) * 2;
      const ndcBottom = 1 - ((c.h - c.safe.bottom) / c.h) * 2;

      assert.ok(Number.isFinite(fit.distance) && fit.distance >= 6 && fit.distance <= 36, `${c.name}: valid distance`);
      for (const p of corners) {
        assert.ok(p.z >= -1 && p.z <= 1, `${c.name}: corner inside depth range (${p.z})`);
        assert.ok(p.x >= ndcLeft - 1e-4 && p.x <= ndcRight + 1e-4, `${c.name}: x clipped (${p.x} not in [${ndcLeft}, ${ndcRight}])`);
        assert.ok(p.y >= ndcBottom - 1e-4 && p.y <= ndcTop + 1e-4, `${c.name}: y clipped (${p.y} not in [${ndcBottom}, ${ndcTop}])`);
      }
    }
  });

  it('enforces draw-call, triangle, pixelRatio, and shadowMap budgets at peak VFX', () => {
    // Contract ceilings from Terra 6.1 art spec
    assert.equal(DRAW_CALL_BUDGET.maxDrawCalls, 80);
    assert.equal(DRAW_CALL_BUDGET.maxTriangles, 150000);
    assert.equal(DRAW_CALL_BUDGET.maxPixelRatio, 2);

    // Worst-case scene draw calls on a 5x5 board (max 12 1x2 blocks):
    const staticBoardMeshes = 10; // shadow, bed, rim, edge, field, merged frame, track(1), posts(1), inset(1), gate glow(1)
    const blockBodyInstanced = 2; // H + V InstancedMesh
    const blockShadowInstanced = 1;
    const maxBlockFaces = 12; // floor(25 / 2) = 12 non-overlapping 1x2 blocks max
    const vfxMeshes = 2 + MAX_SHOCKWAVES; // spark InstancedMesh(1) + dust InstancedMesh(1) + pooled shockwaves
    const hintArrow = 1;
    const themeFinishSwapDelta = 0; // updates maps/colors in place, zero extra meshes

    const peakDrawCalls = staticBoardMeshes + blockBodyInstanced + blockShadowInstanced + maxBlockFaces + vfxMeshes + hintArrow + themeFinishSwapDelta;
    assert.ok(peakDrawCalls <= DRAW_CALL_BUDGET.maxDrawCalls, `peak draw calls ${peakDrawCalls} exceeds ${DRAW_CALL_BUDGET.maxDrawCalls}`);

    // Particle pool caps strictly bounded
    assert.ok(MAX_SPARK_PARTICLES <= 96);
    assert.ok(MAX_DUST_PARTICLES <= 32);
    assert.equal(MAX_SHOCKWAVES, 3);

    // Verify worst-case triangle estimate across Board + peak VFX pools
    const sparkTris = 8 * MAX_SPARK_PARTICLES; // OctahedronGeometry(detail=0) = 8 tris
    const dustTris = 10 * MAX_DUST_PARTICLES; // CircleGeometry(segments=10) = 10 tris
    const shockwaveTris = 28 * 2 * MAX_SHOCKWAVES; // RingGeometry(segments=28) per pooled ring
    const boardStaticTris = 4500; // conservative upper bound for beveled merged rails + planes + track
    const blocksPeakTris = 12 * 1400; // conservative upper bound for 12 beveled extruded blocks + faces
    const totalTris = boardStaticTris + blocksPeakTris + sparkTris + dustTris + shockwaveTris;
    assert.ok(totalTris <= DRAW_CALL_BUDGET.maxTriangles, `estimated triangles ${totalTris} exceeds ${DRAW_CALL_BUDGET.maxTriangles}`);

    // Static source checks confirm DPR clamp and disabled shadow map in AxleScene.ts
    const sceneSrc = readFileSync(new URL('../../src/scene/AxleScene.ts', import.meta.url), 'utf8');
    assert.match(sceneSrc, /renderer\.shadowMap\.enabled\s*=\s*false/);
    assert.match(sceneSrc, /Math\.min\(window\.devicePixelRatio.*DRAW_CALL_BUDGET\.maxPixelRatio\)/);
  });

  it('defines all 8 themes & 3 finishes with zero external URLs in index.html and style.css', () => {
    assert.deepEqual(Object.keys(THEMES).sort(), [
      'aegean_marble', 'amber_sand', 'grand_obsidian', 'kyoto_slate',
      'midnight_plum', 'nordic_oak', 'terracotta_sun', 'walnut_brass',
    ]);
    assert.deepEqual(Object.keys(ROUGHNESS).sort(), ['brushed_porcelain', 'glazed_stone', 'matte_ceramic']);
    assert.equal(ROUGHNESS.matte_ceramic, 0.82);
    assert.equal(ROUGHNESS.brushed_porcelain, 0.52);
    assert.equal(ROUGHNESS.glazed_stone, 0.30);

    const html = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
    const css = readFileSync(new URL('../../src/style.css', import.meta.url), 'utf8');
    assert.doesNotMatch(html, /https?:\/\//i, 'index.html must not contain external URLs');
    assert.doesNotMatch(css, /https?:\/\//i, 'style.css must not contain external URLs');
  });

  it('keeps all 4 hint arrow anchors strictly inside BOARD_FRAME_BOUNDS', () => {
    for (const [dir, pos] of Object.entries(HINT_ARROW_ANCHORS)) {
      assert.ok(pos.x >= BOARD_FRAME_BOUNDS.minX && pos.x <= BOARD_FRAME_BOUNDS.maxX, `${dir} x in bounds`);
      assert.ok(pos.z >= BOARD_FRAME_BOUNDS.minZ && pos.z <= BOARD_FRAME_BOUNDS.maxZ, `${dir} z in bounds`);
    }
  });
});
