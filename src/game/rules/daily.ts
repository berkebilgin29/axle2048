import type { DailyPuzzleMeta, LevelDef } from '../../contracts/index.ts';
import { isDateKey } from './dateKey.ts';
import { createPuzzleState, findEmptySlots, GRID_SIZE } from './engine.ts';
import { LEVELS } from './levels.ts';
import { nextRandom } from './rng.ts';
import { solvePuzzleBFS, solvePuzzleWithoutMerges } from './solver.ts';

export interface DailyPuzzle extends LevelDef, DailyPuzzleMeta {
  parMoves: number;
}

const DAILY_TEMPLATES = LEVELS.filter(({ minMoves }) => minMoves >= 5 && minMoves <= 12);
const SEARCH_BUDGET = 2500;

export function getDailyPuzzle(dateKey: string): DailyPuzzle {
  if (!isDateKey(dateKey)) throw new RangeError('Expected a valid UTC date key in YYYY-MM-DD format');

  // This seed and the template order define the daily sequence.
  let seed = 2166136261;
  for (const digit of dateKey) seed = Math.imul(seed ^ digit.charCodeAt(0), 16777619) >>> 0;
  let rng = seed;
  const roll = (bound: number): number => {
    const { value, nextState } = nextRandom(rng);
    rng = nextState;
    return Math.floor(value * bound);
  };

  const template = DAILY_TEMPLATES[roll(DAILY_TEMPLATES.length)];
  const mirrored = roll(2) === 1;
  const base: LevelDef = {
    id: 0,
    name: `Günlük ${dateKey}`,
    subtitle: 'Engelleri birleştirip yolu aç ve altın bloğu üst kapıdan çıkar',
    exitCol: mirrored ? GRID_SIZE - 1 - template.exitCol : template.exitCol,
    seed,
    blocks: template.blocks.map((block) => ({
      ...block,
      col: mirrored ? GRID_SIZE - block.col - (block.orientation === 'H' ? 2 : 1) : block.col,
    })),
  };

  // Try seeded changes to the traffic, then verify the base layout as a guaranteed fallback.
  for (let attempt = 0; attempt <= 6; attempt++) {
    const blocks = base.blocks.map((block) => ({ ...block }));
    if (attempt < 6 && blocks.length > 2) {
      const [{ isTarget: _, ...spare }] = blocks.splice(1 + roll(blocks.length - 1), 1);
      const slots = findEmptySlots(blocks.map((block, index) => ({ ...block, id: index + 1 })), GRID_SIZE);
      if (slots.length === 0) continue;
      const slot = slots[roll(slots.length)];
      blocks.push({ ...slot, value: roll(2) === 0 ? spare.value : 2 ** (1 + roll(4)) });
    }
    const candidate = { ...base, blocks };
    const board = createPuzzleState(candidate, 0, 'daily');
    const solved = solvePuzzleBFS(board, SEARCH_BUDGET);
    if (!solved.solvable || solved.minMoves < 4 || solved.minMoves > 14) continue;
    const withoutMerges = solvePuzzleWithoutMerges(board, SEARCH_BUDGET);
    if (!withoutMerges.solvable && !withoutMerges.capped) {
      return { ...candidate, dateKey, title: base.name, minMoves: solved.minMoves, parMoves: solved.minMoves };
    }
  }

  // Guaranteed non-throwing fallback to the verified mirrored template itself.
  const fallbackBoard = createPuzzleState(base, 0, 'daily');
  const fallbackSolved = solvePuzzleBFS(fallbackBoard, SEARCH_BUDGET);
  return {
    ...base,
    dateKey,
    title: base.name,
    minMoves: fallbackSolved.solvable ? fallbackSolved.minMoves : template.minMoves,
    parMoves: fallbackSolved.solvable ? fallbackSolved.minMoves : template.minMoves,
  };
}
