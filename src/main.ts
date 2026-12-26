import '@fontsource/plus-jakarta-sans/500.css';
import '@fontsource/plus-jakarta-sans/latin-ext-500.css';
import '@fontsource/plus-jakarta-sans/600.css';
import '@fontsource/plus-jakarta-sans/latin-ext-600.css';
import '@fontsource/plus-jakarta-sans/700.css';
import '@fontsource/plus-jakarta-sans/latin-ext-700.css';
import '@fontsource/plus-jakarta-sans/800.css';
import '@fontsource/plus-jakarta-sans/latin-ext-800.css';
import '@fontsource/ibm-plex-mono/500.css';
import '@fontsource/ibm-plex-mono/latin-ext-500.css';
import '@fontsource/ibm-plex-mono/600.css';
import '@fontsource/ibm-plex-mono/latin-ext-600.css';
import './style.css';
import type {
  ActiveGameMode,
  BoardThemeId,
  DifficultyProfile,
  Direction,
  GameState,
  MatchEndSummary,
  TileFinishId,
} from './contracts/index.ts';
import {
  LEVELS,
  applyMove,
  createEndlessState,
  createPuzzleState,
  getDailyPuzzle,
  getMovableBlockIds,
  restartGame,
  solvePuzzleBFS,
  undoMove,
} from './game/rules/index.ts';
import type { DailyPuzzle } from './game/rules/daily.ts';
import { AIWorkerClient } from './game/ai/AIWorkerClient.ts';
import { MILESTONE_CHESTS, ProfileStore, getDailyStreak } from './game/progression/ProfileStore.ts';
import { AudioManager } from './audio/AudioManager.ts';
import { AxleScene } from './scene/AxleScene.ts';
import { CHAPTER_WORLDS } from './scene/textures.ts';
import { Hud } from './ui/Hud.ts';
import type { ShellTab } from './ui/Hud.ts';
import { haptics } from './ui/haptics.ts';

const SWIPE_THRESHOLD_PX = 24;
const THEME_IDS: readonly BoardThemeId[] = [
  'nordic_oak',
  'kyoto_slate',
  'terracotta_sun',
  'walnut_brass',
  'aegean_marble',
  'midnight_plum',
  'amber_sand',
  'grand_obsidian',
];
const FINISH_IDS: readonly TileFinishId[] = ['matte_ceramic', 'brushed_porcelain', 'glazed_stone'];
const TAB_IDS: readonly ShellTab[] = ['home', 'levels', 'rewards', 'shop'];

/** Local calendar date key (daily puzzle flips at local midnight). */
function todayLocalKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function makeMatchId(prefix: string): string {
  const rand = Math.floor(Math.random() * 0xffffffff).toString(16);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}

class AxleApp {
  private readonly canvas: HTMLCanvasElement;
  private readonly store: ProfileStore;
  private readonly audio: AudioManager;
  private readonly scene: AxleScene;
  private readonly hud: Hud;
  private readonly solver: AIWorkerClient;

  private screen: 'shell' | 'play' = 'shell';
  private tab: ShellTab = 'home';
  private settingsOpen = false;
  private helpOpen = false;
  private surrenderConfirmOpen = false;
  private resetArmed = false;
  private resetArmTimer: number | null = null;

  // Preview-only overrides from QA query params (never mutate unlocked ledger)
  private previewTheme: BoardThemeId | null = null;
  private previewFinish: TileFinishId | null = null;
  private previewReducedMotion: boolean | null = null;
  private lastAppliedTheme: BoardThemeId | null = null;
  private lastAppliedFinish: TileFinishId | null = null;

  private dailyDateKey: string;
  private dailyPuzzle: DailyPuzzle;

  // Active match state
  private matchId = '';
  private matchMode: ActiveGameMode = 'puzzle';
  private matchDateKey: string | undefined = undefined;
  private state: GameState;
  private usedHint = false;
  private usedUndo = false;
  private restarted = false;
  private inputLocked = false;
  private queuedDirection: Direction | null = null;
  private puzzleDeadEnd = false;
  private mergeCombo = 0;
  private hintToken = 0;
  private hintLoading = false;
  private hintDirection: Direction | null = null;
  private hintRemaining: number | null = null;
  private matchSummary: MatchEndSummary | null = null;
  private isNewBest = false;

  private toastText: string | null = null;
  private toastTimer: number | null = null;
  private layoutRaf: number | null = null;

  // Pointer gesture tracking
  private pointerActive = false;
  private pointerStartX = 0;
  private pointerStartY = 0;
  private pullCacheDir: Direction | null = null;
  private pullCacheIds: Set<number> = new Set();

  private readonly onPointerDownBound: (ev: PointerEvent) => void;
  private readonly onPointerMoveBound: (ev: PointerEvent) => void;
  private readonly onPointerUpBound: (ev: PointerEvent) => void;
  private readonly onPointerCancelBound: () => void;
  private readonly onKeyDownBound: (ev: KeyboardEvent) => void;
  private readonly onResizeBound: () => void;

  constructor() {
    const canvas = document.getElementById('scene-canvas') as HTMLCanvasElement | null;
    const hudRoot = document.getElementById('hud-root');
    if (!canvas || !hudRoot) {
      throw new Error('Missing #scene-canvas or #hud-root in index.html');
    }

    this.canvas = canvas;
    this.store = new ProfileStore();
    this.dailyDateKey = todayLocalKey();
    this.dailyPuzzle = getDailyPuzzle(this.dailyDateKey);

    const profile = this.store.profile;
    this.audio = new AudioManager(profile.settings.muted);
    haptics.setEnabled(profile.settings.hapticsEnabled);

    this.solver = new AIWorkerClient();
    this.scene = new AxleScene(this.canvas);

    // Optional QA query param support (?screen=play, ?level=1, ?tab=..., ?theme=..., ?finish=..., ?reducedMotion=1)
    const params = new URLSearchParams(window.location.search);
    const qTheme = params.get('theme') as BoardThemeId | null;
    if (qTheme && THEME_IDS.includes(qTheme)) this.previewTheme = qTheme;
    const qFinish = params.get('finish') as TileFinishId | null;
    if (qFinish && FINISH_IDS.includes(qFinish)) this.previewFinish = qFinish;
    if (params.get('reducedMotion') === '1') this.previewReducedMotion = true;
    else if (
      !this.store.profile.settings.reducedMotion &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      this.previewReducedMotion = true;
    }

    const qTab = params.get('tab') as ShellTab | null;
    if (qTab && TAB_IDS.includes(qTab)) this.tab = qTab;

    const initialIdx = this.nextCampaignIndex();
    this.state = createPuzzleState(LEVELS[initialIdx], initialIdx, 'puzzle');
    this.syncSceneStyle();
    this.scene.setReducedMotion(this.activeReducedMotion());
    void document.fonts?.ready.then(() => this.scene.refreshLabels());
    this.scene.syncInstant(this.state.blocks, this.state.mode);

    this.hud = new Hud(hudRoot, {
      onSelectTab: (tab) => this.selectTab(tab),
      onQuickPlay: () => this.startPuzzle(this.nextCampaignIndex()),
      onPlayLevel: (idx) => this.startPuzzle(idx),
      onPlayDaily: () => this.startDaily(),
      onPlayRanked: () => this.startEndless('ranked'),
      onPlayPractice: () => this.startEndless('practice'),
      onOpenSettings: () => this.setSettingsOpen(true),
      onCloseSettings: () => this.setSettingsOpen(false),
      onOpenHelp: () => this.setHelpOpen(true),
      onCloseHelp: () => this.setHelpOpen(false),
      onToggleMuted: () => this.toggleMuted(),
      onToggleHaptics: () => this.toggleHaptics(),
      onToggleReducedMotion: () => this.toggleReducedMotion(),
      onSelectAssistProfile: (p) => this.selectAssistProfile(p),
      onResetSave: () => this.resetSave(),
      onClaimChest: (key) => this.claimChest(key),
      onEnableAutoTheme: () => this.enableAutoTheme(),
      onEquipTheme: (id) => this.equipTheme(id),
      onEquipFinish: (id) => this.equipFinish(id),
      onBackToHome: () => this.returnToShell(),
      onUndo: () => this.handleUndo(),
      onHint: () => this.handleHint(),
      onReset: () => this.handleReset(),
      onRequestSurrender: () => this.requestSurrender(),
      onCancelSurrender: () => this.cancelSurrender(),
      onConfirmSurrender: () => this.confirmSurrender(),
      onNextLevel: () => this.handleNextLevel(),
      onReplay: () => this.handleReplay(),
      onUndoFromEnd: () => this.handleUndoFromEnd(),
    });
    this.scene.setCalloutListener((x, y, text, accent, big) => this.hud.spawnCallout(x, y, text, accent, big));

    this.onPointerDownBound = (ev) => this.onPointerDown(ev);
    this.onPointerMoveBound = (ev) => this.onPointerMove(ev);
    this.onPointerUpBound = (ev) => this.onPointerUp(ev);
    this.onPointerCancelBound = () => this.onPointerCancel();
    this.onKeyDownBound = (ev) => this.onKeyDown(ev);
    this.onResizeBound = () => this.scheduleCameraFit();

    this.canvas.addEventListener('pointerdown', this.onPointerDownBound);
    window.addEventListener('pointermove', this.onPointerMoveBound);
    window.addEventListener('pointerup', this.onPointerUpBound);
    window.addEventListener('pointercancel', this.onPointerCancelBound);
    window.addEventListener('keydown', this.onKeyDownBound);
    window.addEventListener('resize', this.onResizeBound);
    window.visualViewport?.addEventListener('resize', this.onResizeBound);

    if (params.get('screen') === 'play') {
      const qLevel = Number(params.get('level'));
      const qaBypass = params.get('qa') === '1';
      const maxUnlockedIdx = this.nextCampaignIndex();
      let levelIdx = Number.isInteger(qLevel) && qLevel >= 1 && qLevel <= LEVELS.length ? qLevel - 1 : 0;
      if (!qaBypass && levelIdx > maxUnlockedIdx) levelIdx = maxUnlockedIdx;
      this.startPuzzle(levelIdx, true);
    } else {
      this.syncAndRender();
    }
  }

  private isAutoChapterTheme(): boolean {
    return this.store.profile.settings.autoChapterTheme !== false;
  }

  private activeThemeId(): BoardThemeId {
    if (this.previewTheme) return this.previewTheme;
    if (!this.isAutoChapterTheme()) return this.store.profile.settings.themeId;

    if (this.screen === 'play') {
      if (this.matchMode === 'puzzle') {
        const ch = (LEVELS[this.state.levelIndex]?.chapter ?? 1) as keyof typeof CHAPTER_WORLDS;
        return CHAPTER_WORLDS[ch].themeId;
      }
      if (this.matchMode === 'daily') {
        const idx = ((this.dailyPuzzle.seed >>> 0) % 8) + 1;
        return CHAPTER_WORLDS[idx as keyof typeof CHAPTER_WORLDS].themeId;
      }
    }
    const homeLvl = LEVELS[this.nextCampaignIndex()] ?? LEVELS[0];
    return CHAPTER_WORLDS[homeLvl.chapter].themeId;
  }

  private syncSceneStyle(): void {
    const theme = this.activeThemeId();
    const finish = this.activeFinishId();
    if (theme !== this.lastAppliedTheme || finish !== this.lastAppliedFinish) {
      this.lastAppliedTheme = theme;
      this.lastAppliedFinish = finish;
      this.scene.setStyle(theme, finish);
    }
  }

  private activeFinishId(): TileFinishId {
    return this.previewFinish ?? this.store.profile.settings.tileFinishId;
  }

  private activeReducedMotion(): boolean {
    return this.previewReducedMotion ?? this.store.profile.settings.reducedMotion;
  }

  private isAllCampaignComplete(): boolean {
    const completed = new Set(this.store.profile.completedLevels);
    return LEVELS.every((lvl) => completed.has(lvl.id));
  }

  private nextCampaignIndex(): number {
    const completed = new Set(this.store.profile.completedLevels);
    const idx = LEVELS.findIndex((lvl) => !completed.has(lvl.id));
    return idx >= 0 ? idx : 0;
  }

  private claimableChestCount(): number {
    const p = this.store.profile;
    const claimed = new Set(p.claimedRewards.map((c) => c.claimKey));
    return MILESTONE_CHESTS.filter((c) => !claimed.has(c.claimKey) && p.trophies >= c.requiredTrophies).length;
  }

  private clearResetArm(): void {
    this.resetArmed = false;
    if (this.resetArmTimer !== null) {
      window.clearTimeout(this.resetArmTimer);
      this.resetArmTimer = null;
    }
  }

  /** Interactive Level-1 onboarding cue (zero modal, guides first two swipes naturally). */
  private getOnboardingCoach(): { tip: string; dir: Direction } | null {
    if (
      this.screen !== 'play' ||
      this.matchMode !== 'puzzle' ||
      this.state.levelId !== 1 ||
      this.state.status !== 'playing' ||
      this.store.profile.completedLevels.includes(1)
    ) {
      return null;
    }
    if (this.state.moves === 0) {
      return { tip: '→ Sağa kaydır: İki 2’yi birleştirip yolu aç', dir: 'right' };
    }
    if (this.state.moves === 1) {
      return { tip: '↑ Yukarı kaydır: Altın bloğu kapıdan çıkar!', dir: 'up' };
    }
    return null;
  }

  private applyOnboardingCue(): void {
    if (this.hintDirection !== null) return;
    const coach = this.getOnboardingCoach();
    if (coach) {
      const { movableIds } = getMovableBlockIds(this.state, coach.dir);
      this.scene.setHint(coach.dir, new Set(movableIds));
    } else {
      this.scene.setHint(null);
    }
  }

  private selectTab(tab: ShellTab): void {
    this.audio.unlock();
    this.audio.playTap();
    haptics.impactLight();
    this.tab = tab;
    this.syncAndRender();
  }

  private startPuzzle(levelIdx: number, silent = false): void {
    if (!silent) {
      this.audio.unlock();
      this.audio.playTap();
      haptics.impactLight();
    }
    const safeIdx = Math.max(0, Math.min(LEVELS.length - 1, levelIdx));
    this.beginMatch('puzzle', createPuzzleState(LEVELS[safeIdx], safeIdx, 'puzzle'));
  }

  private startDaily(): void {
    this.audio.unlock();
    this.audio.playTap();
    haptics.impactLight();
    const key = todayLocalKey();
    if (key !== this.dailyDateKey) {
      this.dailyDateKey = key;
      this.dailyPuzzle = getDailyPuzzle(key);
    }
    this.beginMatch('daily', createPuzzleState(this.dailyPuzzle, 0, 'daily'), this.dailyDateKey);
  }

  private startEndless(mode: 'ranked' | 'practice'): void {
    this.audio.unlock();
    this.audio.playTap();
    haptics.impactLight();
    const seed = (Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0;
    this.beginMatch(mode, createEndlessState(seed, mode));
  }

  private beginMatch(mode: ActiveGameMode, nextState: GameState, dateKey?: string): void {
    this.cancelPendingHint();
    this.clearResetArm();
    this.screen = 'play';
    this.settingsOpen = false;
    this.helpOpen = false;
    this.surrenderConfirmOpen = false;
    this.matchId = makeMatchId(mode);
    this.matchMode = mode;
    this.matchDateKey = dateKey;
    this.state = nextState;
    this.usedHint = false;
    this.usedUndo = false;
    this.restarted = false;
    this.inputLocked = false;
    this.queuedDirection = null;
    this.puzzleDeadEnd = false;
    this.mergeCombo = 0;
    this.matchSummary = null;
    this.isNewBest = false;
    this.solver.setMatch(this.matchId);
    this.syncSceneStyle();
    this.scene.setMenuMode(false);
    this.scene.setRenderSuspended(false);
    this.scene.syncInstant(this.state.blocks, this.state.mode, true);
    this.applyOnboardingCue();
    if (mode === 'puzzle' && this.isAutoChapterTheme()) {
      const ch = LEVELS[this.state.levelIndex]?.chapter;
      if (ch && this.state.levelIndex % 5 === 0 && this.state.levelIndex > 0) {
        const w = CHAPTER_WORLDS[ch];
        this.showToast(`Bölüm ${w.roman} · ${w.worldName}`);
      }
    }
    this.syncAndRender();
  }

  private returnToShell(): void {
    this.audio.unlock();
    this.audio.playTap();
    haptics.impactLight();
    this.clearResetArm();
    if (this.screen === 'play' && this.state.status === 'playing' && !this.matchSummary && this.state.moves > 0) {
      this.store.settleMatch({
        matchId: this.matchId,
        state: this.state,
        dateKey: this.matchDateKey,
        abandoned: true,
        usedHint: this.usedHint,
        usedUndo: this.usedUndo,
        restarted: this.restarted,
      });
    }
    this.cancelPendingHint();
    this.screen = 'shell';
    this.surrenderConfirmOpen = false;
    this.settingsOpen = false;
    this.helpOpen = false;
    this.matchSummary = null;
    this.inputLocked = false;
    this.queuedDirection = null;
    this.puzzleDeadEnd = false;
    this.mergeCombo = 0;

    const previewIdx = this.nextCampaignIndex();
    this.state = createPuzzleState(LEVELS[previewIdx], previewIdx, 'puzzle');
    this.syncSceneStyle();
    this.scene.syncInstant(this.state.blocks, this.state.mode);
    this.syncAndRender();
  }

  private setSettingsOpen(open: boolean): void {
    this.audio.unlock();
    this.audio.playTap();
    haptics.impactLight();
    if (open) {
      this.helpOpen = false;
      this.cancelPendingHint();
      this.queuedDirection = null;
    } else if (this.screen === 'play') {
      this.applyOnboardingCue();
    }
    this.settingsOpen = open;
    this.syncAndRender();
  }

  private setHelpOpen(open: boolean): void {
    this.audio.unlock();
    this.audio.playTap();
    haptics.impactLight();
    if (open) {
      this.settingsOpen = false;
      this.queuedDirection = null;
    }
    this.helpOpen = open;
    this.syncAndRender();
  }

  private toggleMuted(): void {
    this.audio.unlock();
    const nextMuted = !this.store.profile.settings.muted;
    this.audio.setMuted(nextMuted);
    this.store.updateSettings({ muted: nextMuted });
    if (!nextMuted) this.audio.playTap();
    haptics.impactLight();
    this.syncAndRender();
  }

  private toggleHaptics(): void {
    this.audio.unlock();
    const next = !this.store.profile.settings.hapticsEnabled;
    haptics.setEnabled(next);
    this.store.updateSettings({ hapticsEnabled: next });
    if (next) haptics.impactMedium();
    this.audio.playTap();
    this.syncAndRender();
  }

  private toggleReducedMotion(): void {
    this.audio.unlock();
    this.audio.playTap();
    haptics.impactLight();
    this.previewReducedMotion = null;
    const next = !this.store.profile.settings.reducedMotion;
    this.store.updateSettings({ reducedMotion: next });
    this.scene.setReducedMotion(next);
    this.syncAndRender();
  }

  private selectAssistProfile(profile: DifficultyProfile): void {
    this.audio.unlock();
    this.audio.playTap();
    haptics.impactLight();
    this.cancelPendingHint();
    this.store.updateSettings({ assistProfile: profile });
    this.syncAndRender();
  }

  private resetSave(): void {
    this.audio.unlock();
    if (this.store.resetSave()) {
      this.audio.setMuted(this.store.profile.settings.muted);
      haptics.setEnabled(this.store.profile.settings.hapticsEnabled);
      this.scene.setStyle(this.activeThemeId(), this.activeFinishId());
      this.scene.setReducedMotion(this.activeReducedMotion());
      this.showToast('Yeni kayıt başlatıldı');
    } else {
      this.audio.playBlocked();
      this.showToast('Kayıt sıfırlanamadı');
    }
    this.syncAndRender();
  }

  private claimChest(claimKey: string): void {
    this.audio.unlock();
    const ok = this.store.claimChest(claimKey);
    if (ok) {
      this.audio.playChestOpen();
      haptics.notifySuccess();
      this.showToast('Sandık açıldı! Yeni görünüm Vitrin’de');
    } else {
      this.audio.playBlocked();
      haptics.notifyWarning();
    }
    this.syncAndRender();
  }

  private enableAutoTheme(): void {
    this.audio.unlock();
    this.previewTheme = null;
    if (this.store.updateSettings({ autoChapterTheme: true })) {
      this.audio.playTap();
      haptics.impactLight();
      this.syncSceneStyle();
    }
    this.syncAndRender();
  }

  private equipTheme(themeId: BoardThemeId): void {
    this.audio.unlock();
    this.previewTheme = null;
    if (this.store.updateSettings({ themeId, autoChapterTheme: false })) {
      this.audio.playTap();
      haptics.impactLight();
      this.syncSceneStyle();
    }
    this.syncAndRender();
  }

  private equipFinish(finishId: TileFinishId): void {
    this.audio.unlock();
    this.previewFinish = null;
    if (this.store.updateSettings({ tileFinishId: finishId })) {
      this.audio.playTap();
      haptics.impactLight();
      this.syncSceneStyle();
    }
    this.syncAndRender();
  }

  private handleDirection(dir: Direction): void {
    this.audio.unlock();
    if (
      this.screen !== 'play' ||
      this.settingsOpen ||
      this.helpOpen ||
      this.surrenderConfirmOpen ||
      this.matchSummary !== null ||
      this.state.status !== 'playing'
    ) return;

    if (this.inputLocked) {
      this.queuedDirection = dir;
      return;
    }

    const result = applyMove(this.state, dir);
    if (!result.changed) {
      this.scene.playBlockedNudge(dir);
      this.audio.playBlocked();
      haptics.impactLight();
      return;
    }

    this.clearResetArm();
    this.cancelPendingHint();
    this.state = result.state;
    this.inputLocked = true;
    this.queuedDirection = null;
    this.mergeCombo = result.mergedCount > 0 ? this.mergeCombo + 1 : 0;

    if (this.state.status !== 'playing') {
      this.settleCurrentMatch(false);
    }

    const maxMerged = result.mergedCount > 0
      ? result.events
        .filter((e) => e.type === 'merge')
        .reduce((acc, e) => Math.max(acc, e.newValue), 4)
      : 0;

    if (result.exited) {
      this.audio.playWin();
      haptics.notifySuccess();
    } else {
      this.audio.playSlide();
      if (result.mergedCount === 0) haptics.impactLight();
    }

    const activeCombo = this.mergeCombo;
    const fireMergeImpact = result.mergedCount > 0
      ? () => {
        this.audio.playMerge(maxMerged, activeCombo);
        haptics.impactMedium();
      }
      : undefined;

    if (this.state.status === 'gameover') {
      this.audio.playGameOver();
      haptics.notifyWarning();
    }

    this.scene.playEvents(
      result.events,
      this.state.blocks,
      () => {
        this.inputLocked = false;
        if (this.screen !== 'play') return;
        if (this.state.status !== 'playing') {
          this.queuedDirection = null;
          this.puzzleDeadEnd = false;
          this.syncAndRender();
          return;
        }
        this.refreshDeadEndFlag();
        this.applyOnboardingCue();
        const nextDir = this.queuedDirection;
        this.queuedDirection = null;
        if (nextDir !== null) {
          this.handleDirection(nextDir);
          return;
        }
        this.syncAndRender();
      },
      fireMergeImpact,
      activeCombo,
    );

    this.syncAndRender();
  }

  private refreshDeadEndFlag(): void {
    if ((this.matchMode !== 'puzzle' && this.matchMode !== 'daily') || this.state.status !== 'playing') {
      this.puzzleDeadEnd = false;
      return;
    }
    const res = solvePuzzleBFS(this.state, { maxStates: 4000 });
    this.puzzleDeadEnd = !res.solvable && !res.capped;
  }

  private handleUndo(): void {
    this.audio.unlock();
    if (this.screen !== 'play' || this.matchSummary) return;
    if (this.matchMode === 'ranked') return;
    const { state, undone } = undoMove(this.state);
    if (!undone) return;

    this.clearResetArm();
    this.usedUndo = true;
    this.mergeCombo = 0;
    this.inputLocked = false;
    this.queuedDirection = null;
    this.audio.playTap();
    haptics.impactLight();
    this.cancelPendingHint();
    this.state = state;
    this.refreshDeadEndFlag();
    this.scene.syncInstant(this.state.blocks, this.state.mode);
    this.applyOnboardingCue();
    this.syncAndRender();
  }

  private handleUndoFromEnd(): void {
    if (this.matchMode === 'ranked' || this.state.status !== 'gameover') return;
    const { state, undone } = undoMove(this.state);
    if (!undone) return;
    this.audio.unlock();
    this.audio.playTap();
    haptics.impactLight();
    this.usedUndo = true;
    this.mergeCombo = 0;
    this.inputLocked = false;
    this.queuedDirection = null;
    this.matchSummary = null;
    this.isNewBest = false;
    // Rotate matchId so a subsequent win after undoing from gameover is settleable
    this.matchId = makeMatchId(this.matchMode);
    this.solver.setMatch(this.matchId);
    this.state = state;
    this.refreshDeadEndFlag();
    this.scene.syncInstant(this.state.blocks, this.state.mode);
    this.syncAndRender();
  }

  private handleHint(): void {
    this.audio.unlock();
    if (
      this.screen !== 'play' ||
      this.inputLocked ||
      this.hintLoading ||
      this.state.status !== 'playing' ||
      (this.matchMode !== 'puzzle' && this.matchMode !== 'daily') ||
      this.state.exitCol === null
    ) return;

    this.clearResetArm();
    this.audio.playTap();
    haptics.impactLight();
    this.hintLoading = true;
    this.hintDirection = null;
    this.hintRemaining = null;
    this.scene.setHint(null);
    this.syncAndRender();

    const activeMatchId = this.matchId;
    const activeToken = ++this.hintToken;
    const assistProfile = this.store.profile.settings.assistProfile;

    void this.solver.requestHint({
      matchId: activeMatchId,
      profile: assistProfile,
      state: {
        mode: this.matchMode,
        gridSize: this.state.gridSize,
        exitCol: this.state.exitCol,
        blocks: this.state.blocks,
      },
    }).then((response) => {
      if (
        !response ||
        activeToken !== this.hintToken ||
        this.screen !== 'play' ||
        this.matchId !== activeMatchId ||
        this.state.status !== 'playing' ||
        this.settingsOpen ||
        this.helpOpen ||
        this.surrenderConfirmOpen
      ) {
        return;
      }
      this.hintLoading = false;
      if (response.status === 'ok') {
        this.usedHint = true;
        this.hintDirection = response.direction;
        this.hintRemaining = response.remainingMoves;
        const { movableIds } = getMovableBlockIds(this.state, response.direction);
        this.scene.setHint(response.direction, new Set(movableIds));
        this.audio.playHint();
        haptics.impactLight();
      } else if (response.status === 'capped') {
        this.showToast('İpucu bulunamadı · Ayarlar → İpucu Profili → Usta seçin');
      } else if (response.status === 'unsolvable') {
        this.puzzleDeadEnd = true;
        this.showToast('Çıkmaz — Geri Al veya Sıfırla dene');
      } else {
        this.showToast('İpucu şu an alınamadı');
      }
      this.syncAndRender();
    });
  }

  private handleReset(): void {
    this.audio.unlock();
    this.audio.playTap();
    haptics.impactLight();
    if (this.screen !== 'play') return;

    // 2-tap safety guard in Sonsuz (Ranked) so accidental taps never wipe an active run
    if (this.matchMode === 'ranked' && this.state.status === 'playing' && this.state.moves > 0 && !this.resetArmed) {
      this.resetArmed = true;
      if (this.resetArmTimer !== null) window.clearTimeout(this.resetArmTimer);
      this.resetArmTimer = window.setTimeout(() => {
        this.resetArmed = false;
        this.resetArmTimer = null;
        this.syncAndRender();
      }, 2600);
      this.syncAndRender();
      return;
    }

    this.clearResetArm();

    if (this.state.status === 'playing' && this.state.moves > 0) {
      this.store.settleMatch({
        matchId: this.matchId,
        state: this.state,
        dateKey: this.matchDateKey,
        abandoned: true,
        restarted: true,
        usedHint: this.usedHint,
        usedUndo: this.usedUndo,
      });
    }

    if (this.matchMode === 'puzzle') {
      this.beginMatch('puzzle', restartGame(this.state, LEVELS[this.state.levelIndex]));
    } else if (this.matchMode === 'daily') {
      this.beginMatch('daily', createPuzzleState(this.dailyPuzzle, 0, 'daily'), this.dailyDateKey);
    } else {
      const nextSeed = (Date.now() ^ (this.state.rngState + 1)) >>> 0;
      this.beginMatch(this.matchMode, createEndlessState(nextSeed, this.matchMode));
    }
  }

  private requestSurrender(): void {
    this.audio.unlock();
    this.audio.playTap();
    haptics.impactLight();
    this.clearResetArm();
    this.cancelPendingHint();
    this.queuedDirection = null;
    this.surrenderConfirmOpen = true;
    this.syncAndRender();
  }

  private cancelSurrender(): void {
    this.audio.unlock();
    this.audio.playTap();
    this.surrenderConfirmOpen = false;
    this.applyOnboardingCue();
    this.syncAndRender();
  }

  private confirmSurrender(): void {
    this.audio.unlock();
    this.audio.playGameOver();
    haptics.notifyWarning();
    this.surrenderConfirmOpen = false;
    this.settleCurrentMatch(true);
    this.syncAndRender();
  }

  private settleCurrentMatch(surrendered: boolean): void {
    if (this.matchSummary) return;
    const prevBestScore = this.store.profile.bestRankedScore;
    const summary = this.store.settleMatch({
      matchId: this.matchId,
      state: this.state,
      dateKey: this.matchDateKey,
      parMoves: this.currentParMoves() ?? undefined,
      surrendered,
      abandoned: surrendered,
      usedHint: this.usedHint,
      usedUndo: this.usedUndo,
      restarted: this.restarted,
    });
    this.matchSummary = summary;
    this.isNewBest =
      summary.mode === 'ranked' &&
      summary.antiFarmEligible &&
      !surrendered &&
      summary.score > prevBestScore &&
      summary.score > 0;
  }

  private handleNextLevel(): void {
    const nextIdx = this.state.levelIndex + 1;
    if (nextIdx < LEVELS.length) this.startPuzzle(nextIdx);
    else this.returnToShell();
  }

  private handleReplay(): void {
    if (this.matchMode === 'puzzle') this.startPuzzle(this.state.levelIndex);
    else if (this.matchMode === 'daily') this.startDaily();
    else this.startEndless(this.matchMode);
  }

  private cancelPendingHint(): void {
    this.hintToken++;
    this.solver.cancelPending();
    this.hintLoading = false;
    this.hintDirection = null;
    this.hintRemaining = null;
    this.scene.setHint(null);
  }

  private showToast(text: string): void {
    this.toastText = text;
    if (this.toastTimer !== null) window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => {
      this.toastText = null;
      this.toastTimer = null;
      this.syncAndRender();
    }, 2200);
    this.syncAndRender();
  }

  private currentParMoves(): number | null {
    if (this.matchMode === 'puzzle') return LEVELS[this.state.levelIndex]?.parMoves ?? null;
    if (this.matchMode === 'daily') return this.dailyPuzzle.parMoves;
    return null;
  }

  private onPointerDown(ev: PointerEvent): void {
    this.audio.unlock();
    if (
      this.screen !== 'play' ||
      this.settingsOpen ||
      this.helpOpen ||
      this.surrenderConfirmOpen ||
      this.matchSummary
    ) return;
    if (ev.button !== 0 && ev.pointerType === 'mouse') return;
    this.pointerActive = true;
    this.pointerStartX = ev.clientX;
    this.pointerStartY = ev.clientY;
    this.pullCacheDir = null;
    this.pullCacheIds.clear();
  }

  private onPointerMove(ev: PointerEvent): void {
    if (!this.pointerActive || this.inputLocked || this.state.status !== 'playing') return;
    const dx = ev.clientX - this.pointerStartX;
    const dy = ev.clientY - this.pointerStartY;
    const absX = Math.abs(dx);
    const absY = Math.abs(dy);
    const dist = Math.max(absX, absY);
    if (dist < 6) {
      this.scene.setAxisPull(null, 0);
      return;
    }
    const dir: Direction = absX > absY ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
    if (dir !== this.pullCacheDir) {
      this.pullCacheDir = dir;
      this.pullCacheIds = new Set(getMovableBlockIds(this.state, dir).movableIds);
    }
    const progress = Math.min(1, dist / SWIPE_THRESHOLD_PX);
    this.scene.setAxisPull(dir, progress, this.pullCacheIds);
  }

  private onPointerUp(ev: PointerEvent): void {
    if (!this.pointerActive) return;
    this.pointerActive = false;
    this.pullCacheDir = null;
    this.scene.releaseAxisPull();

    const dx = ev.clientX - this.pointerStartX;
    const dy = ev.clientY - this.pointerStartY;
    const absX = Math.abs(dx);
    const absY = Math.abs(dy);
    if (Math.max(absX, absY) < SWIPE_THRESHOLD_PX) return;

    if (absX > absY) this.handleDirection(dx > 0 ? 'right' : 'left');
    else this.handleDirection(dy > 0 ? 'down' : 'up');
  }

  private onPointerCancel(): void {
    this.pointerActive = false;
    this.pullCacheDir = null;
    this.scene.releaseAxisPull();
  }

  private onKeyDown(ev: KeyboardEvent): void {
    if (ev.metaKey || ev.ctrlKey || ev.altKey) return;
    const key = ev.key.toLowerCase();
    if (key === 'escape') {
      if (this.settingsOpen) this.setSettingsOpen(false);
      else if (this.helpOpen) this.setHelpOpen(false);
      else if (this.surrenderConfirmOpen) this.cancelSurrender();
      return;
    }
    if (
      this.screen !== 'play' ||
      this.settingsOpen ||
      this.helpOpen ||
      this.surrenderConfirmOpen ||
      this.matchSummary
    ) return;

    if (key === 'arrowleft' || key === 'a') { ev.preventDefault(); this.handleDirection('left'); }
    else if (key === 'arrowright' || key === 'd') { ev.preventDefault(); this.handleDirection('right'); }
    else if (key === 'arrowup' || key === 'w') { ev.preventDefault(); this.handleDirection('up'); }
    else if (key === 'arrowdown' || key === 's') { ev.preventDefault(); this.handleDirection('down'); }
    else if (key === 'z') { ev.preventDefault(); this.handleUndo(); }
    else if (key === 'r') { ev.preventDefault(); this.handleReset(); }
    else if (key === 'h') { ev.preventDefault(); this.handleHint(); }
    else if (key === 'm') { ev.preventDefault(); this.toggleMuted(); }
  }

  private scheduleCameraFit(): void {
    if (this.layoutRaf !== null) window.cancelAnimationFrame(this.layoutRaf);
    this.layoutRaf = window.requestAnimationFrame(() => {
      this.layoutRaf = null;
      this.scene.updateSafeRect(this.hud.getSafeViewportRect());
    });
  }

  private syncAndRender(): void {
    const today = todayLocalKey();
    if (today !== this.dailyDateKey && !(this.screen === 'play' && this.matchMode === 'daily')) {
      this.dailyDateKey = today;
      this.dailyPuzzle = getDailyPuzzle(today);
    }

    const profile = this.store.profile;
    const isMenuLiving = this.screen === 'shell' && this.tab === 'home' && !this.settingsOpen && !this.helpOpen;
    const shouldSuspendWebGL =
      (this.screen === 'shell' && this.tab !== 'home') ||
      this.settingsOpen ||
      this.helpOpen ||
      this.surrenderConfirmOpen ||
      (this.matchSummary !== null && !this.inputLocked);

    const highestTile = this.state.blocks.reduce((max, b) => Math.max(max, b.value), 0);
    const levelDef = LEVELS[this.state.levelIndex] ?? LEVELS[0];
    const levelSubtitle =
      this.matchMode === 'puzzle'
        ? levelDef.subtitle
        : this.matchMode === 'daily'
          ? 'Günlük tahtada altın bloğu üst kapıdan çıkar'
          : this.matchMode === 'ranked'
            ? 'Birleştirerek yüksel · 16, 32, 64+ kademelerini aç'
            : 'Serbest deneme · İlerleme ve ödül yazılmaz';

    const coach = this.getOnboardingCoach();

    this.syncSceneStyle();
    this.hud.render({
      screen: this.screen,
      tab: this.tab,
      profile,
      activeThemeId: this.activeThemeId(),
      activeFinishId: this.activeFinishId(),
      autoChapterTheme: this.isAutoChapterTheme(),
      saveIssue: this.store.lastIssue,
      levels: LEVELS,
      nextCampaignIndex: this.nextCampaignIndex(),
      allCampaignComplete: this.isAllCampaignComplete(),
      dailyDateKey: this.dailyDateKey,
      dailyMinMoves: this.dailyPuzzle.minMoves,
      dailyCompleted: profile.dailyCompletedKeys.includes(this.dailyDateKey),
      dailyStreak: getDailyStreak(profile, this.dailyDateKey),
      settingsOpen: this.settingsOpen,
      helpOpen: this.helpOpen,
      surrenderConfirmOpen: this.surrenderConfirmOpen,
      resetArmed: this.resetArmed,
      matchMode: this.matchMode,
      levelIndex: this.state.levelIndex,
      levelTitle: levelDef.title,
      levelSubtitle,
      moves: this.state.moves,
      parMoves: this.currentParMoves(),
      score: this.state.score,
      bestScore: profile.bestRankedScore,
      status: this.state.status,
      canUndo: this.matchMode !== 'ranked' && this.state.history.length > 0,
      canUndoFromEnd:
        this.matchMode !== 'ranked' &&
        this.state.status === 'gameover' &&
        this.state.history.length > 0,
      puzzleDeadEnd: this.puzzleDeadEnd,
      onboardingTip: coach ? coach.tip : null,
      mergeCombo: this.mergeCombo,
      hintLoading: this.hintLoading,
      hintDirection: this.hintDirection,
      hintRemaining: this.hintRemaining,
      toastText: this.toastText,
      matchSummary: this.matchSummary,
      isNewBest: this.isNewBest,
      highestTile,
      hasNextLevel: this.state.levelIndex < LEVELS.length - 1,
      claimableChestCount: this.claimableChestCount(),
    });

    this.scene.setMenuMode(isMenuLiving);
    this.scene.setRenderSuspended(shouldSuspendWebGL);
    this.scheduleCameraFit();
  }

  public dispose(): void {
    if (this.toastTimer !== null) window.clearTimeout(this.toastTimer);
    if (this.resetArmTimer !== null) window.clearTimeout(this.resetArmTimer);
    if (this.layoutRaf !== null) window.cancelAnimationFrame(this.layoutRaf);
    this.canvas.removeEventListener('pointerdown', this.onPointerDownBound);
    window.removeEventListener('pointermove', this.onPointerMoveBound);
    window.removeEventListener('pointerup', this.onPointerUpBound);
    window.removeEventListener('pointercancel', this.onPointerCancelBound);
    window.removeEventListener('keydown', this.onKeyDownBound);
    window.removeEventListener('resize', this.onResizeBound);
    window.visualViewport?.removeEventListener('resize', this.onResizeBound);
    this.solver.dispose();
    this.hud.dispose();
    this.scene.dispose();
    this.audio.dispose();
  }
}

let app: AxleApp | null = null;
try {
  app = new AxleApp();
} catch (error) {
  const hudRoot = document.getElementById('hud-root');
  if (hudRoot) {
    hudRoot.innerHTML = `
      <div class="boot-error" role="alert">
        <h1>Axle 2048 başlatılamadı</h1>
        <p>Bu cihaz veya tarayıcı WebGL2 desteklemiyor ya da grafik başlatılamadı. Lütfen güncel bir tarayıcı deneyin.</p>
      </div>`;
  }
  console.error('Axle 2048 failed to boot:', error);
}
if (app) {
  window.addEventListener('beforeunload', () => app!.dispose(), { once: true });
}
