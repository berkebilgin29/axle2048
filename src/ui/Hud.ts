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
  nordic_oak: 'Klasik Kutu',
  kyoto_slate: 'Yeşim Masa',
  terracotta_sun: 'Kırmızı Kutu',
  walnut_brass: 'Ceviz Atölye',
  aegean_marble: 'Kraliyet Mavisi',
  midnight_plum: 'Gece Kulübü',
  amber_sand: 'Antik Kum',
  grand_obsidian: 'Şampiyonluk Arenası',
};

const FINISH_LABELS: Record<TileFinishId, string> = {
  matte_ceramic: 'Mat Oyuncak',
  brushed_porcelain: 'Saten Emaye',
  glazed_stone: 'Parlak ABS',
};

const FINISH_DESCS: Record<TileFinishId, string> = {
  matte_ceramic: 'Klasik pürüzsüz oyuncak dokusu',
  brushed_porcelain: 'Fırçalanmış ince saten emaye',
  glazed_stone: 'Yüksek parlaklıkta kalıp plastik',
};

/* Hand-crafted multi-tone & chunky game SVG sprite — ZERO unicode stars/locks! */
const ICON_SPRITE = `
<svg class="svg-sprite" aria-hidden="true">
  <defs>
    <symbol id="i-star-on" viewBox="0 0 24 24">
      <path d="M12 2.4l2.9 5.9 6.5.95-4.7 4.58 1.1 6.47L12 17.25 6.2 20.3l1.1-6.47-4.7-4.58 6.5-.95L12 2.4z" fill="#FFD038" stroke="#995900" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M12 4.5l1.9 4.2 4.6.65-3.3 3.2.8 4.5-4-2.1" fill="#FFF2A6" opacity="0.5"/>
    </symbol>
    <symbol id="i-star-off" viewBox="0 0 24 24">
      <path d="M12 2.4l2.9 5.9 6.5.95-4.7 4.58 1.1 6.47L12 17.25 6.2 20.3l1.1-6.47-4.7-4.58 6.5-.95L12 2.4z" fill="#D8CEBC" stroke="#A69984" stroke-width="1.5" stroke-linejoin="round"/>
    </symbol>
    <symbol id="i-lock" viewBox="0 0 24 24">
      <path d="M7.5 10V7.5a4.5 4.5 0 0 1 9 0V10" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>
      <rect x="5" y="10" width="14" height="11" rx="3" fill="currentColor"/>
      <circle cx="12" cy="15.2" r="1.6" fill="#FFF9EC"/>
    </symbol>
    <symbol id="i-crown" viewBox="0 0 24 24">
      <path d="M3 18L4.8 7.5 9.5 11.5 12 5l2.5 6.5 4.7-4L21 18H3z" fill="#FFD038" stroke="#8C4E00" stroke-width="1.7" stroke-linejoin="round"/>
      <rect x="4" y="18.5" width="16" height="2.6" rx="1.2" fill="#E69A00" stroke="#8C4E00" stroke-width="1.2"/>
    </symbol>
    <symbol id="i-trophy" viewBox="0 0 24 24" fill="currentColor"><path d="M6 3h12v4a6 6 0 0 1-5 5.91V17h3a2 2 0 0 1 2 2v2H6v-2a2 2 0 0 1 2-2h3v-4.09A6 6 0 0 1 6 7V3zm-4 2h3v3.5A3.5 3.5 0 0 1 2 5zm17 0h3a3.5 3.5 0 0 1-3 3.5V5z"/></symbol>
    <symbol id="i-flame" viewBox="0 0 24 24" fill="currentColor"><path d="M12.5 2C14.8 5.5 18 7.8 18 12.2a6 6 0 1 1-12 0c0-2.3 1.1-4.3 2.5-5.7 0 1.6.9 2.6 2 2.6.8 0 1.4-2.2 2-7.1z"/></symbol>
    <symbol id="i-help" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M9.4 9.3a2.6 2.6 0 0 1 5 .8c0 1.6-2.4 2.1-2.4 3.4"/><circle cx="12" cy="17.2" r="1" fill="currentColor" stroke="none"/></symbol>
    <symbol id="i-gear" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.66.22 1.15.8 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></symbol>
    <symbol id="i-play" viewBox="0 0 24 24" fill="currentColor"><path d="M6.5 4.8c0-1.1 1.2-1.8 2.2-1.2l11.2 6.7c.9.5.9 1.9 0 2.4L8.7 19.4c-1 .6-2.2-.1-2.2-1.2V4.8z"/></symbol>
    <symbol id="i-grid" viewBox="0 0 24 24" fill="currentColor"><rect x="3" y="3" width="8" height="8" rx="2.2"/><rect x="13" y="3" width="8" height="8" rx="2.2"/><rect x="3" y="13" width="8" height="8" rx="2.2"/><rect x="13" y="13" width="8" height="8" rx="2.2"/></symbol>
    <symbol id="i-gift" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="8" width="18" height="4.5" rx="1.5"/><path d="M12 8v13"/><path d="M5 12.5v7a1.5 1.5 0 0 0 1.5 1.5h11a1.5 1.5 0 0 0 1.5-1.5v-7"/><path d="M12 8H7.5a2.5 2.5 0 1 1 2.4-3.2L12 8zm0 0h4.5a2.5 2.5 0 1 0-2.4-3.2L12 8z"/></symbol>
    <symbol id="i-palette" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.5a9.5 9.5 0 0 0 0 19h1.6a2.2 2.2 0 0 0 0-4.4H12a1.8 1.8 0 0 1 0-3.6h4.2a5.3 5.3 0 0 0 5.3-5.3c0-3.1-4.3-5.7-9.5-5.7zm-4.5 9a1.4 1.4 0 1 1 0-2.8 1.4 1.4 0 0 1 0 2.8zm2.4-4a1.4 1.4 0 1 1 0-2.8 1.4 1.4 0 0 1 0 2.8zm4.8 0a1.4 1.4 0 1 1 0-2.8 1.4 1.4 0 0 1 0 2.8z"/></symbol>
    <symbol id="i-back" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></symbol>
    <symbol id="i-undo" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14L4 9l5-5"/><path d="M20 20v-7a4 4 0 0 0-4-4H4"/></symbol>
    <symbol id="i-hint" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6"/><path d="M10 21.5h4"/><path d="M12 2.5a6.8 6.8 0 0 0-3.8 12.4c.6.5 1 1.2 1 2v.6h5.6v-.6c0-.8.4-1.5 1-2A6.8 6.8 0 0 0 12 2.5z"/></symbol>
    <symbol id="i-reset" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></symbol>
    <symbol id="i-flag" viewBox="0 0 24 24" fill="currentColor"><path d="M4 3a1.5 1.5 0 0 1 1.5 1.5V5h12.8c.9 0 1.4 1 .9 1.7L17.2 9.5l2 2.8c.5.7 0 1.7-.9 1.7H5.5v6.5a1.5 1.5 0 0 1-3 0v-16A1.5 1.5 0 0 1 4 3z"/></symbol>
    <symbol id="i-sound-on" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5L6 9H2v6h4l5 4V5z" fill="currentColor"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5.5a9.5 9.5 0 0 1 0 13"/></symbol>
    <symbol id="i-sound-off" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5L6 9H2v6h4l5 4V5z" fill="currentColor"/><line x1="22" y1="9" x2="16" y2="15"/><line x1="16" y1="9" x2="22" y2="15"/></symbol>
    <symbol id="i-compass" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><circle cx="12" cy="12" r="9"/><polygon points="15.8 8.2 13.7 13.7 8.2 15.8 10.3 10.3" fill="currentColor"/></symbol>
    <symbol id="i-cross" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M4 12h16M12 4v16"/><circle cx="12" cy="12" r="3" fill="currentColor"/></symbol>
    <symbol id="i-gate" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M4 20V7a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v13"/><path d="M12 16V9m-3 3l3-3 3 3"/></symbol>
    <symbol id="i-chain" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><rect x="3" y="8" width="9" height="8" rx="4"/><rect x="12" y="8" width="9" height="8" rx="4"/></symbol>
    <symbol id="i-knot" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="9" cy="12" r="5"/><circle cx="15" cy="12" r="5"/></symbol>
    <symbol id="i-twin" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M7 5v14M17 5v14M4 9l3-4 3 4M14 15l3 4 3-4"/></symbol>
    <symbol id="i-maze" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M3 10h11v4H8v7M14 3v4h4v10"/></symbol>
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

  /** Spawns a GPU-accelerated floating score/combo callout at the projected 3D merge position. */
  public spawnCallout(xPx: number, yPx: number, text: string, accent: string, big: boolean): void {
    while (this.calloutLayer.childElementCount >= 6) {
      this.calloutLayer.firstElementChild?.remove();
    }
    const el = document.createElement('div');
    el.className = `float-callout ${big ? 'is-big' : ''}`;
    el.textContent = text;
    el.style.setProperty('--cx', `${Math.round(xPx)}px`);
    el.style.setProperty('--cy', `${Math.round(yPx)}px`);
    if (!big) el.style.color = accent === '#FFF8E8' ? '#FFFFFF' : '#FFFDF8';
    this.calloutLayer.appendChild(el);
    window.setTimeout(() => el.remove(), 700);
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
    const margin = 10;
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
    const bottom = bottomTop < vh ? Math.ceil(vh - bottomTop + margin) : 104;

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
            ? '<button type="button" class="toy-btn toy-blue lock-reset-btn" data-act="reset-save">Yeni Kayıt Başlat</button>'
            : ''}
        </div>`
      : '';

    let bodyHtml = '';
    if (vm.tab === 'home') {
      const ctaTitle = vm.allCampaignComplete ? 'SONSUZ' : 'OYNA';
      const ctaSub = vm.allCampaignComplete
        ? `Tüm ${vm.levels.length} Bölüm Bitti`
        : `Bölüm ${vm.nextCampaignIndex + 1} · ${nextLevel.title}`;
      const ctaAct = vm.allCampaignComplete ? 'ranked' : 'quick-play';

      // ZERO dark wrapper box — physical tabletop tokens sit directly on the woven felt!
      bodyHtml = `
        <div class="home-bottom-wrap">
          ${lockHtml}
          <button type="button" class="toy-btn toy-green hero-play-btn" data-act="${ctaAct}">
            <span class="hero-play-left">${icon('play')}<span>${esc(ctaTitle)}</span></span>
            <span class="hero-play-ribbon">${esc(ctaSub)}</span>
          </button>
          <div class="table-tokens-row">
            <button type="button" class="token-calendar" data-act="daily" aria-label="Günlük Bulmaca">
              <span class="cal-header"><span class="cal-hole"></span><span>GÜNLÜK</span><span class="cal-hole"></span></span>
              <span class="cal-body">
                <span class="cal-value ${vm.dailyCompleted ? 'is-done' : ''}">${vm.dailyCompleted ? 'TAMAM' : `${vm.dailyMinMoves}h`}</span>
                <span class="cal-sub">${vm.dailyCompleted ? 'Çözüldü' : 'Bugün'}</span>
              </span>
            </button>
            <button type="button" class="token-shield" data-act="ranked" aria-label="Sonsuz Mod">
              <span class="token-shield-title">${icon('trophy')}<span>SONSUZ</span></span>
              <span class="token-shield-meta">Rekor ${vm.profile.bestRankedScore}</span>
            </button>
            <button type="button" class="token-domino" data-act="practice" aria-label="Alıştırma Modu">
              <span class="token-domino-title">ALIŞTIRMA</span>
              <span class="token-domino-meta">Serbest</span>
            </button>
          </div>
        </div>
      `;
    } else if (vm.tab === 'levels') {
      const chapters = [1, 2, 3, 4, 5, 6, 7, 8] as const;
      const completedSet = new Set(vm.profile.completedLevels);
      const sections = chapters.map((ch) => {
        const world = CHAPTER_WORLDS[ch];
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
          const colorClass = !unlocked
            ? 'is-locked'
            : stars > 0
              ? 'toy-btn toy-green'
              : isCurrent
                ? 'toy-btn toy-gold'
                : 'toy-btn toy-blue';

          const crownHtml = isCurrent
            ? `<svg class="node-crown-pin" aria-hidden="true"><use href="#i-crown"></use></svg>`
            : '';

          const inner = unlocked
            ? `<span class="level-stone-num">${idx + 1}</span>`
            : `<span class="level-stone-lock"><svg aria-hidden="true"><use href="#i-lock"></use></svg></span>`;

          const starsRow = unlocked
            ? `<div class="node-stars-row" aria-hidden="true">${renderStarsSvg(stars, 3)}</div>`
            : `<div class="node-stars-row" aria-hidden="true" style="opacity:0.35">${renderStarsSvg(0, 3)}</div>`;

          return `
            <div class="journey-slot">
              ${crownHtml}
              <button
                type="button"
                class="level-stone ${colorClass}"
                data-level-idx="${idx}"
                ${unlocked ? '' : 'disabled'}
                aria-label="Bölüm ${idx + 1}, ${esc(lvl.title)}, ${stars} yıldız, hedef ${lvl.minMoves} hamle${unlocked ? '' : ', kilitli'}"
              >${inner}</button>
              ${starsRow}
            </div>
          `;
        }).join('');

        return `
          <section class="chapter-board" aria-label="Bölüm ${world.roman} ${esc(world.chapterTitle)}">
            <div class="chapter-banner" style="background:${world.ribbon}">
              <div class="chapter-banner-left">
                <div class="chapter-seal" aria-hidden="true">${icon(world.seal)}</div>
                <div class="chapter-banner-text">
                  <span class="chapter-banner-title">BÖLÜM ${world.roman} · ${esc(world.chapterTitle.toUpperCase())}</span>
                  <span class="chapter-banner-world">${esc(world.worldName)}</span>
                </div>
              </div>
              <div class="chapter-banner-stat">
                <span>${chDone}/${items.length}</span>
                <svg aria-hidden="true"><use href="#i-star-on"></use></svg>
                <span>${chStars}</span>
              </div>
            </div>
            <div class="journey-stage">
              <svg class="journey-path-svg" viewBox="0 0 500 120" preserveAspectRatio="none" aria-hidden="true">
                <path d="M 50 48 C 100 48, 100 76, 150 76 C 200 76, 200 46, 250 46 C 300 46, 300 76, 350 76 C 400 76, 400 48, 450 48"
                  fill="none" stroke="rgba(42, 30, 18, 0.22)" stroke-width="10" stroke-linecap="round"/>
                <path d="M 50 48 C 100 48, 100 76, 150 76 C 200 76, 200 46, 250 46 C 300 46, 300 76, 350 76 C 400 76, 400 48, 450 48"
                  fill="none" stroke="#FFFDF7" stroke-width="3.5" stroke-dasharray="7 8" stroke-linecap="round"/>
              </svg>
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
              <h1 class="section-title">Yolculuk Haritası</h1>
              <span class="section-meta">${vm.profile.completedLevels.length}/${vm.levels.length} · ${totalStars}/${maxStars} <svg width="14" height="14" aria-hidden="true"><use href="#i-star-on"></use></svg></span>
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
        let rightHtml = `<span class="chest-status-pill">${vm.profile.trophies}/${chest.requiredTrophies}</span>`;
        if (claimed) {
          rightHtml = `<span class="chest-status-pill is-done">Açıldı</span>`;
        } else if (ready) {
          rightHtml = `<button type="button" class="toy-btn toy-green chest-action" data-claim-key="${esc(chest.claimKey)}">Sandık Aç</button>`;
        }
        return `
          <div class="chest-card ${ready ? 'is-ready' : ''}">
            <div class="chest-icon-box" aria-hidden="true">${icon('gift')}</div>
            <div class="chest-info">
              <div class="chest-name">${esc(cosmeticLabel)}</div>
              <div class="chest-req">${chest.requiredTrophies} Kupa Kilidi · Ücretsiz</div>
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
              <span class="section-meta">${vm.profile.trophies} Kupa</span>
            </div>
            <section class="trophy-progress-card" aria-label="Kupa İlerlemesi">
              <div class="section-head">
                <strong>Kupa Yolu</strong>
                <span class="chapter-stat">${vm.profile.trophies} / ${maxReq}</span>
              </div>
              <div class="progress-track">
                <div class="progress-fill" style="width:${pct}%"></div>
              </div>
            </section>
            <div class="chest-list">${chestsHtml}</div>
          </div>
        </main>
      `;
    } else {
      const unlocked = new Set(vm.profile.unlockedCosmetics);
      const themes = COSMETIC_CATALOG.filter((c) => c.kind === 'theme');
      const finishes = COSMETIC_CATALOG.filter((c) => c.kind === 'finish');

      const autoCard = `
        <div class="cosmetic-card ${vm.autoChapterTheme ? 'is-equipped' : ''}">
          <div class="auto-swatch" aria-hidden="true"></div>
          <div class="cosmetic-meta">
            <div class="cosmetic-name">Otomatik · Bölüme Göre</div>
            <div class="cosmetic-sub">Her bölüm kendi 3D masa dünyasında açılır</div>
          </div>
          ${vm.autoChapterTheme
            ? '<button type="button" class="toy-btn toy-gold cosmetic-btn" disabled>Aktif</button>'
            : '<button type="button" class="toy-btn toy-green cosmetic-btn" data-act="auto-theme">Aç</button>'}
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
          ? `<button type="button" class="toy-btn toy-gold cosmetic-btn" disabled>Sabitli</button>`
          : isUnlocked
            ? `<button type="button" class="toy-btn toy-blue cosmetic-btn" data-equip-theme="${item.id}">Sabitle</button>`
            : `<button type="button" class="toy-btn toy-ivory cosmetic-btn" disabled>Kilitli</button>`;
        return `
          <div class="cosmetic-card ${isEquipped ? 'is-equipped' : ''}">
            <div class="swatch-group" aria-hidden="true">
              <span style="background:${pal.bg}"></span>
              <span style="background:${pal.frame}"></span>
            </div>
            <div class="cosmetic-meta">
              <div class="cosmetic-name">${esc(THEME_LABELS[item.id])}</div>
              <div class="cosmetic-sub">${isUnlocked ? 'Açık · Masa Sürümü' : chestReq}</div>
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
          ? `<button type="button" class="toy-btn toy-gold cosmetic-btn" disabled>Seçili</button>`
          : isUnlocked
            ? `<button type="button" class="toy-btn toy-blue cosmetic-btn" data-equip-finish="${item.id}">Kullan</button>`
            : `<button type="button" class="toy-btn toy-ivory cosmetic-btn" disabled>Kilitli</button>`;
        return `
          <div class="cosmetic-card ${isEquipped ? 'is-equipped' : ''}">
            <div class="finish-preview ${item.id}" aria-hidden="true"></div>
            <div class="cosmetic-meta">
              <div class="cosmetic-name">${esc(FINISH_LABELS[item.id])}</div>
              <div class="cosmetic-sub">${isUnlocked ? esc(FINISH_DESCS[item.id]) : chestReq}</div>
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
              <span class="section-meta">8 Masa Dünyası</span>
            </div>
            <div class="chapter-label on-table">Masa &amp; Bölüm Temaları</div>
            <div class="cosmetic-grid">${autoCard}${themeCards}</div>
            <div class="chapter-label on-table">Taş Kaplamaları</div>
            <div class="cosmetic-grid">${finishCards}</div>
            <div class="zero-p2w-note">Tüm sürümler ve kaplamalar yalnızca görünümü değiştirir; oyun kuralları herkes için eşittir.</div>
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
              <span class="brand-sub">2048</span>
            </div>
            <div class="header-badges">
              <div class="stat-readout" aria-label="${vm.profile.trophies} Kupa">${icon('trophy')}<span>${vm.profile.trophies}</span></div>
              <div class="stat-readout" aria-label="${vm.dailyStreak} günlük seri">${icon('flame')}<span>${vm.dailyStreak}</span></div>
              <button type="button" class="toy-btn toy-ivory icon-btn" data-act="help" aria-label="Nasıl Oynanır">${icon('help')}</button>
              <button type="button" class="toy-btn toy-ivory icon-btn" data-act="settings" aria-label="Ayarlar">${icon('gear')}</button>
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
        ? `Bölüm ${vm.levelIndex + 1}/${vm.levels.length}`
        : vm.matchMode === 'daily'
          ? `Günlük · ${vm.dailyDateKey.slice(5)}`
          : MODE_LABELS[vm.matchMode];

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
      feedbackHtml = `<div class="toast-banner" role="status">${esc(vm.toastText)}</div>`;
    } else if (vm.puzzleDeadEnd) {
      feedbackHtml = `<div class="deadend-banner" role="alert">Çıkmaz! Geri Al veya Sıfırla</div>`;
    } else if (vm.onboardingTip) {
      feedbackHtml = `<div class="coach-pill" role="status">${esc(vm.onboardingTip)}</div>`;
    } else if (vm.hintLoading) {
      feedbackHtml = `<div class="hint-banner" role="status">İpucu hesaplanıyor…</div>`;
    } else if (vm.hintDirection) {
      const rem = vm.hintRemaining !== null ? ` · ${vm.hintRemaining} hamle` : '';
      feedbackHtml = `<div class="hint-banner" role="status">İpucu: ${DIR_LABELS[vm.hintDirection]}${rem}</div>`;
    } else if (vm.mergeCombo >= 2) {
      feedbackHtml = `<div class="combo-banner" role="status">Zincir ×${vm.mergeCombo}!</div>`;
    }

    const canHint = isPuzzleLike && vm.status === 'playing' && !vm.hintLoading;
    const suggestClass = vm.puzzleDeadEnd ? 'is-suggested' : '';
    const resetLabel = vm.resetArmed ? 'Emin misin?' : 'Sıfırla';

    this.contentEl.innerHTML = `
      <div class="play-root">
        <header class="hud-top">
          <div class="hud-row-primary">
            <button type="button" class="toy-btn toy-ivory icon-btn" data-act="back" aria-label="Menüye dön">${icon('back')}</button>
            <div class="mode-strip">
              <div class="mode-title-wrap">
                <span class="mode-pill-badge">${esc(badge)}</span>
                <span class="mode-pill-name">${esc(subName)}</span>
              </div>
              <div class="inline-stats">
                <div class="inline-stat">
                  <span class="stat-label">Hamle</span>
                  <span class="stat-value">${movesVal}</span>
                </div>
                <div class="inline-stat">
                  <span class="stat-label">Skor</span>
                  <span class="stat-value">${vm.score}</span>
                </div>
              </div>
            </div>
            <div class="hud-actions-top">
              <button type="button" class="toy-btn toy-ivory icon-btn" data-act="settings" aria-label="Ayarlar">${icon('gear')}</button>
              <button type="button" class="toy-btn toy-ivory icon-btn" data-act="mute" aria-label="${vm.profile.settings.muted ? 'Sesi aç' : 'Sesi kapat'}">
                ${vm.profile.settings.muted ? icon('sound-off') : icon('sound-on')}
              </button>
            </div>
          </div>
        </header>

        <footer class="hud-bottom">
          <div class="feedback-strip">${feedbackHtml}</div>
          <nav class="dock" aria-label="Oyun Kontrolleri">
            <button type="button" class="toy-btn toy-blue dock-btn ${vm.canUndo ? suggestClass : ''}" data-act="undo" ${vm.canUndo ? '' : 'disabled'} aria-label="Geri Al (Z)">
              ${icon('undo')}<span class="dock-label">Geri Al</span>
            </button>
            <button type="button" class="toy-btn toy-gold dock-btn" data-act="hint" ${canHint ? '' : 'disabled'} aria-label="İpucu (H)">
              ${icon('hint')}<span class="dock-label">İpucu</span>
            </button>
            <button type="button" class="toy-btn ${vm.resetArmed ? 'toy-red' : 'toy-orange'} dock-btn ${suggestClass}" data-act="reset" aria-label="Sıfırla (R)">
              ${icon('reset')}<span class="dock-label">${resetLabel}</span>
            </button>
            <button type="button" class="toy-btn toy-red dock-btn" data-act="surrender" aria-label="Bitir">
              ${icon('flag')}<span class="dock-label">Bitir</span>
            </button>
          </nav>
          <div class="kbd-hint" aria-hidden="true">← ↑ ↓ → veya WASD · Z Geri Al · H İpucu · R Sıfırla</div>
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

  private rivetsHtml(): string {
    return '<div class="modal-rivets" aria-hidden="true"><span></span><span></span><span></span><span></span></div>';
  }

  private renderHelpModal(): void {
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.innerHTML = `
      <div class="modal-card" role="dialog" aria-modal="true" aria-label="Nasıl Oynanır" tabindex="-1">
        ${this.rivetsHtml()}
        <div class="modal-ribbon is-blue"><h2 class="modal-title">NASIL OYNANIR?</h2></div>
        <div class="modal-content">
          <div class="help-steps">
            <div class="help-step">
              <span class="help-step-badge">1</span>
              <span class="help-step-text"><strong>Eksen Kilidi:</strong> Sağa/sola kaydırmak yalnızca yatay, yukarı/aşağı kaydırmak yalnızca dikey taşları oynatır.</span>
            </div>
            <div class="help-step">
              <span class="help-step-badge">2</span>
              <span class="help-step-text"><strong>Trafiği Erit:</strong> Aynı şeritteki eşit iki taş çarpışınca birleşerek 2× değere çıkar ve 2 hücrelik boşluk açar.</span>
            </div>
            <div class="help-step">
              <span class="help-step-badge">3</span>
              <span class="help-step-text"><strong>Altın Çıkış:</strong> Taçlı altın bloğun önünü aç ve damalı bitiş kapısından çıkar! Her bölüm yeni bir masa dünyası açar.</span>
            </div>
          </div>
          <div class="modal-actions">
            <button type="button" class="toy-btn toy-green" data-act="close-help">Anladım!</button>
          </div>
        </div>
      </div>
    `;

    backdrop.querySelector('[data-act="close-help"]')?.addEventListener('click', () => this.cb.onCloseHelp());
    backdrop.addEventListener('click', (ev) => {
      if (ev.target === backdrop) this.cb.onCloseHelp();
    });
    this.root.appendChild(backdrop);
    this.modalEl = backdrop;
    backdrop.querySelector<HTMLElement>('.modal-card')?.focus();
  }

  private renderSettingsModal(vm: HudViewModel): void {
    const s = vm.profile.settings;
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    const assistBtns = ASSIST_LABELS.map(
      (a) =>
        `<button type="button" class="toy-btn ${s.assistProfile === a.id ? 'toy-blue' : 'toy-ivory'} assist-btn" data-assist="${a.id}">${a.label}</button>`,
    ).join('');

    const lockNotice = vm.profile.readOnlyLock
      ? `<div class="lock-banner" role="alert">Salt Okunur Kilit aktif (${esc(vm.saveIssue ?? 'read-only')}).</div>`
      : '';

    backdrop.innerHTML = `
      <div class="modal-card" role="dialog" aria-modal="true" aria-label="Ayarlar" tabindex="-1">
        ${this.rivetsHtml()}
        <div class="modal-ribbon is-blue"><h2 class="modal-title">AYARLAR</h2></div>
        <div class="modal-content">
          ${lockNotice}
          <div class="settings-body">
            <div class="settings-list">
              <div class="setting-row">
                <span class="setting-label">Ses Efektleri</span>
                <button type="button" class="toy-btn ${s.muted ? 'toy-ivory' : 'toy-green'} toggle-btn" data-act="toggle-muted">${s.muted ? 'Kapalı' : 'Açık'}</button>
              </div>
              <div class="setting-row">
                <span class="setting-label">Titreşim</span>
                <button type="button" class="toy-btn ${s.hapticsEnabled ? 'toy-green' : 'toy-ivory'} toggle-btn" data-act="toggle-haptics">${s.hapticsEnabled ? 'Açık' : 'Kapalı'}</button>
              </div>
              <div class="setting-row">
                <span class="setting-label">Azaltılmış Hareket</span>
                <button type="button" class="toy-btn ${s.reducedMotion ? 'toy-green' : 'toy-ivory'} toggle-btn" data-act="toggle-motion">${s.reducedMotion ? 'Açık' : 'Kapalı'}</button>
              </div>
            </div>
            <div class="assist-section">
              <div class="chapter-label">İpucu Yardım Profili</div>
              <div class="assist-grid">${assistBtns}</div>
            </div>
          </div>
          <div class="modal-actions">
            <button type="button" class="toy-btn toy-gold" data-act="open-help-from-settings">Nasıl Oynanır?</button>
            <button type="button" class="toy-btn toy-green" data-act="close-settings">Tamam</button>
          </div>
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
    backdrop.querySelector<HTMLElement>('.modal-card')?.focus();
  }

  private renderSurrenderModal(vm: HudViewModel): void {
    const isRanked = vm.matchMode === 'ranked';
    const note = isRanked
      ? 'Sonsuz maçta erken bitirirsen bu koşu ödül ve rekor kazandırmaz.'
      : 'Bu koşuyu sonlandırıp özete geçmek istiyor musun?';

    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.innerHTML = `
      <div class="modal-card" role="dialog" aria-modal="true" aria-label="Koşuyu Bitir" tabindex="-1">
        ${this.rivetsHtml()}
        <div class="modal-ribbon is-red"><h2 class="modal-title">KOŞUYU BİTİR?</h2></div>
        <div class="modal-content">
          <p class="modal-subtitle">${note}</p>
          <div class="modal-actions">
            <button type="button" class="toy-btn toy-ivory" data-act="cancel-surrender">Devam Et</button>
            <button type="button" class="toy-btn toy-red" data-act="confirm-surrender">Bitir</button>
          </div>
        </div>
      </div>
    `;

    backdrop.querySelector('[data-act="cancel-surrender"]')?.addEventListener('click', () => this.cb.onCancelSurrender());
    backdrop.querySelector('[data-act="confirm-surrender"]')?.addEventListener('click', () => this.cb.onConfirmSurrender());

    this.root.appendChild(backdrop);
    this.modalEl = backdrop;
    backdrop.querySelector<HTMLElement>('.modal-card')?.focus();
  }

  private renderMatchEndModal(vm: HudViewModel): void {
    const sum = vm.matchSummary!;
    const isWin = vm.status === 'won' && !sum.abandoned;
    const title = isWin
      ? (sum.mode === 'daily' ? 'GÜNLÜK TAMAMLANDI!' : 'KAPIDAN ÇIKTIN!')
      : sum.abandoned
        ? 'KOŞU SONLANDIRILDI'
        : 'HAMLE KALMADI';
    const ribbonClass = isWin ? 'is-win' : sum.abandoned ? 'is-red' : 'is-gold';

    const starsEarned = sum.starsEarned;
    const levelStars = vm.profile.starsByLevel[vm.levels[vm.levelIndex]?.id ?? -1] ?? starsEarned;
    const starsHtml =
      sum.mode === 'puzzle' && isWin
        ? `<div class="modal-stars" aria-label="${levelStars} yıldız">${renderStarsSvg(levelStars, 3)}</div>`
        : '';

    const badges: string[] = [];
    if (sum.trophiesDelta > 0) badges.push(`<span class="summary-badge is-gold">+${sum.trophiesDelta} Kupa</span>`);
    if (vm.isNewBest) badges.push(`<span class="summary-badge is-gold">Yeni Rekor!</span>`);
    if (sum.antiFarmEligible) {
      badges.push(`<span class="summary-badge is-ok">Ödül Onaylı</span>`);
    } else if (sum.abandoned) {
      badges.push(`<span class="summary-badge is-warn">Erken Çıkış · Ödülsüz</span>`);
    } else if (sum.mode === 'practice') {
      badges.push(`<span class="summary-badge">Alıştırma · Ödülsüz</span>`);
    } else {
      badges.push(`<span class="summary-badge">Tekrar · +0 Kupa</span>`);
    }

    const subtitle =
      isWin && vm.parMoves !== null
        ? sum.moves <= vm.parMoves
          ? `Kusursuz hedef! ${sum.moves} hamlede çözüldü.`
          : `${sum.moves} hamlede çözüldü (en iyi ${vm.parMoves}).`
        : sum.mode === 'ranked'
          ? `En yüksek taş: ${vm.highestTile}`
          : 'Yeni bir denemeyle tekrar başlayabilirsin.';

    const primaryBtn =
      sum.mode === 'puzzle' && isWin && vm.hasNextLevel
        ? `<button type="button" class="toy-btn toy-green" data-act="next">Sonraki Bölüm</button>`
        : `<button type="button" class="toy-btn toy-green" data-act="replay">Tekrar Oyna</button>`;

    const undoEndBtn = vm.canUndoFromEnd
      ? `<button type="button" class="toy-btn toy-blue" data-act="undo-end">Son Hamleyi Geri Al</button>`
      : '';

    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.innerHTML = `
      <div class="modal-card" role="dialog" aria-modal="true" aria-label="${esc(title)}" tabindex="-1">
        ${this.rivetsHtml()}
        <div class="modal-ribbon ${ribbonClass}"><h2 class="modal-title">${esc(title)}</h2></div>
        <div class="modal-content">
          ${starsHtml}
          <p class="modal-subtitle">${esc(subtitle)}</p>
          <div class="summary-badges">${badges.join('')}</div>
          <div class="modal-metrics">
            <div class="metric-box">
              <div class="stat-label">Hamle</div>
              <div class="stat-value">${sum.moves}</div>
            </div>
            <div class="metric-box">
              <div class="stat-label">Skor</div>
              <div class="stat-value">${sum.score}</div>
            </div>
          </div>
          ${undoEndBtn}
          <div class="modal-actions">
            <button type="button" class="toy-btn toy-ivory" data-act="home">Ana Menü</button>
            ${primaryBtn}
          </div>
        </div>
      </div>
    `;

    backdrop.querySelector('[data-act="home"]')?.addEventListener('click', () => this.cb.onBackToHome());
    backdrop.querySelector('[data-act="next"]')?.addEventListener('click', () => this.cb.onNextLevel());
    backdrop.querySelector('[data-act="replay"]')?.addEventListener('click', () => this.cb.onReplay());
    backdrop.querySelector('[data-act="undo-end"]')?.addEventListener('click', () => this.cb.onUndoFromEnd());

    this.root.appendChild(backdrop);
    this.modalEl = backdrop;
    backdrop.querySelector<HTMLElement>('.modal-card')?.focus();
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
