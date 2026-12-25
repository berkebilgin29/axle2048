import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { Direction } from '../../src/contracts/types.ts';
import {
  EXIT_COL,
  PUZZLE_LEVELS,
  applyMove,
  createEndlessState,
  createPuzzleState,
  getDailyPuzzle,
  getMovableBlockIds,
  hasAnyLegalMove,
  hasEndlessContinuation,
  hashFullState,
  isSolvableWithoutMerges,
  nextRandom,
  restartGame,
  resolveSlide,
  solvePuzzleBFS,
  solvePuzzleWithoutMerges,
  undoMove,
  validateBoard,
} from '../../src/game/rules/index.ts';

describe('Axle 2048 rules engine', () => {
  it('horizontal swipe moves ONLY H blocks; V blocks stay strictly locked', () => {
    const state = createPuzzleState(
      {
        id: 100,
        name: 'Axis H Test',
        subtitle: '',
        seed: 1,
        exitCol: EXIT_COL,
        blocks: [
          { orientation: 'H', row: 0, col: 0, value: 2 },
          { orientation: 'V', row: 2, col: 2, value: 8 },
          { orientation: 'V', row: 1, col: 4, value: 4 },
        ],
      },
      0,
    );

    const res = applyMove(state, 'right');
    assert.equal(res.changed, true);

    const hBlock = res.state.blocks.find((b) => b.orientation === 'H')!;
    assert.equal(hBlock.row, 0);
    assert.equal(hBlock.col, 3, 'H block should slide all the way to cols 3..4');

    const vBlocks = res.state.blocks.filter((b) => b.orientation === 'V');
    assert.deepEqual(
      vBlocks.map((b) => [b.row, b.col, b.value]),
      [
        [2, 2, 8],
        [1, 4, 4],
      ],
      'V blocks must never move on a horizontal swipe',
    );
  });

  it('vertical swipe moves ONLY V blocks; H blocks stay strictly locked', () => {
    const state = createPuzzleState(
      {
        id: 101,
        name: 'Axis V Test',
        subtitle: '',
        seed: 1,
        exitCol: EXIT_COL,
        blocks: [
          { orientation: 'H', row: 2, col: 0, value: 4 },
          { orientation: 'V', row: 0, col: 3, value: 2 },
          { orientation: 'V', row: 2, col: 4, value: 8 },
        ],
      },
      0,
    );

    const res = applyMove(state, 'down');
    assert.equal(res.changed, true);

    const hBlock = res.state.blocks.find((b) => b.orientation === 'H')!;
    assert.deepEqual([hBlock.row, hBlock.col], [2, 0], 'H block must stay locked on vertical swipe');

    const v3 = res.state.blocks.find((b) => b.col === 3)!;
    const v4 = res.state.blocks.find((b) => b.col === 4)!;
    assert.equal(v3.row, 3, 'V block in col 3 should slide to rows 3..4');
    assert.equal(v4.row, 3, 'V block in col 4 should slide to rows 3..4');
  });

  it('two equal H blocks colliding head-on merge once into value*2 and free 2 cells', () => {
    const state = createPuzzleState(
      {
        id: 102,
        name: 'Merge Test',
        subtitle: '',
        seed: 1,
        exitCol: EXIT_COL,
        blocks: [
          { orientation: 'H', row: 1, col: 0, value: 2 },
          { orientation: 'H', row: 1, col: 2, value: 2 },
        ],
      },
      0,
    );

    const res = applyMove(state, 'left');
    assert.equal(res.changed, true);
    assert.equal(res.mergedCount, 1);
    assert.equal(res.scoreGain, 4);
    assert.equal(res.state.blocks.length, 1);
    assert.deepEqual(
      {
        orientation: res.state.blocks[0].orientation,
        row: res.state.blocks[0].row,
        col: res.state.blocks[0].col,
        value: res.state.blocks[0].value,
      },
      { orientation: 'H', row: 1, col: 0, value: 4 },
    );

    // No double merge on an extra swipe in the same direction (becomes a no-op)
    const second = applyMove(res.state, 'left');
    assert.equal(second.changed, false);
    assert.equal(second.state.moves, 1);
    assert.equal(second.state.score, 4);
  });

  it('allows each survivor to merge at most once in a swipe', () => {
    const state = { ...createEndlessState(1), gridSize: 7, blocks: [
      { id: 1, orientation: 'H' as const, row: 0, col: 0, value: 2 },
      { id: 2, orientation: 'H' as const, row: 0, col: 2, value: 2 },
      { id: 3, orientation: 'H' as const, row: 0, col: 4, value: 4 },
    ] };
    const first = resolveSlide(state, 'left');
    assert.equal(first.mergedCount, 1);
    assert.deepEqual(first.blocks.map(({ col, value }) => [col, value]), [[0, 4], [2, 4]]);
    const second = resolveSlide({ ...state, blocks: first.blocks }, 'left');
    assert.equal(second.mergedCount, 1);
    assert.deepEqual(second.blocks.map(({ value }) => value), [8]);
  });

  it('solves all 40 shipped levels in non-decreasing order and proves that every level needs merges', () => {
    const table: Array<{ level: number; name: string; minMoves: number; statesExplored: number }> = [];
    let prevMinMoves = 0;

    assert.equal(PUZZLE_LEVELS.length, 40);
    PUZZLE_LEVELS.forEach((level, idx) => {
      const state = createPuzzleState(level, idx);
      validateBoard(state.blocks, state.gridSize);
      assert.equal(level.exitCol, EXIT_COL);
      assert.equal(state.blocks.filter((block) => block.isTarget && block.orientation === 'V' && block.col === EXIT_COL).length, 1);

      const solved = solvePuzzleBFS(state, 60000);
      assert.equal(solved.solvable, true, `Level ${level.id} (${level.name}) must be solvable by BFS`);
      assert.equal(solved.capped, false, `Level ${level.id} BFS should complete without capping`);
      assert.equal(solved.minMoves, level.minMoves);
      assert.equal(level.parMoves, level.minMoves);
      assert.equal(solvePuzzleWithoutMerges(state, 25000).capped, false);
      assert.equal(
        isSolvableWithoutMerges(level, 25000),
        false,
        `Level ${level.id} (${level.name}) must strictly require merging to clear the lane`,
      );
      assert.ok(
        solved.minMoves >= prevMinMoves,
        `Level ${level.id} minMoves (${solved.minMoves}) should match or exceed previous (${prevMinMoves})`,
      );
      prevMinMoves = solved.minMoves;

      // Replay the optimal BFS path through the real applyMove API and assert win
      let cur = state;
      let merges = 0;
      for (const dir of solved.moves) {
        const step = applyMove(cur, dir);
        assert.equal(step.changed, true);
        merges += step.mergedCount;
        cur = step.state;
      }
      assert.ok(merges > 0);
      assert.equal(cur.status, 'won', `Replaying BFS path for Level ${level.id} must win`);
      assert.equal(cur.moves, solved.minMoves);

      table.push({
        level: level.id,
        name: level.name,
        minMoves: solved.minMoves,
        statesExplored: solved.statesExplored,
      });
    });

    assert.equal(table[0].minMoves, 2);
    assert.equal(table.at(-1)?.minMoves, 14);
    console.table(table);
  });

  it('reports a search cap separately from an exhaustive merge-necessity proof', () => {
    const level = PUZZLE_LEVELS[0];
    const capped = solvePuzzleBFS(level, { maxStates: 1, maxDepth: 2 });
    assert.equal(capped.capped, true);
    assert.equal(capped.statesExplored, 1);
    assert.equal(solvePuzzleBFS(level, { maxStates: 100, maxDepth: 1 }).capped, true);
    assert.equal(solvePuzzleBFS(level, { maxStates: 100, maxDepth: 2 }).minMoves, 2);
    assert.throws(() => isSolvableWithoutMerges(level, 1), RangeError);
  });

  it('undo restores exact full state hash (including RNG state, blocks, score, moves) across 1,000 random moves', () => {
    const dirs: Direction[] = ['left', 'right', 'up', 'down'];
    let seed = 987654321;
    const roll = () => {
      const next = nextRandom(seed);
      seed = next.nextState;
      return next.value;
    };

    let state = createEndlessState(1337);
    let checked = 0;
    for (let i = 0; checked < 1000 && i < 5000; i++) {
      const beforeHash = hashFullState(state);
      const dir = dirs[Math.floor(roll() * dirs.length)];
      const result = applyMove(state, dir);

      if (result.changed) {
        checked++;
        const undone = undoMove(result.state);
        assert.equal(undone.undone, true);
        assert.equal(hashFullState(undone.state), beforeHash, `Undo mismatch at iteration ${i}`);
        assert.deepEqual(applyMove(undone.state, dir), result);
        // Occasionally advance the game state so we test deeper histories too
        if (i % 7 === 0 && result.state.status === 'playing') {
          state = result.state;
        } else if (result.state.status === 'gameover') {
          state = createEndlessState(1337 + i);
        }
      } else {
        assert.equal(hashFullState(result.state), beforeHash);
      }
    }
    assert.equal(checked, 1000);
  });

  it('Endless mode detects deadlock accurately when no direction slides or merges', () => {
    // 12 mismatched 1×2 blocks (24 cells) forming a pinwheel around the lone empty cell (2,2),
    // so NO block in any direction can slide into (2,2) or merge with a neighbor:
    //   r0: [H1:0..1][H2:2..3][V3:0..1,4]
    //   r1: [V4:1..2,0][H5:1..2][V6:1..2,3][V3]
    //   r2: [V4][V7:2..3,1][ EMPTY ][V6][V8:2..3,4]
    //   r3: [V9:3..4,0][V7][H10:3,2..3][V8]
    //   r4: [V9][H11:4,1..2][H12:4,3..4]
    const lockedBlocks = [
      { id: 1, orientation: 'H' as const, row: 0, col: 0, value: 2 },
      { id: 2, orientation: 'H' as const, row: 0, col: 2, value: 4 },
      { id: 3, orientation: 'V' as const, row: 0, col: 4, value: 8 },
      { id: 4, orientation: 'V' as const, row: 1, col: 0, value: 16 },
      { id: 5, orientation: 'H' as const, row: 1, col: 1, value: 32 },
      { id: 6, orientation: 'V' as const, row: 1, col: 3, value: 64 },
      { id: 7, orientation: 'V' as const, row: 2, col: 1, value: 128 },
      { id: 8, orientation: 'V' as const, row: 2, col: 4, value: 256 },
      { id: 9, orientation: 'V' as const, row: 3, col: 0, value: 512 },
      { id: 10, orientation: 'H' as const, row: 3, col: 2, value: 1024 },
      { id: 11, orientation: 'H' as const, row: 4, col: 1, value: 2 },
      { id: 12, orientation: 'H' as const, row: 4, col: 3, value: 4 },
    ];
    validateBoard(lockedBlocks, 5);
    assert.equal(
      hasAnyLegalMove({ blocks: lockedBlocks, gridSize: 5, exitCol: null, mode: 'endless' }),
      false,
      'Pinwheel-locked board must report zero legal moves',
    );

    const deadState = {
      ...createEndlessState(42),
      blocks: lockedBlocks,
      nextBlockId: 13,
    };
    assert.equal(applyMove(deadState, 'left').changed, false);
    assert.equal(applyMove(deadState, 'right').changed, false);
    assert.equal(applyMove(deadState, 'up').changed, false);
    assert.equal(applyMove(deadState, 'down').changed, false);

    // Run a deterministic Endless game and verify `status === 'gameover'` iff no legal move exists.
    let endless = createEndlessState(777);
    const dirs: Direction[] = ['left', 'right', 'up', 'down'];
    for (let step = 0; step < 500 && endless.status === 'playing'; step++) {
      let moved = false;
      for (let k = 0; k < 4; k++) {
        const res = applyMove(endless, dirs[(step + k) % 4]);
        if (res.changed) {
          endless = res.state;
          moved = true;
          break;
        }
      }
      assert.equal(moved, true, 'A playing Endless state must always have at least one legal move');
    }
    if (endless.status === 'gameover') {
      assert.equal(hasAnyLegalMove(endless), false, 'Gameover state must have zero legal moves');
    } else {
      assert.equal(hasAnyLegalMove(endless), true, 'Playing state must still have a legal move');
    }
  });

  it('keeps Daily puzzle rules and Ranked and Practice spawn and restart behavior', () => {
    const daily = createPuzzleState(getDailyPuzzle('2028-02-29'), 0, 'daily');
    let played = daily;
    for (const move of solvePuzzleBFS(daily).moves) {
      const step = applyMove(played, move);
      assert.equal(step.events.some(({ type }) => type === 'spawn'), false);
      played = step.state;
    }
    assert.equal(played.status, 'won');
    assert.deepEqual(restartGame(played), daily);

    for (const mode of ['ranked', 'practice'] as const) {
      const initial = createEndlessState(42, mode);
      const moved = applyMove(initial, 'left');
      assert.equal(moved.state.mode, mode);
      assert.equal(moved.events.some(({ type }) => type === 'spawn'), true);
      assert.deepEqual(restartGame(moved.state), initial);
      assert.equal(undoMove(moved.state).undone, mode === 'practice');
    }
  });

  it('ends Ranked and Practice when every possible swipe just rearranges the same traffic', () => {
    const directions = ['left', 'right', 'up', 'down'] as const;
    let foundRearrangeDeadlock = false;
    for (let runSeed = 1; runSeed <= 20 && !foundRearrangeDeadlock; runSeed++) {
      let seed = 501 + runSeed;
      let ranked = createEndlessState(runSeed, 'ranked');
      for (let attempt = 0; ranked.status === 'playing' && attempt < 400; attempt++) {
        const roll = nextRandom(seed);
        seed = roll.nextState;
        ranked = applyMove(ranked, directions[Math.floor(roll.value * directions.length)]).state;
      }
      if (ranked.status === 'gameover' && hasAnyLegalMove(ranked)) {
        assert.equal(hasEndlessContinuation(ranked), false);
        assert.equal(applyMove(ranked, 'up').changed, false);
        foundRearrangeDeadlock = true;
      }
    }
    assert.equal(foundRearrangeDeadlock, true);
  });

  it('reports exact movable/merging IDs and detects botched puzzle dead-ends cleanly', () => {
    const lvl1 = createPuzzleState(PUZZLE_LEVELS[0], 0);
    // In Level 1, right swipe merges the two horizontal 2-blocks (IDs 3 & 4)
    const rightIds = getMovableBlockIds(lvl1, 'right');
    assert.deepEqual(rightIds.mergingIds.sort((a, b) => a - b), [3, 4]);
    assert.deepEqual(rightIds.movableIds.sort((a, b) => a - b), [3, 4]);

    // In Level 1, block 2 (V 0,0) can slide down freely
    const downIds = getMovableBlockIds(lvl1, 'down');
    assert.deepEqual(downIds.movableIds, [2]);
    assert.deepEqual(downIds.mergingIds, []);

    // After right merge, an extra right swipe moves nothing
    const rightMerged = applyMove(lvl1, 'right');
    const blockedRight = getMovableBlockIds(rightMerged.state, 'right');
    assert.deepEqual(blockedRight.movableIds, []);
    assert.deepEqual(blockedRight.mergingIds, []);

    // Permanently pinned across col 2: mismatched H blocks fill cols 0..3 while col 4 is locked solid
    const deadEnd = createPuzzleState(
      {
        id: 999,
        name: 'Pinned Dead-End',
        subtitle: '',
        seed: 1,
        exitCol: EXIT_COL,
        blocks: [
          { orientation: 'V', row: 3, col: 2, value: 32, isTarget: true },
          { orientation: 'H', row: 1, col: 0, value: 4 },
          { orientation: 'H', row: 1, col: 2, value: 8 },
          { orientation: 'V', row: 0, col: 4, value: 16 },
          { orientation: 'V', row: 2, col: 4, value: 64 },
          { orientation: 'H', row: 4, col: 3, value: 128 },
        ],
      },
      0,
    );
    const check = solvePuzzleBFS(deadEnd, { maxStates: 4000 });
    assert.equal(check.solvable, false);
    assert.equal(check.capped, false);
  });

  it('adaptive Endless spawns allow skilled play to climb beyond tile 8 to 16 and 32+', () => {
    const dirs: Direction[] = ['left', 'right', 'up', 'down'];
    let bestTile = 0;
    for (let s = 1; s <= 40; s++) {
      let st = createEndlessState(1000 + s * 313, 'ranked');
      for (let step = 0; step < 300 && st.status === 'playing'; step++) {
        let bestState = null;
        let bestScore = -1;
        for (const d of dirs) {
          const res = applyMove(st, d);
          if (!res.changed) continue;
          const sc = res.mergedCount * 100 + res.scoreGain;
          if (sc > bestScore) {
            bestScore = sc;
            bestState = res.state;
          }
        }
        if (!bestState) break;
        st = bestState;
      }
      bestTile = Math.max(bestTile, st.blocks.reduce((m, b) => Math.max(m, b.value), 0));
    }
    assert.ok(bestTile >= 32, `Expected adaptive Endless to reach >= 32, got ${bestTile}`);
  });
});
