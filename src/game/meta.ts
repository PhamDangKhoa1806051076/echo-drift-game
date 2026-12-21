import type {
  HeroClassDefinition,
  HeroClassId,
  MetaUpgradeDefinition,
  MetaUpgradeId,
  Player,
} from './types';

export const HERO_CLASSES: HeroClassDefinition[] = [
  {
    id: 'ranger',
    name: 'Chrono Ranger',
    role: 'CÂN BẰNG',
    tagline: 'Linh hoạt giữa né tránh, bắn tầm xa và dư chấn Echo.',
    accent: '#66c4b5',
    hueFilter: 'none',
    stats: [
      { label: 'Máu', value: '100' },
      { label: 'Tốc bắn', value: '3.1/s' },
      { label: 'Echo', value: 'Chuẩn' },
    ],
    apply: () => {
      // Standard base stats
    },
  },
  {
    id: 'duelist',
    name: 'Ashen Duelist',
    role: 'TỐC ĐÁNH',
    tagline: 'Đạn xuyên sẵn, nhịp bắn nhanh và lướt Echo liên hoàn.',
    accent: '#d96f66',
    hueFilter: 'hue-rotate(155deg) saturate(1.18) brightness(1.04)',
    stats: [
      { label: 'Máu', value: '85' },
      { label: 'Tốc bắn', value: '+28%' },
      { label: 'Nội tại', value: '+1 Xuyên' },
    ],
    apply: (p: Player) => {
      p.maxHp = 85;
      p.hp = 85;
      p.fireRate *= 1.28;
      p.pierce += 1;
      p.dashMaxCooldown = Math.max(0.9, p.dashMaxCooldown * 0.82);
      p.speed *= 1.06;
    },
  },
  {
    id: 'warden',
    name: 'Gilded Warden',
    role: 'PHÒNG THỦ',
    tagline: 'Máu trâu, sóng nổ Echo rộng và cực mạnh khi gom quái.',
    accent: '#e0b35a',
    hueFilter: 'hue-rotate(-142deg) saturate(1.22) brightness(1.08)',
    stats: [
      { label: 'Máu', value: '140' },
      { label: 'Echo', value: '+25%' },
      { label: 'ST gốc', value: '+12%' },
    ],
    apply: (p: Player) => {
      p.maxHp = 140;
      p.hp = 140;
      p.damage = Math.round(p.damage * 1.12);
      p.echoDamageMultiplier += 0.25;
      p.echoRadiusMultiplier += 0.22;
      p.speed *= 0.94;
    },
  },
];

export const HERO_CLASS_MAP: Record<HeroClassId, HeroClassDefinition> =
  Object.fromEntries(HERO_CLASSES.map((c) => [c.id, c])) as Record<
    HeroClassId,
    HeroClassDefinition
  >;

export const META_UPGRADES: MetaUpgradeDefinition[] = [
  {
    id: 'might',
    title: 'Uy Lực Cổ',
    description: 'Tăng vĩnh viễn sát thương đạn và dư chấn Echo.',
    perLevelLabel: '+6% Sát thương',
    maxLevel: 5,
    baseCost: 30,
    costStep: 25,
    icon: '⚔',
    accent: '#e0b35a',
  },
  {
    id: 'vitality',
    title: 'Sinh Mệnh Bền Bỉ',
    description: 'Tăng máu tối đa khi bắt đầu mỗi ván chơi.',
    perLevelLabel: '+15 HP tối đa',
    maxLevel: 5,
    baseCost: 25,
    costStep: 25,
    icon: '✚',
    accent: '#d96f66',
  },
  {
    id: 'agility',
    title: 'Phong Bộ',
    description: 'Tăng tốc độ di chuyển để luồn lách giữa bầy quái.',
    perLevelLabel: '+4% Tốc chạy',
    maxLevel: 5,
    baseCost: 25,
    costStep: 20,
    icon: '»',
    accent: '#8fc98b',
  },
  {
    id: 'echoFlow',
    title: 'Dòng Thời Gian',
    description: 'Giảm thời gian hồi chiêu của Echo Dash.',
    perLevelLabel: '-6% Hồi Echo',
    maxLevel: 5,
    baseCost: 35,
    costStep: 30,
    icon: '⧗',
    accent: '#6cc9b9',
  },
  {
    id: 'wisdom',
    title: 'Học Giả Tàn Tích',
    description: 'Nhận thêm kinh nghiệm để lên cấp nhanh hơn.',
    perLevelLabel: '+12% XP',
    maxLevel: 5,
    baseCost: 30,
    costStep: 25,
    icon: '✦',
    accent: '#9bb5d6',
  },
  {
    id: 'greed',
    title: 'Chiêu Hồn',
    description: 'Tăng số Mảnh Linh Hồn thu được sau mỗi ván.',
    perLevelLabel: '+15% Mảnh Hồn',
    maxLevel: 5,
    baseCost: 40,
    costStep: 30,
    icon: '◈',
    accent: '#f0c97a',
  },
];

export function createInitialMetaLevels(): Record<MetaUpgradeId, number> {
  return {
    might: 0,
    vitality: 0,
    agility: 0,
    echoFlow: 0,
    wisdom: 0,
    greed: 0,
  };
}

export function getMetaUpgradeCost(
  def: MetaUpgradeDefinition,
  currentLevel: number
): number {
  return def.baseCost + currentLevel * def.costStep;
}

export function getTotalMetaSpent(
  levels: Record<MetaUpgradeId, number>
): number {
  let total = 0;
  for (const def of META_UPGRADES) {
    const lv = levels[def.id] ?? 0;
    for (let i = 0; i < lv; i++) {
      total += getMetaUpgradeCost(def, i);
    }
  }
  return total;
}

export function applyMetaUpgrades(
  player: Player,
  levels: Record<MetaUpgradeId, number>
): void {
  const might = levels.might ?? 0;
  const vitality = levels.vitality ?? 0;
  const agility = levels.agility ?? 0;
  const echoFlow = levels.echoFlow ?? 0;
  const wisdom = levels.wisdom ?? 0;

  if (might > 0) {
    const mult = 1 + might * 0.06;
    player.damage = Math.round(player.damage * mult);
    player.echoDamageMultiplier *= mult;
  }
  if (vitality > 0) {
    player.maxHp += vitality * 15;
    player.hp = player.maxHp;
  }
  if (agility > 0) {
    player.speed *= 1 + agility * 0.04;
  }
  if (echoFlow > 0) {
    player.dashMaxCooldown = Math.max(
      0.75,
      player.dashMaxCooldown * (1 - echoFlow * 0.06)
    );
  }
  if (wisdom > 0) {
    player.xpMultiplier += wisdom * 0.12;
  }
}
