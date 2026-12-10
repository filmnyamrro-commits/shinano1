export type ScreenState =
  | 'INTRO'
  | 'MAIN_MENU'
  | 'CHOOSE_MODE'
  | 'CHOOSE_DIFFICULTY'
  | 'GAMEPLAY'
  | 'GAME_OVER';

export type GameMode = 'PRACTICE' | 'CHALLENGE' | 'TWO_PLAYER';

export type Difficulty = 'EASY' | 'MEDIUM' | 'HARD';

export type MaestroClass =
  | 'BEHIND_SHADOW'
  | 'CHARGING_BULL'
  | 'WHITE_SNIPE'
  | 'FOODIE'
  | 'RETIRED_SAMURAI'
  | 'TALL_ALIEN'
  | 'CHAINSAW_DASHER'
  | 'THE_GOAT';

export type MoveType =
  | 'SHOOT'
  | 'DUNK'
  | 'LAYUP'
  | 'DRIBBLE'
  | 'THREE_POINT'
  | 'SUPER_SHOOT'
  | 'HUSS_HUSS_HUSS'
  | 'SHADOW_PHANTOM'
  | 'BULL_METEOR_DUNK'
  | 'SNIPE_LASER_THREE'
  | 'FOODIE_EAT_BALL'
  | 'FOODIE_FOOD_TOWER'
  | 'SAMURAI_SLICE_BALL'
  | 'ALIEN_BACKUP_UFO'
  | 'ALIEN_BALDY_DUNK'
  | 'ALIEN_CARO_KANN_DESTROYER'
  | 'CHAINSAW_DASH_SAW'
  | 'CHAINSAW_TIME_OUT'
  | 'GOAT_CHEM_CROSS'
  | 'PASS'
  | 'STEAL'
  | 'BLOCK'
  | 'FREE_THROW'
  | 'RECOVER';

export type InjuryType =
  | 'ANKLE_SPRAIN'
  | 'KNEE_STRAIN'
  | 'SHOULDER_JAM'
  | 'BALDY_KICK'
  | 'METEOR_BLAST';

export interface InjuryState {
  type: InjuryType;
  label: string;
  effectSummary: string;
  turnsRemaining: number;
}

export const INJURY_CATALOG: Record<
  InjuryType,
  { label: string; effectSummary: string; turns: number }
> = {
  ANKLE_SPRAIN: {
    label: 'Broken Ankles',
    effectSummary: 'Dunks locked & −2s math clock while ankles heal',
    turns: 2,
  },
  KNEE_STRAIN: {
    label: 'Knee Strain',
    effectSummary: 'Dunks locked & −2s math clock while recovering',
    turns: 2,
  },
  SHOULDER_JAM: {
    label: 'Shoulder Jam',
    effectSummary: 'Dunks locked & −2s math clock until healed',
    turns: 2,
  },
  BALDY_KICK: {
    label: "Baldy's 10x Kick",
    effectSummary: 'Kicked 10 times by 4 Baldys then gently put down! Dunks locked & −2s clock',
    turns: 2,
  },
  METEOR_BLAST: {
    label: 'Meteor Blast',
    effectSummary: 'Hit by Charging Bull meteor explosion! Dunks locked & −2s clock',
    turns: 2,
  },
};

export interface CoachDirective {
  moveId: MoveType;
  moveLabel: string;
  quote: string;
}

export type MathOperator = '+' | '-' | '×' | '÷';

export interface MathQuestion {
  id: string;
  a: number;
  b: number;
  operator: MathOperator;
  prompt: string;
  correctAnswer: number;
  choices: number[];
}

export type PlayerTeam = 'PLAYER_1' | 'PLAYER_2' | 'AI';

export type TurnPhase =
  | 'SELECT_MOVE'
  | 'SOLVE_MATH'
  | 'UFO_PILOT'
  | 'BALDY_BATTLE'
  | 'FEEDBACK_ANIMATING'
  | 'REPLAY'
  | 'OPPONENT_PROMPT'
  | 'AI_THINKING';

export interface MoveDefinition {
  id: MoveType;
  label: string;
  shortDesc: string;
  pointsLabel: string;
  points: number;
  category: 'SCORING' | 'TACTICAL' | 'DEFENSE' | 'SUPER' | 'CLASS_SPECIAL';
}

export interface MaestroDefinition {
  id: MaestroClass;
  name: string;
  role: string;
  specialty: string;
  perkSummary: string;
  specialMoveId: MoveType;
  specialMoveLabel: string;
  jerseyColor: string;
  accentColor: string;
  auraColor: string;
  extraTimeSeconds: number;
  defenderContestPenalty: number; // reduces AI accuracy
  shooterBonusPoints: number; // bonus on 3PT / Super Shoot / Snipe Laser
}

export const MAESTRO_CLASSES: Record<MaestroClass, MaestroDefinition> = {
  BEHIND_SHADOW: {
    id: 'BEHIND_SHADOW',
    name: 'Behind the Shadow',
    role: 'Court Controller',
    specialty: 'Playmaking · Dribble · Pass · Shadow Phantom',
    perkSummary: '+2s extra math timer & unleashes Shadow Phantom decoy fadeaways (3 PTS).',
    specialMoveId: 'SHADOW_PHANTOM',
    specialMoveLabel: 'Shadow Phantom',
    jerseyColor: '#312E81',
    accentColor: '#818CF8',
    auraColor: '#A5B4FC',
    extraTimeSeconds: 2,
    defenderContestPenalty: 0.05,
    shooterBonusPoints: 0,
  },
  CHARGING_BULL: {
    id: 'CHARGING_BULL',
    name: 'Charging Bull',
    role: 'Best Defender',
    specialty: 'Lockdown Defense · Block · Bull Meteor Dunk',
    perkSummary: 'Disrupts AI shots by 20%, blocks high, & drops a Meteor that explodes and injures nearby players.',
    specialMoveId: 'BULL_METEOR_DUNK',
    specialMoveLabel: 'Bull Meteor Dunk',
    jerseyColor: '#991B1B',
    accentColor: '#F59E0B',
    auraColor: '#FBBF24',
    extraTimeSeconds: 0,
    defenderContestPenalty: 0.2,
    shooterBonusPoints: 0,
  },
  WHITE_SNIPE: {
    id: 'WHITE_SNIPE',
    name: 'White Snipe',
    role: 'Best Shooter',
    specialty: 'Deep Range · Three-Point · White Snipe Laser',
    perkSummary: '+1 bonus point on 3-Pointers, Super Shoot & White Snipe Laser (4 PTS).',
    specialMoveId: 'SNIPE_LASER_THREE',
    specialMoveLabel: 'White Snipe Laser',
    jerseyColor: '#E2E8F0',
    accentColor: '#0EA5E9',
    auraColor: '#38BDF8',
    extraTimeSeconds: 0,
    defenderContestPenalty: 0.05,
    shooterBonusPoints: 1,
  },
  FOODIE: {
    id: 'FOODIE',
    name: 'Foodie',
    role: 'Heavyweight Eater',
    specialty: 'Too Fat for Baldy · Eat the Ball · Food Tower Fart Jet',
    perkSummary:
      'Too fat for Baldy to kick! Cuts AI accuracy by 25% & eats the ball or a giant Food Tower to fart-fly into the air (3 PTS)!',
    specialMoveId: 'FOODIE_EAT_BALL',
    specialMoveLabel: 'Eat the Ball & Food Tower',
    jerseyColor: '#DB2777',
    accentColor: '#FBBF24',
    auraColor: '#F472B6',
    extraTimeSeconds: 0,
    defenderContestPenalty: 0.25,
    shooterBonusPoints: 0,
  },
  RETIRED_SAMURAI: {
    id: 'RETIRED_SAMURAI',
    name: 'Retired Samurai',
    role: 'Blade Master',
    specialty: 'Katana Precision · Slice the Ball · Iaido Dash',
    perkSummary:
      '+1s math focus & slices the basketball clean in half with a katana so both halves score (4 PTS)!',
    specialMoveId: 'SAMURAI_SLICE_BALL',
    specialMoveLabel: 'Slice the Ball',
    jerseyColor: '#134E4A',
    accentColor: '#FBBF24',
    auraColor: '#2DD4BF',
    extraTimeSeconds: 1,
    defenderContestPenalty: 0.12,
    shooterBonusPoints: 0,
  },
  TALL_ALIEN: {
    id: 'TALL_ALIEN',
    name: 'Tall Alien',
    role: 'Skyline Blocker',
    specialty: 'Sky-High Block · Back Up UFO · Destroyer of Caro-Kann',
    perkSummary:
      'Towers over the court (−22% AI accuracy), pilots Back Up UFO, fires Mad Baldy Beam, & yells "MY GAMBIT! MY LEGACY!" to destroy the ball (3 PTS)!',
    specialMoveId: 'ALIEN_BACKUP_UFO',
    specialMoveLabel: 'Back Up',
    jerseyColor: '#5B21B6',
    accentColor: '#A3E635',
    auraColor: '#C084FC',
    extraTimeSeconds: 0,
    defenderContestPenalty: 0.22,
    shooterBonusPoints: 0,
  },
  CHAINSAW_DASHER: {
    id: 'CHAINSAW_DASHER',
    name: 'Chainsaw Dasher',
    role: 'Backflip Slasher',
    specialty: 'Turbo Dodge · Dash Saw · Time Out Rage',
    perkSummary:
      'Wields revving chainsaws (−14% AI accuracy), hits Backflip Dash Saw, & triggers Time Out red rage!',
    specialMoveId: 'CHAINSAW_DASH_SAW',
    specialMoveLabel: 'Dash Saw & Time Out',
    jerseyColor: '#9A3412',
    accentColor: '#FACC15',
    auraColor: '#FB923C',
    extraTimeSeconds: 0,
    defenderContestPenalty: 0.14,
    shooterBonusPoints: 0,
  },
  THE_GOAT: {
    id: 'THE_GOAT',
    name: 'The GOAT',
    role: 'Chemical Playmaker',
    specialty: 'Ankle Cross · Teammate Pass · 8 Chemical Reactions',
    perkSummary:
      '+1s math poise, crosses up defenders, & passes to any teammate class to unleash a unique Chemical Reaction (3 PTS)!',
    specialMoveId: 'GOAT_CHEM_CROSS',
    specialMoveLabel: 'GOAT Chemical Cross',
    jerseyColor: '#18181B',
    accentColor: '#FBBF24',
    auraColor: '#FDE047',
    extraTimeSeconds: 1,
    defenderContestPenalty: 0.14,
    shooterBonusPoints: 0,
  },
};

export interface ChemicalReactionDef {
  maestroClass: MaestroClass;
  reactionName: string;
  formula: string;
  description: string;
  primaryColor: string;
  secondaryColor: string;
}

export const CLASS_CHEMICAL_REACTIONS: Record<MaestroClass, ChemicalReactionDef> = {
  BEHIND_SHADOW: {
    maestroClass: 'BEHIND_SHADOW',
    reactionName: 'Cryo-Shadow Mist',
    formula: 'N₂(l) + C → SHADOW FREEZE',
    description: 'Liquid nitrogen mist freezes the lane and spawns cryo shadow clones!',
    primaryColor: '#818CF8',
    secondaryColor: '#38BDF8',
  },
  CHARGING_BULL: {
    maestroClass: 'CHARGING_BULL',
    reactionName: 'Thermite Magma Blast',
    formula: 'Fe₂O₃ + 2Al → 2Fe + Al₂O₃',
    description: 'Molten thermite erupts in a blazing crimson crater blast!',
    primaryColor: '#EF4444',
    secondaryColor: '#F97316',
  },
  WHITE_SNIPE: {
    maestroClass: 'WHITE_SNIPE',
    reactionName: 'Phosphor Laser Flash',
    formula: 'P₄ + 5O₂ → CHEMILUMINESCENCE',
    description: 'Dazzling white-hot phosphor flash locks a laser beam straight onto the rim!',
    primaryColor: '#38BDF8',
    secondaryColor: '#FEF08A',
  },
  FOODIE: {
    maestroClass: 'FOODIE',
    reactionName: 'Mentos & Soda Geyser',
    formula: 'C₆H₁₂O₆ + CO₂↑ → MEGA FIZZ',
    description: 'Pressurized fizz geyser launches Foodie & the ball sky-high!',
    primaryColor: '#F472B6',
    secondaryColor: '#A3E635',
  },
  RETIRED_SAMURAI: {
    maestroClass: 'RETIRED_SAMURAI',
    reactionName: 'Titanium Oxidation Slash',
    formula: 'Ti + O₂ → TiO₂ + SPARKS',
    description: 'White-gold exothermic katana slash splits the air with molten sparks!',
    primaryColor: '#2DD4BF',
    secondaryColor: '#FDE047',
  },
  TALL_ALIEN: {
    maestroClass: 'TALL_ALIEN',
    reactionName: 'Uranium Ionization',
    formula: '²³⁵U + n⁰ → PLASMA FISSION',
    description: 'Radioactive lime plasma levitates the receiver in orbital rings!',
    primaryColor: '#A3E635',
    secondaryColor: '#C084FC',
  },
  CHAINSAW_DASHER: {
    maestroClass: 'CHAINSAW_DASHER',
    reactionName: 'Nitro Combustion',
    formula: '4CH₃NO₂ + 3O₂ → TURBO FLAME',
    description: 'Nitromethane combustion ignites a spinning 360 turbo flame shot!',
    primaryColor: '#FACC15',
    secondaryColor: '#EF4444',
  },
  THE_GOAT: {
    maestroClass: 'THE_GOAT',
    reactionName: '24K Gold Alchemy',
    formula: 'Hg + Pb → 24K Au (GOAT)',
    description: 'Royal alchemy transmutes the basketball into pure glowing championship gold!',
    primaryColor: '#FBBF24',
    secondaryColor: '#FEF08A',
  },
};

export const MAESTRO_LIST: MaestroDefinition[] = [
  MAESTRO_CLASSES.BEHIND_SHADOW,
  MAESTRO_CLASSES.CHARGING_BULL,
  MAESTRO_CLASSES.WHITE_SNIPE,
  MAESTRO_CLASSES.FOODIE,
  MAESTRO_CLASSES.RETIRED_SAMURAI,
  MAESTRO_CLASSES.TALL_ALIEN,
  MAESTRO_CLASSES.CHAINSAW_DASHER,
  MAESTRO_CLASSES.THE_GOAT,
];

export interface TeamStats {
  score: number;
  questionsAttempted: number;
  questionsCorrect: number;
  shotsMade: number;
  threePointersMade: number;
  dunksMade: number;
  freeThrowsMade: number;
  superShootsMade: number;
  stealsMade: number;
  blocksMade: number;
  currentStreak: number;
  bestStreak: number;
}

export interface CourtAnimationEvent {
  id: number;
  actor: PlayerTeam;
  maestroClass: MaestroClass;
  teammateMaestro?: MaestroClass;
  move: MoveType;
  success: boolean;
  pointsScored: number;
  foulAwarded?: boolean;
  injuredActor?: PlayerTeam | null;
  injuredLabel?: string;
  ankleBrokenActor?: PlayerTeam | null;
  baldyKickedActor?: PlayerTeam | null;
  baldyBouncedActor?: PlayerTeam | null;
  meteorInjuredActor?: PlayerTeam | null;
  timeOutVariant?: 'HALF_COURT_SHOT' | 'THROW_AT_BALDY';
  baldyBattleMad?: boolean;
  baldyCloneCount?: number;
  rageRedScreen?: boolean;
  coachCalled?: boolean;
  courtAdvantage?: number;
  isReplay?: boolean;
  bannerText: string;
  bannerTone: 'success' | 'error' | 'info' | 'super';
}

export const DIFFICULTY_CONFIG: Record<
  Difficulty,
  {
    label: string;
    timeSeconds: number;
    operations: string;
    numberRange: string;
    aiAccuracy: number;
    description: string;
  }
> = {
  EASY: {
    label: 'Easy',
    timeSeconds: 15,
    operations: 'Addition & Subtraction',
    numberRange: 'Numbers 1 to 20',
    aiAccuracy: 0.48,
    description: 'Great for warming up with quick addition and subtraction.',
  },
  MEDIUM: {
    label: 'Medium',
    timeSeconds: 12,
    operations: 'Addition, Subtraction & Multiplication',
    numberRange: 'Numbers 1 to 100',
    aiAccuracy: 0.65,
    description: 'Balanced arcade challenge adding times tables up to 100.',
  },
  HARD: {
    label: 'Hard',
    timeSeconds: 8,
    operations: 'All 4 Operations (+, −, ×, ÷)',
    numberRange: 'Larger multi-digit numbers',
    aiAccuracy: 0.82,
    description: 'Fast shot-clock pressure with division and big numbers.',
  },
};

export const MOVES: MoveDefinition[] = [
  {
    id: 'SUPER_SHOOT',
    label: 'Shinano Super Shoot',
    shortDesc: 'Blazing meteor arc signature shot',
    pointsLabel: '3 PTS',
    points: 3,
    category: 'SUPER',
  },
  {
    id: 'HUSS_HUSS_HUSS',
    label: 'Huss Huss Huss',
    shortDesc: '3-question 17s blitz · Breaks opponent ankles + 3 PTS',
    pointsLabel: '3 PTS · 3Q/17s',
    points: 3,
    category: 'SUPER',
  },
  {
    id: 'SHOOT',
    label: 'Shoot',
    shortDesc: 'Mid-range jump shot',
    pointsLabel: '2 PTS',
    points: 2,
    category: 'SCORING',
  },
  {
    id: 'THREE_POINT',
    label: 'Three-Point Shot',
    shortDesc: 'Deep arc from outside the line',
    pointsLabel: '3 PTS',
    points: 3,
    category: 'SCORING',
  },
  {
    id: 'LAYUP',
    label: 'Layup',
    shortDesc: 'Drive close & bank off the glass',
    pointsLabel: '2 PTS',
    points: 2,
    category: 'SCORING',
  },
  {
    id: 'DUNK',
    label: 'Dunk',
    shortDesc: 'Explosive rim-rocking slam',
    pointsLabel: '2 PTS',
    points: 2,
    category: 'SCORING',
  },
  {
    id: 'DRIBBLE',
    label: 'Dribble',
    shortDesc: 'Cross up defender & advance',
    pointsLabel: 'ADVANCE',
    points: 0,
    category: 'TACTICAL',
  },
  {
    id: 'PASS',
    label: 'Pass',
    shortDesc: 'Dish to open teammate in lane',
    pointsLabel: 'ASSIST',
    points: 0,
    category: 'TACTICAL',
  },
  {
    id: 'STEAL',
    label: 'Steal',
    shortDesc: 'Strip ball & win possession',
    pointsLabel: 'TAKEOVER',
    points: 0,
    category: 'DEFENSE',
  },
  {
    id: 'BLOCK',
    label: 'Block',
    shortDesc: 'Swat opponent shot out of mid-air',
    pointsLabel: 'REJECT',
    points: 0,
    category: 'DEFENSE',
  },
];

export const MAESTRO_SPECIAL_MOVES: Record<MaestroClass, MoveDefinition> = {
  BEHIND_SHADOW: {
    id: 'SHADOW_PHANTOM',
    label: 'Shadow Phantom',
    shortDesc: 'Decoy clone step & phantom fadeaway',
    pointsLabel: '3 PTS',
    points: 3,
    category: 'CLASS_SPECIAL',
  },
  CHARGING_BULL: {
    id: 'BULL_METEOR_DUNK',
    label: 'Bull Meteor Dunk',
    shortDesc: 'Spawns a falling meteor that explodes & injures nearby players',
    pointsLabel: '3 PTS + BLAST',
    points: 3,
    category: 'CLASS_SPECIAL',
  },
  WHITE_SNIPE: {
    id: 'SNIPE_LASER_THREE',
    label: 'White Snipe Laser',
    shortDesc: 'Laser crosshair lock & hypersonic arc',
    pointsLabel: '3 PTS',
    points: 3,
    category: 'CLASS_SPECIAL',
  },
  FOODIE: {
    id: 'FOODIE_EAT_BALL',
    label: 'Eat the Ball',
    shortDesc: 'Swallows the basketball whole & burp-blasts it into the hoop!',
    pointsLabel: '3 PTS · CHOMP',
    points: 3,
    category: 'CLASS_SPECIAL',
  },
  RETIRED_SAMURAI: {
    id: 'SAMURAI_SLICE_BALL',
    label: 'Slice the Ball',
    shortDesc: 'Unsheathes a katana to cut the ball in half—both halves swish in!',
    pointsLabel: '4 PTS · 2 HALVES',
    points: 4,
    category: 'CLASS_SPECIAL',
  },
  TALL_ALIEN: {
    id: 'ALIEN_BACKUP_UFO',
    label: 'Back Up',
    shortDesc: 'Summons an alien spaceship you pilot to steal the ball & shoot it into the net!',
    pointsLabel: '3 PTS · PILOT UFO',
    points: 3,
    category: 'CLASS_SPECIAL',
  },
  CHAINSAW_DASHER: {
    id: 'CHAINSAW_DASH_SAW',
    label: 'Dash Saw',
    shortDesc: 'Revs twin chainsaws to dodge past the defender and drain a shot mid-backflip!',
    pointsLabel: '3 PTS · BACKFLIP',
    points: 3,
    category: 'CLASS_SPECIAL',
  },
  THE_GOAT: {
    id: 'GOAT_CHEM_CROSS',
    label: 'GOAT Chemical Cross',
    shortDesc:
      'Crosses defender & whips the ball to a teammate—triggering their class Chemical Reaction!',
    pointsLabel: '3 PTS · CHEM RXN',
    points: 3,
    category: 'CLASS_SPECIAL',
  },
};

export const ALIEN_MAD_BALDY_MOVE: MoveDefinition = {
  id: 'ALIEN_BALDY_DUNK',
  label: 'Mad Baldy Beam',
  shortDesc: 'Fires an alien beam that makes Baldy furious so he dunks the ball for you!',
  pointsLabel: '3 PTS · BALDY DUNK',
  points: 3,
  category: 'CLASS_SPECIAL',
};

export const ALIEN_CARO_KANN_MOVE: MoveDefinition = {
  id: 'ALIEN_CARO_KANN_DESTROYER',
  label: 'Destroyer of Caro-Kann',
  shortDesc: 'Yells "MY GAMBIT! MY LEGACY!" and shatters the basketball into blazing shards!',
  pointsLabel: '3 PTS · SHATTER',
  points: 3,
  category: 'CLASS_SPECIAL',
};

export const CHAINSAW_TIME_OUT_MOVE: MoveDefinition = {
  id: 'CHAINSAW_TIME_OUT',
  label: 'Time Out',
  shortDesc:
    'Turns screen RED! Half-court shot OR throws opponent at Baldy (overusing summons Baldy clones!)',
  pointsLabel: '3 PTS · RAGE',
  points: 3,
  category: 'CLASS_SPECIAL',
};

export const FOODIE_TOWER_MOVE: MoveDefinition = {
  id: 'FOODIE_FOOD_TOWER',
  label: 'Food Tower Fart Jet',
  shortDesc: 'Builds a giant tower of food, eats it all & rockets into the air by fart!',
  pointsLabel: '3 PTS · FART JET',
  points: 3,
  category: 'CLASS_SPECIAL',
};

export const RECOVER_MOVE: MoveDefinition = {
  id: 'RECOVER',
  label: 'Trainer Recovery',
  shortDesc: 'Ice & stretch to heal injury + advance',
  pointsLabel: 'HEAL',
  points: 0,
  category: 'TACTICAL',
};

export function getMoveDefinition(moveId: MoveType): MoveDefinition | undefined {
  if (moveId === 'RECOVER') return RECOVER_MOVE;
  if (moveId === 'FOODIE_FOOD_TOWER') return FOODIE_TOWER_MOVE;
  if (moveId === 'ALIEN_BALDY_DUNK') return ALIEN_MAD_BALDY_MOVE;
  if (moveId === 'ALIEN_CARO_KANN_DESTROYER') return ALIEN_CARO_KANN_MOVE;
  if (moveId === 'CHAINSAW_TIME_OUT') return CHAINSAW_TIME_OUT_MOVE;
  return (
    MOVES.find((m) => m.id === moveId) ??
    Object.values(MAESTRO_SPECIAL_MOVES).find((m) => m.id === moveId)
  );
}
