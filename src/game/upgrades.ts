import { HERO_CLASS_MAP } from './meta';
import type {
  HeroClassId,
  UpgradeChoice,
  UpgradeDefinition,
  UpgradeId,
} from './types';

export const UPGRADES: UpgradeDefinition[] = [
  // ── 9 Universal Core Cards (fit every hero's fantasy) ───────────────────────
  {
    id: 'damage',
    title: 'Chiến Ý Cổ Ngữ',
    description: 'Cường hóa uy lực đòn đánh gốc và sát thương dư chấn Echo.',
    statLabel: '+22% Sát thương',
    rarity: 'common',
    maxLevel: 6,
    accent: '#e0b35a',
    icon: '⚔',
    apply: (p) => {
      p.damage = Math.round(p.damage * 1.22);
    },
  },
  {
    id: 'fireRate',
    title: 'Nhịp Đồng Hồ',
    description: 'Tăng nhịp ra đòn, rút ngắn thời gian hồi giữa mỗi lần tấn công.',
    statLabel: '+18% Nhịp đánh',
    rarity: 'common',
    maxLevel: 6,
    accent: '#7cd4c5',
    icon: '⧗',
    apply: (p) => {
      p.fireRate *= 1.18;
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
      p.dashMaxCooldown = Math.max(0.85, p.dashMaxCooldown * 0.88);
    },
  },
  {
    id: 'moveSpeed',
    title: 'Bước Chân Gió',
    description: 'Tăng tốc độ di chuyển để né chiêu và chọn vị trí tốt hơn.',
    statLabel: '+12% Tốc chạy & -10% Hồi Dash',
    rarity: 'common',
    maxLevel: 5,
    accent: '#8fc98b',
    icon: '»',
    apply: (p) => {
      p.speed *= 1.12;
      p.dashMaxCooldown = Math.max(0.8, p.dashMaxCooldown * 0.9);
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
      p.dashMaxCooldown = Math.max(0.75, p.dashMaxCooldown * 0.92);
    },
  },

  // ── 2 Universal Evolutions ────────────────────────────────────────────────
  {
    id: 'evoChronoNova',
    title: 'TIẾN HÓA: Siêu Tân Tinh Echo',
    description:
      'Cộng hưởng [Dư Chấn + Song Ảnh]: Khi Bóng Echo phát nổ sẽ bắn thêm vòng 8 tia năng lượng tỏa tròn.',
    statLabel: 'Echo nổ phóng 8 tia Nova!',
    rarity: 'evolution',
    maxLevel: 1,
    accent: '#f5d47a',
    icon: '✺',
    requires: { echoPower: 2, echoCharges: 1 },
    apply: (p) => {
      p.echoNovaOnDetonate = true;
      p.echoDamageMultiplier += 0.3;
    },
  },
  {
    id: 'evoTempestStride',
    title: 'TIẾN HÓA: Bộ Pháp Bão Tố',
    description:
      'Cộng hưởng [Nhịp Đồng Hồ + Bước Chân Gió]: Tăng vọt tốc độ giao chiến và giảm hồi mọi kỹ năng.',
    statLabel: '+25% Nhịp đánh · +20% Chạy · -22% Hồi',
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

  // ── Chrono Ranger Exclusive Deck (Bow) ────────────────────────────────────
  {
    id: 'rangerVolley',
    title: 'Mưa Tên Quạt',
    description: 'Mỗi nhịp kéo cung bắn thêm mũi tên hình quạt (Bóng Echo cũng bắn theo).',
    statLabel: '+1 Mũi tên',
    rarity: 'epic',
    maxLevel: 4,
    accent: '#66c4b5',
    icon: '⇶',
    classes: ['ranger'],
    apply: (p) => {
      p.projectileCount = Math.min(5, p.projectileCount + 1);
    },
  },
  {
    id: 'rangerPierce',
    title: 'Tiễn Xuyên Giáp',
    description: 'Mũi tên xuyên thêm kẻ địch và bay nhanh hơn hẳn.',
    statLabel: '+1 Xuyên thấu & +12% Tốc tên',
    rarity: 'rare',
    maxLevel: 4,
    accent: '#9bb5d6',
    icon: '➤',
    classes: ['ranger'],
    apply: (p) => {
      p.pierce += 1;
      p.projectileSpeed *= 1.12;
    },
  },
  {
    id: 'rangerDraw',
    title: 'Dây Cung Thời Gian',
    description: 'Đứng yên giương cung nhanh hơn và lực bắn tối đa mạnh hơn nhiều.',
    statLabel: '+35% Tốc giương & +20% ST căng',
    rarity: 'rare',
    maxLevel: 3,
    accent: '#f0c97a',
    icon: '☽',
    classes: ['ranger'],
    apply: (p) => {
      p.bowDrawSpeed += 0.35;
      p.bowMaxChargeBonus += 0.2;
    },
  },
  {
    id: 'evoRangerStorm',
    title: 'TIẾN HÓA: Thần Tiễn Đồng Hồ',
    description:
      'Cộng hưởng [Mưa Tên Quạt + Dây Cung]: Tên giương căng nổ sóng thời gian, +2 xuyên và chí mạng hồi kỹ năng [F].',
    statLabel: 'Tên căng nổ lan · +2 Xuyên · Hồi [F]',
    rarity: 'evolution',
    maxLevel: 1,
    accent: '#8ee0d1',
    icon: '❖',
    classes: ['ranger'],
    requires: { rangerVolley: 2, rangerDraw: 2 },
    apply: (p) => {
      p.bowChargeExplode = true;
      p.pierce += 2;
      p.damage = Math.round(p.damage * 1.18);
    },
  },

  // ── Ashen Duelist Exclusive Deck (Twin Blades) ────────────────────────────
  {
    id: 'duelistReach',
    title: 'Đao Khí Tro Tàn',
    description: 'Kéo dài tầm vung song đao và mở rộng lưỡi kiếm khí mỗi nhát chém.',
    statLabel: '+22% Tầm chém cận chiến',
    rarity: 'rare',
    maxLevel: 4,
    accent: '#d96f66',
    icon: '⚔',
    classes: ['duelist'],
    apply: (p) => {
      p.meleeRangeMult += 0.22;
    },
  },
  {
    id: 'duelistWhirl',
    title: 'Vũ Điệu Song Đao',
    description: 'Cường hóa nhát xoay 360° (nhát thứ 3), chém đau hơn và phá đạn rộng hơn.',
    statLabel: '+35% ST nhát xoay 360°',
    rarity: 'epic',
    maxLevel: 3,
    accent: '#f0947a',
    icon: '↻',
    classes: ['duelist'],
    apply: (p) => {
      p.duelistWhirlMult += 0.35;
      p.meleeRangeMult += 0.08;
    },
  },
  {
    id: 'duelistFlow',
    title: 'Bộ Pháp Ảnh Kiếm',
    description: 'Chém trúng quái hồi Dash nhanh hơn nữa và lướt xuyên qua quái mạnh hơn.',
    statLabel: '+0.04s Hồi Dash/trúng & +35% ST lướt',
    rarity: 'rare',
    maxLevel: 3,
    accent: '#f5b8a8',
    icon: '»',
    classes: ['duelist'],
    apply: (p) => {
      p.duelistDashRefund += 0.04;
      p.duelistDashDamageMult += 0.35;
    },
  },
  {
    id: 'evoDuelistTempest',
    title: 'TIẾN HÓA: Kiếm Bão Tro Tàn',
    description:
      'Cộng hưởng [Đao Khí + Bộ Pháp]: Mỗi nhát thứ 2 đều tung vòng xoay 360° phá đạn và tăng tốc chém.',
    statLabel: 'Xoay 360° mỗi 2 nhát · +20% Nhịp',
    rarity: 'evolution',
    maxLevel: 1,
    accent: '#ff9e91',
    icon: '✦',
    classes: ['duelist'],
    requires: { duelistReach: 2, duelistFlow: 2 },
    apply: (p) => {
      p.duelistDoubleWhirl = true;
      p.fireRate *= 1.2;
      p.duelistWhirlMult += 0.25;
    },
  },

  // ── Gilded Warden Exclusive Deck (Hammer & Shield) ────────────────────────
  {
    id: 'wardenQuake',
    title: 'Địa Chấn Chùy',
    description: 'Tăng bán kính chấn động mỗi cú nện chùy và hất văng quái xa hơn.',
    statLabel: '+22% Phạm vi & +30% Đẩy lùi',
    rarity: 'rare',
    maxLevel: 4,
    accent: '#e0b35a',
    icon: '⚒',
    classes: ['warden'],
    apply: (p) => {
      p.wardenSlamRadiusMult += 0.22;
      p.wardenKnockbackMult += 0.3;
    },
  },
  {
    id: 'wardenAegis',
    title: 'Thần Khiên Phản Lực',
    description: 'Khiên trước mặt che rộng hơn, đạn phản lại mạnh hơn và ít phát hơn để sạc chùy.',
    statLabel: 'Khiên rộng hơn · +40% ST phản đạn',
    rarity: 'epic',
    maxLevel: 3,
    accent: '#f5d47a',
    icon: '🛡',
    classes: ['warden'],
    apply: (p) => {
      p.wardenShieldArcCos = Math.max(-0.25, p.wardenShieldArcCos - 0.22);
      p.wardenReflectMult += 0.4;
      p.wardenBlocksNeeded = Math.max(2, p.wardenBlocksNeeded - 1);
    },
  },
  {
    id: 'wardenCrater',
    title: 'Sóng Chùy Rung Chuyển',
    description: 'Mỗi cú nện tạo thêm vòng dư chấn thứ 2 quét sạch bầy quái xung quanh.',
    statLabel: '+Dư chấn thứ 2 (55% ST)',
    rarity: 'rare',
    maxLevel: 3,
    accent: '#d9a459',
    icon: '◎',
    classes: ['warden'],
    apply: (p) => {
      p.wardenAftershock = Math.min(1.1, p.wardenAftershock + 0.55);
    },
  },
  {
    id: 'evoWardenColossus',
    title: 'TIẾN HÓA: Lôi Chùy Bất Hoại',
    description:
      'Cộng hưởng [Địa Chấn + Thần Khiên]: Chặn đạn hồi ngay 4 HP, khiên rộng gần nửa vòng và chùy nổ mạnh hơn.',
    statLabel: 'Chặn hồi 4 HP · Khiên tối thượng',
    rarity: 'evolution',
    maxLevel: 1,
    accent: '#ffe28a',
    icon: '♛',
    classes: ['warden'],
    requires: { wardenQuake: 2, wardenAegis: 2 },
    apply: (p) => {
      p.wardenAegisHeal = true;
      p.wardenShieldArcCos = -0.35;
      p.wardenSlamRadiusMult += 0.25;
      p.echoRadiusMultiplier += 0.2;
    },
  },

  // ── Ember Pyromancer Exclusive Deck (Fireball & Pools) ────────────────────
  {
    id: 'pyroSpread',
    title: 'Dầu Tro Bùng Cháy',
    description: 'Vũng cháy trên sàn mở rộng bán kính và âm ỉ lâu hơn.',
    statLabel: '+22% Rộng & +1.0s Vũng cháy',
    rarity: 'rare',
    maxLevel: 4,
    accent: '#e07a38',
    icon: '🔥',
    classes: ['pyro'],
    apply: (p) => {
      p.pyroPoolRadiusMult += 0.22;
      p.pyroPoolDurationBonus += 1.0;
    },
  },
  {
    id: 'pyroCluster',
    title: 'Liên Hoàn Cầu Lửa',
    description: 'Ném thêm cầu lửa cùng lúc để phủ kín sân bằng biển lửa.',
    statLabel: '+1 Cầu lửa',
    rarity: 'epic',
    maxLevel: 3,
    accent: '#ff9a44',
    icon: '☄',
    classes: ['pyro'],
    apply: (p) => {
      p.projectileCount = Math.min(5, p.projectileCount + 1);
    },
  },
  {
    id: 'pyroInferno',
    title: 'Tro Tàn Lan Tỏa',
    description: 'Ngọn lửa thiêu đốt đau hơn và quái cháy chết nổ lan rộng hơn.',
    statLabel: '+35% ST đốt & +30% Vùng lan',
    rarity: 'rare',
    maxLevel: 3,
    accent: '#f5b060',
    icon: '✸',
    classes: ['pyro'],
    apply: (p) => {
      p.pyroBurnDamageMult += 0.35;
      p.pyroSpreadRadiusMult += 0.3;
    },
  },
  {
    id: 'evoPyroCataclysm',
    title: 'TIẾN HÓA: Biển Lửa Tàn Tích',
    description:
      'Cộng hưởng [Dầu Tro + Liên Hoàn]: Vũng lửa hút nhẹ bầy Swarm vào giữa và gây +50% sát thương đốt.',
    statLabel: 'Hút Swarm vào lửa · +50% ST cháy',
    rarity: 'evolution',
    maxLevel: 1,
    accent: '#ffbe66',
    icon: '🌋',
    classes: ['pyro'],
    requires: { pyroSpread: 2, pyroCluster: 2 },
    apply: (p) => {
      p.pyroCataclysm = true;
      p.pyroBurnDamageMult += 0.5;
      p.pyroPoolRadiusMult += 0.2;
    },
  },

  // ── Frost Alchemist Exclusive Deck (Frost Flask Traps) ────────────────────
  {
    id: 'frostSatchel',
    title: 'Túi Bình Vĩnh Cửu',
    description: 'Đặt thêm bình băng bẫy cùng lúc trên sân và tăng tốc độ ném bình.',
    statLabel: '+2 Bình tối đa & +12% Nhịp đặt',
    rarity: 'epic',
    maxLevel: 3,
    accent: '#7cc4e8',
    icon: '⚗',
    classes: ['frost'],
    apply: (p) => {
      p.frostMaxFlasksBonus += 2;
      p.fireRate *= 1.12;
    },
  },
  {
    id: 'frostBrittle',
    title: 'Băng Giá Giòn Vỡ',
    description: 'Bình băng nổ lan rộng hơn và đòn Vỡ Băng gây sát thương bạo hơn.',
    statLabel: '+20% Phạm vi & +35% ST Vỡ Băng',
    rarity: 'rare',
    maxLevel: 4,
    accent: '#9ce2ff',
    icon: '❄',
    classes: ['frost'],
    apply: (p) => {
      p.frostFlaskRadiusMult += 0.2;
      p.frostShatterBonus += 0.35;
    },
  },
  {
    id: 'frostDeep',
    title: 'Sương Đông Cứng Rắn',
    description: 'Quái bị đóng băng lâu hơn hẳn, dễ gom thành tường băng chắn đường.',
    statLabel: '+0.7s Đóng băng & +0.8s Làm chậm',
    rarity: 'rare',
    maxLevel: 3,
    accent: '#bceaff',
    icon: '◆',
    classes: ['frost'],
    apply: (p) => {
      p.frostFreezeDuration += 0.7;
      p.slowOnHit += 0.8;
    },
  },
  {
    id: 'evoFrostPermafrost',
    title: 'TIẾN HÓA: Kỷ Băng Hà',
    description:
      'Cộng hưởng [Túi Bình + Giòn Vỡ]: Mỗi khi Vỡ Băng sẽ bắn ra 6 gai băng tỏa tròn xuyên quái.',
    statLabel: 'Vỡ Băng phóng 6 gai băng!',
    rarity: 'evolution',
    maxLevel: 1,
    accent: '#d4f4ff',
    icon: '❆',
    classes: ['frost'],
    requires: { frostSatchel: 2, frostBrittle: 2 },
    apply: (p) => {
      p.frostPermafrost = true;
      p.frostShatterBonus += 0.3;
      p.frostFlaskRadiusMult += 0.2;
    },
  },

  // ── Void Stalker Exclusive Deck (Marked Daggers & Echo Swap) ──────────────
  {
    id: 'voidFan',
    title: 'Loạt Dao Bóng Tối',
    description: 'Phi thêm dao hình quạt mỗi nhịp để gắn Ấn Hư Không lên nhiều mục tiêu.',
    statLabel: '+1 Phi dao',
    rarity: 'epic',
    maxLevel: 3,
    accent: '#b494e8',
    icon: '✧',
    classes: ['void'],
    apply: (p) => {
      p.projectileCount = Math.min(5, p.projectileCount + 1);
    },
  },
  {
    id: 'voidBrand',
    title: 'Ấn Ký Vỡ Vụn',
    description: 'Kích nổ Ấn Hư Không đau hơn hẳn và Ấn bám trên quái lâu hơn.',
    statLabel: '+35% ST nổ Ấn & +2.0s Thời gian',
    rarity: 'rare',
    maxLevel: 4,
    accent: '#c4b5fd',
    icon: '◈',
    classes: ['void'],
    apply: (p) => {
      p.voidMarkDamageMult += 0.35;
      p.voidMarkDuration += 2.0;
    },
  },
  {
    id: 'voidShadow',
    title: 'Bước Nhảy Khe Nứt',
    description: 'Đổi chỗ với bóng Echo nổ rộng hơn và kích nổ Ấn hồi thêm lượt Dash.',
    statLabel: '+35% Phạm vi đổi chỗ & +0.15s Dash',
    rarity: 'rare',
    maxLevel: 3,
    accent: '#d8b4fe',
    icon: '⇄',
    classes: ['void'],
    apply: (p) => {
      p.voidSwapRadiusMult += 0.35;
      p.voidMarkRefund += 0.15;
    },
  },
  {
    id: 'evoVoidRift',
    title: 'TIẾN HÓA: Đoạt Hồn Hư Không',
    description:
      'Cộng hưởng [Loạt Dao + Ấn Ký]: Phi dao xuyên thêm 2 quái và mỗi Ấn nổ tự gắn Ấn mới sang quái cạnh bên.',
    statLabel: '+2 Xuyên dao · Ấn nổ tự lan!',
    rarity: 'evolution',
    maxLevel: 1,
    accent: '#e2ccff',
    icon: '◉',
    classes: ['void'],
    requires: { voidFan: 2, voidBrand: 2 },
    apply: (p) => {
      p.voidChainMark = true;
      p.pierce += 2;
      p.voidMarkDamageMult += 0.3;
    },
  },

  // ── Melee Archetype Pool (Duelist & Warden) ───────────────────────────────
  {
    id: 'meleeArmor',
    title: 'Giáp Thép Cổ',
    description: 'Tôi luyện giáp thân cho chiến binh cận chiến, giảm mạnh sát thương nhận vào.',
    statLabel: '+12% Giáp (Giảm ST) & +10 HP',
    rarity: 'common',
    maxLevel: 4,
    accent: '#9bb5d6',
    icon: '⛨',
    classes: ['duelist', 'warden'],
    apply: (p) => {
      p.armor = Math.min(0.55, p.armor + 0.12);
      p.maxHp += 10;
      p.hp = Math.min(p.maxHp, p.hp + 10);
    },
  },
  {
    id: 'meleeThorns',
    title: 'Giáp Gai Tro Tàn',
    description: 'Quái chạm vào sẽ bị gai đồng phản sát thương và hất văng ngược lại.',
    statLabel: '+22 ST phản đòn & Đẩy lùi',
    rarity: 'rare',
    maxLevel: 3,
    accent: '#d98a66',
    icon: '✸',
    classes: ['duelist', 'warden'],
    apply: (p) => {
      p.thorns += 22;
    },
  },
  {
    id: 'meleeDashSpeed',
    title: 'Lướt Xé Gió',
    description: 'Tăng mạnh tốc độ và quãng đường lướt Echo, giảm thời gian hồi chiêu.',
    statLabel: '+22% Tốc/Quãng lướt & -10% Hồi',
    rarity: 'rare',
    maxLevel: 3,
    accent: '#7cd4c5',
    icon: '⇶',
    classes: ['duelist', 'warden'],
    apply: (p) => {
      p.dashDistanceMult += 0.22;
      p.dashMaxCooldown = Math.max(0.7, p.dashMaxCooldown * 0.9);
    },
  },
  {
    id: 'meleeVamp',
    title: 'Huyết Kiếm Cổ',
    description: 'Hạ gục quái ở cự ly gần có tỉ lệ hút lại sinh lực để trụ giao tranh.',
    statLabel: '+2 HP Hút máu khi hạ quái',
    rarity: 'epic',
    maxLevel: 3,
    accent: '#e06868',
    icon: '♥',
    classes: ['duelist', 'warden'],
    apply: (p) => {
      p.lifesteal += 2;
    },
  },
  {
    id: 'meleeExecute',
    title: 'Nhát Chém Kết Liễu',
    description: 'Gây thêm +40% sát thương lên kẻ địch đang yếu máu, quét sạch nhanh chóng.',
    statLabel: '+40% ST lên quái thấp máu',
    rarity: 'rare',
    maxLevel: 3,
    accent: '#f0b868',
    icon: '☤',
    classes: ['duelist', 'warden'],
    apply: (p) => {
      p.executeThreshold = Math.min(0.5, p.executeThreshold === 0 ? 0.28 : p.executeThreshold + 0.11);
    },
  },
  {
    id: 'meleeBulwark',
    title: 'Khiên Hộ Mệnh',
    description: 'Tạo lớp lá chắn ảo tự hồi phục lại đầy sau 7 giây không nhận sát thương.',
    statLabel: '+25 Lá Chắn Ảo tự hồi',
    rarity: 'epic',
    maxLevel: 3,
    accent: '#8ec5e8',
    icon: '◈',
    classes: ['duelist', 'warden'],
    apply: (p) => {
      p.maxShieldHp += 25;
      p.shieldHp = Math.min(p.maxShieldHp, p.shieldHp + 25);
    },
  },

  // ── Agile Archetype Pool (Duelist, Void, Ranger) ──────────────────────────
  {
    id: 'agileStride',
    title: 'Linh Bộ Thời Không',
    description: 'Tăng tốc lướt và kéo dài thời gian miễn sát thương sau mỗi cú Echo Dash.',
    statLabel: '+18% Tốc lướt & +0.08s Bất tử',
    rarity: 'rare',
    maxLevel: 3,
    accent: '#8ee0d1',
    icon: '»',
    classes: ['duelist', 'void', 'ranger'],
    apply: (p) => {
      p.dashDistanceMult += 0.18;
      p.dashInvulnBonus += 0.08;
    },
  },
  {
    id: 'agileAmbush',
    title: 'Tập Kích Điểm Yếu',
    description: 'Trong 1.4s ngay sau khi lướt Echo, mọi đòn đánh chắc chắn CHÍ MẠNG cực đau.',
    statLabel: 'Sau Dash: 100% Crit (+35% ST)',
    rarity: 'epic',
    maxLevel: 3,
    accent: '#f5d47a',
    icon: '✦',
    classes: ['duelist', 'void', 'ranger'],
    apply: (p) => {
      p.ambushCritBonus += 0.35;
    },
  },

  // ── Elemental Caster Archetype Pool (Pyro & Frost) ────────────────────────
  {
    id: 'casterWard',
    title: 'Áo Choàng Nguyên Tố',
    description: 'Bao phủ lớp chắn phép tự hồi và giảm nhẹ sát thương nhận vào.',
    statLabel: '+18 Lá chắn & +10% Giáp',
    rarity: 'common',
    maxLevel: 3,
    accent: '#9cc8e8',
    icon: '⛨',
    classes: ['pyro', 'frost'],
    apply: (p) => {
      p.maxShieldHp += 18;
      p.shieldHp = Math.min(p.maxShieldHp, p.shieldHp + 18);
      p.armor = Math.min(0.55, p.armor + 0.1);
    },
  },
  {
    id: 'casterEchoZone',
    title: 'Vùng Cộng Hưởng',
    description: 'Khi Bóng Echo phát nổ sẽ để lại vũng lửa lớn (Pyro) hoặc đợt đóng băng rộng (Frost).',
    statLabel: 'Echo nổ tạo vùng nguyên tố',
    rarity: 'epic',
    maxLevel: 3,
    accent: '#e8a868',
    icon: '✺',
    classes: ['pyro', 'frost'],
    apply: (p) => {
      p.casterEchoZone += 1;
    },
  },
  {
    id: 'casterSurge',
    title: 'Triều Dâng Ma Lực',
    description: 'Tăng uy lực hiệu ứng nguyên tố (cháy/lạnh/bình) và rút ngắn hồi kỹ năng [F].',
    statLabel: '+25% ST Nguyên tố & -12% Hồi [F]',
    rarity: 'rare',
    maxLevel: 3,
    accent: '#c4b5fd',
    icon: '✧',
    classes: ['pyro', 'frost'],
    apply: (p) => {
      p.elementalDmgMult += 0.25;
      p.skillMaxCooldown = Math.max(2.4, p.skillMaxCooldown * 0.88);
    },
  },

  // ── Ranged Skirmisher Archetype Pool (Ranger & Void) ──────────────────────
  {
    id: 'rangedFocus',
    title: 'Tâm Điểm Sắc Bén',
    description: 'Tăng tốc bay tên/dao và cải thiện tỉ lệ chí mạng từ tầm xa.',
    statLabel: '+18% Tốc bay & +10% Bạo kích',
    rarity: 'rare',
    maxLevel: 3,
    accent: '#f0c97a',
    icon: '◎',
    classes: ['ranger', 'void'],
    apply: (p) => {
      p.projectileSpeed *= 1.18;
      p.critChance = Math.min(0.9, p.critChance + 0.1);
    },
  },

  // ── Legacy IDs kept inactive (`classes: []`) for old run history logs ─────
  {
    id: 'multiShot',
    title: 'Tam Phân Ảnh',
    description: 'Thẻ cũ.',
    statLabel: '+1 Tia',
    rarity: 'epic',
    maxLevel: 4,
    accent: '#f0c97a',
    icon: '✦',
    classes: [],
    apply: (p) => {
      p.projectileCount = Math.min(5, p.projectileCount + 1);
    },
  },
  {
    id: 'pierce',
    title: 'Xuyên Giáp Cổ',
    description: 'Thẻ cũ.',
    statLabel: '+1 Xuyên',
    rarity: 'rare',
    maxLevel: 4,
    accent: '#9bb5d6',
    icon: '➤',
    classes: [],
    apply: (p) => {
      p.pierce += 1;
    },
  },
  {
    id: 'splashFire',
    title: 'Hỏa Ấn Tro Tàn',
    description: 'Thẻ cũ.',
    statLabel: 'Nổ lan',
    rarity: 'rare',
    maxLevel: 3,
    accent: '#e07a38',
    icon: '🔥',
    classes: [],
    apply: (p) => {
      p.splashRadius = Math.max(48, p.splashRadius + 24);
      p.burnOnHit = Math.max(2.0, p.burnOnHit + 0.8);
    },
  },
  {
    id: 'evoSoulPiercer',
    title: 'TIẾN HÓA: Xuyên Tâm Linh Hồn',
    description: 'Thẻ cũ.',
    statLabel: '+2 Xuyên',
    rarity: 'evolution',
    maxLevel: 1,
    accent: '#f0947a',
    icon: '❖',
    classes: [],
    apply: (p) => {
      p.pierce += 2;
    },
  },
];

export const UPGRADE_MAP: Record<UpgradeId, UpgradeDefinition> = Object.fromEntries(
  UPGRADES.map((u) => [u.id, u])
) as Record<UpgradeId, UpgradeDefinition>;

export function createInitialUpgradeLevels(): Record<UpgradeId, number> {
  return Object.fromEntries(UPGRADES.map((u) => [u.id, 0])) as Record<
    UpgradeId,
    number
  >;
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
  heroClass: HeroClassId,
  count = 3
): UpgradeChoice[] {
  const pool = UPGRADES.filter((u) => {
    if (u.classes && !u.classes.includes(heroClass)) return false;
    return (levels[u.id] ?? 0) < u.maxLevel && meetsRequirements(u, levels);
  });
  if (pool.length === 0) return [];

  // Prioritize newly unlocked Evolutions and slightly favor class-exclusive cards!
  const weighted = pool.map((u) => {
    const classBonus = u.classes?.length ? 1.55 : 1.0;
    const base =
      u.rarity === 'evolution'
        ? 4.2
        : u.rarity === 'common'
          ? 1.15
          : u.rarity === 'rare'
            ? 1.05
            : 0.85;
    return { u, weight: base * classBonus };
  });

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
      currentLevel: levels[u.id] ?? 0,
      maxLevel: u.maxLevel,
      accent: u.accent,
      icon: u.icon,
      classTag:
        u.classes && u.classes.length === 1
          ? HERO_CLASS_MAP[u.classes[0]].name
          : u.classes?.length === 2 &&
              u.classes.includes('duelist') &&
              u.classes.includes('warden')
            ? 'Cận chiến'
            : u.classes?.length === 2 &&
                u.classes.includes('pyro') &&
                u.classes.includes('frost')
              ? 'Nguyên tố'
              : u.classes?.length === 2 &&
                  u.classes.includes('ranger') &&
                  u.classes.includes('void')
                ? 'Tầm xa'
                : u.classes?.length === 3
                  ? 'Cơ động'
                  : undefined,
    });
  }

  return picked;
}
