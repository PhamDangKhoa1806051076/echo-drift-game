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
    description: 'Phóng thêm tia đạn hình quạt mỗi lần tấn công (Echo cũng được hưởng).',
    statLabel: '+1 Tia đạn',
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
    description: 'Đạn xuyên qua nhiều kẻ địch trước khi tan biến thành bụi sáng.',
    statLabel: '+1 Xuyên thấu',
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
    statLabel: '+35% Sát thương & +18% Phạm vi Echo',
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
    statLabel: '+12% Tốc độ & -10% Hồi chiêu Dash',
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
  };
}

export function rollUpgradeChoices(
  levels: Record<UpgradeId, number>,
  count = 3
): UpgradeChoice[] {
  const pool = UPGRADES.filter((u) => levels[u.id] < u.maxLevel);
  if (pool.length === 0) return [];

  const weighted = pool.map((u) => ({
    u,
    weight: u.rarity === 'common' ? 1.25 : u.rarity === 'rare' ? 1.0 : 0.72,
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
