import type { CosmeticItem, MilestoneChest } from '../../contracts/index.ts';

export const COSMETIC_CATALOG = [
  { kind: 'theme', id: 'nordic_oak', name: 'Nordic Oak', unlock: 'default' },
  { kind: 'theme', id: 'kyoto_slate', name: 'Kyoto Slate', unlock: { chestKey: 'chest:kyoto_slate' } },
  { kind: 'theme', id: 'terracotta_sun', name: 'Terracotta Sun', unlock: { chestKey: 'chest:terracotta_sun' } },
  { kind: 'theme', id: 'walnut_brass', name: 'Walnut Brass', unlock: { chestKey: 'chest:walnut_brass' } },
  { kind: 'theme', id: 'aegean_marble', name: 'Aegean Marble', unlock: { chestKey: 'chest:aegean_marble' } },
  { kind: 'theme', id: 'midnight_plum', name: 'Midnight Plum', unlock: { chestKey: 'chest:midnight_plum' } },
  { kind: 'theme', id: 'amber_sand', name: 'Amber Sand', unlock: { chestKey: 'chest:amber_sand' } },
  { kind: 'theme', id: 'grand_obsidian', name: 'Grand Obsidian', unlock: { chestKey: 'chest:grand_obsidian' } },
  { kind: 'finish', id: 'matte_ceramic', name: 'Matte Ceramic', unlock: 'default' },
  { kind: 'finish', id: 'brushed_porcelain', name: 'Brushed Porcelain', unlock: { chestKey: 'chest:brushed_porcelain' } },
  { kind: 'finish', id: 'glazed_stone', name: 'Glazed Stone', unlock: { chestKey: 'chest:glazed_stone' } },
] as const satisfies readonly CosmeticItem[];

export const MILESTONE_CHESTS = [
  { claimKey: 'chest:kyoto_slate', requiredTrophies: 12, cosmeticId: 'kyoto_slate' },
  { claimKey: 'chest:brushed_porcelain', requiredTrophies: 26, cosmeticId: 'brushed_porcelain' },
  { claimKey: 'chest:terracotta_sun', requiredTrophies: 45, cosmeticId: 'terracotta_sun' },
  { claimKey: 'chest:glazed_stone', requiredTrophies: 72, cosmeticId: 'glazed_stone' },
  { claimKey: 'chest:walnut_brass', requiredTrophies: 110, cosmeticId: 'walnut_brass' },
  { claimKey: 'chest:aegean_marble', requiredTrophies: 145, cosmeticId: 'aegean_marble' },
  { claimKey: 'chest:midnight_plum', requiredTrophies: 180, cosmeticId: 'midnight_plum' },
  { claimKey: 'chest:amber_sand', requiredTrophies: 215, cosmeticId: 'amber_sand' },
  { claimKey: 'chest:grand_obsidian', requiredTrophies: 250, cosmeticId: 'grand_obsidian' },
] as const satisfies readonly MilestoneChest[];
