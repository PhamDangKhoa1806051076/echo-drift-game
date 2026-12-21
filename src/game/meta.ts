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
    title: 'Kẻ Canh Thời Gian',
    role: 'CÂN BẰNG',
    tagline: 'Linh hoạt giữa né tránh, bắn tầm xa và dư chấn Echo.',
    lore: 'Người cuối cùng mang đèn đồng hồ cát cổ bước xuống sân đá Ashen Ruins.',
    accent: '#66c4b5',
    hueFilter: 'none',
    unlockCost: 0,
    skill: {
      name: 'Mưa Tên Echo',
      icon: '✦',
      cooldown: 7,
      description: 'Bắn tung 8 tia năng lượng xung quanh, đẩy lùi vòng vây.',
    },
    stats: [
      { label: 'Máu', value: '100', pct: 68 },
      { label: 'Tốc bắn', value: '3.1/s', pct: 64 },
      { label: 'Sát thương', value: '20', pct: 60 },
      { label: 'Tốc chạy', value: '285', pct: 68 },
    ],
    apply: () => {},
  },
  {
    id: 'duelist',
    name: 'Ashen Duelist',
    title: 'Kiếm Khách Tro Tàn',
    role: 'TỐC ĐÁNH',
    tagline: 'Đạn xuyên sẵn, nhịp bắn nhanh và lướt Echo liên hoàn.',
    lore: 'Chém xuyên màn tro bụi bằng song đao linh hồn và bước lướt không ngừng nghỉ.',
    accent: '#d96f66',
    hueFilter: 'hue-rotate(155deg) saturate(1.18) brightness(1.04)',
    unlockCost: 0,
    skill: {
      name: 'Bán Nguyệt Trảm',
      icon: '⚔',
      cooldown: 6,
      description: 'Chém vòng rộng trước mặt gây sát thương lớn và phá đạn địch.',
    },
    stats: [
      { label: 'Máu', value: '85', pct: 55 },
      { label: 'Tốc bắn', value: '4.0/s', pct: 88 },
      { label: 'Sát thương', value: '20', pct: 62 },
      { label: 'Tốc chạy', value: '302', pct: 80 },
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
    title: 'Hộ Vệ Hoàng Kim',
    role: 'PHÒNG THỦ',
    tagline: 'Máu trâu, sóng nổ Echo rộng và cực mạnh khi gom quái.',
    lore: 'Đứng vững giữa cơn sóng quái bằng khiên ánh kim và dư chấn sấm rền.',
    accent: '#e0b35a',
    hueFilter: 'hue-rotate(-142deg) saturate(1.22) brightness(1.08)',
    unlockCost: 0,
    skill: {
      name: 'Khiên Thần Vệ',
      icon: '🛡',
      cooldown: 9,
      description: 'Bất tử 1.8s và phát sóng đẩy lùi toàn bộ quái + xóa sạch đạn.',
    },
    stats: [
      { label: 'Máu', value: '145', pct: 96 },
      { label: 'Tốc bắn', value: '2.9/s', pct: 56 },
      { label: 'Sát thương', value: '23', pct: 72 },
      { label: 'Tốc chạy', value: '268', pct: 54 },
    ],
    apply: (p: Player) => {
      p.maxHp = 145;
      p.hp = 145;
      p.damage = Math.round(p.damage * 1.15);
      p.echoDamageMultiplier += 0.28;
      p.echoRadiusMultiplier += 0.22;
      p.speed *= 0.94;
    },
  },
  {
    id: 'pyro',
    name: 'Ember Pyromancer',
    title: 'Pháp Sư Tro Lửa',
    role: 'DIỆN RỘNG',
    tagline: 'Đạn lửa nổ lan sát thương và thiêu đốt kẻ địch liên tục.',
    lore: 'Triệu hồi ngọn lửa từ đáy Lò Rèn Cổ Đại, biến bầy quái thành tro tàn.',
    accent: '#e07a38',
    hueFilter: 'hue-rotate(192deg) saturate(1.45) brightness(1.08)',
    unlockCost: 0,
    skill: {
      name: 'Vòng Thiên Thạch',
      icon: '🔥',
      cooldown: 8,
      description: 'Phóng nổ vòng lửa xung quanh và thiêu đốt mọi quái trong tầm.',
    },
    stats: [
      { label: 'Máu', value: '92', pct: 60 },
      { label: 'Tốc bắn', value: '2.8/s', pct: 54 },
      { label: 'Sát thương', value: '24', pct: 78 },
      { label: 'Tốc chạy', value: '280', pct: 64 },
    ],
    apply: (p: Player) => {
      p.maxHp = 92;
      p.hp = 92;
      p.damage = Math.round(p.damage * 1.2);
      p.fireRate *= 0.92;
      p.splashRadius = 56;
      p.burnOnHit = 2.4;
    },
  },
  {
    id: 'frost',
    name: 'Frost Alchemist',
    title: 'Giả Kim Băng Giá',
    role: 'KHỐNG CHẾ',
    tagline: 'Mỗi phát bắn làm chậm quái; chiêu cuối đóng băng cả sân đấu.',
    lore: 'Chiết xuất sương giá vĩnh cửu từ Hầm Mộ Băng để giam cầm mọi sinh vật.',
    accent: '#7cc4e8',
    hueFilter: 'hue-rotate(30deg) saturate(1.32) brightness(1.12)',
    unlockCost: 160,
    skill: {
      name: 'Độ Không Tuyệt Đối',
      icon: '❄',
      cooldown: 9.5,
      description: 'Đóng băng làm chậm mạnh mọi quái xung quanh trong 3.2s.',
    },
    stats: [
      { label: 'Máu', value: '105', pct: 72 },
      { label: 'Tốc bắn', value: '3.2/s', pct: 68 },
      { label: 'Sát thương', value: '21', pct: 65 },
      { label: 'Tốc chạy', value: '290', pct: 72 },
    ],
    apply: (p: Player) => {
      p.maxHp = 105;
      p.hp = 105;
      p.damage = Math.round(p.damage * 1.05);
      p.fireRate *= 1.04;
      p.slowOnHit = 1.9;
      p.speed *= 1.02;
    },
  },
  {
    id: 'void',
    name: 'Void Stalker',
    title: 'Sát Thủ Hư Không',
    role: 'BẠO KÍCH',
    tagline: 'Tỉ lệ chí mạng cực cao, di chuyển nhanh và kéo quái vào tâm nổ.',
    lore: 'Ẩn mình giữa khe nứt thời gian, chỉ xuất hiện để tung đòn kết liễu.',
    accent: '#b494e8',
    hueFilter: 'hue-rotate(92deg) saturate(1.25) brightness(1.02)',
    unlockCost: 240,
    skill: {
      name: 'Hố Đen Thời Gian',
      icon: '◉',
      cooldown: 8.5,
      description: 'Kéo toàn bộ quái gần đó tụ lại và gây bùng nổ chí mạng.',
    },
    stats: [
      { label: 'Máu', value: '82', pct: 52 },
      { label: 'Tốc bắn', value: '3.6/s', pct: 78 },
      { label: 'Sát thương', value: '24', pct: 84 },
      { label: 'Tốc chạy', value: '318', pct: 94 },
    ],
    apply: (p: Player) => {
      p.maxHp = 82;
      p.hp = 82;
      p.damage = Math.round(p.damage * 1.18);
      p.fireRate *= 1.15;
      p.speed *= 1.12;
      p.critChance = 0.28;
      p.critMultiplier = 2.15;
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
    description: 'Giảm thời gian hồi chiêu Echo Dash và Kỹ Năng [F].',
    perLevelLabel: '-6% Hồi chiêu',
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
    const cdr = 1 - echoFlow * 0.06;
    player.dashMaxCooldown = Math.max(0.75, player.dashMaxCooldown * cdr);
    player.skillMaxCooldown = Math.max(3.0, player.skillMaxCooldown * cdr);
  }
  if (wisdom > 0) {
    player.xpMultiplier += wisdom * 0.12;
  }
}
