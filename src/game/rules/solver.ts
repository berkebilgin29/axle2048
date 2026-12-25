import type { Block, Direction, GameState, LevelDef, SolveResult } from '../../contracts/index.ts';
import { createPuzzleState, hashBoardCanonical, isPuzzleMode, resolveSlide } from './engine.ts';

const DIRECTIONS: readonly Direction[] = ['up', 'left', 'right', 'down'];
type PuzzleBoard = Pick<GameState, 'blocks' | 'gridSize' | 'exitCol' | 'mode'>;
type PuzzleInput = PuzzleBoard | LevelDef;

export interface SearchLimits {
  maxStates: number;
  maxDepth?: number;
}

interface QueueNode {
  blocks: Block[];
  parent: number;
  move: Direction | null;
  depth: number;
}

function noSolution(statesExplored: number, capped = false): SolveResult {
  return { solvable: false, moves: [], minMoves: -1, statesExplored, capped };
}

function search(
  input: PuzzleInput,
  { maxStates, maxDepth = Infinity }: SearchLimits,
  allowMerges: boolean,
): SolveResult {
  const state = 'mode' in input ? input : createPuzzleState(input, 0);
  if (!isPuzzleMode(state.mode) || state.exitCol === null) return noSolution(0);
  if (
    !Number.isSafeInteger(maxStates) || maxStates < 1 ||
    (maxDepth !== Infinity && (!Number.isSafeInteger(maxDepth) || maxDepth < 0))
  ) return noSolution(0, true);

  const visited = new Set([hashBoardCanonical(state.blocks)]);
  const queue: QueueNode[] = [{ blocks: state.blocks, parent: -1, move: null, depth: 0 }];
  const options = { allowMerges, collectEvents: false };
  let depthCapped = false;
  let stateCapDepth = Infinity;

  for (let head = 0; head < queue.length; head++) {
    const node = queue[head];
    if (node.depth > stateCapDepth) break;
    const atDepthLimit = node.depth >= maxDepth;
    for (const dir of DIRECTIONS) {
      const result = resolveSlide({
        blocks: node.blocks, gridSize: state.gridSize, exitCol: state.exitCol, mode: state.mode,
      }, dir, options);
      if (!result.changed) continue;
      if (result.exited) {
        if (atDepthLimit) return noSolution(visited.size, true);
        const moves: Direction[] = [dir];
        for (let cursor = head; queue[cursor].move !== null; cursor = queue[cursor].parent) {
          moves.push(queue[cursor].move!);
        }
        moves.reverse();
        return { solvable: true, moves, minMoves: moves.length, statesExplored: visited.size, capped: false };
      }

      const hash = hashBoardCanonical(result.blocks);
      if (visited.has(hash)) continue;
      if (atDepthLimit) {
        depthCapped = true;
        continue;
      }
      if (visited.size >= maxStates) {
        // Check the rest of this layer for exits before stopping at the incomplete layer.
        stateCapDepth = node.depth;
        continue;
      }
      visited.add(hash);
      queue.push({ blocks: result.blocks, parent: head, move: dir, depth: node.depth + 1 });
    }
  }
  return noSolution(visited.size, depthCapped || stateCapDepth < Infinity);
}

/** A deterministic shortest-path search over the same moves used by the game. */
export function solvePuzzleBFS(state: PuzzleInput, limits: number | SearchLimits = 60000): SolveResult {
  return search(state, typeof limits === 'number' ? { maxStates: limits } : limits, true);
}

/** Exhaust the board graph with the merge rule disabled to prove merges are needed. */
export function solvePuzzleWithoutMerges(state: PuzzleInput, maxStates = 25000): SolveResult {
  return search(state, { maxStates }, false);
}

export function isSolvableWithoutMerges(state: PuzzleInput, maxStates = 25000): boolean {
  const result = solvePuzzleWithoutMerges(state, maxStates);
  if (result.capped) throw new RangeError('State budget exhausted before proving whether merges are required');
  return result.solvable;
}

export function getNextHint(state: GameState): { direction: Direction; remaining: number } | null {
  if (state.status !== 'playing') return null;
  const solution = solvePuzzleBFS(state);
  return solution.solvable ? { direction: solution.moves[0], remaining: solution.minMoves } : null;
}
