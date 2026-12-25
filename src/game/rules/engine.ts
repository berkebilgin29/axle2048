import type {
  Block,
  Direction,
  GameEvent,
  GameSnapshot,
  GameState,
  GameStatus,
  LevelDef,
  GameMode,
  MoveResult,
  Orientation,
} from '../../contracts/types.ts';
import { nextRandom, normalizeSeed } from './rng.ts';

export const GRID_SIZE = 5;
export const EXIT_COL = 2;
export const ENDLESS_SPAWN_TWO_PROB = 0.85;

const ALL_DIRECTIONS: readonly Direction[] = ['left', 'right', 'up', 'down'];

function cloneBlock(b: Block): Block {
  return { ...b };
}

function cloneBlocks(blocks: readonly Block[]): Block[] {
  return blocks.map(cloneBlock);
}

function createSnapshot(state: GameState): GameSnapshot {
  return {
    blocks: cloneBlocks(state.blocks),
    score: state.score,
    moves: state.moves,
    status: state.status,
    rngState: state.rngState,
    nextBlockId: state.nextBlockId,
  };
}

export function directionAxis(dir: Direction): Orientation {
  return dir === 'left' || dir === 'right' ? 'H' : 'V';
}

export function blockCells(block: Pick<Block, 'orientation' | 'row' | 'col'>): [[number, number], [number, number]] {
  if (block.orientation === 'H') {
    return [
      [block.row, block.col],
      [block.row, block.col + 1],
    ];
  }
  return [
    [block.row, block.col],
    [block.row + 1, block.col],
  ];
}

export function buildOccupancy(blocks: readonly Block[], gridSize: number): (Block | null)[][] {
  const grid: (Block | null)[][] = Array.from({ length: gridSize }, () =>
    Array.from({ length: gridSize }, () => null),
  );
  for (const b of blocks) {
    const [[r1, c1], [r2, c2]] = blockCells(b);
    if (r1 >= 0 && r1 < gridSize && c1 >= 0 && c1 < gridSize) {
      grid[r1][c1] = b;
    }
    if (r2 >= 0 && r2 < gridSize && c2 >= 0 && c2 < gridSize) {
      grid[r2][c2] = b;
    }
  }
  return grid;
}

function clearBlock(grid: (Block | null)[][], block: Block): void {
  const [[r1, c1], [r2, c2]] = blockCells(block);
  if (grid[r1]?.[c1]?.id === block.id) grid[r1][c1] = null;
  if (grid[r2]?.[c2]?.id === block.id) grid[r2][c2] = null;
}

function placeBlock(grid: (Block | null)[][], block: Block): void {
  const [[r1, c1], [r2, c2]] = blockCells(block);
  grid[r1][c1] = block;
  grid[r2][c2] = block;
}

export function createPuzzleState(level: LevelDef, levelIndex: number, mode: 'puzzle' | 'daily' = 'puzzle'): GameState {
  let nextBlockId = 1;
  const blocks: Block[] = level.blocks.map((def) => {
    const b: Block = {
      id: nextBlockId++,
      orientation: def.orientation,
      row: def.row,
      col: def.col,
      value: def.value,
    };
    if (def.isTarget) b.isTarget = true;
    return b;
  });

  if (!Number.isInteger(level.exitCol) || level.exitCol < 0 || level.exitCol >= GRID_SIZE) {
    throw new Error(`Invalid exit column: ${level.exitCol}`);
  }
  validateBoard(blocks, GRID_SIZE);

  return {
    mode,
    levelIndex,
    levelId: level.id,
    levelName: level.name,
    gridSize: GRID_SIZE,
    exitCol: level.exitCol,
    blocks,
    score: 0,
    moves: 0,
    status: 'playing',
    rngState: normalizeSeed(level.seed),
    nextBlockId,
    history: [],
  };
}

export function createEndlessState(seed = 204801, mode: 'endless' | 'ranked' | 'practice' = 'endless'): GameState {
  const blocks: Block[] = [
    { id: 1, orientation: 'H', row: 0, col: 0, value: 2 },
    { id: 2, orientation: 'H', row: 0, col: 2, value: 2 },
    { id: 3, orientation: 'V', row: 1, col: 4, value: 4 },
    { id: 4, orientation: 'V', row: 2, col: 1, value: 2 },
    { id: 5, orientation: 'H', row: 4, col: 2, value: 4 },
  ];

  return {
    mode,
    levelIndex: 0,
    levelId: null,
    levelName: mode === 'ranked' ? 'Ranked' : mode === 'practice' ? 'Practice' : 'Endless',
    gridSize: GRID_SIZE,
    exitCol: null,
    blocks,
    score: 0,
    moves: 0,
    status: 'playing',
    rngState: normalizeSeed(seed),
    nextBlockId: blocks.length + 1,
    history: [],
  };
}

export function validateBoard(blocks: readonly Block[], gridSize: number): void {
  if (!Number.isSafeInteger(gridSize) || gridSize < 2) throw new Error('Invalid grid size');
  const seen = new Set<string>();
  const ids = new Set<number>();
  for (const b of blocks) {
    if (
      !Number.isSafeInteger(b.id) || b.id < 1 || ids.has(b.id) ||
      (b.orientation !== 'H' && b.orientation !== 'V') ||
      !Number.isInteger(b.row) || !Number.isInteger(b.col) ||
      b.value < 2 || !Number.isSafeInteger(b.value) || 2 ** Math.floor(Math.log2(b.value)) !== b.value ||
      (b.isTarget !== undefined && typeof b.isTarget !== 'boolean')
    ) {
      throw new Error('Invalid block');
    }
    ids.add(b.id);
    const cells = blockCells(b);
    for (const [r, c] of cells) {
      if (r < 0 || r >= gridSize || c < 0 || c >= gridSize) {
        throw new Error(`Block ${b.id} (${b.orientation} ${b.value}) out of bounds at (${r},${c})`);
      }
      const key = `${r},${c}`;
      if (seen.has(key)) {
        throw new Error(`Overlapping blocks at cell (${r},${c}) involving block ${b.id}`);
      }
      seen.add(key);
    }
  }
}

export function isPuzzleMode(mode: GameMode): mode is 'puzzle' | 'daily' {
  return mode === 'puzzle' || mode === 'daily';
}

export function findEmptySlots(
  blocks: readonly Block[],
  gridSize: number,
): Array<{ orientation: Orientation; row: number; col: number }> {
  const grid = buildOccupancy(blocks, gridSize);
  const slots: Array<{ orientation: Orientation; row: number; col: number }> = [];

  for (let r = 0; r < gridSize; r++) {
    for (let c = 0; c < gridSize - 1; c++) {
      if (grid[r][c] === null && grid[r][c + 1] === null) {
        slots.push({ orientation: 'H', row: r, col: c });
      }
    }
  }
  for (let r = 0; r < gridSize - 1; r++) {
    for (let c = 0; c < gridSize; c++) {
      if (grid[r][c] === null && grid[r + 1][c] === null) {
        slots.push({ orientation: 'V', row: r, col: c });
      }
    }
  }

  return slots;
}

/**
 * Pure simulation step for a single swipe WITHOUT pushing undo history or spawning Endless blocks.
 * Used internally by both `applyMove` and the BFS solver.
 */
export function resolveSlide(
  state: Pick<GameState, 'blocks' | 'gridSize' | 'exitCol' | 'mode'>,
  dir: Direction,
  { allowMerges = true, collectEvents = true } = {},
): {
  blocks: Block[];
  events: GameEvent[];
  changed: boolean;
  scoreGain: number;
  mergedCount: number;
  exited: boolean;
} {
  const gridSize = state.gridSize;
  const axis = directionAxis(dir);
  const dr = dir === 'up' ? -1 : dir === 'down' ? 1 : 0;
  const dc = dir === 'left' ? -1 : dir === 'right' ? 1 : 0;

  const working = cloneBlocks(state.blocks);

  const grid = buildOccupancy(working, gridSize);
  const active = working
    .filter((b) => b.orientation === axis)
    .sort((a, b) => {
      if (dir === 'left') return a.col - b.col || a.row - b.row;
      if (dir === 'right') return b.col - a.col || a.row - b.row;
      if (dir === 'up') return a.row - b.row || a.col - b.col;
      return b.row - a.row || a.col - b.col;
    });

  const mergedIds = new Set<number>();
  const removedIds = new Set<number>();
  const events: GameEvent[] = [];
  let changed = false;
  let scoreGain = 0;
  let mergedCount = 0;
  let exited = false;

  for (const b of active) {
    if (removedIds.has(b.id)) continue;

    const startRow = b.row;
    const startCol = b.col;
    let curRow = startRow;
    let curCol = startCol;
    let mergedInto: Block | null = null;

    clearBlock(grid, b);

    while (true) {
      const nextRow = curRow + dr;
      const nextCol = curCol + dc;

      // Leading cell along movement direction.
      const leadRow = dir === 'down' ? nextRow + 1 : nextRow;
      const leadCol = dir === 'right' ? nextCol + 1 : nextCol;

      if (leadRow < 0 || leadRow >= gridSize || leadCol < 0 || leadCol >= gridSize) {
        break;
      }

      const occupant = grid[leadRow][leadCol];
      if (occupant === null) {
        curRow = nextRow;
        curCol = nextCol;
        continue;
      }

      if (
        allowMerges &&
        occupant.orientation === b.orientation &&
        occupant.value === b.value &&
        !mergedIds.has(occupant.id) &&
        !mergedIds.has(b.id)
      ) {
        mergedInto = occupant;
      }
      break;
    }

    if (mergedInto !== null) {
      // Head-on merge: survivor stays at its anchor cell, doubles value, trailing block disappears.
      mergedInto.value *= 2;
      if (b.isTarget) mergedInto.isTarget = true;
      mergedIds.add(mergedInto.id);
      removedIds.add(b.id);

      changed = true;
      mergedCount += 1;
      scoreGain += mergedInto.value;

      if (collectEvents) events.push({
        type: 'merge',
        absorbedBlockId: b.id,
        survivorBlockId: mergedInto.id,
        fromRow: startRow,
        fromCol: startCol,
        toRow: mergedInto.row,
        toCol: mergedInto.col,
        orientation: b.orientation,
        newValue: mergedInto.value,
        isTarget: Boolean(mergedInto.isTarget),
      });
      continue;
    }

    // Target escape check: swiping UP in puzzle mode when target has unobstructed path to top-center exit.
    if (
      isPuzzleMode(state.mode) &&
      dir === 'up' &&
      b.isTarget &&
      state.exitCol !== null &&
      curCol === state.exitCol &&
      curRow === 0
    ) {
      removedIds.add(b.id);
      changed = true;
      exited = true;
      scoreGain += b.value * 4;
      if (collectEvents) events.push({
        type: 'exit',
        blockId: b.id,
        fromRow: startRow,
        fromCol: startCol,
        toRow: -2,
        toCol: curCol,
        value: b.value,
      });
      continue;
    }

    b.row = curRow;
    b.col = curCol;
    placeBlock(grid, b);

    if (curRow !== startRow || curCol !== startCol) {
      changed = true;
      if (collectEvents) events.push({
        type: 'slide',
        blockId: b.id,
        fromRow: startRow,
        fromCol: startCol,
        toRow: curRow,
        toCol: curCol,
        orientation: b.orientation,
        value: b.value,
        isTarget: Boolean(b.isTarget),
      });
    }
  }

  const survivingBlocks = working.filter((b) => !removedIds.has(b.id));
  return { blocks: survivingBlocks, events, changed, scoreGain, mergedCount, exited };
}

export function hasAnyLegalMove(state: Pick<GameState, 'blocks' | 'gridSize' | 'exitCol' | 'mode'>): boolean {
  for (const dir of ALL_DIRECTIONS) {
    if (resolveSlide(state, dir, { collectEvents: false }).changed) return true;
  }
  return false;
}

/**
 * Returns the exact IDs of blocks that will slide, exit, or participate in a merge
 * if a swipe in `dir` is performed. Pure rules helper for tactile pull & hint highlights.
 */
export function getMovableBlockIds(
  state: Pick<GameState, 'blocks' | 'gridSize' | 'exitCol' | 'mode'>,
  dir: Direction,
): { movableIds: number[]; mergingIds: number[] } {
  const res = resolveSlide(state, dir, { collectEvents: true });
  const movableSet = new Set<number>();
  const mergingSet = new Set<number>();
  for (const ev of res.events) {
    if (ev.type === 'slide' || ev.type === 'exit') {
      movableSet.add(ev.blockId);
    } else if (ev.type === 'merge') {
      movableSet.add(ev.absorbedBlockId);
      movableSet.add(ev.survivorBlockId);
      mergingSet.add(ev.absorbedBlockId);
      mergingSet.add(ev.survivorBlockId);
    }
  }
  return {
    movableIds: [...movableSet],
    mergingIds: [...mergingSet],
  };
}

/**
 * A ranked or practice board is also deadlocked if every reachable swipe only
 * rearranges traffic and none can make room for a spawn or merge.
 */
export function hasEndlessContinuation(state: Pick<GameState, 'blocks' | 'gridSize' | 'exitCol' | 'mode'>): boolean {
  const frontier = [state.blocks];
  const seen = new Set([hashBoardCanonical(state.blocks)]);
  for (let head = 0; head < frontier.length; head++) {
    for (const direction of ALL_DIRECTIONS) {
      const slide = resolveSlide({ ...state, blocks: frontier[head] }, direction, { collectEvents: false });
      if (!slide.changed) continue;
      // Survival: a run can only keep going if a swipe opens enough room to spawn
      // (>= 2 free 1x2 slots) or actually merges. A lone spare slot no longer saves you.
      if (slide.mergedCount > 0 || findEmptySlots(slide.blocks, state.gridSize).length >= 2) return true;

      const hash = hashBoardCanonical(slide.blocks);
      if (seen.has(hash)) continue;
      // Keep playing if the search cannot prove the deadlock within budget.
      if (seen.size >= 2500) return true;
      seen.add(hash);
      frontier.push(slide.blocks);
    }
  }
  return false;
}

export function applyMove(state: GameState, dir: Direction): MoveResult {
  if (state.status !== 'playing') {
    return { state, changed: false, events: [], scoreGain: 0, mergedCount: 0, exited: false };
  }

  const slide = resolveSlide(state, dir);
  if (!slide.changed) {
    return { state, changed: false, events: [], scoreGain: 0, mergedCount: 0, exited: false };
  }

  const snapshot = createSnapshot(state);
  const events: GameEvent[] = [...slide.events];
  let rngState = state.rngState;
  let nextBlockId = state.nextBlockId;
  let blocks = slide.blocks;
  let status: GameStatus = state.status;

  if (slide.exited) {
    status = 'won';
  } else if (!isPuzzleMode(state.mode)) {
    const slots = findEmptySlots(blocks, state.gridSize);
    if (slots.length >= 2) {
      const slotRoll = nextRandom(rngState);
      rngState = slotRoll.nextState;
      const valRoll = nextRandom(rngState);
      rngState = valRoll.nextState;

      // Adaptive escalating spawn tiers keyed to boardMax so Endless breaks the 5x5 tile-8 wall
      // and climbs tactically toward 16, 32, 64, 128+ while preserving pure axis-locked rules.
      const boardMax = blocks.reduce((m, b) => Math.max(m, b.value), 2);
      let value: number;
      if (boardMax < 8) {
        value = valRoll.value < 0.82 ? 2 : 4;
      } else if (boardMax === 8) {
        value = valRoll.value < 0.28 ? 2 : valRoll.value < 0.74 ? 4 : 8;
      } else if (boardMax === 16) {
        value = valRoll.value < 0.30 ? 4 : valRoll.value < 0.74 ? 8 : 16;
      } else {
        const tierHigh = boardMax;
        const tierMid = boardMax / 2;
        const tierLow = boardMax / 4;
        value = valRoll.value < 0.28 ? tierLow : valRoll.value < 0.74 ? tierMid : tierHigh;
      }

      // Smart lane affinity: when spawning a high tier (>= 8), prefer empty slots in the same
      // lane as an existing tile of equal value so merges are strategic rather than blind RNG.
      let candidateSlots = slots;
      if (value >= 8) {
        const matchingSlots = slots.filter((s) =>
          blocks.some((b) =>
            b.value === value &&
            b.orientation === s.orientation &&
            (s.orientation === 'H' ? b.row === s.row : b.col === s.col),
          ),
        );
        if (matchingSlots.length > 0) candidateSlots = matchingSlots;
      }

      const slot = candidateSlots[Math.floor(slotRoll.value * candidateSlots.length)];
      const spawned: Block = {
        id: nextBlockId++,
        orientation: slot.orientation,
        row: slot.row,
        col: slot.col,
        value,
      };
      blocks = [...blocks, spawned];
      events.push({ type: 'spawn', block: cloneBlock(spawned) });
    }

  }

  if (!slide.exited) {
    const nextBoard = { ...state, blocks };
    const canContinue = state.mode === 'ranked' || state.mode === 'practice'
      ? hasEndlessContinuation(nextBoard)
      : hasAnyLegalMove(nextBoard);
    if (!canContinue) status = 'gameover';
  }

  const nextState: GameState = {
    ...state,
    blocks,
    score: state.score + slide.scoreGain,
    moves: state.moves + 1,
    status,
    rngState,
    nextBlockId,
    history: [...state.history, snapshot],
  };

  return {
    state: nextState,
    changed: true,
    events,
    scoreGain: slide.scoreGain,
    mergedCount: slide.mergedCount,
    exited: slide.exited,
  };
}

export function undoMove(state: GameState): { state: GameState; undone: boolean } {
  if (state.mode === 'ranked' || state.history.length === 0) {
    return { state, undone: false };
  }
  const previous = state.history[state.history.length - 1];
  const nextHistory = state.history.slice(0, -1);

  return {
    undone: true,
    state: {
      ...state,
      blocks: cloneBlocks(previous.blocks),
      score: previous.score,
      moves: previous.moves,
      status: previous.status,
      rngState: previous.rngState,
      nextBlockId: previous.nextBlockId,
      history: nextHistory,
    },
  };
}

export function restartGame(state: GameState, level?: LevelDef, newEndlessSeed?: number): GameState {
  if (isPuzzleMode(state.mode)) {
    if (!level) {
      if (state.history.length === 0) return state;
      const initial = state.history[0];
      return {
        ...state,
        blocks: cloneBlocks(initial.blocks),
        score: initial.score,
        moves: initial.moves,
        status: initial.status,
        rngState: initial.rngState,
        nextBlockId: initial.nextBlockId,
        history: [],
      };
    }
    return createPuzzleState(level, state.levelIndex, state.mode);
  }
  const seed = state.mode === 'endless' ? state.rngState : state.history[0]?.rngState ?? state.rngState;
  return createEndlessState(newEndlessSeed ?? seed, state.mode);
}

/**
 * Exact state hash including block IDs, positions, values, orientation, target flag,
 * score, moves, status, RNG state, and nextBlockId. Used to prove lossless undo.
 */
export function hashFullState(state: GameState): string {
  const snapshot = ({ blocks, score, moves, status, rngState, nextBlockId }: GameSnapshot) => [
    blocks.map((b) => [b.id, b.orientation, b.row, b.col, b.value, b.isTarget ?? null]),
    score, moves, status, rngState, nextBlockId,
  ];
  return JSON.stringify([
    state.mode, state.levelIndex, state.levelId, state.levelName, state.gridSize, state.exitCol,
    snapshot(state), state.history.map(snapshot),
  ]);
}

/**
 * Canonical board hash ignoring block IDs and counters.
 * Used by BFS solver to prune equivalent board states cleanly.
 */
export function hashBoardCanonical(blocks: readonly Block[]): string {
  return [...blocks]
    .sort((a, b) => {
      if (a.orientation !== b.orientation) return a.orientation < b.orientation ? -1 : 1;
      if (a.row !== b.row) return a.row - b.row;
      if (a.col !== b.col) return a.col - b.col;
      if (a.value !== b.value) return a.value - b.value;
      return (a.isTarget ? 1 : 0) - (b.isTarget ? 1 : 0);
    })
    .map((b) => `${b.orientation}${b.row}${b.col}:${b.value}${b.isTarget ? 'T' : ''}`)
    .join(',');
}

export { computeMatchEndSummary } from './settlement.ts';
export type { MatchEndFacts } from './settlement.ts';
