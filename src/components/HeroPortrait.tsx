import { heroArtUrl } from '../game/assets';
import { HERO_CLASS_MAP } from '../game/meta';
import type { HeroClassId } from '../game/types';

interface HeroPortraitProps {
  id: HeroClassId;
  size?: number;
  locked?: boolean;
}

/** Round close-up of a hero's face, cut from the full-body picture. */
export function HeroPortrait({ id, size = 48, locked = false }: HeroPortraitProps) {
  const hero = HERO_CLASS_MAP[id];
  return (
    <span
      role="img"
      aria-label={hero.name}
      className={`hero-portrait ${locked ? 'hero-img--locked' : ''}`}
      style={{
        width: size,
        height: size,
        borderColor: hero.accent,
        backgroundImage: `url(${heroArtUrl(id)})`,
      }}
    />
  );
}
