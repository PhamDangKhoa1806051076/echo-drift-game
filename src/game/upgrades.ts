import type { UpgradeChoice, UpgradeDefinition, UpgradeId } from './types';

export const UPGRADES: UpgradeDefinition[] = [
  {
    id: 'damage',
    title: 'Lưỡi Phong Ấn',
    description: 'Cường hóa uy lực đạn linh hồn và loạt bắn từ Bóng Echo.',
    statLabel: '+25% Sát thương',
    rarity: 'common',
    maxLevel: 6,
    accent: '#e0b35a',
    icon: '⚔',
    apply: (p) => {
      p.damage = Math.round(p.damage * 1.25);
    },
  },
  {
    id: 'fireRate',
    title: 'Nhịp Đồng Hồ',
    description: 'Rút ngắn thời gian niệm đạn, giữ nhịp tấn công dồn dập hơn.',
    statLabel: '+20% Tốc độ bắn',
    rarity: 'common',
    maxLevel: 6,
    accent: '#7cd4c5',
    icon: '⧗',
    apply: (p) => {
      p.fireRate *= 1.2;
    },
  },
  {
    id: 'multiShot',
    title: 'Tam Phân Ảnh',
    description: 'Thêm tia đạn, mở rộng đường chém/chùy, thêm vũng cháy hoặc số bình băng tối đa.',
    statLabel: '+1 Tia / +Phạm vi & Số bẫy',
    rarity: 'epic',
    maxLevel: 4,
    accent: '#f0c97a',
    icon: '✦',
    apply: (p) => {
      p.projectileCount = Math.min(5, p.projectileCount + 1);
    },
  },
  {
    id: 'pierce',
    title: 'Xuyên Giáp Cổ',
    description: 'Đạn xuyên sâu hơn; cận chiến phá giáp Bruiser; lửa cháy lâu hơn; bẫy băng rộng hơn.',
    statLabel: '+1 Xuyên / +Phá giáp & Bền bẫy',
    rarity: 'rare',
    maxLevel: 4,
    accent: '#9bb5d6',
    icon: '➤',
    apply: (p) => {
      p.pierce += 1;
    },
  },
  {
    id: 'echoPower',
    title: 'Dư Chấn Thời Gian',
    description: 'Sóng nổ từ Bóng Echo mở rộng bán kính và gây sát thương mạnh hơn.',
    statLabel: '+35% ST & +18% Phạm vi Echo',
    rarity: 'rare',
    maxLevel: 5,
    accent: '#6cc9b9',
    icon: '◎',
    apply: (p) => {
      p.echoDamageMultiplier += 0.35;
      p.echoRadiusMultiplier += 0.18;
    },
  },
  {
    id: 'echoCharges',
    title: 'Song Ảnh',
    description: 'Tích trữ thêm lượt lướt Echo Dash và rút ngắn hồi chiêu.',
    statLabel: '+1 Lượt Dash & -12% Hồi chiêu',
    rarity: 'epic',
    maxLevel: 2,
    accent: '#d9a459',
    icon: '◈',
    apply: (p) => {
      p.dashMaxCharges = Math.min(3, p.dashMaxCharges + 1);
      p.dashCharges = Math.min(p.dashMaxCharges, p.dashCharges + 1);
      p.dashMaxCooldown = Math.max(0.95, p.dashMaxCooldown * 0.88);
    },
  },
  {
    id: 'moveSpeed',
    title: 'Bước Chân Gió',
    description: 'Tăng tốc độ di chuyển để luồn lách giữa bầy quái dễ dàng hơn.',
    statLabel: '+12% Tốc chạy & -10% Hồi Dash',
    rarity: 'common',
    maxLevel: 5,
    accent: '#8fc98b',
    icon: '»',
    apply: (p) => {
      p.speed *= 1.12;
      p.dashMaxCooldown = Math.max(0.9, p.dashMaxCooldown * 0.9);
    },
  },
  {
    id: 'maxHp',
    title: 'Giáp Hộ Thân',
    description: 'Gia tăng sinh lực tối đa và hồi phục ngay một lượng máu lớn.',
    statLabel: '+25 Máu tối đa & Hồi 40 HP',
    rarity: 'common',
    maxLevel: 6,
    accent: '#d96f66',
    icon: '✚',
    apply: (p) => {
      p.maxHp += 25;
      p.hp = Math.min(p.maxHp, p.hp + 40);
    },
  },
  {
    id: 'magnet',
    title: 'Đèn Hút Hồn',
    description: 'Mở rộng tầm thu thập mảnh XP và nhận thêm kinh nghiệm.',
    statLabel: '+45% Tầm hút & +12% XP',
    rarity: 'rare',
    maxLevel: 4,
    accent: '#e8b954',
    icon: '◉',
    apply: (p) => {
      p.magnetRange *= 1.45;
      p.xpMultiplier += 0.12;
    },
  },
  {
    id: 'critChance',
    title: 'Ấn Chí Mạng',
    description: 'Tăng tỉ lệ và uy lực đòn đánh bạo kích vàng rực.',
    statLabel: '+14% Bạo kích & +25% ST Crit',
    rarity: 'rare',
    maxLevel: 4,
    accent: '#f0b868',
    icon: '✹',
    apply: (p) => {
      p.critChance = Math.min(0.85, p.critChance + 0.14);
      p.critMultiplier += 0.25;
    },
  },
  {
    id: 'splashFire',
    title: 'Hỏa Ấn Tro Tàn',
    description: 'Nổ lan & thiêu đốt; nhân vật cận chiến và bình băng cũng bùng lửa khi trúng.',
    statLabel: '+Nổ lan & Thiêu đốt',
    rarity: 'rare',
    maxLevel: 3,
    accent: '#e07a38',
    icon: '🔥',
    apply: (p) => {
      p.splashRadius = Math.max(48, p.splashRadius + 24);
      p.burnOnHit = Math.max(2.0, p.burnOnHit + 0.8);
    },
  },
  {
    id: 'skillHaste',
    title: 'Khắc Chế Cổ Ngữ',
    description: 'Rút ngắn thời gian hồi Kỹ Năng [F] và Echo Dash.',
    statLabel: '-18% Hồi chiêu [F] & -8% Dash',
    rarity: 'epic',
    maxLevel: 3,
    accent: '#b494e8',
    icon: '⟳',
    apply: (p) => {
      p.skillMaxCooldown = Math.max(2.5, p.skillMaxCooldown * 0.82);
      p.dashMaxCooldown = Math.max(0.8, p.dashMaxCooldown * 0.92);
    },
  },
  // ── Synergy Evolutions (unlock automatically when prerequisites are met!) ──
  {
    id: 'evoChronoNova',
    title: 'TIẾN HÓA: Siêu Tân Tinh Echo',
    description: 'Cộng hưởng [Tam Phân Ảnh + Dư Chấn]: Khi Bóng Echo phát nổ sẽ bắn thêm vòng 8 tia đạn tỏa tròn.',
    statLabel: 'Echo nổ phóng 8 tia Nova!',
    rarity: 'evolution',
    maxLevel: 1,
    accent: '#f5d47a',
    icon: '✺',
    requires: { multiShot: 2, echoPower: 2 },
    apply: (p) => {
      p.echoNovaOnDetonate = true;
      p.echoDamageMultiplier += 0.3;
    },
  },
  {
    id: 'evoSoulPiercer',
    title: 'TIẾN HÓA: Xuyên Tâm Linh Hồn',
    description: 'Cộng hưởng [Lưỡi Phong Ấn + Xuyên Giáp]: Xuyên sâu, phá giáp mạnh & tăng vọt chí mạng.',
    statLabel: '+2 Xuyên · +28% Crit · +25% ST',
    rarity: 'evolution',
    maxLevel: 1,
    accent: '#f0947a',
    icon: '❖',
    requires: { damage: 2, pierce: 2 },
    apply: (p) => {
      p.pierce += 2;
      p.critChance = Math.min(0.9, p.critChance + 0.28);
      p.damage = Math.round(p.damage * 1.25);
    },
  },
  {
    id: 'evoTempestStride',
    title: 'TIẾN HÓA: Bộ Pháp Bão Tố',
    description: 'Cộng hưởng [Nhịp Đồng Hồ + Bước Chân Gió]: Tăng vọt tốc độ giao chiến và giảm hồi mọi kỹ năng.',
    statLabel: '+25% Tốc bắn · +20% Chạy · -22% Hồi',
    rarity: 'evolution',
    maxLevel: 1,
    accent: '#8ee0d1',
    icon: '✧',
    requires: { fireRate: 2, moveSpeed: 2 },
    apply: (p) => {
      p.fireRate *= 1.25;
      p.speed *= 1.2;
      p.dashMaxCooldown = Math.max(0.7, p.dashMaxCooldown * 0.78);
      p.skillMaxCooldown = Math.max(2.2, p.skillMaxCooldown * 0.78);
    },
  },
];

export const UPGRADE_MAP: Record<UpgradeId, UpgradeDefinition> = Object.fromEntries(
  UPGRADES.map((u) => [u.id, u])
) as Record<UpgradeId, UpgradeDefinition>;

export function createInitialUpgradeLevels(): Record<UpgradeId, number> {
  return {
    damage: 0,
    fireRate: 0,
    multiShot: 0,
    pierce: 0,
    echoPower: 0,
    echoCharges: 0,
    moveSpeed: 0,
    maxHp: 0,
    magnet: 0,
    critChance: 0,
    splashFire: 0,
    skillHaste: 0,
    evoChronoNova: 0,
    evoSoulPiercer: 0,
    evoTempestStride: 0,
  };
}

function meetsRequirements(
  def: UpgradeDefinition,
  levels: Record<UpgradeId, number>
): boolean {
  if (!def.requires) return true;
  for (const [reqId, reqLv] of Object.entries(def.requires)) {
    if ((levels[reqId as UpgradeId] ?? 0) < (reqLv ?? 1)) {
      return false;
    }
  }
  return true;
}

export function rollUpgradeChoices(
  levels: Record<UpgradeId, number>,
  count = 3
): UpgradeChoice[] {
  const pool = UPGRADES.filter(
    (u) => levels[u.id] < u.maxLevel && meetsRequirements(u, levels)
  );
  if (pool.length === 0) return [];

  // Always prioritize newly unlocked Evolutions so players get rewarded for synergies!
  const weighted = pool.map((u) => ({
    u,
    weight:
      u.rarity === 'evolution'
        ? 4.0
        : u.rarity === 'common'
          ? 1.25
          : u.rarity === 'rare'
            ? 1.0
            : 0.78,
  }));

  const picked: UpgradeChoice[] = [];
  const available = [...weighted];

  while (picked.length < count && available.length > 0) {
    const total = available.reduce((sum, item) => sum + item.weight, 0);
    let r = Math.random() * total;
    let pickIdx = 0;
    for (let i = 0; i < available.length; i++) {
      r -= available[i].weight;
      if (r <= 0) {
        pickIdx = i;
        break;
      }
    }
    const { u } = available.splice(pickIdx, 1)[0];
    picked.push({
      id: u.id,
      title: u.title,
      description: u.description,
      statLabel: u.statLabel,
      rarity: u.rarity,
      currentLevel: levels[u.id],
      maxLevel: u.maxLevel,
      accent: u.accent,
      icon: u.icon,
    });
  }

  return picked;
}
