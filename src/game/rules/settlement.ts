import type { GameState, MatchEndSummary, ProfileV2, RewardClaim } from '../../contracts/index.ts';
import { isDateKey } from './dateKey.ts';

export type Stars = 1 | 2 | 3;

export interface MatchEndFacts {
  matchId: string;
  state: Pick<GameState, 'mode' | 'status' | 'moves' | 'score' | 'levelId' | 'blocks'>;
  /** Captured at match start. */
  dateKey?: string;
  parMoves?: number;
  abandoned?: boolean;
  surrendered?: boolean;
  usedHint?: boolean;
  usedUndo?: boolean;
  restarted?: boolean;
}

type RewardHistory = Pick<ProfileV2, 'claimedRewards' | 'dailyCompletedKeys' | 'starsByLevel'>;

export const RANKED_REWARD_THRESHOLDS = [
  // Adaptive Endless spawns unlock 16, 32, 64, 128+ on the 5x5 axis-locked board.
  { score: 24, tile: 8, moves: 8, trophies: 2 },
  { score: 64, tile: 16, moves: 12, trophies: 3 },
  { score: 140, tile: 32, moves: 16, trophies: 5 },
  { score: 280, tile: 64, moves: 20, trophies: 8 },
  { score: 520, tile: 128, moves: 24, trophies: 12 },
  { score: 900, tile: 256, moves: 28, trophies: 16 },
] as const;

export function gradeStars(moves: number, parMoves: number): Stars {
  if (moves <= parMoves) return 3;
  return moves <= parMoves + Math.max(2, Math.ceil(parMoves / 3)) ? 2 : 1;
}

export function evaluateMatchEnd(
  facts: MatchEndFacts,
  progress?: RewardHistory,
  alreadySettled = false,
): { summary: MatchEndSummary; claims: RewardClaim[]; highestTile: number } {
  const { state, dateKey, parMoves } = facts;
  const { moves, score, status, levelId } = state;
  const mode = state.mode === 'endless' ? 'practice' : state.mode;
  const abandoned = Boolean(facts.abandoned || facts.surrendered || facts.restarted);
  const summary: MatchEndSummary = {
    matchId: facts.matchId, mode, score, moves, ...(abandoned ? { abandoned } : {}),
    antiFarmEligible: false, trophiesDelta: 0, starsEarned: 0,
  };
  const highestTile = state.blocks.reduce((max, block) => Math.max(max, block.value), 0);
  const claims: RewardClaim[] = [];
  const result = { summary, claims, highestTile };
  if (
    abandoned || alreadySettled || mode === 'practice' ||
    typeof facts.matchId !== 'string' || !facts.matchId.trim() ||
    !Number.isSafeInteger(moves) || moves < 1 || !Number.isSafeInteger(score) || score < 0
  ) return result;

  const claimed = new Set(progress?.claimedRewards.map(({ claimKey }) => claimKey));
  const award = (claimKey: string, trophiesDelta: number) => {
    if (claimed.has(claimKey)) return;
    claimed.add(claimKey);
    claims.push({ claimKey, trophiesDelta });
    summary.trophiesDelta += trophiesDelta;
  };

  if (mode === 'ranked') {
    if (status !== 'gameover' || facts.usedHint || facts.usedUndo) return result;
    summary.antiFarmEligible = true;
    for (const threshold of RANKED_REWARD_THRESHOLDS) {
      if (score >= threshold.score && highestTile >= threshold.tile && moves >= threshold.moves) {
        award(`ranked:${threshold.score}`, threshold.trophies);
      }
    }
  } else if (mode === 'daily' && status === 'won' && isDateKey(dateKey)) {
    if (!progress?.dailyCompletedKeys.includes(dateKey)) award(`daily:${dateKey}`, 4);
    summary.antiFarmEligible = claims.length > 0;
  } else if (
    mode === 'puzzle' && status === 'won' && levelId !== null &&
    Number.isSafeInteger(levelId) && levelId > 0 &&
    parMoves !== undefined && Number.isSafeInteger(parMoves) && parMoves > 0
  ) {
    const previous = progress?.starsByLevel[levelId] ?? 0;
    const stars = gradeStars(moves, parMoves);
    for (let tier = previous + 1; tier <= stars; tier++) {
      award(`puzzle:${levelId}:star:${tier}`, tier);
    }
    summary.starsEarned = Math.max(stars - previous, 0) as MatchEndSummary['starsEarned'];
    summary.antiFarmEligible = claims.length > 0 || summary.starsEarned > 0;
  }
  return result;
}

export function computeMatchEndSummary(facts: MatchEndFacts, progress?: RewardHistory): MatchEndSummary {
  return evaluateMatchEnd(facts, progress).summary;
}
