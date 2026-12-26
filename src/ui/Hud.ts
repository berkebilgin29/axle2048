import type {
  ActiveGameMode,
  BoardThemeId,
  CosmeticItem,
  DifficultyProfile,
  Direction,
  GameStatus,
  MatchEndSummary,
  ProfileV2,
  TileFinishId,
} from '../contracts/index.ts';
import { COSMETIC_CATALOG, MILESTONE_CHESTS } from '../game/progression/cosmetics.ts';
import type { CuratedLevel } from '../game/rules/levels.ts';
import { CHAPTER_WORLDS, THEMES } from '../scene/textures.ts';
import type { SafeViewportRect } from '../scene/AxleScene.ts';

export type ShellTab = 'home' | 'levels' | 'rewards' | 'shop';

export interface HudViewModel {
  screen: 'shell' | 'play';
  tab: ShellTab;
  profile: ProfileV2;
  activeThemeId: BoardThemeId;
  activeFinishId: TileFinishId;
  autoChapterTheme: boolean;
  saveIssue: string | null;
  levels: readonly CuratedLevel[];
  nextCampaignIndex: number;
  allCampaignComplete: boolean;
  dailyDateKey: string;
  dailyMinMoves: number;
  dailyCompleted: boolean;
  dailyStreak: number;
  settingsOpen: boolean;
  helpOpen: boolean;
  surrenderConfirmOpen: boolean;
  resetArmed: boolean;
  matchMode: ActiveGameMode;
  levelIndex: number;
  levelTitle: string;
  levelSubtitle: string;
  moves: number;
  parMoves: number | null;
  score: number;
  bestScore: number;
  status: GameStatus;
  canUndo: boolean;
  canUndoFromEnd: boolean;
  puzzleDeadEnd: boolean;
  onboardingTip: string | null;
  mergeCombo: number;
  hintLoading: boolean;
  hintDirection: Direction | null;
  hintRemaining: number | null;
  toastText: string | null;
  matchSummary: MatchEndSummary | null;
  isNewBest: boolean;
  highestTile: number;
  hasNextLevel: boolean;
  claimableChestCount: number;
}

export interface HudCallbacks {
  onSelectTab: (tab: ShellTab) => void;
  onQuickPlay: () => void;
  onPlayLevel: (levelIndex: number) => void;
  onPlayDaily: () => void;
  onPlayRanked: () => void;
  onPlayPractice: () => void;
  onOpenSettings: () => void;
  onCloseSettings: () => void;
  onOpenHelp: () => void;
  onCloseHelp: () => void;
  onToggleMuted: () => void;
  onToggleHaptics: () => void;
  onToggleReducedMotion: () => void;
  onSelectAssistProfile: (profile: DifficultyProfile) => void;
  onResetSave: () => void;
  onClaimChest: (claimKey: string) => void;
  onEnableAutoTheme: () => void;
  onEquipTheme: (themeId: BoardThemeId) => void;
  onEquipFinish: (finishId: TileFinishId) => void;
  onBackToHome: () => void;
  onUndo: () => void;
  onHint: () => void;
  onReset: () => void;
  onRequestSurrender: () => void;
  onCancelSurrender: () => void;
  onConfirmSurrender: () => void;
  onNextLevel: () => void;
  onReplay: () => void;
  onUndoFromEnd: () => void;
}

const DIR_LABELS: Record<Direction, string> = {
  up: '↑ Yukarı',
  down: '↓ Aşağı',
  left: '← Sol',
  right: '→ Sağ',
};

const ASSIST_LABELS: Array<{ id: DifficultyProfile; label: string }> = [
  { id: 'relaxed', label: 'Rahat' },
  { id: 'standard', label: 'Standart' },
  { id: 'tactical', label: 'Taktik' },
  { id: 'master', label: 'Usta' },
];

const MODE_LABELS: Record<ActiveGameMode, string> = {
  puzzle: 'Bölüm',
  daily: 'Günlük',
  ranked: 'Sonsuz',
  practice: 'Alıştırma',
};

const THEME_LABELS: Record<BoardThemeId, string> = {
  nordic_oak: 'Stüdyo Meşe',
  kyoto_slate: 'Kyoto Taş',
  terracotta_sun: 'Kiremit Atölye',
  walnut_brass: 'Ceviz & Pirinç',
  aegean_marble: 'Ege Mermeri',
  midnight_plum: 'Gece Stüdyosu',
  amber_sand: 'Kum Taşı',
  grand_obsidian: 'Anodize Grafit',
};

const FINISH_LABELS: Record<TileFinishId, string> = {
  matte_ceramic: 'Mat Reçine',
  brushed_porcelain: 'Fırçalı Saten',
  glazed_stone: 'Sırlı Seramik',
};

const FINISH_DESCS: Record<TileFinishId, string> = {
  matte_ceramic: 'Pürüzsüz mat stüdyo dokusu',
  brushed_porcelain: 'İnce fırçalanmış saten yüzey',
  glazed_stone: 'Yumuşak parlak seramik cila',
};

/* Precision geometric industrial SVG icon sprite (uniform 1.8px stroke, crisp silhouettes) */
const ICON_SPRITE = `
<svg class="svg-sprite" aria-hidden="true">
  <defs>
    <symbol id="i-star-on" viewBox="0 0 24 24">
      <path d="M12 2.6l2.85 5.78 6.38.93-4.62 4.5 1.09 6.35L12 17.16l-5.7 3 1.09-6.35-4.62-4.5 6.38-.93L12 2.6z" fill="#E6A119"/>
    </symbol>
    <symbol id="i-star-off" viewBox="0 0 24 24">
      <path d="M12 2.6l2.85 5.78 6.38.93-4.62 4.5 1.09 6.35L12 17.16l-5.7 3 1.09-6.35-4.62-4.5 6.38-.93L12 2.6z" fill="currentColor" opacity="0.2"/>
    </symbol>
    <symbol id="i-lock" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <rect x="5" y="11" width="14" height="10" rx="2.5"/>
      <path d="M8 11V7.5a4 4 0 0 1 8 0V11"/>
    </symbol>
    <symbol id="i-trophy" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M6 4h12v4a6 6 0 0 1-12 0V4z"/><path d="M6 6H3v2a3 3 0 0 0 3 3"/><path d="M18 6h3v2a3 3 0 0 1-3 3"/><path d="M12 14v5"/><path d="M8 19h8"/>
    </symbol>
    <symbol id="i-flame" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M12 3c2.4 3.4 6 5.8 6 10a6 6 0 1 1-12 0c0-2.4 1.2-4.4 2.5-5.7 0 1.6.9 2.7 2 2.7.9 0 1.5-2.1 1.5-7z"/>
    </symbol>
    <symbol id="i-help" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="12" cy="12" r="9"/><path d="M9.5 9.4a2.6 2.6 0 0 1 4.9.8c0 1.6-2.4 2.1-2.4 3.3"/><circle cx="12" cy="17.2" r="0.9" fill="currentColor" stroke="none"/>
    </symbol>
    <symbol id="i-gear" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.66.22 1.15.8 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>
    </symbol>
    <symbol id="i-play" viewBox="0 0 24 24" fill="currentColor"><path d="M7 5.2c0-.9 1-1.5 1.8-1l10.6 6.8c.7.5.7 1.5 0 2L8.8 19.8c-.8.5-1.8-.1-1.8-1V5.2z"/></symbol>
    <symbol id="i-arrow-r" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="M13 6l6 6-6 6"/></symbol>
    <symbol id="i-grid" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <rect x="3.5" y="3.5" width="7" height="7" rx="1.8"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.8"/>
      <rect x="3.5" y="13.5" width="7" height="7" rx="1.8"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.8"/>
    </symbol>
    <symbol id="i-gift" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <rect x="3" y="8" width="18" height="4" rx="1.2"/><path d="M12 8v13"/><path d="M5 12v7.5A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5V12"/>
      <path d="M12 8H7.8a2.3 2.3 0 1 1 2.2-3L12 8zm0 0h4.2a2.3 2.3 0 1 0-2.2-3L12 8z"/>
    </symbol>
    <symbol id="i-palette" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="12" cy="12" r="9"/><circle cx="9.5" cy="9.5" r="1.1" fill="currentColor"/><circle cx="14.5" cy="9.5" r="1.1" fill="currentColor"/><circle cx="9.5" cy="14.5" r="1.1" fill="currentColor"/><circle cx="14.5" cy="14.5" r="1.1" fill="currentColor"/>
    </symbol>
    <symbol id="i-back" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></symbol>
    <symbol id="i-undo" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14L4 9l5-5"/><path d="M20 19v-6a4 4 0 0 0-4-4H4"/></symbol>
    <symbol id="i-hint" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6"/><path d="M10 21h4"/><path d="M12 3a6.5 6.5 0 0 0-3.7 11.8c.6.5 1 1.2 1 2v.2h5.4v-.2c0-.8.4-1.5 1-2A6.5 6.5 0 0 0 12 3z"/></symbol>
    <symbol id="i-reset" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 12a8.5 8.5 0 1 0 2.8-6.3L3.5 8"/><path d="M3.5 3.5V8H8"/></symbol>
    <symbol id="i-flag" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 4v16"/><path d="M5 5h12l-2.2 4L17 13H5"/></symbol>
    <symbol id="i-sound-on" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5L6 9H3v6h3l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.8 5.8a9 9 0 0 1 0 12.4"/></symbol>
    <symbol id="i-sound-off" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5L6 9H3v6h3l5 4V5z"/><line x1="21" y1="9" x2="15" y2="15"/><line x1="15" y1="9" x2="21" y2="15"/></symbol>
  </defs>
</svg>`;

function icon(id: string): string {
  return `<svg class="icon-svg" aria-hidden="true"><use href="#i-${id}"></use></svg>`;
}

function renderStarsSvg(earned: number, total = 3): string {
  let out = '';
  for (let i = 1; i <= total; i++) {
    out += `<svg aria-hidden="true"><use href="#i-${i <= earned ? 'star-on' : 'star-off'}"></use></svg>`;
  }
  return out;
}

function esc(value: string): string {
  return value.replace(/[&<>"']/g, (ch) => {
    switch (ch) {
      case '&': return '&amp;';
      case '<': return '&lt;';
      case '>': return '&gt;';
      case '"': return '&quot;';
      default: return '&#39;';
    }
  });
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function getCosmeticLabel(id: CosmeticItem['id']): string {
  return THEME_LABELS[id as BoardThemeId] ?? FINISH_LABELS[id as TileFinishId] ?? id;
}

export class Hud {
  private readonly root: HTMLElement;
  private readonly cb: HudCallbacks;
  private readonly contentEl: HTMLDivElement;
  private readonly calloutLayer: HTMLDivElement;
  private lastKey = '';
  private modalEl: HTMLDivElement | null = null;

  constructor(root: HTMLElement, callbacks: HudCallbacks) {
    this.root = root;
    this.cb = callbacks;
    this.root.innerHTML = ICON_SPRITE;
    this.contentEl = document.createElement('div');
    this.calloutLayer = document.createElement('div');
    this.calloutLayer.className = 'callout-layer';
    this.calloutLayer.setAttribute('aria-hidden', 'true');
    this.root.appendChild(this.contentEl);
    this.root.appendChild(this.calloutLayer);
  }

  /** Spawns a clean floating score/combo callout at the projected 3D merge position. */
  public spawnCallout(xPx: number, yPx: number, text: string, _accent: string, big: boolean): void {
    while (this.calloutLayer.childElementCount >= 6) {
      this.calloutLayer.firstElementChild?.remove();
    }
    const el = document.createElement('div');
    el.className = `float-callout ${big ? 'is-big' : ''}`;
    el.textContent = text;
    el.style.setProperty('--cx', `${Math.round(xPx)}px`);
    el.style.setProperty('--cy', `${Math.round(yPx)}px`);
    this.calloutLayer.appendChild(el);
    window.setTimeout(() => el.remove(), 680);
  }

  public render(vm: HudViewModel): void {
    document.documentElement.dataset.theme = vm.activeThemeId;
    const renderKey = this.makeKey(vm);
    if (renderKey === this.lastKey) return;
    this.lastKey = renderKey;

    if (vm.screen === 'shell') {
      this.renderShell(vm);
    } else {
      this.renderPlay(vm);
    }
    this.renderModal(vm);
  }

  public getSafeViewportRect(): SafeViewportRect {
    const vh = Math.max(1, window.innerHeight);
    const vw = Math.max(1, window.innerWidth);
    const margin = 12;
    const isLandscapeMobile = vw > vh && vh <= 520;

    if (isLandscapeMobile) {
      const playRoot = this.contentEl.querySelector<HTMLElement>('.play-root');
      if (playRoot) {
        const leftRail = playRoot.querySelector<HTMLElement>('.hud-top');
        const rightRail = playRoot.querySelector<HTMLElement>('.hud-bottom');
        const left = leftRail ? Math.ceil(leftRail.getBoundingClientRect().right + margin) : 168;
        const right = rightRail ? Math.ceil(vw - rightRail.getBoundingClientRect().left + margin) : 124;
        return { top: 10, bottom: 10, left, right };
      }

      const homeShell = this.contentEl.querySelector<HTMLElement>('.shell-root.is-home');
      if (homeShell) {
        const header = homeShell.querySelector<HTMLElement>('.shell-header');
        const tabBar = homeShell.querySelector<HTMLElement>('.tab-bar');
        const rightDock = homeShell.querySelector<HTMLElement>('.home-bottom-wrap');
        const top = header ? Math.ceil(header.getBoundingClientRect().bottom + 6) : 56;
        const bottom = tabBar ? Math.ceil(vh - tabBar.getBoundingClientRect().top + 6) : 52;
        const right = rightDock ? Math.ceil(vw - rightDock.getBoundingClientRect().left + margin) : 310;
        return { top, bottom, left: 14, right };
      }
    }

    const topEl =
      this.contentEl.querySelector<HTMLElement>('.hud-top') ??
      this.contentEl.querySelector<HTMLElement>('.shell-header');
    const bottomEl =
      this.contentEl.querySelector<HTMLElement>('.hud-bottom') ??
      this.contentEl.querySelector<HTMLElement>('.home-bottom-wrap');
    const tabBarEl = this.contentEl.querySelector<HTMLElement>('.tab-bar');

    const topRect = topEl?.getBoundingClientRect();
    const top = topRect ? Math.ceil(topRect.bottom + margin) : 68;

    let bottomTop = vh;
    if (bottomEl) bottomTop = Math.min(bottomTop, bottomEl.getBoundingClientRect().top);
    if (tabBarEl) bottomTop = Math.min(bottomTop, tabBarEl.getBoundingClientRect().top);
    const bottom = bottomTop < vh ? Math.ceil(vh - bottomTop + margin) : 108;

    const cs = window.getComputedStyle(document.documentElement);
    const safeL = parseFloat(cs.getPropertyValue('--safe-left')) || 0;
    const safeR = parseFloat(cs.getPropertyValue('--safe-right')) || 0;

    return {
      top: Math.min(top, Math.floor(vh * 0.36)),
      bottom: Math.min(bottom, Math.floor(vh * 0.42)),
      left: Math.max(margin, Math.ceil(safeL + margin)),
      right: Math.max(margin, Math.ceil(safeR + margin)),
    };
  }

  private renderShell(vm: HudViewModel): void {
    const isSolid = vm.tab !== 'home';
    const nextLevel = vm.levels[vm.nextCampaignIndex] ?? vm.levels[0];
    const totalStars = vm.levels.reduce((sum, lvl) => sum + (vm.profile.starsByLevel[lvl.id] ?? 0), 0);
    const maxStars = vm.levels.length * 3;
    const lockHtml = vm.profile.readOnlyLock
      ? `<div class="lock-banner" role="alert">
          Salt Okunur Kilit: Kayıt dosyası okunamadı veya daha yeni bir sürüme ait.
          ${vm.saveIssue !== 'unsupported-version'
            ? '<button type="button" class="hw-key hw-key-sm lock-reset-btn" data-act="reset-save">Yeni Kayıt</button>'
            : ''}
        </div>`
      : '';

    let bodyHtml = '';
    if (vm.tab === 'home') {
      const ctaTitle = vm.allCampaignComplete ? 'SONSUZ MOD' : 'OYNA';
      const ctaSub = vm.allCampaignComplete
        ? `${vm.levels.length}/${vm.levels.length} TAMAMLANDI`
        : `BÖLÜM ${pad2(vm.nextCampaignIndex + 1)} · ${nextLevel.title}`;
      const ctaAct = vm.allCampaignComplete ? 'ranked' : 'quick-play';

      bodyHtml = `
        <div class="home-bottom-wrap">
          ${lockHtml}
          <button type="button" class="hw-key hw-key-primary hero-play-btn" data-act="${ctaAct}">
            <span class="hero-play-left">
              <span class="hero-play-title">${esc(ctaTitle)}</span>
              <span class="hero-play-sub">${esc(ctaSub)}</span>
            </span>
            <span class="hero-play-arrow" aria-hidden="true">${icon('arrow-r')}</span>
          </button>

          <div class="mode-deck" role="group" aria-label="Oyun Modları">
            <button type="button" class="mode-seg" data-act="daily" aria-label="Günlük Bulmaca">
              <span class="mode-seg-head">
                <span class="led-dot ${vm.dailyCompleted ? 'is-ok' : 'is-accent'}" aria-hidden="true"></span>
                <span class="mode-seg-title">Günlük</span>
              </span>
              <span class="mode-seg-meta">${vm.dailyCompleted ? 'TAMAM' : `${vm.dailyMinMoves} HAMLE`}</span>
            </button>
            <button type="button" class="mode-seg" data-act="ranked" aria-label="Sonsuz Mod">
              <span class="mode-seg-head">
                <span class="mode-seg-title">Sonsuz</span>
              </span>
              <span class="mode-seg-meta">REKOR ${vm.profile.bestRankedScore}</span>
            </button>
            <button type="button" class="mode-seg" data-act="practice" aria-label="Alıştırma Modu">
              <span class="mode-seg-head">
                <span class="mode-seg-title">Alıştırma</span>
              </span>
              <span class="mode-seg-meta">SERBEST</span>
            </button>
          </div>
        </div>
      `;
    } else if (vm.tab === 'levels') {
      const chapters = [1, 2, 3, 4, 5, 6, 7, 8] as const;
      const completedSet = new Set(vm.profile.completedLevels);
      const sections = chapters.map((ch) => {
        const world = CHAPTER_WORLDS[ch];
        const pal = THEMES[world.themeId];
        const items = vm.levels
          .map((lvl, idx) => ({ lvl, idx }))
          .filter(({ lvl }) => lvl.chapter === ch);
        const chDone = items.filter(({ lvl }) => completedSet.has(lvl.id)).length;
        const chStars = items.reduce((s, { lvl }) => s + (vm.profile.starsByLevel[lvl.id] ?? 0), 0);

        const nodes = items.map(({ lvl, idx }) => {
          const stars = vm.profile.starsByLevel[lvl.id] ?? 0;
          const prevDone = idx === 0 || completedSet.has(vm.levels[idx - 1].id);
          const unlocked = prevDone || completedSet.has(lvl.id) || stars > 0;
          const isCurrent = idx === vm.nextCampaignIndex && !vm.allCampaignComplete;
          const stateClass = !unlocked
            ? 'is-locked'
            : isCurrent
              ? 'is-current'
              : stars > 0
                ? 'is-done'
                : 'is-open';

          const inner = unlocked
            ? `<span class="level-stone-num">${pad2(idx + 1)}</span>`
            : `<span class="level-stone-lock">${icon('lock')}</span>`;

          const starsRow = `<div class="node-stars-row ${unlocked ? '' : 'is-dim'}" aria-hidden="true">${renderStarsSvg(stars, 3)}</div>`;

          return `
            <div class="journey-slot">
              <button
                type="button"
                class="level-stone ${stateClass}"
                data-level-idx="${idx}"
                ${unlocked ? '' : 'disabled'}
                aria-label="Bölüm ${idx + 1}, ${esc(lvl.title)}, ${stars} yıldız, hedef ${lvl.minMoves} hamle${unlocked ? '' : ', kilitli'}"
              >${inner}</button>
              ${starsRow}
            </div>
          `;
        }).join('');

        return `
          <section class="chapter-card" aria-label="Bölüm ${world.roman} ${esc(world.chapterTitle)}">
            <div class="chapter-head">
              <div class="chapter-head-left">
                <span class="chapter-swatch" aria-hidden="true">
                  <span style="background:${pal.bg}"></span>
                  <span style="background:${pal.frame}"></span>
                </span>
                <div class="chapter-head-text">
                  <span class="chapter-code">CH ${world.roman} · ${esc(world.worldName.toUpperCase())}</span>
                  <span class="chapter-title">${esc(world.chapterTitle)}</span>
                </div>
              </div>
              <div class="chapter-stat-pill">
                <span>${chDone}/${items.length}</span>
                <span class="chapter-stat-sep">·</span>
                <svg class="inline-star" aria-hidden="true"><use href="#i-star-on"></use></svg>
                <span>${chStars}</span>
              </div>
            </div>
            <div class="chapter-track">
              <div class="chapter-rail" aria-hidden="true"></div>
              <div class="journey-nodes">${nodes}</div>
            </div>
          </section>
        `;
      }).join('');

      bodyHtml = `
        <main class="tab-page">
          <div class="tab-inner">
            ${lockHtml}
            <div class="section-head">
              <h1 class="section-title">Bölümler</h1>
              <span class="section-meta">${vm.profile.completedLevels.length}/${vm.levels.length} · ${totalStars}/${maxStars} ★</span>
            </div>
            ${sections}
          </div>
        </main>
      `;
    } else if (vm.tab === 'rewards') {
      const maxReq = MILESTONE_CHESTS[MILESTONE_CHESTS.length - 1].requiredTrophies;
      const pct = Math.min(100, Math.round((vm.profile.trophies / maxReq) * 100));
      const claimedKeys = new Set(vm.profile.claimedRewards.map((c) => c.claimKey));

      const chestsHtml = MILESTONE_CHESTS.map((chest) => {
        const claimed = claimedKeys.has(chest.claimKey);
        const ready = !claimed && vm.profile.trophies >= chest.requiredTrophies;
        const cosmeticLabel = getCosmeticLabel(chest.cosmeticId);
        let rightHtml = `<span class="status-tag">${vm.profile.trophies}/${chest.requiredTrophies}</span>`;
        if (claimed) {
          rightHtml = `<span class="status-tag is-done">Açıldı</span>`;
        } else if (ready) {
          rightHtml = `<button type="button" class="hw-key hw-key-primary hw-key-sm" data-claim-key="${esc(chest.claimKey)}">Sandık Aç</button>`;
        }
        return `
          <div class="list-card ${ready ? 'is-ready' : ''}">
            <div class="list-icon-box" aria-hidden="true">${icon('gift')}</div>
            <div class="list-info">
              <div class="list-name">${esc(cosmeticLabel)}</div>
              <div class="list-sub">${chest.requiredTrophies} Kupa · Ücretsiz</div>
            </div>
            ${rightHtml}
          </div>
        `;
      }).join('');

      bodyHtml = `
        <main class="tab-page">
          <div class="tab-inner">
            ${lockHtml}
            <div class="section-head">
              <h1 class="section-title">Ödüller</h1>
              <span class="section-meta">${vm.profile.trophies} KUPA</span>
            </div>
            <section class="progress-card" aria-label="Kupa İlerlemesi">
              <div class="progress-head">
                <span class="progress-label">KUPA YOLU</span>
                <span class="progress-nums">${vm.profile.trophies} / ${maxReq}</span>
              </div>
              <div class="progress-track">
                <div class="progress-fill" style="width:${pct}%"></div>
              </div>
            </section>
            <div class="card-stack">${chestsHtml}</div>
          </div>
        </main>
      `;
    } else {
      const unlocked = new Set(vm.profile.unlockedCosmetics);
      const themes = COSMETIC_CATALOG.filter((c) => c.kind === 'theme');
      const finishes = COSMETIC_CATALOG.filter((c) => c.kind === 'finish');

      const autoCard = `
        <div class="list-card ${vm.autoChapterTheme ? 'is-equipped' : ''}">
          <div class="auto-swatch" aria-hidden="true"></div>
          <div class="list-info">
            <div class="list-name">Otomatik · Bölüme Göre</div>
            <div class="list-sub">Her bölüm kendi 3D masa dünyasında açılır</div>
          </div>
          ${vm.autoChapterTheme
            ? '<span class="status-tag is-active">Aktif</span>'
            : '<button type="button" class="hw-key hw-key-primary hw-key-sm" data-act="auto-theme">Aç</button>'}
        </div>
      `;

      const themeCards = themes.map((item) => {
        const isUnlocked = unlocked.has(item.id);
        const isEquipped = !vm.autoChapterTheme && vm.activeThemeId === item.id;
        const pal = THEMES[item.id];
        const chestReq = item.unlock === 'default'
          ? 'Varsayılan'
          : `${MILESTONE_CHESTS.find((m) => m.claimKey === (item.unlock as { chestKey: string }).chestKey)?.requiredTrophies ?? 0} Kupa Sandığı`;
        const btnHtml = isEquipped
          ? `<span class="status-tag is-active">Seçili</span>`
          : isUnlocked
            ? `<button type="button" class="hw-key hw-key-sm" data-equip-theme="${item.id}">Sabitle</button>`
            : `<span class="status-tag">Kilitli</span>`;
        return `
          <div class="list-card ${isEquipped ? 'is-equipped' : ''}">
            <div class="swatch-group" aria-hidden="true">
              <span style="background:${pal.bg}"></span>
              <span style="background:${pal.frame}"></span>
            </div>
            <div class="list-info">
              <div class="list-name">${esc(THEME_LABELS[item.id])}</div>
              <div class="list-sub">${isUnlocked ? 'Stüdyo Masa Sürümü' : chestReq}</div>
            </div>
            ${btnHtml}
          </div>
        `;
      }).join('');

      const finishCards = finishes.map((item) => {
        const isUnlocked = unlocked.has(item.id);
        const isEquipped = vm.activeFinishId === item.id;
        const chestReq = item.unlock === 'default'
          ? 'Varsayılan'
          : `${MILESTONE_CHESTS.find((m) => m.claimKey === (item.unlock as { chestKey: string }).chestKey)?.requiredTrophies ?? 0} Kupa Sandığı`;
        const btnHtml = isEquipped
          ? `<span class="status-tag is-active">Seçili</span>`
          : isUnlocked
            ? `<button type="button" class="hw-key hw-key-sm" data-equip-finish="${item.id}">Kullan</button>`
            : `<span class="status-tag">Kilitli</span>`;
        return `
          <div class="list-card ${isEquipped ? 'is-equipped' : ''}">
            <div class="finish-preview ${item.id}" aria-hidden="true"></div>
            <div class="list-info">
              <div class="list-name">${esc(FINISH_LABELS[item.id])}</div>
              <div class="list-sub">${isUnlocked ? esc(FINISH_DESCS[item.id]) : chestReq}</div>
            </div>
            ${btnHtml}
          </div>
        `;
      }).join('');

      bodyHtml = `
        <main class="tab-page">
          <div class="tab-inner">
            ${lockHtml}
            <div class="section-head">
              <h1 class="section-title">Vitrin</h1>
              <span class="section-meta">8 MASA SÜRÜMÜ</span>
            </div>
            <div class="group-kicker">MASA &amp; BÖLÜM TEMALARI</div>
            <div class="card-stack">${autoCard}${themeCards}</div>
            <div class="group-kicker">TAŞ YÜZEYLERİ</div>
            <div class="card-stack">${finishCards}</div>
            <p class="zero-p2w-note">Tüm sürümler yalnızca görünümü değiştirir; oyun kuralları herkes için eşittir.</p>
          </div>
        </main>
      `;
    }

    this.contentEl.innerHTML = `
      <div class="shell-root ${vm.tab === 'home' ? 'is-home' : ''}">
        <header class="shell-header ${isSolid ? 'is-solid' : ''}">
          <div class="shell-header-inner">
            <div class="brand-mark">
              <span class="brand-title">AXLE</span>
              <span class="brand-dot" aria-hidden="true"></span>
              <span class="brand-sub">2048</span>
            </div>
            <div class="header-right">
              <div class="stat-pill" aria-label="${vm.profile.trophies} Kupa">${icon('trophy')}<span>${vm.profile.trophies}</span></div>
              <div class="stat-pill" aria-label="${vm.dailyStreak} günlük seri">${icon('flame')}<span>${vm.dailyStreak}</span></div>
              <button type="button" class="hw-key icon-key" data-act="help" aria-label="Nasıl Oynanır">${icon('help')}</button>
              <button type="button" class="hw-key icon-key" data-act="settings" aria-label="Ayarlar">${icon('gear')}</button>
            </div>
          </div>
        </header>

        ${bodyHtml}

        <nav class="tab-bar" role="tablist" aria-label="Ana Menü">
          <button type="button" class="tab-btn ${vm.tab === 'home' ? 'is-active' : ''}" data-tab="home" role="tab" aria-selected="${vm.tab === 'home'}">
            ${icon('play')}<span>Oyna</span>
          </button>
          <button type="button" class="tab-btn ${vm.tab === 'levels' ? 'is-active' : ''}" data-tab="levels" role="tab" aria-selected="${vm.tab === 'levels'}">
            ${icon('grid')}<span>Bölümler</span>
          </button>
          <button type="button" class="tab-btn ${vm.tab === 'rewards' ? 'is-active' : ''}" data-tab="rewards" role="tab" aria-selected="${vm.tab === 'rewards'}">
            ${vm.claimableChestCount > 0 ? '<span class="tab-dot" aria-hidden="true"></span>' : ''}
            ${icon('gift')}<span>Ödüller</span>
          </button>
          <button type="button" class="tab-btn ${vm.tab === 'shop' ? 'is-active' : ''}" data-tab="shop" role="tab" aria-selected="${vm.tab === 'shop'}">
            ${icon('palette')}<span>Vitrin</span>
          </button>
        </nav>
      </div>
    `;

    this.bindShellEvents();
  }

  private renderPlay(vm: HudViewModel): void {
    const isPuzzleLike = vm.matchMode === 'puzzle' || vm.matchMode === 'daily';
    const badge =
      vm.matchMode === 'puzzle'
        ? `${pad2(vm.levelIndex + 1)}/${vm.levels.length}`
        : vm.matchMode === 'daily'
          ? `GÜNLÜK · ${vm.dailyDateKey.slice(5)}`
          : MODE_LABELS[vm.matchMode].toUpperCase();

    const subName =
      vm.matchMode === 'puzzle'
        ? vm.levelTitle
        : vm.matchMode === 'daily'
          ? `Hedef ${vm.parMoves ?? '-'}h`
          : vm.matchMode === 'ranked'
            ? `Rekor ${vm.bestScore}`
            : `En Yüksek ${vm.highestTile}`;

    const movesVal = isPuzzleLike && vm.parMoves !== null ? `${vm.moves}/${vm.parMoves}` : String(vm.moves);

    let feedbackHtml = `<div class="subtitle-tip">${esc(vm.levelSubtitle)}</div>`;
    if (vm.toastText) {
      feedbackHtml = `<div class="status-pill" role="status">${esc(vm.toastText)}</div>`;
    } else if (vm.puzzleDeadEnd) {
      feedbackHtml = `<div class="status-pill is-warn" role="alert"><span class="led-dot is-accent"></span>Çıkmaz — Geri Al veya Sıfırla</div>`;
    } else if (vm.onboardingTip) {
      feedbackHtml = `<div class="status-pill is-coach" role="status"><span class="led-dot is-accent"></span>${esc(vm.onboardingTip)}</div>`;
    } else if (vm.hintLoading) {
      feedbackHtml = `<div class="status-pill" role="status">İpucu hesaplanıyor…</div>`;
    } else if (vm.hintDirection) {
      const rem = vm.hintRemaining !== null ? ` · ${vm.hintRemaining} hamle` : '';
      feedbackHtml = `<div class="status-pill is-hint" role="status"><span class="led-dot is-gold"></span>İpucu: ${DIR_LABELS[vm.hintDirection]}${rem}</div>`;
    } else if (vm.mergeCombo >= 2) {
      feedbackHtml = `<div class="status-pill is-hint" role="status"><span class="led-dot is-accent"></span>Zincir ×${vm.mergeCombo}</div>`;
    }

    const canHint = isPuzzleLike && vm.status === 'playing' && !vm.hintLoading;
    const suggestClass = vm.puzzleDeadEnd ? 'is-suggested' : '';
    const resetLabel = vm.resetArmed ? 'Emin misin?' : 'Sıfırla';

    this.contentEl.innerHTML = `
      <div class="play-root">
        <header class="hud-top">
          <div class="hud-row-primary">
            <button type="button" class="hw-key icon-key" data-act="back" aria-label="Menüye dön">${icon('back')}</button>
            <div class="instrument-bar">
              <div class="inst-title-wrap">
                <span class="inst-code">${esc(badge)}</span>
                <span class="inst-name">${esc(subName)}</span>
              </div>
              <div class="inst-divider" aria-hidden="true"></div>
              <div class="inst-stats">
                <div class="inst-stat">
                  <span class="inst-label">HAMLE</span>
                  <span class="inst-val">${movesVal}</span>
                </div>
                <div class="inst-stat">
                  <span class="inst-label">SKOR</span>
                  <span class="inst-val">${vm.score}</span>
                </div>
              </div>
            </div>
            <div class="hud-actions-top">
              <button type="button" class="hw-key icon-key" data-act="settings" aria-label="Ayarlar">${icon('gear')}</button>
              <button type="button" class="hw-key icon-key" data-act="mute" aria-label="${vm.profile.settings.muted ? 'Sesi aç' : 'Sesi kapat'}">
                ${vm.profile.settings.muted ? icon('sound-off') : icon('sound-on')}
              </button>
            </div>
          </div>
        </header>

        <footer class="hud-bottom">
          <div class="feedback-strip">${feedbackHtml}</div>
          <nav class="transport-deck" aria-label="Oyun Kontrolleri">
            <button type="button" class="hw-key deck-key ${vm.canUndo ? suggestClass : ''}" data-act="undo" ${vm.canUndo ? '' : 'disabled'} aria-label="Geri Al (Z)">
              ${icon('undo')}<span class="deck-label">Geri Al</span>
            </button>
            <button type="button" class="hw-key deck-key" data-act="hint" ${canHint ? '' : 'disabled'} aria-label="İpucu (H)">
              <span class="deck-icon-wrap">${icon('hint')}${canHint ? '<span class="key-dot is-gold" aria-hidden="true"></span>' : ''}</span>
              <span class="deck-label">İpucu</span>
            </button>
            <button type="button" class="hw-key deck-key ${vm.resetArmed ? 'hw-key-primary' : ''} ${suggestClass}" data-act="reset" aria-label="Sıfırla (R)">
              ${icon('reset')}<span class="deck-label">${resetLabel}</span>
            </button>
            <button type="button" class="hw-key deck-key is-finish" data-act="surrender" aria-label="Bitir">
              ${icon('flag')}<span class="deck-label">Bitir</span>
            </button>
          </nav>
          <div class="kbd-hint" aria-hidden="true">← ↑ ↓ → · WASD · Z Geri Al · H İpucu · R Sıfırla</div>
        </footer>
      </div>
    `;

    this.contentEl.querySelector('[data-act="back"]')?.addEventListener('click', () => this.cb.onBackToHome());
    this.contentEl.querySelector('[data-act="settings"]')?.addEventListener('click', () => this.cb.onOpenSettings());
    this.contentEl.querySelector('[data-act="mute"]')?.addEventListener('click', () => this.cb.onToggleMuted());
    this.contentEl.querySelector('[data-act="undo"]')?.addEventListener('click', () => this.cb.onUndo());
    this.contentEl.querySelector('[data-act="hint"]')?.addEventListener('click', () => this.cb.onHint());
    this.contentEl.querySelector('[data-act="reset"]')?.addEventListener('click', () => this.cb.onReset());
    this.contentEl.querySelector('[data-act="surrender"]')?.addEventListener('click', () => this.cb.onRequestSurrender());
  }

  private renderModal(vm: HudViewModel): void {
    this.modalEl?.remove();
    this.modalEl = null;

    if (vm.settingsOpen) {
      this.renderSettingsModal(vm);
    } else if (vm.helpOpen) {
      this.renderHelpModal();
    } else if (vm.surrenderConfirmOpen) {
      this.renderSurrenderModal(vm);
    } else if (vm.matchSummary) {
      this.renderMatchEndModal(vm);
    }
  }

  private renderHelpModal(): void {
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.innerHTML = `
      <div class="modal-sheet" role="dialog" aria-modal="true" aria-label="Nasıl Oynanır" tabindex="-1">
        <div class="modal-head">
          <span class="modal-kicker">KILAVUZ</span>
          <h2 class="modal-title">Nasıl Oynanır</h2>
        </div>
        <div class="help-steps">
          <div class="help-step">
            <span class="help-step-num">01</span>
            <span class="help-step-text"><strong>Eksen Kilidi:</strong> Sağa/sola kaydırmak yalnızca yatay, yukarı/aşağı kaydırmak yalnızca dikey taşları oynatır.</span>
          </div>
          <div class="help-step">
            <span class="help-step-num">02</span>
            <span class="help-step-text"><strong>Trafiği Erit:</strong> Aynı şeritteki eşit iki taş çarpışınca birleşerek 2× değere çıkar ve 2 hücrelik boşluk açar.</span>
          </div>
          <div class="help-step">
            <span class="help-step-num">03</span>
            <span class="help-step-text"><strong>Çıkış Kanalı:</strong> Taçlı altın bloğun önünü aç ve üst çıkıştan kaydır. Her 5 bölümde yeni bir masa dünyası açılır.</span>
          </div>
        </div>
        <div class="modal-actions">
          <button type="button" class="hw-key hw-key-primary" data-act="close-help">Anladım</button>
        </div>
      </div>
    `;

    backdrop.querySelector('[data-act="close-help"]')?.addEventListener('click', () => this.cb.onCloseHelp());
    backdrop.addEventListener('click', (ev) => {
      if (ev.target === backdrop) this.cb.onCloseHelp();
    });
    this.root.appendChild(backdrop);
    this.modalEl = backdrop;
    backdrop.querySelector<HTMLElement>('.modal-sheet')?.focus();
  }

  private renderSettingsModal(vm: HudViewModel): void {
    const s = vm.profile.settings;
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    const assistBtns = ASSIST_LABELS.map(
      (a) =>
        `<button type="button" class="seg-btn ${s.assistProfile === a.id ? 'is-active' : ''}" data-assist="${a.id}">${a.label}</button>`,
    ).join('');

    const lockNotice = vm.profile.readOnlyLock
      ? `<div class="lock-banner" role="alert">Salt Okunur Kilit aktif (${esc(vm.saveIssue ?? 'read-only')}).</div>`
      : '';

    backdrop.innerHTML = `
      <div class="modal-sheet" role="dialog" aria-modal="true" aria-label="Ayarlar" tabindex="-1">
        <div class="modal-head">
          <span class="modal-kicker">TERCİHLER</span>
          <h2 class="modal-title">Ayarlar</h2>
        </div>
        ${lockNotice}
        <div class="settings-body">
          <div class="settings-list">
            <div class="setting-row">
              <span class="setting-label">Ses Efektleri</span>
              <button type="button" class="hw-switch ${!s.muted ? 'is-on' : ''}" role="switch" aria-checked="${!s.muted}" data-act="toggle-muted" aria-label="Ses Efektleri">
                <span class="hw-switch-thumb"></span>
              </button>
            </div>
            <div class="setting-row">
              <span class="setting-label">Titreşim</span>
              <button type="button" class="hw-switch ${s.hapticsEnabled ? 'is-on' : ''}" role="switch" aria-checked="${s.hapticsEnabled}" data-act="toggle-haptics" aria-label="Titreşim">
                <span class="hw-switch-thumb"></span>
              </button>
            </div>
            <div class="setting-row">
              <span class="setting-label">Azaltılmış Hareket</span>
              <button type="button" class="hw-switch ${s.reducedMotion ? 'is-on' : ''}" role="switch" aria-checked="${s.reducedMotion}" data-act="toggle-motion" aria-label="Azaltılmış Hareket">
                <span class="hw-switch-thumb"></span>
              </button>
            </div>
          </div>
          <div class="assist-section">
            <div class="group-kicker">İPUCU ÇÖZÜCÜ PROFİLİ</div>
            <div class="seg-group">${assistBtns}</div>
          </div>
        </div>
        <div class="modal-actions">
          <button type="button" class="hw-key" data-act="open-help-from-settings">Kılavuz</button>
          <button type="button" class="hw-key hw-key-primary" data-act="close-settings">Tamam</button>
        </div>
      </div>
    `;

    backdrop.querySelector('[data-act="toggle-muted"]')?.addEventListener('click', () => this.cb.onToggleMuted());
    backdrop.querySelector('[data-act="toggle-haptics"]')?.addEventListener('click', () => this.cb.onToggleHaptics());
    backdrop.querySelector('[data-act="toggle-motion"]')?.addEventListener('click', () => this.cb.onToggleReducedMotion());
    backdrop.querySelectorAll<HTMLButtonElement>('[data-assist]').forEach((btn) => {
      btn.addEventListener('click', () => this.cb.onSelectAssistProfile(btn.dataset.assist as DifficultyProfile));
    });
    backdrop.querySelector('[data-act="open-help-from-settings"]')?.addEventListener('click', () => {
      this.cb.onCloseSettings();
      this.cb.onOpenHelp();
    });
    backdrop.querySelector('[data-act="close-settings"]')?.addEventListener('click', () => this.cb.onCloseSettings());
    backdrop.addEventListener('click', (ev) => {
      if (ev.target === backdrop) this.cb.onCloseSettings();
    });

    this.root.appendChild(backdrop);
    this.modalEl = backdrop;
    backdrop.querySelector<HTMLElement>('.modal-sheet')?.focus();
  }

  private renderSurrenderModal(vm: HudViewModel): void {
    const isRanked = vm.matchMode === 'ranked';
    const note = isRanked
      ? 'Sonsuz maçta erken bitirirsen bu koşu ödül ve rekor kazandırmaz.'
      : 'Bu koşuyu sonlandırıp özete geçmek istiyor musun?';

    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.innerHTML = `
      <div class="modal-sheet" role="dialog" aria-modal="true" aria-label="Koşuyu Bitir" tabindex="-1">
        <div class="modal-head">
          <span class="modal-kicker">ONAY</span>
          <h2 class="modal-title">Koşuyu Bitir?</h2>
        </div>
        <p class="modal-subtitle">${note}</p>
        <div class="modal-actions">
          <button type="button" class="hw-key" data-act="cancel-surrender">Devam Et</button>
          <button type="button" class="hw-key hw-key-primary" data-act="confirm-surrender">Bitir</button>
        </div>
      </div>
    `;

    backdrop.querySelector('[data-act="cancel-surrender"]')?.addEventListener('click', () => this.cb.onCancelSurrender());
    backdrop.querySelector('[data-act="confirm-surrender"]')?.addEventListener('click', () => this.cb.onConfirmSurrender());

    this.root.appendChild(backdrop);
    this.modalEl = backdrop;
    backdrop.querySelector<HTMLElement>('.modal-sheet')?.focus();
  }

  private renderMatchEndModal(vm: HudViewModel): void {
    const sum = vm.matchSummary!;
    const isWin = vm.status === 'won' && !sum.abandoned;
    const kicker = isWin ? 'TAMAMLANDI' : sum.abandoned ? 'SONLANDIRILDI' : 'SONUÇ';
    const title = isWin
      ? (sum.mode === 'daily' ? 'Günlük Çözüldü' : 'Kapıdan Çıktın')
      : sum.abandoned
        ? 'Koşu Bitirildi'
        : 'Hamle Kalmadı';

    const starsEarned = sum.starsEarned;
    const levelStars = vm.profile.starsByLevel[vm.levels[vm.levelIndex]?.id ?? -1] ?? starsEarned;
    const starsHtml =
      sum.mode === 'puzzle' && isWin
        ? `<div class="modal-stars" aria-label="${levelStars} yıldız">${renderStarsSvg(levelStars, 3)}</div>`
        : '';

    const badges: string[] = [];
    if (sum.trophiesDelta > 0) badges.push(`<span class="summary-tag is-accent">+${sum.trophiesDelta} Kupa</span>`);
    if (vm.isNewBest) badges.push(`<span class="summary-tag is-accent">Yeni Rekor</span>`);
    if (sum.antiFarmEligible) {
      badges.push(`<span class="summary-tag is-ok">Ödül Onaylı</span>`);
    } else if (sum.abandoned) {
      badges.push(`<span class="summary-tag">Erken Çıkış · Ödülsüz</span>`);
    } else if (sum.mode === 'practice') {
      badges.push(`<span class="summary-tag">Alıştırma · Ödülsüz</span>`);
    } else {
      badges.push(`<span class="summary-tag">Tekrar · +0 Kupa</span>`);
    }

    const subtitle =
      isWin && vm.parMoves !== null
        ? sum.moves <= vm.parMoves
          ? `Kusursuz çözüm — ${sum.moves} hamlede tamamlandı.`
          : `${sum.moves} hamlede çözüldü (hedef ${vm.parMoves}).`
        : sum.mode === 'ranked'
          ? `En yüksek taş: ${vm.highestTile}`
          : 'Yeni bir denemeyle tekrar başlayabilirsin.';

    const primaryBtn =
      sum.mode === 'puzzle' && isWin && vm.hasNextLevel
        ? `<button type="button" class="hw-key hw-key-primary" data-act="next">Sonraki Bölüm</button>`
        : `<button type="button" class="hw-key hw-key-primary" data-act="replay">Tekrar Oyna</button>`;

    const undoEndBtn = vm.canUndoFromEnd
      ? `<button type="button" class="hw-key full-w" data-act="undo-end">Son Hamleyi Geri Al</button>`
      : '';

    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.innerHTML = `
      <div class="modal-sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}" tabindex="-1">
        <div class="modal-head">
          <span class="modal-kicker">${kicker}</span>
          <h2 class="modal-title">${esc(title)}</h2>
        </div>
        ${starsHtml}
        <p class="modal-subtitle">${esc(subtitle)}</p>
        <div class="summary-tags">${badges.join('')}</div>
        <div class="modal-metrics">
          <div class="metric-cell">
            <span class="inst-label">HAMLE</span>
            <span class="metric-val">${sum.moves}</span>
          </div>
          <div class="metric-cell">
            <span class="inst-label">SKOR</span>
            <span class="metric-val">${sum.score}</span>
          </div>
        </div>
        ${undoEndBtn}
        <div class="modal-actions">
          <button type="button" class="hw-key" data-act="home">Ana Menü</button>
          ${primaryBtn}
        </div>
      </div>
    `;

    backdrop.querySelector('[data-act="home"]')?.addEventListener('click', () => this.cb.onBackToHome());
    backdrop.querySelector('[data-act="next"]')?.addEventListener('click', () => this.cb.onNextLevel());
    backdrop.querySelector('[data-act="replay"]')?.addEventListener('click', () => this.cb.onReplay());
    backdrop.querySelector('[data-act="undo-end"]')?.addEventListener('click', () => this.cb.onUndoFromEnd());

    this.root.appendChild(backdrop);
    this.modalEl = backdrop;
    backdrop.querySelector<HTMLElement>('.modal-sheet')?.focus();
  }

  private bindShellEvents(): void {
    this.contentEl.querySelector('[data-act="settings"]')?.addEventListener('click', () => this.cb.onOpenSettings());
    this.contentEl.querySelector('[data-act="help"]')?.addEventListener('click', () => this.cb.onOpenHelp());
    this.contentEl.querySelector('[data-act="reset-save"]')?.addEventListener('click', () => this.cb.onResetSave());
    this.contentEl.querySelector('[data-act="quick-play"]')?.addEventListener('click', () => this.cb.onQuickPlay());
    this.contentEl.querySelector('[data-act="daily"]')?.addEventListener('click', () => this.cb.onPlayDaily());
    this.contentEl.querySelector('[data-act="ranked"]')?.addEventListener('click', () => this.cb.onPlayRanked());
    this.contentEl.querySelector('[data-act="practice"]')?.addEventListener('click', () => this.cb.onPlayPractice());
    this.contentEl.querySelector('[data-act="auto-theme"]')?.addEventListener('click', () => this.cb.onEnableAutoTheme());

    this.contentEl.querySelectorAll<HTMLButtonElement>('[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => this.cb.onSelectTab(btn.dataset.tab as ShellTab));
    });
    this.contentEl.querySelectorAll<HTMLButtonElement>('[data-level-idx]').forEach((btn) => {
      btn.addEventListener('click', () => this.cb.onPlayLevel(Number(btn.dataset.levelIdx)));
    });
    this.contentEl.querySelectorAll<HTMLButtonElement>('[data-claim-key]').forEach((btn) => {
      btn.addEventListener('click', () => this.cb.onClaimChest(btn.dataset.claimKey!));
    });
    this.contentEl.querySelectorAll<HTMLButtonElement>('[data-equip-theme]').forEach((btn) => {
      btn.addEventListener('click', () => this.cb.onEquipTheme(btn.dataset.equipTheme as BoardThemeId));
    });
    this.contentEl.querySelectorAll<HTMLButtonElement>('[data-equip-finish]').forEach((btn) => {
      btn.addEventListener('click', () => this.cb.onEquipFinish(btn.dataset.equipFinish as TileFinishId));
    });
  }

  private makeKey(vm: HudViewModel): string {
    return JSON.stringify([
      vm.screen,
      vm.tab,
      vm.activeThemeId,
      vm.activeFinishId,
      vm.autoChapterTheme,
      vm.settingsOpen,
      vm.helpOpen,
      vm.surrenderConfirmOpen,
      vm.resetArmed,
      vm.saveIssue,
      vm.profile.readOnlyLock,
      vm.profile.trophies,
      vm.profile.completedLevels.length,
      vm.profile.unlockedCosmetics.length,
      vm.profile.claimedRewards.length,
      vm.profile.bestRankedScore,
      vm.profile.settings,
      vm.claimableChestCount,
      vm.allCampaignComplete,
      vm.dailyCompleted,
      vm.dailyStreak,
      vm.matchMode,
      vm.levelIndex,
      vm.moves,
      vm.score,
      vm.status,
      vm.canUndo,
      vm.canUndoFromEnd,
      vm.puzzleDeadEnd,
      vm.onboardingTip,
      vm.mergeCombo,
      vm.hintLoading,
      vm.hintDirection,
      vm.hintRemaining,
      vm.toastText,
      vm.matchSummary?.matchId,
      vm.matchSummary?.abandoned,
      vm.isNewBest,
    ]);
  }

  public dispose(): void {
    this.modalEl?.remove();
    this.modalEl = null;
    this.root.innerHTML = '';
    this.lastKey = '';
  }
}
