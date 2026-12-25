import type { SolverWorkerRequest, SolverWorkerResponse } from '../../contracts/index.ts';
import { runSolverRequest } from './solver.ts';

const worker = globalThis as unknown as {
  onmessage: (event: MessageEvent<SolverWorkerRequest>) => void;
  postMessage(response: SolverWorkerResponse): void;
};

worker.onmessage = ({ data }) => worker.postMessage(runSolverRequest(data));
