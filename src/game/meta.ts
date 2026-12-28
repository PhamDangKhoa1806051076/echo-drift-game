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
    role: 'XẠ THỦ TẦM XA',
    attack: 'bow',
    attackName: 'Cung Giương Lực',
    attackDescription:
      'Người duy nhất bắn cung liên tục. Đứng yên để giương cung — tên càng căng càng mạnh (+75% ST) và xuyên thêm quái.',
    echoNote: 'Bóng Echo bắn lại đúng mũi tên mạnh nhất vừa giương.',
    tagline: 'Linh hoạt giữa né tránh, đứng vững giương cung và dư chấn Echo.',
    lore: 'Người cuối cùng mang đèn đồng hồ cát cổ bước xuống sân đá Ashen Ruins.',
    accent: '#66c4b5',
    unlockCost: 0,
    skill: {
      name: 'Mưa Tên Echo',
      icon: '✦',
      cooldown: 7,
      description: 'Bắn tung 8 tia năng lượng xung quanh, đẩy lùi vòng vây.',
    },
    stats: [
      { label: 'Máu', value: '100', pct: 68 },
      { label: 'Giáp', value: '45', pct: 52 },
      { label: 'Nhịp đánh', value: '3.1/s', pct: 66 },
      { label: 'Sát thương', value: '20–35', pct: 68 },
      { label: 'Tầm đánh', value: 'Xa', pct: 95 },
    ],
    apply: (p: Player) => {
      p.maxShieldHp = 45;
      p.shieldHp = 45;
    },
  },
  {
    id: 'duelist',
    name: 'Ashen Duelist',
    title: 'Kiếm Khách Tro Tàn',
    role: 'CẬN CHIẾN LIÊN HOÀN',
    attack: 'blades',
    attackName: 'Song Đao 3 Nhịp',
    attackDescription:
      'Chém vòng cung tầm gần theo chuỗi 3 nhát — nhát thứ 3 xoay 360° phá đạn địch. Chém trúng hồi lượt Dash nhanh hơn.',
    echoNote: 'Lướt xuyên qua quái là chém; bóng Echo xoay kiếm kết liễu.',
    tagline: 'Áp sát liên hoàn, chém phá đạn và lướt Echo không ngừng nghỉ.',
    lore: 'Chém xuyên màn tro bụi bằng song đao linh hồn và bước lướt không ngừng nghỉ.',
    accent: '#d96f66',
    unlockCost: 0,
    skill: {
      name: 'Bán Nguyệt Trảm',
      icon: '⚔',
      cooldown: 6,
      description: 'Chém vòng rộng trước mặt gây sát thương lớn và phá đạn địch.',
    },
    stats: [
      { label: 'Máu', value: '88', pct: 58 },
      { label: 'Giáp', value: '50', pct: 58 },
      { label: 'Nhịp đánh', value: '3.4/s', pct: 84 },
      { label: 'Sát thương', value: '26–38', pct: 76 },
      { label: 'Tầm đánh', value: 'Gần', pct: 34 },
    ],
    apply: (p: Player) => {
      p.maxHp = 88;
      p.hp = 88;
      p.maxShieldHp = 50;
      p.shieldHp = 50;
      p.armor = 0.08;
      p.damage = Math.round(p.damage * 1.3);
      p.fireRate *= 1.1;
      p.pierce += 1;
      p.dashMaxCooldown = Math.max(0.85, p.dashMaxCooldown * 0.8);
      p.speed *= 1.09;
    },
  },
  {
    id: 'warden',
    name: 'Gilded Warden',
    title: 'Hộ Vệ Hoàng Kim',
    role: 'CHÙY & KHIÊN CHẶN',
    attack: 'hammer',
    attackName: 'Nện Chùy & Khiên',
    attackDescription:
      'Nện chùy diện rộng trước mặt, xuyên giáp Bruiser. Khiên trước mặt phản đạn địch — chặn đủ 3 phát cú nện kế nổ cực lớn.',
    echoNote: 'Bóng Echo khiêu khích quái lao vào mình trước khi phát nổ.',
    tagline: 'Máu trâu, chặn phản đạn trước mặt và nện chùy sấm rền gom quái.',
    lore: 'Đứng vững giữa cơn sóng quái bằng khiên ánh kim và dư chấn sấm rền.',
    accent: '#e0b35a',
    unlockCost: 0,
    skill: {
      name: 'Khiên Thần Vệ',
      icon: '🛡',
      cooldown: 9,
      description: 'Bất tử 1.8s và phát sóng đẩy lùi toàn bộ quái + xóa sạch đạn.',
    },
    stats: [
      { label: 'Máu', value: '150', pct: 98 },
      { label: 'Giáp', value: '85', pct: 96 },
      { label: 'Nhịp đánh', value: '1.5/s', pct: 36 },
      { label: 'Sát thương', value: '42', pct: 88 },
      { label: 'Tầm đánh', value: 'Vừa', pct: 48 },
    ],
    apply: (p: Player) => {
      p.maxHp = 150;
      p.hp = 150;
      p.maxShieldHp = 85;
      p.shieldHp = 85;
      p.armor = 0.16;
      p.damage = Math.round(p.damage * 2.1);
      p.fireRate *= 0.48;
      p.echoDamageMultiplier += 0.3;
      p.echoRadiusMultiplier += 0.22;
      p.speed *= 0.94;
    },
  },
  {
    id: 'pyro',
    name: 'Ember Pyromancer',
    title: 'Pháp Sư Tro Lửa',
    role: 'VÙNG CHÁY LAN',
    attack: 'fireball',
    attackName: 'Cầu Lửa Vũng Cháy',
    attackDescription:
      'Ném cầu lửa nổ lan để lại vũng cháy trên sàn 3.2s. Quái chết khi đang cháy sẽ phát nổ lan lửa sang con bên cạnh.',
    echoNote: 'Lướt để lại vệt lửa dưới chân; bóng Echo ném thêm cầu lửa.',
    tagline: 'Biến sân đá thành biển lửa — đặc biệt khắc chế bầy Swarm đông đúc.',
    lore: 'Triệu hồi ngọn lửa từ đáy Lò Rèn Cổ Đại, biến bầy quái thành tro tàn.',
    accent: '#e07a38',
    unlockCost: 0,
    skill: {
      name: 'Vòng Thiên Thạch',
      icon: '🔥',
      cooldown: 8,
      description: 'Phóng nổ vòng lửa xung quanh và thiêu đốt mọi quái trong tầm.',
    },
    stats: [
      { label: 'Máu', value: '92', pct: 60 },
      { label: 'Giáp', value: '25', pct: 28 },
      { label: 'Nhịp đánh', value: '1.9/s', pct: 46 },
      { label: 'Sát thương', value: '25+Cháy', pct: 82 },
      { label: 'Tầm đánh', value: 'Xa', pct: 76 },
    ],
    apply: (p: Player) => {
      p.maxHp = 92;
      p.hp = 92;
      p.maxShieldHp = 25;
      p.shieldHp = 25;
      p.damage = Math.round(p.damage * 1.25);
      p.fireRate *= 0.62;
      p.splashRadius = 60;
      p.burnOnHit = 2.8;
    },
  },
  {
    id: 'frost',
    name: 'Frost Alchemist',
    title: 'Giả Kim Băng Giá',
    role: 'ĐẶT BẪY ĐÓNG BĂNG',
    attack: 'flask',
    attackName: 'Bình Băng Bẫy',
    attackDescription:
      'Đặt tối đa 3 bình băng xuống sàn — quái lại gần sẽ vỡ nổ lạnh. Trúng 2 lần sẽ ĐÓNG BĂNG cứng, đánh vỡ văng mảnh băng.',
    echoNote: 'Bóng Echo hóa trụ băng chặn đường và làm lạnh quái chạm vào.',
    tagline: 'Dụ bầy quái vào bẫy băng rồi phá tan từng mảng bằng cú nổ giòn.',
    lore: 'Chiết xuất sương giá vĩnh cửu từ Hầm Mộ Băng để giam cầm mọi sinh vật.',
    accent: '#7cc4e8',
    unlockCost: 160,
    skill: {
      name: 'Độ Không Tuyệt Đối',
      icon: '❄',
      cooldown: 9.5,
      description: 'Đóng băng làm chậm mạnh mọi quái xung quanh trong 3.2s.',
    },
    stats: [
      { label: 'Máu', value: '105', pct: 72 },
      { label: 'Giáp', value: '55', pct: 64 },
      { label: 'Nhịp đánh', value: '1.7/s', pct: 42 },
      { label: 'Sát thương', value: '28+Vỡ', pct: 74 },
      { label: 'Tầm đánh', value: 'Bẫy', pct: 62 },
    ],
    apply: (p: Player) => {
      p.maxHp = 105;
      p.hp = 105;
      p.maxShieldHp = 55;
      p.shieldHp = 55;
      p.armor = 0.06;
      p.damage = Math.round(p.damage * 1.4);
      p.fireRate *= 0.56;
      p.slowOnHit = 2.1;
      p.speed *= 1.03;
    },
  },
  {
    id: 'void',
    name: 'Void Stalker',
    title: 'Sát Thủ Hư Không',
    role: 'ẤN KÝ & ĐỔI CHỖ',
    attack: 'dagger',
    attackName: 'Phi Dao Ấn Ký',
    attackDescription:
      'Phi dao gắn Ấn Hư Không lên quái. Lướt xuyên qua quái có ấn sẽ KÍCH NỔ chắc chắn chí mạng và hồi ngay 0.25s Dash.',
    echoNote: 'Bấm SPACE lần nữa khi Echo còn sống để đổi chỗ tức thì.',
    tagline: 'Đánh dấu nhiều mục tiêu, lướt một đường nổ tung và ảo ảnh đổi vị trí.',
    lore: 'Ẩn mình giữa khe nứt thời gian, chỉ xuất hiện để tung đòn kết liễu.',
    accent: '#b494e8',
    unlockCost: 240,
    skill: {
      name: 'Hố Đen Thời Gian',
      icon: '◉',
      cooldown: 8.5,
      description: 'Kéo toàn bộ quái gần đó tụ lại và gây bùng nổ chí mạng.',
    },
    stats: [
      { label: 'Máu', value: '82', pct: 52 },
      { label: 'Giáp', value: '0', pct: 4 },
      { label: 'Nhịp đánh', value: '3.4/s', pct: 80 },
      { label: 'Sát thương', value: '22+Ấn', pct: 86 },
      { label: 'Tầm đánh', value: 'Vừa-Xa', pct: 72 },
    ],
    apply: (p: Player) => {
      p.maxHp = 82;
      p.hp = 82;
      p.maxShieldHp = 0;
      p.shieldHp = 0;
      p.damage = Math.round(p.damage * 1.1);
      p.fireRate *= 1.1;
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

export function getTotalHeroUnlockSpent(unlockedClasses: HeroClassId[]): number {
  let total = 0;
  for (const id of unlockedClasses) {
    total += HERO_CLASS_MAP[id]?.unlockCost ?? 0;
  }
  return total;
}

export function getTotalShardsSpent(
  unlockedClasses: HeroClassId[],
  metaLevels: Record<MetaUpgradeId, number>
): number {
  return getTotalHeroUnlockSpent(unlockedClasses) + getTotalMetaSpent(metaLevels);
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
