export type Orientation = 'H' | 'V';

export type Direction = 'left' | 'right' | 'up' | 'down';

export type ActiveGameMode = 'puzzle' | 'daily' | 'ranked' | 'practice';

/** Phase 1 callers still pass 'endless'. New matches use ActiveGameMode. */
export type GameMode = ActiveGameMode | 'endless';

export type DifficultyProfile = 'relaxed' | 'standard' | 'tactical' | 'master';

export type BoardThemeId =
  | 'nordic_oak'
  | 'kyoto_slate'
  | 'terracotta_sun'
  | 'walnut_brass'
  | 'aegean_marble'
  | 'midnight_plum'
  | 'amber_sand'
  | 'grand_obsidian';
export type TileFinishId = 'matte_ceramic' | 'brushed_porcelain' | 'glazed_stone';

export interface SettingsState {
  muted: boolean;
  hapticsEnabled: boolean;
  reducedMotion: boolean;
  autoChapterTheme?: boolean;
  assistProfile: DifficultyProfile;
  themeId: BoardThemeId;
  tileFinishId: TileFinishId;
}

export type CosmeticItem = {
  name: string;
  unlock: 'default' | { chestKey: string };
} & (
  | { kind: 'theme'; id: BoardThemeId }
  | { kind: 'finish'; id: TileFinishId }
);

export interface RewardClaim {
  /** Stable across retries, replays and app restarts. */
  claimKey: string;
  trophiesDelta: number;
  cosmeticId?: CosmeticItem['id'];
}

export interface MilestoneChest {
  claimKey: string;
  requiredTrophies: number;
  cosmeticId: CosmeticItem['id'];
}

export interface ProfileV2 {
  version: 2;
  /** Runtime guard for a safe in-memory view of an unsupported save. */
  readOnlyLock?: boolean;
  trophies: number;
  starsByLevel: Partial<Record<number, 1 | 2 | 3>>;
  completedLevels: number[];
  dailyCompletedKeys: string[];
  bestRankedScore: number;
  bestEndlessTile: number;
  unlockedCosmetics: CosmeticItem['id'][];
  claimedRewards: RewardClaim[];
  settings: SettingsState;
  stats: {
    rankedMatches: number;
    legacyBestEndlessScore: number;
  };
}

export interface DailyPuzzleMeta {
  /** UTC calendar date, YYYY-MM-DD. */
  dateKey: string;
  seed: number;
  minMoves: number;
  title: string;
}

export interface MatchEndSummary {
  matchId: string;
  mode: ActiveGameMode;
  score: number;
  moves: number;
  abandoned?: boolean;
  antiFarmEligible: boolean;
  trophiesDelta: number;
  starsEarned: 0 | 1 | 2 | 3;
}

export const DRAW_CALL_BUDGET = {
  maxDrawCalls: 80,
  maxTriangles: 150000,
  maxPixelRatio: 2,
} as const;

export type DrawCallBudget = typeof DRAW_CALL_BUDGET;

export type GameStatus = 'playing' | 'won' | 'gameover';

export interface Block {
  id: number;
  orientation: Orientation;
  row: number;
  col: number;
  value: number;
  isTarget?: boolean;
}

export interface LevelDef {
  id: number;
  name: string;
  subtitle: string;
  seed: number;
  exitCol: number;
  blocks: ReadonlyArray<{
    orientation: Orientation;
    row: number;
    col: number;
    value: number;
    isTarget?: boolean;
  }>;
}

export interface GameSnapshot {
  blocks: Block[];
  score: number;
  moves: number;
  status: GameStatus;
  rngState: number;
  nextBlockId: number;
}

export interface GameState {
  mode: GameMode;
  levelIndex: number;
  levelId: number | null;
  levelName: string;
  gridSize: number;
  exitCol: number | null;
  blocks: Block[];
  score: number;
  moves: number;
  status: GameStatus;
  rngState: number;
  nextBlockId: number;
  history: GameSnapshot[];
}

export interface SlideEvent {
  type: 'slide';
  blockId: number;
  fromRow: number;
  fromCol: number;
  toRow: number;
  toCol: number;
  orientation: Orientation;
  value: number;
  isTarget: boolean;
}

export interface MergeEvent {
  type: 'merge';
  absorbedBlockId: number;
  survivorBlockId: number;
  fromRow: number;
  fromCol: number;
  toRow: number;
  toCol: number;
  orientation: Orientation;
  newValue: number;
  isTarget: boolean;
}

export interface ExitEvent {
  type: 'exit';
  blockId: number;
  fromRow: number;
  fromCol: number;
  toRow: number;
  toCol: number;
  value: number;
}

export interface SpawnEvent {
  type: 'spawn';
  block: Block;
}

export type GameEvent = SlideEvent | MergeEvent | ExitEvent | SpawnEvent;

export interface MoveResult {
  state: GameState;
  changed: boolean;
  events: GameEvent[];
  scoreGain: number;
  mergedCount: number;
  exited: boolean;
}

export interface SolveResult {
  solvable: boolean;
  moves: Direction[];
  minMoves: number;
  statesExplored: number;
  capped: boolean;
}

interface SolverRequestContext {
  requestId: number;
  matchId: string;
  profile: DifficultyProfile;
}

export interface SolverWorkerRequest extends SolverRequestContext {
  /** Only the BFS input crosses the worker boundary. */
  state: Pick<GameState, 'blocks' | 'gridSize'> & {
    mode: 'puzzle' | 'daily';
    exitCol: number;
  };
}

export type SolverWorkerResponse = SolverRequestContext & {
  statesExplored: number;
} & (
  | {
      status: 'ok';
      direction: Direction;
      /** Shortest path length including the suggested swipe. */
      remainingMoves: number;
      reason: null;
    }
  | {
      status: 'unsolvable' | 'capped' | 'error';
      direction: null;
      remainingMoves: null;
      reason: string;
    }
);

export interface HudState {
  mode: GameMode;
  levelIndex: number;
  levelCount: number;
  levelName: string;
  levelSubtitle: string;
  moves: number;
  minMoves: number | null;
  score: number;
  bestEndlessScore: number;
  status: GameStatus;
  canUndo: boolean;
  muted: boolean;
  hintDirection: Direction | null;
  hintRemaining: number | null;
  toastText: string | null;
}
