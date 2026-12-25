import assert from 'node:assert/strict';
import { it } from 'node:test';
import type { ProfileV2 } from '../../src/contracts/index.ts';
import {
  COSMETIC_CATALOG,
  createDefaultProfile,
  getDailyStreak,
  gradeStars,
  LEGACY_MUTED_KEY,
  LEGACY_SCORE_KEY,
  MILESTONE_CHESTS,
  PROFILE_KEY,
  ProfileStore,
} from '../../src/game/progression/ProfileStore.ts';
import type { StorageLike } from '../../src/game/progression/ProfileStore.ts';
import {
  applyMove, computeMatchEndSummary, createEndlessState, createPuzzleState, LEVELS, nextRandom, solvePuzzleBFS,
} from '../../src/game/rules/index.ts';
import type { MatchEndFacts } from '../../src/game/rules/index.ts';

class MemoryStorage implements StorageLike {
  readonly data = new Map<string, string>();
  writes = 0;
  refuseWrites = false;

  getItem(key: string): string | null {
    return this.data.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    if (this.refuseWrites) throw new Error('Quota exceeded');
    this.writes++;
    this.data.set(key, value);
  }
}

function rankedFacts(matchId: string, score: number, highestTile: number, moves: number): MatchEndFacts {
  const initial = createEndlessState(7, 'ranked');
  return {
    matchId,
    state: {
      ...initial,
      status: 'gameover',
      score,
      moves,
      blocks: [{ ...initial.blocks[0], value: highestTile }],
    },
  };
}

it('migrates a v1 flat profile once and keeps its records and settings', () => {
  const storage = new MemoryStorage();
  storage.data.set(PROFILE_KEY, JSON.stringify({
    version: 1, muted: true, hapticsEnabled: false, bestEndlessScore: 105.9, trophies: 12,
    starsByLevel: { 1: 2, 999: 3 }, completedLevels: [1, 1, 3], dailyCompletedKeys: ['2026-04-30', '2026-04-31'],
  }));
  const store = new ProfileStore(storage);
  assert.equal(store.profile.version, 2);
  assert.equal(store.profile.settings.muted, true);
  assert.equal(store.profile.settings.hapticsEnabled, false);
  assert.equal(store.profile.settings.assistProfile, 'master');
  assert.deepEqual(store.profile.starsByLevel, { 1: 2 });
  assert.deepEqual(store.profile.completedLevels, [1, 3]);
  assert.deepEqual(store.profile.dailyCompletedKeys, ['2026-04-30']);
  assert.equal(store.profile.stats.legacyBestEndlessScore, 105);
  assert.equal(store.profile.bestRankedScore, 0);
  assert.equal(store.profile.trophies, 12);
  assert.equal(storage.writes, 1);
  assert.deepEqual(new ProfileStore(storage).profile, store.profile);
  assert.equal(storage.writes, 1);
});

it('imports the independent Phase 1 keys once while preserving their values', () => {
  const storage = new MemoryStorage();
  storage.data.set(LEGACY_SCORE_KEY, '128.5');
  storage.data.set(LEGACY_MUTED_KEY, '1');
  const store = new ProfileStore(storage);
  assert.equal(store.profile.stats.legacyBestEndlessScore, 128);
  assert.equal(store.profile.settings.muted, true);
  assert.equal(store.profile.bestRankedScore, 0);
  assert.equal(store.profile.bestEndlessTile, 0);
  assert.deepEqual(store.profile.claimedRewards, []);
  assert.equal(storage.getItem(LEGACY_SCORE_KEY), '128.5');
  assert.equal(storage.getItem(LEGACY_MUTED_KEY), '1');

  storage.data.set(LEGACY_SCORE_KEY, '456');
  assert.equal(new ProfileStore(storage).profile.stats.legacyBestEndlessScore, 128);
  assert.equal(storage.writes, 1);

  const flat = new MemoryStorage();
  flat.data.set(PROFILE_KEY, '{"muted":true,"bestEndlessScore":89}');
  assert.equal(new ProfileStore(flat).profile.stats.legacyBestEndlessScore, 89);
  assert.equal(JSON.parse(flat.getItem(PROFILE_KEY)!).version, 2);
});

it('recovers with safe defaults from corrupt JSON and preserves the original bytes', () => {
  const storage = new MemoryStorage();
  const corrupt = '{"version":2,"daily":';
  storage.data.set(PROFILE_KEY, corrupt);
  const store = new ProfileStore(storage);
  assert.deepEqual(store.profile, { ...createDefaultProfile(), readOnlyLock: true });
  assert.equal(store.lastIssue, 'invalid-data');
  assert.equal(store.updateSettings({ muted: true }), false);
  assert.equal(store.settleMatch(rankedFacts('ranked', 100, 32, 24)).trophiesDelta, 0);
  assert.equal(storage.getItem(PROFILE_KEY), corrupt);
  assert.equal(storage.writes, 0);
});

it('makes higher-version locks sticky and detects a newer write after loading v2', () => {
  const storage = new MemoryStorage();
  const future = '{ "version": 3, "trophies": 800, "settings": { "muted": true } }';
  storage.data.set(PROFILE_KEY, future);
  const store = new ProfileStore(storage);
  assert.equal(store.lastIssue, 'unsupported-version');
  assert.equal(store.profile.readOnlyLock, true);
  assert.equal(store.profile.trophies, 0);
  assert.equal(store.claimChest('chest:kyoto_slate'), false);
  assert.equal(store.updateSettings({ muted: true }), false);
  assert.equal(storage.getItem(PROFILE_KEY), future);
  assert.equal(storage.writes, 0);

  storage.data.set(PROFILE_KEY, JSON.stringify(createDefaultProfile()));
  assert.equal(store.updateSettings({ muted: true }), false);
  const loaded = new ProfileStore(storage);
  storage.data.set(PROFILE_KEY, future);
  assert.equal(loaded.updateSettings({ hapticsEnabled: false }), false);
  assert.equal(loaded.profile.readOnlyLock, true);
  assert.equal(storage.getItem(PROFILE_KEY), future);
  assert.equal(storage.writes, 0);
});

it('checks for a version upgrade immediately before committing a reward', () => {
  class RacingStorage extends MemoryStorage {
    upgradeOnRead = false;
    override getItem(key: string): string | null {
      const value = super.getItem(key);
      if (this.upgradeOnRead && key === PROFILE_KEY) {
        this.upgradeOnRead = false;
        this.data.set(PROFILE_KEY, '{"version":11,"future":true}');
      }
      return value;
    }
  }

  const storage = new RacingStorage();
  const store = new ProfileStore(storage);
  storage.upgradeOnRead = true;
  assert.equal(store.settleMatch(rankedFacts('race', 100, 32, 24)).trophiesDelta, 0);
  assert.equal(store.profile.readOnlyLock, true);
  assert.equal(store.lastIssue, 'unsupported-version');
  assert.equal(storage.getItem(PROFILE_KEY), '{"version":11,"future":true}');
  assert.equal(storage.writes, 1);
});

it('locks the session after a read exception and retries an uncommitted reward after a write failure', () => {
  const unreadable = new ProfileStore({
    getItem: () => { throw new Error('Cannot read'); },
    setItem: () => { assert.fail('A failed read must not write'); },
  });
  assert.equal(unreadable.profile.readOnlyLock, true);
  assert.equal(unreadable.lastIssue, 'read-failed');

  const storage = new MemoryStorage();
  const store = new ProfileStore(storage);
  const terminal = rankedFacts('attempt', 64, 16, 14);
  storage.refuseWrites = true;
  assert.equal(store.settleMatch(terminal).trophiesDelta, 0);
  assert.equal(store.lastIssue, 'write-failed');
  assert.equal(store.profile.trophies, 0);
  assert.equal(store.profile.stats.rankedMatches, 0);
  storage.refuseWrites = false;
  assert.equal(store.settleMatch(terminal).trophiesDelta, 5);
  assert.equal(store.lastIssue, null);
  assert.equal(store.profile.trophies, 5);
  assert.equal(store.profile.stats.rankedMatches, 1);
  assert.equal(store.settleMatch(terminal).trophiesDelta, 0);
});

it('normalizes v2 payloads and deduplicates exact reward keys without replaying them', () => {
  const storage = new MemoryStorage();
  storage.data.set(PROFILE_KEY, JSON.stringify({
    version: 2,
    trophies: 3,
    completedLevels: [1, 1, 999],
    starsByLevel: { 1: 1, '01': 3, 2: 0 },
    settings: { themeId: 'terracotta_sun', tileFinishId: 'nordic_oak', assistProfile: 'unknown' },
    bestEndlessTile: 7,
    unlockedCosmetics: ['nordic_oak', 'nordic_oak', 'unknown'],
    claimedRewards: [
      { claimKey: 'reward:1', trophiesDelta: 2 },
      { claimKey: 'reward:1', trophiesDelta: 42 },
      { claimKey: 'reward:10', trophiesDelta: 1 },
      { claimKey: 'reward:2', trophiesDelta: -1 },
      { claimKey: 'chest:glazed_stone', trophiesDelta: 0, cosmeticId: 'kyoto_slate' },
    ],
  }));
  const store = new ProfileStore(storage);
  const profile = store.profile;
  assert.equal(profile.trophies, 3);
  assert.equal(profile.bestEndlessTile, 0);
  assert.deepEqual(profile.starsByLevel, { 1: 3 });
  assert.deepEqual(profile.completedLevels, [1]);
  assert.deepEqual(profile.unlockedCosmetics, ['nordic_oak', 'matte_ceramic']);
  assert.deepEqual(profile.settings, createDefaultProfile().settings);
  assert.deepEqual(profile.claimedRewards, [
    { claimKey: 'reward:1', trophiesDelta: 2 },
    { claimKey: 'reward:10', trophiesDelta: 1 },
  ]);
  profile.trophies = 99;
  assert.equal(store.profile.trophies, 3);
  assert.equal(storage.writes, 0);
});

it('tracks level mastery against curated par and grants each star tier only once', () => {
  assert.deepEqual([2, 4, 5].map((moves) => gradeStars(moves, 2)), [3, 2, 1]);
  const storage = new MemoryStorage();
  const store = new ProfileStore(storage);
  const level = LEVELS[0];
  let state = createPuzzleState(level, 0);
  const solution = solvePuzzleBFS(state);
  for (const move of solution.moves) state = applyMove(state, move).state;
  const first = store.settleMatch({ matchId: 'one-star', state: { ...state, moves: 5 }, parMoves: 500 });
  assert.equal(first.starsEarned, 1);
  assert.equal(first.trophiesDelta, 1);
  const second = store.settleMatch({ matchId: 'three-stars', state });
  assert.equal(second.starsEarned, 2);
  assert.equal(second.trophiesDelta, 5);
  const replay = new ProfileStore(storage).settleMatch({ matchId: 'replay', state });
  assert.equal(replay.trophiesDelta, 0);
  assert.equal(replay.starsEarned, 0);
  assert.equal(replay.antiFarmEligible, false);
  assert.deepEqual(store.profile.completedLevels, [1]);
  assert.deepEqual(store.profile.starsByLevel, { 1: 3 });
  assert.deepEqual(store.profile.claimedRewards.map(({ claimKey }) => claimKey), [
    'puzzle:1:star:1', 'puzzle:1:star:2', 'puzzle:1:star:3',
  ]);
});

it('keys daily grants by the captured date and computes a leap-day streak without a clock', () => {
  const storage = new MemoryStorage();
  const store = new ProfileStore(storage);
  const state = { ...createPuzzleState(LEVELS[0], 0, 'daily'), status: 'won' as const, moves: 2 };
  for (const dateKey of ['2028-02-29', '2028-03-01', '2028-02-28']) {
    assert.equal(store.settleMatch({ matchId: dateKey, state, dateKey }).trophiesDelta, 4);
  }
  const replay = new ProfileStore(storage);
  assert.equal(replay.settleMatch({ matchId: 'new-seed-same-date', state, dateKey: '2028-02-29' }).trophiesDelta, 0);
  assert.equal(replay.settleMatch({ matchId: 'invalid-date', state, dateKey: '2028-02-30' }).trophiesDelta, 0);
  assert.deepEqual(store.profile.dailyCompletedKeys, ['2028-02-28', '2028-02-29', '2028-03-01']);
  assert.equal(getDailyStreak(store.profile, '2028-03-01'), 3);
  assert.equal(getDailyStreak(store.profile, '2028-03-02'), 3);
  assert.equal(getDailyStreak(store.profile, '2028-03-03'), 0);
  assert.equal(getDailyStreak(store.profile, '2028-02-29'), 2);
});

it('rejects abandoned, surrendered, assisted, restarted and Practice Ranked rewards', () => {
  const storage = new MemoryStorage();
  const store = new ProfileStore(storage);
  const ranked = rankedFacts('done', 512, 128, 30);
  const rejected: MatchEndFacts[] = [
    { ...ranked, matchId: 'quit', abandoned: true },
    { ...ranked, matchId: 'surrender', surrendered: true },
    { ...ranked, matchId: 'hint', usedHint: true },
    { ...ranked, matchId: 'undo', usedUndo: true },
    { ...ranked, matchId: 'restart', restarted: true },
    { ...ranked, matchId: 'early', state: { ...ranked.state, status: 'playing' } },
    { ...ranked, matchId: 'empty', state: { ...ranked.state, moves: 0 } },
    { ...ranked, matchId: 'practice', state: { ...ranked.state, mode: 'practice' } },
    { ...ranked, matchId: 'legacy', state: { ...ranked.state, mode: 'endless' } },
  ];
  for (const facts of rejected) {
    assert.equal(computeMatchEndSummary(facts).antiFarmEligible, false, facts.matchId);
    const settled = store.settleMatch(facts);
    assert.equal(settled.antiFarmEligible, false, facts.matchId);
    assert.equal(settled.trophiesDelta, 0, facts.matchId);
  }
  assert.equal(store.settleMatch({ ...ranked, matchId: 'quit' }).trophiesDelta, 0);
  assert.deepEqual(store.profile, createDefaultProfile());
  assert.equal(storage.writes, 1);
});

it('uses actual terminal Ranked facts and awards progressively higher first crossings', () => {
  const storage = new MemoryStorage();
  const store = new ProfileStore(storage);
  const directions = ['left', 'right', 'up', 'down'] as const;
  let state = createEndlessState(1, 'ranked');
  let seed = 501;
  for (let attempt = 0; state.status === 'playing' && attempt < 400; attempt++) {
    const roll = nextRandom(seed);
    seed = roll.nextState;
    state = applyMove(state, directions[Math.floor(roll.value * directions.length)]).state;
  }
  assert.equal(state.status, 'gameover');
  const first = store.settleMatch({ matchId: 'actual', state });
  assert.equal(first.antiFarmEligible, true);
  assert.equal(first.trophiesDelta, computeMatchEndSummary({ matchId: 'actual', state }).trophiesDelta);
  assert.equal(store.settleMatch({ matchId: 'actual', state }).trophiesDelta, 0);

  // Ladder scales cleanly through 8 -> 16 -> 32 -> 64 -> 128 -> 256.
  assert.equal(computeMatchEndSummary(rankedFacts('t1', 24, 8, 8)).trophiesDelta, 2);
  assert.equal(computeMatchEndSummary(rankedFacts('t2', 64, 16, 12)).trophiesDelta, 5);
  assert.equal(computeMatchEndSummary(rankedFacts('t3', 140, 32, 16)).trophiesDelta, 10);
  assert.equal(computeMatchEndSummary(rankedFacts('t6', 900, 256, 28)).trophiesDelta, 46);

  const reloaded = new ProfileStore(storage);
  assert.equal(reloaded.settleMatch({ matchId: 'actual', state }).antiFarmEligible, false);
  assert.equal(reloaded.profile.stats.rankedMatches, 1);
  assert.ok(reloaded.profile.bestRankedScore >= state.score);
});

it('unlocks all eleven appearance-only cosmetics through free, exact-key milestone claims', () => {
  const storage = new MemoryStorage();
  const base: ProfileV2 = createDefaultProfile();
  const store = new ProfileStore(storage);
  assert.equal(store.claimChest('chest:kyoto_slate'), false);
  store.updateSettings({ themeId: 'kyoto_slate' });
  assert.equal(store.profile.settings.themeId, 'nordic_oak');

  for (let day = 1; day <= 63; day++) {
    const dateKey = new Date(Date.UTC(2026, 8, day)).toISOString().slice(0, 10);
    const state = { ...createPuzzleState(LEVELS[0], 0, 'daily'), moves: 2, status: 'won' as const };
    assert.equal(store.settleMatch({ matchId: dateKey, state, dateKey }).trophiesDelta, 4);
  }
  const trophies = store.profile.trophies;
  assert.equal(trophies, 252);
  for (const { claimKey, cosmeticId, requiredTrophies } of MILESTONE_CHESTS) {
    assert.ok(trophies >= requiredTrophies);
    assert.equal(store.claimChest(`${claimKey} `), false);
    assert.equal(store.claimChest(claimKey), true);
    assert.equal(store.claimChest(claimKey), false);
    assert.equal(new ProfileStore(storage).claimChest(claimKey), false);
    assert.deepEqual(store.profile.claimedRewards.find((claim) => claim.claimKey === claimKey), {
      claimKey, trophiesDelta: 0, cosmeticId,
    });
  }
  assert.deepEqual(COSMETIC_CATALOG.map(({ id }) => id).sort(), [
    'aegean_marble', 'amber_sand', 'brushed_porcelain', 'glazed_stone', 'grand_obsidian',
    'kyoto_slate', 'matte_ceramic', 'midnight_plum', 'nordic_oak', 'terracotta_sun', 'walnut_brass',
  ]);
  assert.deepEqual([...store.profile.unlockedCosmetics].sort(), COSMETIC_CATALOG.map(({ id }) => id).sort());
  for (const cosmetic of COSMETIC_CATALOG) {
    assert.deepEqual(Object.keys(cosmetic).sort(), ['id', 'kind', 'name', 'unlock']);
  }

  assert.equal(store.updateSettings({ themeId: 'kyoto_slate', tileFinishId: 'glazed_stone' }), true);
  assert.equal(store.profile.settings.themeId, 'kyoto_slate');
  assert.equal(store.profile.settings.tileFinishId, 'glazed_stone');
  assert.equal(store.profile.settings.assistProfile, base.settings.assistProfile);
  assert.equal(store.profile.trophies, trophies);
  assert.deepEqual(
    computeMatchEndSummary(rankedFacts('same-run', 64, 16, 18), store.profile),
    computeMatchEndSummary(rankedFacts('same-run', 64, 16, 18), base),
  );
});
