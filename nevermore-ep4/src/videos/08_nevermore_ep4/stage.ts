// Nevermore Ep4 staging: karakter Roblox dirender di set.tsx (pola 02_roblox_midnight),
// stage engine kosong supaya gates fokus ke kamera/subjek.
import {TOTAL, shotAt, type V3} from '../../engine/core/clock';
import {PersonP} from '../../engine/chars/rig';
import type {CarP, MeterP, Things} from '../../engine/kits/downtown/street';
import type {CartP} from '../../engine/kits/grocery/store';
import type {RobloxP} from '../../engine/chars/roblox';
export {TOTAL, shotAt};
export type Stage = {people: PersonP[]; carts: CartP[]; extra: string[]; cars: CarP[]; meters: MeterP[]; things: Things; clock: number; nStoryCars: number};
export function stage(f: number): Stage {
  return {people: [], carts: [], extra: [], cars: [], meters: [], things: {}, clock: 10 + f / 30 / 240, nStoryCars: 0};
}
export function ROBLOX(_f: number): RobloxP[] { return []; }
