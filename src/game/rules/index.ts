export {
  GRID_SIZE,
  EXIT_COL,
  ENDLESS_SPAWN_TWO_PROB,
  directionAxis,
  blockCells,
  buildOccupancy,
  createPuzzleState,
  createEndlessState,
  validateBoard,
  findEmptySlots,
  resolveSlide,
  getMovableBlockIds,
  hasAnyLegalMove,
  hasEndlessContinuation,
  applyMove,
  undoMove,
  restartGame,
  hashFullState,
  hashBoardCanonical,
  computeMatchEndSummary,
} from './engine.ts';
export type { MatchEndFacts } from './engine.ts';
export { LEVELS, PUZZLE_LEVELS } from './levels.ts';
export type { CuratedLevel } from './levels.ts';
export { getDailyPuzzle } from './daily.ts';
export type { DailyPuzzle } from './daily.ts';
export { nextRandom, normalizeSeed } from './rng.ts';
export { solvePuzzleBFS, getNextHint, isSolvableWithoutMerges, solvePuzzleWithoutMerges } from './solver.ts';
