// The owner's art, copied unchanged (tiles and traps cut from the owner's sheets; enemies cut
// from their backgrounds and scaled down evenly). Never redrawn, recoloured or stretched.
import reaperWalk from './art/reaper/walk_sheet.png';
import reaperRun from './art/reaper/run_sheet.png';
import reaperJump from './art/reaper/jump_sheet.png';
import reaperAttack from './art/reaper/attack_sheet.png';
import reaperCombo from './art/reaper/combo_skill_sheet.png';
import ghostFloat from './art/enemies/ghost_float.png';
import ghostNear from './art/enemies/ghost_near.png';
import ghostLong from './art/enemies/ghost_long.png';
import ghostFireball from './art/enemies/ghost_fireball.png';
import monsterNear from './art/enemies/monster_near.png';
import monsterLong from './art/enemies/monster_long.png';
import monsterFireball from './art/enemies/monster_fireball.png';
import floorLeft from './art/tiles/floor_left.png';
import floorMid from './art/tiles/floor_mid_b.png';
import floorRight from './art/tiles/floor_right.png';
import wallPlain from './art/tiles/wall_plain.png';
import wallGate from './art/tiles/wall_gate.png';
import wallArch from './art/tiles/wall_arch.png';
import wallBalcony from './art/tiles/wall_balcony.png';
import wallStairs from './art/tiles/wall_stairs.png';
import torch from './art/tiles/torch_wall.png';
import cage from './art/tiles/cage.png';
import lantern from './art/tiles/lantern.png';
import chandelier from './art/tiles/chandelier.png';
import chain from './art/tiles/chain.png';
import spikes from './art/traps/spikes_big.png';
import spikesLow from './art/traps/spikes_mid.png';
import saw from './art/traps/saw.png';
import fire from './art/traps/fire.png';
import acid from './art/traps/acid.png';
import beartrap from './art/traps/beartrap.png';
import archerWalk from './art/archer/walk_sheet.png';
import archerRun from './art/archer/run_sheet.png';
import archerJump from './art/archer/jump_sheet.png';
import archerAttack from './art/archer/attack_sheet.png';
import archerCombo from './art/archer/combo_skill_sheet.webp';
import fxArrow from './art/fx/arrow.png';
import fxArrowCombo from './art/fx/arrow_combo.png';
import fxSlash from './art/fx/slash.png';
import portraitArcher from './art/portraits/archer.webp';
import portraitAssassin from './art/portraits/assassin.webp';
import portraitMage from './art/portraits/mage.webp';
import portraitReaper from './art/portraits/reaper.webp';
import portraitTank from './art/portraits/tank.webp';

export type HeroId = 'reaper' | 'archer' | 'assassin' | 'mage' | 'tank';

export interface HeroSheets {
  walk: string;
  run: string;
  jump: string;
  attack: string;
  combo: string;
  /** The attack that flies to a monster (cut from the attack and combo frames). */
  shot: Effect;
  comboShot: Effect;
}

export interface Effect {
  src: string;
  w: number;
  h: number;
}

export const REAPER: HeroSheets = {
  walk: reaperWalk,
  run: reaperRun,
  jump: reaperJump,
  attack: reaperAttack,
  combo: reaperCombo,
  shot: { src: fxSlash, w: 105 * 0.8, h: 208 * 0.8 },
  comboShot: { src: fxSlash, w: 105 * 1.2, h: 208 * 1.2 },
};

/** Heroes in the picker. Only heroes with frames can play; the rest wait for theirs. */
export const HEROES: readonly { id: HeroId; portrait: string; sheets: HeroSheets | null }[] = [
  {
    id: 'reaper',
    portrait: portraitReaper,
    sheets: REAPER,
  },
  {
    id: 'archer',
    portrait: portraitArcher,
    sheets: {
      walk: archerWalk,
      run: archerRun,
      jump: archerJump,
      attack: archerAttack,
      combo: archerCombo,
      shot: { src: fxArrow, w: 67 * 1.4, h: 45 * 1.4 },
      comboShot: { src: fxArrowCombo, w: 169 * 0.55, h: 378 * 0.55 },
    },
  },
  { id: 'assassin', portrait: portraitAssassin, sheets: null },
  { id: 'mage', portrait: portraitMage, sheets: null },
  { id: 'tank', portrait: portraitTank, sheets: null },
];

/** Traps on the road and the spikes at the bottom of pits: [image, width, height]. */
export const TRAPS = {
  spikes: { src: spikes, w: 114, h: 100 },
  saw: { src: saw, w: 134, h: 60 },
  fire: { src: fire, w: 98, h: 134 },
  acid: { src: acid, w: 85, h: 74 },
  beartrap: { src: beartrap, w: 88, h: 77 },
} as const;
export const PIT_SPIKES = { src: spikesLow, w: 114, h: 76 };

/** Enemy sheets (4 frames of 300 × 300, cut from their backgrounds and scaled down evenly).
 * The art faces right; the game turns it to face the hero. */
export const ENEMY = {
  ghost: {
    idle: ghostFloat,
    near: ghostNear,
    long: ghostLong,
    fireball: { src: ghostFireball, w: 100, h: 81 },
  },
  monster: {
    // No standing sheet yet: the first frame of the fire attack stands in.
    idle: monsterLong,
    near: monsterNear,
    long: monsterLong,
    fireball: { src: monsterFireball, w: 88, h: 111 },
  },
} as const;

/** Floor pieces: [image, width, height] at their own size in the sheet. */
export const FLOOR = {
  left: { src: floorLeft, w: 123, h: 260 },
  /** Drawn every `step` px: the last 41 px hold a dark wedge from the sheet. */
  mid: { src: floorMid, w: 281, h: 260, step: 240 },
  right: { src: floorRight, w: 123, h: 260 },
} as const;

/** Back-wall pieces, all about 290 × 293. Plain walls come most often. */
export const WALLS = [
  wallPlain,
  wallPlain,
  wallGate,
  wallPlain,
  wallArch,
  wallPlain,
  wallBalcony,
  wallPlain,
  wallStairs,
] as const;
export const WALL_SIZE = { w: 290, h: 293 };

/** Hanging and wall decorations: [image, width, height]. */
export const DECOR = {
  torch: { src: torch, w: 69, h: 122 },
  cage: { src: cage, w: 67, h: 174 },
  lantern: { src: lantern, w: 65, h: 153 },
  chandelier: { src: chandelier, w: 146, h: 157 },
  chain: { src: chain, w: 17, h: 83 },
} as const;
