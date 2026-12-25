import type {
  CosmeticItem,
  DifficultyProfile,
  MatchEndSummary,
  ProfileV2,
  RewardClaim,
  SettingsState,
} from '../../contracts/index.ts';
import { isDateKey } from '../rules/dateKey.ts';
import { LEVELS } from '../rules/levels.ts';
import { evaluateMatchEnd } from '../rules/settlement.ts';
import type { MatchEndFacts, Stars } from '../rules/settlement.ts';
import { COSMETIC_CATALOG, MILESTONE_CHESTS } from './cosmetics.ts';

export { COSMETIC_CATALOG, MILESTONE_CHESTS } from './cosmetics.ts';
export { gradeStars } from '../rules/settlement.ts';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export const PROFILE_KEY = 'axle_2048_profile';
export const LEGACY_MUTED_KEY = 'axle_2048_muted_v1';
export const LEGACY_SCORE_KEY = 'axle_2048_best_endless_v1';

type SaveIssue = 'unsupported-version' | 'invalid-data' | 'read-failed' | 'write-failed';
type CosmeticId = CosmeticItem['id'];
type RecordData = Record<string, unknown>;

interface StoredProfile extends ProfileV2 {
  /** Durable receipts for completed ranked matches, including matches without a reward. */
  settledRankedMatchIds?: string[];
}

const LEVEL_BY_ID = new Map(LEVELS.map((level) => [level.id, level]));
const COSMETIC_IDS = new Set<string>(COSMETIC_CATALOG.map(({ id }) => id));
const ASSIST_PROFILES: readonly DifficultyProfile[] = ['relaxed', 'standard', 'tactical', 'master'];

export function createDefaultProfile(): ProfileV2 {
  return {
    version: 2,
    trophies: 0,
    starsByLevel: {},
    completedLevels: [],
    dailyCompletedKeys: [],
    bestRankedScore: 0,
    bestEndlessTile: 0,
    unlockedCosmetics: ['nordic_oak', 'matte_ceramic'],
    claimedRewards: [],
    settings: {
      muted: false, hapticsEnabled: true, reducedMotion: false, autoChapterTheme: true,
      assistProfile: 'master', themeId: 'nordic_oak', tileFinishId: 'matte_ceramic',
    },
    stats: { rankedMatches: 0, legacyBestEndlessScore: 0 },
  };
}

function asRecord(value: unknown): RecordData | null {
  return value !== null && typeof value === 'object' && !Array.isArray(value) ? value as RecordData : null;
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function count(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0
    ? Math.min(Math.floor(value), Number.MAX_SAFE_INTEGER)
    : 0;
}

function isCosmeticId(value: unknown): value is CosmeticId {
  return typeof value === 'string' && COSMETIC_IDS.has(value);
}

function normalizeSettings(
  raw: RecordData,
  unlocked: readonly CosmeticId[],
  defaults: SettingsState,
): SettingsState {
  const theme = COSMETIC_CATALOG.find((item) => item.kind === 'theme' && item.id === raw.themeId && unlocked.includes(item.id));
  const finish = COSMETIC_CATALOG.find((item) => item.kind === 'finish' && item.id === raw.tileFinishId && unlocked.includes(item.id));
  return {
    muted: typeof raw.muted === 'boolean' ? raw.muted : defaults.muted,
    hapticsEnabled: typeof raw.hapticsEnabled === 'boolean' ? raw.hapticsEnabled : defaults.hapticsEnabled,
    reducedMotion: typeof raw.reducedMotion === 'boolean' ? raw.reducedMotion : defaults.reducedMotion,
    autoChapterTheme: typeof raw.autoChapterTheme === 'boolean' ? raw.autoChapterTheme : (defaults.autoChapterTheme ?? true),
    assistProfile: ASSIST_PROFILES.find((profile) => profile === raw.assistProfile) ?? defaults.assistProfile,
    themeId: theme?.kind === 'theme' ? theme.id : 'nordic_oak',
    tileFinishId: finish?.kind === 'finish' ? finish.id : 'matte_ceramic',
  };
}

function normalizeClaims(input: unknown): RewardClaim[] {
  const claims = new Map<string, RewardClaim>();
  for (const value of asArray(input)) {
    const raw = asRecord(value);
    if (!raw) continue;
    const { claimKey, trophiesDelta, cosmeticId } = raw;
    if (typeof claimKey !== 'string' || !claimKey.trim() || claims.has(claimKey)) continue;
    if (typeof trophiesDelta !== 'number' || !Number.isSafeInteger(trophiesDelta) || trophiesDelta < 0) continue;
    if (claimKey.startsWith('chest:') || cosmeticId !== undefined) {
      const chest = MILESTONE_CHESTS.find((item) => item.claimKey === claimKey);
      if (!chest || chest.cosmeticId !== cosmeticId || trophiesDelta !== 0) continue;
      claims.set(claimKey, { claimKey, trophiesDelta, cosmeticId: chest.cosmeticId });
    } else {
      claims.set(claimKey, { claimKey, trophiesDelta });
    }
  }
  return [...claims.values()];
}

function normalizeProfile(raw: RecordData): StoredProfile {
  const profile: StoredProfile = createDefaultProfile();
  const legacy = raw.version !== 2;
  const stats = asRecord(raw.stats);
  const unlocked = asArray(raw.unlockedCosmetics).filter(isCosmeticId);
  profile.unlockedCosmetics = [...new Set([...profile.unlockedCosmetics, ...unlocked])];
  profile.settings = normalizeSettings(asRecord(raw.settings) ?? (legacy ? raw : {}), profile.unlockedCosmetics, profile.settings);
  profile.trophies = count(raw.trophies);
  profile.bestRankedScore = count(raw.bestRankedScore);
  const tile = count(raw.bestEndlessTile);
  if (tile >= 2 && Number.isInteger(Math.log2(tile))) profile.bestEndlessTile = tile;
  profile.stats.rankedMatches = count(stats?.rankedMatches ?? (legacy ? raw.rankedMatches : undefined));
  profile.stats.legacyBestEndlessScore = count(
    stats?.legacyBestEndlessScore ?? (legacy ? raw.legacyBestEndlessScore ?? raw.bestEndlessScore : undefined),
  );

  const completed = new Set(asArray(raw.completedLevels).filter(
    (id): id is number => typeof id === 'number' && LEVEL_BY_ID.has(id),
  ));
  for (const [key, value] of Object.entries(asRecord(raw.starsByLevel) ?? {})) {
    const id = Number(key);
    if (!LEVEL_BY_ID.has(id) || (value !== 1 && value !== 2 && value !== 3)) continue;
    profile.starsByLevel[id] = Math.max(value, profile.starsByLevel[id] ?? 0) as Stars;
    completed.add(id);
  }
  profile.completedLevels = [...completed].sort((a, b) => a - b);
  profile.dailyCompletedKeys = [...new Set(asArray(raw.dailyCompletedKeys).filter(isDateKey))].sort();
  profile.claimedRewards = normalizeClaims(raw.claimedRewards);
  const rankedIds = asArray(raw.settledRankedMatchIds).filter(
    (id): id is string => typeof id === 'string' && id.trim().length > 0,
  );
  if (rankedIds.length > 0) profile.settledRankedMatchIds = [...new Set(rankedIds)];
  return profile;
}

/** The current streak remains active until a whole UTC date passes without a completion. */
export function getDailyStreak(profile: Pick<ProfileV2, 'dailyCompletedKeys'>, dateKey: string): number {
  if (!isDateKey(dateKey)) throw new RangeError('Expected a valid UTC date key');
  const completed = new Set(profile.dailyCompletedKeys);
  const day = 86400000;
  let time = Date.parse(dateKey);
  if (!completed.has(dateKey)) time -= day;
  let streak = 0;
  while (completed.has(new Date(time).toISOString().slice(0, 10))) {
    streak++;
    time -= day;
  }
  return streak;
}

/** Apply a new claim batch atomically with its associated progress updates. */
function applyClaims(profile: ProfileV2, claims: readonly RewardClaim[]): void {
  const keys = new Set(profile.claimedRewards.map(({ claimKey }) => claimKey));
  for (const claim of claims) {
    if (keys.has(claim.claimKey)) continue;
    keys.add(claim.claimKey);
    profile.claimedRewards.push(claim);
    profile.trophies = count(profile.trophies + claim.trophiesDelta);
    if (claim.cosmeticId && !profile.unlockedCosmetics.includes(claim.cosmeticId)) {
      profile.unlockedCosmetics.push(claim.cosmeticId);
    }
  }
}

export class ProfileStore {
  private current: StoredProfile = createDefaultProfile();
  private storage?: StorageLike;
  private issue: SaveIssue | null = null;
  private readonly settledMatches = new Set<string>();

  constructor(storage?: StorageLike) {
    try {
      this.storage = storage ?? globalThis.localStorage;
    } catch {
      this.lock('read-failed');
      return;
    }

    const loaded = this.read();
    if (!loaded) return;
    this.current = loaded.profile;
    if (loaded.migrate) this.write(loaded.profile, loaded.raw);
  }

  get profile(): ProfileV2 {
    const { settledRankedMatchIds: _, ...view } = this.current;
    return structuredClone(view);
  }

  get lastIssue(): SaveIssue | null {
    return this.issue;
  }

  updateSettings(changes: Partial<SettingsState>): boolean {
    return this.commit((profile) => {
      profile.settings = normalizeSettings({ ...profile.settings, ...changes }, profile.unlockedCosmetics, profile.settings);
      return true;
    }) === true;
  }

  claimChest(claimKey: string): boolean {
    return this.commit((profile) => {
      const chest = MILESTONE_CHESTS.find((item) => item.claimKey === claimKey);
      if (
        !chest || profile.trophies < chest.requiredTrophies ||
        profile.claimedRewards.some((claim) => claim.claimKey === claimKey)
      ) return undefined;
      applyClaims(profile, [{ claimKey, trophiesDelta: 0, cosmeticId: chest.cosmeticId }]);
      return true;
    }) === true;
  }

  /** Wipes a corrupt local save and starts a fresh profile (never clobbers a newer-version save). */
  resetSave(): boolean {
    if (this.current.readOnlyLock && this.issue === 'unsupported-version') return false;
    if (!this.storage) return false;
    try {
      this.storage.setItem(PROFILE_KEY, JSON.stringify(createDefaultProfile()));
    } catch {
      this.issue = 'write-failed';
      return false;
    }
    this.current = createDefaultProfile();
    this.issue = null;
    this.settledMatches.clear();
    return true;
  }

  settleMatch(facts: MatchEndFacts): MatchEndSummary {
    const level = facts.state.levelId === null ? undefined : LEVEL_BY_ID.get(facts.state.levelId);
    const verifiedFacts = facts.state.mode === 'puzzle' ? { ...facts, parMoves: level?.parMoves } : facts;
    const rejected = () => evaluateMatchEnd(verifiedFacts, undefined, true).summary;
    if (this.settledMatches.has(facts.matchId)) return rejected();

    let needsCommit = false;
    const saved = this.commit((profile) => {
      const duplicateRanked = profile.settledRankedMatchIds?.includes(facts.matchId) ?? false;
      const { summary, claims, highestTile } = evaluateMatchEnd(verifiedFacts, profile, duplicateRanked);
      if (!summary.antiFarmEligible) return undefined;
      needsCommit = true;

      if (summary.mode === 'puzzle' && level) {
        const previous = profile.starsByLevel[level.id] ?? 0;
        profile.starsByLevel[level.id] = (previous + summary.starsEarned) as Stars;
        if (!profile.completedLevels.includes(level.id)) {
          profile.completedLevels.push(level.id);
          profile.completedLevels.sort((a, b) => a - b);
        }
      } else if (summary.mode === 'daily' && facts.dateKey) {
        profile.dailyCompletedKeys.push(facts.dateKey);
        profile.dailyCompletedKeys.sort();
      } else if (summary.mode === 'ranked') {
        profile.stats.rankedMatches = count(profile.stats.rankedMatches + 1);
        profile.bestRankedScore = Math.max(profile.bestRankedScore, summary.score);
        profile.bestEndlessTile = Math.max(profile.bestEndlessTile, highestTile);
        (profile.settledRankedMatchIds ??= []).push(facts.matchId);
      }
      applyClaims(profile, claims);
      return summary;
    });

    // A terminal match or explicit exit is final even when it grants nothing.
    // Leave uncommitted grants retryable after a storage failure.
    if (saved || (
      !needsCommit &&
      (facts.state.status !== 'playing' || facts.abandoned || facts.surrendered || facts.restarted)
    )) this.settledMatches.add(facts.matchId);
    return saved ?? rejected();
  }

  private commit<T>(change: (next: StoredProfile) => T | undefined): T | undefined {
    const loaded = this.read();
    if (!loaded) return undefined;
    this.current = loaded.profile;
    const next = structuredClone(loaded.profile);
    const result = change(next);
    if (result === undefined || !this.write(next, loaded.raw)) return undefined;
    return result;
  }

  private read(): { profile: StoredProfile; migrate: boolean; raw: string | null } | null {
    if (this.current.readOnlyLock) return null;
    if (!this.storage) return this.lock('read-failed');
    let raw: string | null;
    try {
      raw = this.storage.getItem(PROFILE_KEY);
      if (raw === null) {
        const profile = createDefaultProfile();
        profile.settings.muted = this.storage.getItem(LEGACY_MUTED_KEY) === '1';
        profile.stats.legacyBestEndlessScore = count(Number(this.storage.getItem(LEGACY_SCORE_KEY)));
        return { profile, migrate: true, raw };
      }
    } catch {
      return this.lock('read-failed');
    }

    let parsed: RecordData | null;
    try {
      parsed = asRecord(JSON.parse(raw));
    } catch {
      return this.lock('invalid-data');
    }
    if (!parsed) return this.lock('invalid-data');
    if (typeof parsed.version === 'number' && parsed.version > 2) return this.lock('unsupported-version');
    if (parsed.version !== undefined && parsed.version !== 1 && parsed.version !== 2) return this.lock('invalid-data');
    return { profile: normalizeProfile(parsed), migrate: parsed.version !== 2, raw };
  }

  private lock(issue: SaveIssue): null {
    this.current = { ...createDefaultProfile(), readOnlyLock: true };
    this.issue = issue;
    return null;
  }

  private write(profile: StoredProfile, expectedRaw: string | null): boolean {
    if (!this.storage || this.current.readOnlyLock) return false;
    let latest: string | null;
    try {
      latest = this.storage.getItem(PROFILE_KEY);
    } catch {
      this.lock('read-failed');
      return false;
    }
    if (latest !== expectedRaw) {
      const loaded = this.read();
      if (loaded) {
        this.current = loaded.profile;
        this.issue = 'write-failed';
      }
      return false;
    }
    try {
      this.storage.setItem(PROFILE_KEY, JSON.stringify(profile));
      this.current = profile;
      this.issue = null;
      return true;
    } catch {
      this.issue = 'write-failed';
      return false;
    }
  }
}
