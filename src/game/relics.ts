import type { RelicChoice, RelicDefinition, RelicId, RunModifiers } from './types';

export function createDefaultRunModifiers(): RunModifiers {
  return {
    enemyHpMult: 1,
    enemySpeedMult: 1,
    enemyDmgMult: 1,
    shardMult: 1,
    shieldRegenExtraDelay: 0,
  };
}

/**
 * Risk/Reward relics granted by claiming a Bệ Huyết Ấn altar.
 * Each relic offers a build-defining upside paired with an explicit curse.
 */
export const RELICS: RelicDefinition[] = [
  {
    id: 'bloodChalice',
    title: 'Chén Hắc Ám',
    icon: '🍷',
    accent: '#e06c65',
    upsideLabel: '+35% Sát thương',
    curseLabel: '-20% Máu tối đa',
    description: 'Đổi sinh lực mong manh lấy sức công phá tàn khốc.',
    apply: (player) => {
      player.damage = Math.round(player.damage * 1.35);
      player.maxHp = Math.max(40, Math.round(player.maxHp * 0.8));
      player.hp = Math.min(player.hp, player.maxHp);
    },
  },
  {
    id: 'crackedClock',
    title: 'Đồng Hồ Nứt',
    icon: '⌛',
    accent: '#7cd4c4',
    upsideLabel: '+22% Tốc đánh & -20% Hồi chiêu F',
    curseLabel: 'Quái nhanh hơn +14%',
    description: 'Bẻ cong dòng thời gian cho cả bạn lẫn kẻ truy đuổi.',
    apply: (player, mods) => {
      player.fireRate *= 1.22;
      player.skillMaxCooldown *= 0.8;
      player.skillTimer = Math.min(player.skillTimer, player.skillMaxCooldown);
      mods.enemySpeedMult *= 1.14;
    },
  },
  {
    id: 'galeSigil',
    title: 'Ấn Phản Gió',
    icon: '🜁',
    accent: '#9bd8f5',
    upsideLabel: '+1 Lượt Lướt & +18% Tốc chạy',
    curseLabel: 'Quái gây +18% sát thương',
    description: 'Cơ động tuyệt đối, nhưng mỗi lần trượt chân đều đắt giá.',
    apply: (player, mods) => {
      player.dashMaxCharges += 1;
      player.dashCharges += 1;
      player.speed *= 1.18;
      mods.enemyDmgMult *= 1.18;
    },
  },
  {
    id: 'avariceBadge',
    title: 'Huy Hiệu Tham Lam',
    icon: '◈',
    accent: '#f0cf88',
    upsideLabel: '+45% Mảnh Hồn & +25% XP',
    curseLabel: 'Quái trâu hơn +22% HP',
    description: 'Cược lớn trước hầm ngục để thu về kho báu kếch xù.',
    apply: (player, mods) => {
      mods.shardMult *= 1.45;
      player.xpMultiplier *= 1.25;
      mods.enemyHpMult *= 1.22;
    },
  },
  {
    id: 'stoneAegis',
    title: 'Khiên Đá Cổ',
    icon: '⛨',
    accent: '#8ec5e8',
    upsideLabel: '+60 Giáp ảo & +12% Kháng đòn',
    curseLabel: 'Giáp hồi chậm +3s & -8% Tốc chạy',
    description: 'Vững như thành trì giữa làn mưa đạn và bầy quái.',
    apply: (player, mods) => {
      player.maxShieldHp += 60;
      player.shieldHp = player.maxShieldHp;
      player.armor = Math.min(0.55, player.armor + 0.12);
      player.speed *= 0.92;
      mods.shieldRegenExtraDelay += 3;
    },
  },
  {
    id: 'reaperEdge',
    title: 'Lưỡi Đoạt Mệnh',
    icon: '☠',
    accent: '#d99bff',
    upsideLabel: '+14% Chí mạng & Kết liễu <20% HP',
    curseLabel: '+12% HP quái & -15% Tầm hút XP',
    description: 'Mỗi đòn dứt điểm mang hơi thở lạnh lẽo của vực thẳm.',
    apply: (player, mods) => {
      player.critChance = Math.min(0.95, player.critChance + 0.14);
      player.executeThreshold = Math.max(player.executeThreshold, 0.2);
      player.magnetRange = Math.max(70, player.magnetRange * 0.85);
      mods.enemyHpMult *= 1.12;
    },
  },
];

export const RELIC_MAP: Record<RelicId, RelicDefinition> = Object.fromEntries(
  RELICS.map((r) => [r.id, r])
) as Record<RelicId, RelicDefinition>;

export function rollRelicChoices(
  owned: ReadonlyArray<RelicId>,
  rng: () => number = Math.random,
  count = 3
): RelicChoice[] {
  const available = RELICS.filter((r) => !owned.includes(r.id));
  if (available.length === 0) return [];

  const pool = [...available];
  const picked: RelicChoice[] = [];
  while (picked.length < count && pool.length > 0) {
    const idx = Math.min(pool.length - 1, Math.floor(rng() * pool.length));
    const def = pool.splice(idx, 1)[0];
    picked.push({
      id: def.id,
      title: def.title,
      icon: def.icon,
      accent: def.accent,
      upsideLabel: def.upsideLabel,
      curseLabel: def.curseLabel,
      description: def.description,
    });
  }
  return picked;
}
