import type { DifficultyProfile, SolverWorkerRequest, SolverWorkerResponse } from '../../contracts/index.ts';
import { GRID_SIZE, validateBoard } from '../rules/engine.ts';
import { solvePuzzleBFS } from '../rules/solver.ts';
import type { SearchLimits } from '../rules/solver.ts';

export const SOLVER_PROFILES: Readonly<Record<DifficultyProfile, Readonly<Required<SearchLimits>>>> = {
  relaxed: { maxDepth: 4, maxStates: 200 },
  standard: { maxDepth: 8, maxStates: 1000 },
  tactical: { maxDepth: 12, maxStates: 4000 },
  master: { maxDepth: 28, maxStates: 20000 },
};

export function runSolverRequest(request: SolverWorkerRequest): SolverWorkerResponse {
  const requestedProfile = request?.profile;
  const knownProfile = Object.prototype.hasOwnProperty.call(SOLVER_PROFILES, requestedProfile);
  const context = {
    requestId: request?.requestId ?? -1,
    matchId: request?.matchId ?? '',
    profile: knownProfile ? requestedProfile : 'standard' as const,
  };

  try {
    const state = request?.state;
    if (
      !knownProfile ||
      !Number.isSafeInteger(context.requestId) || context.requestId < 0 ||
      typeof context.matchId !== 'string' || context.matchId.length === 0 ||
      !state || state.gridSize !== GRID_SIZE ||
      (state.mode !== 'puzzle' && state.mode !== 'daily') ||
      !Number.isInteger(state.exitCol) || state.exitCol < 0 || state.exitCol >= state.gridSize ||
      !Array.isArray(state.blocks) || state.blocks.length > Math.floor(state.gridSize ** 2 / 2)
    ) throw new Error('Invalid solver request');

    validateBoard(state.blocks, state.gridSize);
    const targets = state.blocks.filter((block) => block.isTarget);
    if (targets.length !== 1 || targets[0].orientation !== 'V' || targets[0].col !== state.exitCol) {
      throw new Error('The board needs one vertical target in the exit column');
    }

    const result = solvePuzzleBFS(state, SOLVER_PROFILES[context.profile]);
    if (result.solvable) {
      return {
        ...context,
        status: 'ok',
        direction: result.moves[0],
        remainingMoves: result.minMoves,
        statesExplored: result.statesExplored,
        reason: null,
      };
    }
    return {
      ...context,
      status: result.capped ? 'capped' : 'unsolvable',
      direction: null,
      remainingMoves: null,
      statesExplored: result.statesExplored,
      reason: result.capped ? 'The assist profile reached its search limit' : 'No route to the exit from this board',
    };
  } catch (error) {
    return {
      ...context,
      status: 'error',
      direction: null,
      remainingMoves: null,
      statesExplored: 0,
      reason: error instanceof Error ? error.message : 'Solver failed',
    };
  }
}
