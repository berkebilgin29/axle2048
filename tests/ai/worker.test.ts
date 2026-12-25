import assert from 'node:assert/strict';
import { it } from 'node:test';
import type { SolverWorkerRequest, SolverWorkerResponse } from '../../src/contracts/index.ts';
import { AIWorkerClient } from '../../src/game/ai/AIWorkerClient.ts';
import { runSolverRequest, SOLVER_PROFILES } from '../../src/game/ai/solver.ts';
import { applyMove, createPuzzleState, LEVELS } from '../../src/game/rules/index.ts';

const board = createPuzzleState(LEVELS[0], 0);
const state: SolverWorkerRequest['state'] = {
  blocks: board.blocks, gridSize: board.gridSize, exitCol: LEVELS[0].exitCol, mode: 'puzzle',
};

class FakeWorker extends EventTarget {
  readonly sent: SolverWorkerRequest[] = [];
  terminations = 0;
  removed: string[] = [];

  postMessage(request: SolverWorkerRequest): void {
    this.sent.push(request);
  }

  override removeEventListener(type: string, listener: EventListenerOrEventListenerObject | null): void {
    this.removed.push(type);
    super.removeEventListener(type, listener);
  }

  terminate(): void {
    this.terminations++;
  }

  deliver(response: SolverWorkerResponse): void {
    this.dispatchEvent(new MessageEvent('message', { data: response }));
  }
}

it('echoes both IDs and returns a verified shortest opening from all four assist profiles', () => {
  for (const profile of Object.keys(SOLVER_PROFILES) as SolverWorkerRequest['profile'][]) {
    const request = { requestId: 5, matchId: 'a', profile, state };
    const response = runSolverRequest(request);
    assert.equal(response.status, 'ok');
    assert.equal(response.requestId, request.requestId);
    assert.equal(response.matchId, request.matchId);
    assert.equal(response.profile, profile);
    assert.equal(response.remainingMoves, 2);
    assert.equal(response.reason, null);
    assert.ok(response.statesExplored <= SOLVER_PROFILES[profile].maxStates);
    assert.ok(applyMove(board, response.direction).changed);
    assert.deepEqual(runSolverRequest(request), response);
  }
});

it('reports a bounded search cap, exhaustive failure and malformed boards distinctly', () => {
  const request = { requestId: 10, matchId: 'search', profile: 'relaxed' as const, state };
  const hard = LEVELS.at(-1)!;
  const blocks = createPuzzleState(hard, 0).blocks;
  const capped = runSolverRequest({ ...request, state: { ...state, blocks, mode: 'daily' } });
  assert.equal(capped.status, 'capped');
  assert.equal(capped.direction, null);
  assert.equal(capped.remainingMoves, null);
  assert.equal(capped.requestId, 10);

  const dead = {
    ...state,
    blocks: [
      { id: 1, orientation: 'V' as const, row: 3, col: 2, value: 32, isTarget: true },
      { id: 2, orientation: 'V' as const, row: 0, col: 2, value: 8 },
    ],
  };
  const exhausted = runSolverRequest({ ...request, state: dead });
  assert.equal(exhausted.status, 'unsolvable');
  assert.ok(exhausted.statesExplored > 0);
  const malformed = runSolverRequest({ ...request, state: { ...dead, blocks: dead.blocks.concat(dead.blocks[0]) } });
  assert.equal(malformed.status, 'error');
  assert.equal(malformed.statesExplored, 0);
  assert.equal(malformed.matchId, 'search');
});

it('drops stale request IDs, mismatched match IDs and changed assist profiles', async () => {
  const worker = new FakeWorker();
  const client = new AIWorkerClient(() => worker);
  const old = client.requestHint({ matchId: 'first', profile: 'relaxed', state });
  const pending = client.requestHint({ matchId: 'second', profile: 'standard', state });
  assert.equal(await old, null);

  const latest = runSolverRequest(worker.sent[1]);
  assert.ok(worker.sent[1].requestId > worker.sent[0].requestId);
  worker.deliver({ ...latest, requestId: worker.sent[0].requestId });
  worker.deliver({ ...latest, matchId: 'first' });
  worker.deliver({ ...latest, profile: 'master' });
  worker.deliver(latest);
  assert.deepEqual(await pending, latest);
  client.dispose();
});

it('cancels pending hints on board or match change and releases worker resources on disposal', async () => {
  const worker = new FakeWorker();
  const client = new AIWorkerClient(() => worker);

  const cancelled = client.requestHint({ matchId: 'a', profile: 'master', state });
  client.cancelPending();
  worker.deliver(runSolverRequest(worker.sent[0]));
  assert.equal(await cancelled, null);

  const displaced = client.requestHint({ matchId: 'a', profile: 'master', state });
  client.setMatch('b');
  assert.equal(await displaced, null);

  const disposed = client.requestHint({ matchId: 'b', profile: 'master', state });
  client.dispose();
  client.dispose();
  worker.deliver(runSolverRequest(worker.sent[2]));
  assert.equal(await disposed, null);
  assert.equal(worker.terminations, 1);
  assert.deepEqual(worker.removed, ['message', 'error', 'messageerror']);
  assert.equal(await client.requestHint({ matchId: 'b', profile: 'master', state }), null);
});

it('takes a snapshot containing only the solver fields', async () => {
  const worker = new FakeWorker();
  const client = new AIWorkerClient(() => worker);
  const live = { ...board, ...state, blocks: state.blocks.map((block) => ({ ...block })) };
  const pending = client.requestHint({ matchId: 'a', profile: 'standard', state: live });
  live.blocks[0].row = 0;
  assert.deepEqual(Object.keys(worker.sent[0].state).sort(), ['blocks', 'exitCol', 'gridSize', 'mode']);
  assert.equal(worker.sent[0].state.blocks[0].row, 3);
  const reply = runSolverRequest(worker.sent[0]);
  worker.deliver(reply);
  assert.equal((await pending)?.status, 'ok');
  client.dispose();
});

it('uses the bounded fallback if workers are absent or blocked, and can cancel before it runs', async () => {
  for (const factory of [
    () => null,
    () => { throw new DOMException('Workers blocked', 'SecurityError'); },
  ]) {
    const client = new AIWorkerClient(factory);
    const queued = client.requestHint({ matchId: 'offline', profile: 'relaxed', state });
    client.cancelPending();
    assert.equal(await queued, null);
    const response = await client.requestHint({ matchId: 'offline', profile: 'relaxed', state });
    assert.equal(response?.status, 'ok');
    assert.equal(response?.remainingMoves, 2);
    assert.equal(response?.matchId, 'offline');
    client.dispose();
  }
});

it('retires a failed worker without falling back to synchronous search', async () => {
  const worker = new FakeWorker();
  const client = new AIWorkerClient(() => worker);
  const pending = client.requestHint({ matchId: 'a', profile: 'relaxed', state });
  worker.dispatchEvent(new Event('error'));
  assert.equal((await pending)?.status, 'error');
  assert.equal((await client.requestHint({ matchId: 'b', profile: 'master', state }))?.status, 'error');
  assert.equal(worker.terminations, 1);
  client.dispose();
});
