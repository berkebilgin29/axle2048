import assert from 'node:assert/strict';
import { it } from 'node:test';
import type { DifficultyProfile, SolverWorkerRequest } from '../../src/contracts/index.ts';
import { runSolverRequest, SOLVER_PROFILES } from '../../src/game/ai/solver.ts';
import {
  applyMove,
  createPuzzleState,
  getDailyPuzzle,
  hashBoardCanonical,
  isSolvableWithoutMerges,
  LEVELS,
  solvePuzzleBFS,
  solvePuzzleWithoutMerges,
} from '../../src/game/rules/index.ts';

const consecutiveDates = Array.from({ length: 25 }, (_, day) =>
  new Date(Date.UTC(2028, 1, 14 + day)).toISOString().slice(0, 10),
);
const tournament = [
  ...LEVELS.map((level, index) => ({
    id: level.title, state: createPuzzleState(level, index), par: level.parMoves, mode: 'puzzle' as const,
  })),
  ...consecutiveDates.map((date) => {
    const daily = getDailyPuzzle(date);
    return { id: date, state: createPuzzleState(daily, 0, 'daily'), par: daily.parMoves, mode: 'daily' as const };
  }),
];

it('verifies 40 curated boards and 25 consecutive daily boards with uncapped merge proofs', () => {
  assert.equal(tournament.filter(({ mode }) => mode === 'puzzle').length, 40);
  assert.equal(tournament.filter(({ mode }) => mode === 'daily').length, 25);
  assert.equal(new Set(LEVELS.map(({ id }) => id)).size, 40);
  const dailyLayouts = new Set<string>();
  for (const { id, state, par, mode } of tournament) {
    const result = solvePuzzleBFS(state, 2000);
    assert.ok(result.solvable && !result.capped, id);
    assert.equal(result.minMoves, par, id);
    assert.ok(result.minMoves >= (mode === 'daily' ? 4 : 2) && result.minMoves <= 14, id);
    assert.ok(result.statesExplored <= 200, id);
    assert.equal(solvePuzzleWithoutMerges(state, 2000).capped, false, id);
    assert.equal(isSolvableWithoutMerges(state, 2000), false, id);
    if (mode === 'daily') dailyLayouts.add(hashBoardCanonical(state.blocks));
  }
  assert.ok(dailyLayouts.size >= 20, `Expected varied daily layouts, got ${dailyLayouts.size}`);
});

it('reproduces daily boards and exact par from valid UTC calendar dates', () => {
  for (const date of consecutiveDates) {
    assert.deepEqual(getDailyPuzzle(date), getDailyPuzzle(date));
    assert.equal(getDailyPuzzle(date).dateKey, date);
  }
  assert.equal(new Set(consecutiveDates.map((date) => getDailyPuzzle(date).seed)).size, 25);
  assert.ok(consecutiveDates.includes('2028-02-29'));
  for (const date of ['2027-02-29', '2028-02-30', '2028-2-01', '2028-02-01T00:00:00Z', '2028-13-01']) {
    assert.throws(() => getDailyPuzzle(date), RangeError);
  }
});

it('solves strictly more boards as the assist profiles deepen', () => {
  const profiles = Object.keys(SOLVER_PROFILES) as DifficultyProfile[];
  const counts = profiles.map((profile) => {
    let solved = 0;
    for (const { id, state, par, mode } of tournament) {
      const input: SolverWorkerRequest = {
        requestId: 1, matchId: id, profile,
        state: { blocks: state.blocks, exitCol: state.exitCol!, gridSize: state.gridSize, mode },
      };
      const result = runSolverRequest(input);
      assert.ok(result.statesExplored <= SOLVER_PROFILES[profile].maxStates);
      if (result.status !== 'ok') {
        assert.equal(result.status, 'capped', `${id} / ${profile}`);
        continue;
      }
      const step = applyMove(state, result.direction);
      assert.equal(step.changed, true);
      assert.equal(result.remainingMoves, par);
      assert.equal(step.exited ? 0 : solvePuzzleBFS(step.state).minMoves, par - 1);
      solved++;
    }
    return solved;
  });

  assert.ok(counts[0] > 0);
  assert.equal(counts.at(-1), tournament.length);
  for (let i = 1; i < counts.length; i++) assert.ok(counts[i] > counts[i - 1], counts.join(', '));
});
