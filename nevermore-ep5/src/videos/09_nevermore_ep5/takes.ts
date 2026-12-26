// Nevermore Ep5 camera: 8 angle wajib berurutan + shot tambahan, angle sama tak berurutan.
// Subject = pos:x,y,z,r literal (karakter dirender di set.tsx, pola Ep4).
import {K, type Take, type Kick, type Whip, type Flash, type Props} from '../../engine/camera/takes_api';
import {SHOT_REAL as R} from './timeline';
export const PROPS: Props = {};
export const TAKES: Take[] = [
  {name: 's01', why: 'ANGLE 1 ECU penjaga dark elf platform panik terkejut', keys: [K(R.s01, ['pos:28.35,4.38,-2.55,0.48'], 'ECU', 6, 2, 42, {push: 1.10, ecu: true})]},
  {name: 's02', why: 'Medium crowd platform terkesiap peti mati digeser mendekat', keys: [K(R.s02, ['pos:29.9,1.15,-0.7,1.65'], 'MS', 14, 6, 48, {push: 1.07})]},
  {name: 's03', why: 'ANGLE 2 wide arena sparring Elfintown Ten sok yakin vs Merlin santai', keys: [K(R.s03, ['pos:26.5,1.25,-0.4,2.05'], 'WS', -6, 5, 52, {push: 1.06})]},
  {name: 's04', why: 'MCU Ten sok yakin senyum memudar', keys: [K(R.s04, ['pos:25.3,1.35,-0.2,0.78'], 'MCU', 12, 4, 44, {push: 1.10})]},
  {name: 's05', why: 'ANGLE 3 low angle Merlin aura membesar sandal tidur cangkir teh', keys: [K(R.s05, ['pos:27.7,1.25,-0.6,1.05'], 'FS', -14, -9, 52, {push: 1.10})]},
  {name: 's06', why: 'ANGLE 4 CU Ten keringat panik menetes', keys: [K(R.s06, ['pos:25.3,1.38,-0.2,0.60'], 'CU', -10, 3, 42, {push: 1.12, ecu: true})]},
  {name: 's07', why: 'ANGLE 5 dutch angle gerbang Elfintown terkunci rantai gembok', keys: [K(R.s07, ['pos:25.0,1.45,-2.6,1.9'], 'FS', 16, 5, 50, {push: 1.08, roll: 13, roll1: -7})]},
  {name: 's08', why: 'Two-shot profil Ten Merlin di lingkaran arena', keys: [K(R.s08, ['pos:26.5,1.2,-0.4,1.35'], 'MS', 18, 5, 46, {push: 1.07})]},
  {name: 's09', why: 'ANGLE 6 over-the-shoulder Merlin menantang Ten', keys: [K(R.s09, ['pos:26.1,1.2,0.1,1.5'], 'MS', -14, 6, 46, {push: 1.08})]},
  {name: 's10', why: 'MCU Merlin seruput teh lingkaran sihir mulai menyala', keys: [K(R.s10, ['pos:27.7,1.35,-0.6,0.85'], 'MCU', -16, 4, 44, {push: 1.10})]},
  {name: 's11', why: 'ANGLE 7 orbit lingkaran sihir Ten vs Merlin rune menyala', keys: [
    K(R.s11, ['pos:26.5,1.15,-0.4,2.05'], 'FS', -68, 10, 50, {push: 1.0}),
    K(R.s11 + 1.55, ['pos:26.5,1.15,-0.4,2.05'], 'FS', 0, 12, 50, {move: 'arc', dur: 1.55, push: 1.04}),
    K(R.s11 + 3.1, ['pos:26.5,1.15,-0.4,2.05'], 'FS', 68, 10, 50, {move: 'arc', dur: 1.55, push: 1.08})]},
  {name: 's12', why: 'High angle crowd platform bersorak dark elf ukur peti mati', keys: [K(R.s12, ['pos:26.9,0.9,-0.3,2.85'], 'FS', 8, 52, 52, {push: 1.06})]},
  {name: 's13', why: 'CU Ten keringat besar lutut gemetar', keys: [K(R.s13, ['pos:25.3,1.35,-0.2,0.72'], 'CU', 14, 3, 42, {push: 1.12, ecu: true})]},
  {name: 's14', why: 'Low angle Merlin raksasa aura bulan rendah di belakang', keys: [K(R.s14, ['pos:27.7,1.4,-0.6,1.35'], 'FS', -18, -8, 54, {push: 1.08})]},
  {name: 's15', why: 'ANGLE 8 ECU mata Ten kedip merah sesaat freeze cliffhanger', keys: [K(R.s15, ['pos:25.3,1.36,-0.2,0.44'], 'ECU', -6, 2, 40, {push: 1.10, ecu: true})]},
  {name: 's16', why: 'Title card BERSAMBUNG NEVERMORE EPISODE 5 TEN VS ARCHMAGE MERLIN', keys: [K(R.s16, ['pos:0,2.2,-1,1.9'], 'WS', 0, 5, 42, {push: 1.07})]},
];
export const KICKS: Kick[] = []; export const WHIPS: Whip[] = []; export const FLASHES: Flash[] = [];
