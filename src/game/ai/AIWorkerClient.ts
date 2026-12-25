import type { SolverWorkerRequest, SolverWorkerResponse } from '../../contracts/index.ts';
import { runSolverRequest } from './solver.ts';

export interface SolverWorkerPort {
  postMessage(request: SolverWorkerRequest): void;
  addEventListener(type: 'message' | 'error' | 'messageerror', listener: EventListener): void;
  removeEventListener(type: 'message' | 'error' | 'messageerror', listener: EventListener): void;
  terminate(): void;
}

type HintRequest = Omit<SolverWorkerRequest, 'requestId'>;

interface PendingRequest {
  request: SolverWorkerRequest;
  resolve: (response: SolverWorkerResponse | null) => void;
}

function startWorker(): SolverWorkerPort | null {
  if (typeof Worker === 'undefined') return null;
  return new Worker(new URL('./AI.worker.ts', import.meta.url), { type: 'module' });
}

export class AIWorkerClient {
  private worker: SolverWorkerPort | null = null;
  private workerUnavailable = false;
  private failure: string | null = null;
  private disposed = false;
  private requestId = 0;
  private matchId: string | null = null;
  private pending: PendingRequest | null = null;

  constructor(createWorker: () => SolverWorkerPort | null = startWorker) {
    try {
      this.worker = createWorker();
      this.workerUnavailable = this.worker === null;
    } catch (error) {
      const name = error instanceof Error ? error.name : '';
      this.workerUnavailable = name === 'SecurityError' || name === 'NotSupportedError';
      if (!this.workerUnavailable) this.failure = 'The solver worker could not start';
    }
    this.worker?.addEventListener('message', this.onMessage);
    this.worker?.addEventListener('error', this.onFailure);
    this.worker?.addEventListener('messageerror', this.onFailure);
  }

  setMatch(matchId: string): void {
    if (this.matchId === matchId || this.disposed) return;
    this.cancelPending();
    this.matchId = matchId;
  }

  /** Resolves with null if this request is superseded or cancelled. */
  requestHint({ matchId, profile, state }: HintRequest): Promise<SolverWorkerResponse | null> {
    if (this.disposed) return Promise.resolve(null);
    this.cancelPending();
    this.matchId = matchId;

    const request: SolverWorkerRequest = {
      requestId: ++this.requestId,
      matchId,
      profile,
      state: {
        mode: state.mode,
        gridSize: state.gridSize,
        exitCol: state.exitCol,
        blocks: state.blocks.map((block) => ({ ...block })),
      },
    };

    return new Promise((resolve) => {
      this.pending = { request, resolve };
      if (this.workerUnavailable) {
        queueMicrotask(() => {
          if (this.pending?.request === request) this.accept(runSolverRequest(request));
        });
      } else if (this.worker) {
        try {
          this.worker.postMessage(request);
        } catch {
          this.fail('The solver request could not be sent');
        }
      } else {
        this.fail(this.failure ?? 'The solver worker is unavailable');
      }
    });
  }

  cancelPending(): void {
    const pending = this.pending;
    this.pending = null;
    pending?.resolve(null);
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.cancelPending();
    this.stopWorker();
  }

  private readonly onMessage: EventListener = (event) => {
    this.accept((event as MessageEvent<SolverWorkerResponse>).data);
  };

  private readonly onFailure: EventListener = () => {
    this.fail('The solver worker failed');
  };

  private accept(response: SolverWorkerResponse): void {
    const pending = this.pending;
    if (
      !pending || !response ||
      response.requestId !== pending.request.requestId ||
      response.matchId !== pending.request.matchId ||
      response.matchId !== this.matchId ||
      response.profile !== pending.request.profile
    ) return;
    this.pending = null;
    pending.resolve(response);
  }

  private fail(reason: string): void {
    this.failure = reason;
    this.stopWorker();
    const { requestId, matchId, profile } = this.pending?.request ?? {};
    if (requestId === undefined || matchId === undefined || profile === undefined) return;
    this.accept({ requestId, matchId, profile, status: 'error', direction: null, remainingMoves: null, statesExplored: 0, reason });
  }

  private stopWorker(): void {
    if (!this.worker) return;
    this.worker.removeEventListener('message', this.onMessage);
    this.worker.removeEventListener('error', this.onFailure);
    this.worker.removeEventListener('messageerror', this.onFailure);
    this.worker.terminate();
    this.worker = null;
  }
}
