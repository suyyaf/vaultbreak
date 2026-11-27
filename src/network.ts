import { GameMode, ZombieKind } from './modes';
import { AcidProjectile, GrenadeState } from './equipment';
import { PerkId } from './perks';

export interface EnemyState {
  id: number;
  x: number;
  z: number;
  yaw: number;
  health: number;
  alive: boolean;
  stage: number;
  boss: boolean;
  zombie: boolean;
  kind: ZombieKind | 'soldier';
  windupUntil: number;
}

export interface PlayerState {
  id: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  downed: boolean;
  reviveProgress: number;
  kills: number;
  health: number;
  perk: PerkId;
}

export interface WorldState {
  room: string;
  players: PlayerState[];
  enemies: EnemyState[];
  elapsed: number;
  ended: 'won' | 'lost' | null;
  stage: number;
  supplies: number[];
  mode: GameMode;
  wave: number;
  nextWaveAt: number;
  grenades: GrenadeState[];
  acid: AcidProjectile[];
}

export type ServerMessage =
  | { type: 'joined'; id: string; room: string }
  | { type: 'state'; state: WorldState }
  | { type: 'hit'; killed: boolean }
  | { type: 'damaged'; health: number }
  | { type: 'notice'; message: string }
  | { type: 'equipment'; grenades: number; medkits?: number }
  | { type: 'explosion'; x: number; y: number; z: number }
  | { type: 'error'; message: string };
