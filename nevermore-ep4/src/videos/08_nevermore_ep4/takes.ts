// Nevermore Ep4 camera: 8 angle wajib Ihsan + shot tambahan, angle sama tak berurutan.
// Subject = pos:x,y,z,r literal (karakter dirender di set.tsx, pola Ep3).
import {K, type Take, type Kick, type Whip, type Flash, type Props} from '../../engine/camera/takes_api';
import {SHOT_REAL as R} from './timeline';
export const PROPS: Props = {};
export const TAKES: Take[] = [
  {name: 's01', why: 'Cold open medium-wide Ten gosong sepatu satu pegang peta', keys: [K(R.s01, ['pos:0,1.05,0,1.15'], 'MS', -14, 6, 46, {push: 1.07})]},
  {name: 's02', why: 'MCU Ten gosong deadpan lima hari lalu', keys: [K(R.s02, ['pos:0,1.38,0,0.62'], 'MCU', 10, 4, 44, {push: 1.10})]},
  {name: 's03', why: 'ANGLE 1 wide hutan kabut death knight raksasa Ten kecil', keys: [K(R.s03, ['pos:0.85,1.85,-0.6,2.15'], 'WS', -8, 7, 50, {push: 1.06})]},
  {name: 's04', why: 'MCU cicilan Ten sok yakin lutut death knight gemetar', keys: [K(R.s04, ['pos:-0.9,1.35,0.4,0.85'], 'MCU', 16, 3, 44, {push: 1.10})]},
  {name: 's05', why: 'ANGLE 2 low angle ogre setinggi menara', keys: [K(R.s05, ['pos:6.9,2.15,-0.5,2.0'], 'FS', -12, -7, 52, {push: 1.08})]},
  {name: 's06', why: 'Medium Ten bertanya sudah sarapan', keys: [K(R.s06, ['pos:5.9,1.15,0.5,1.05'], 'MS', 14, 5, 46, {push: 1.08})]},
  {name: 's07', why: 'MCU ogre sedih menangis', keys: [K(R.s07, ['pos:7.6,3.75,-1.4,1.05'], 'MCU', -10, 2, 44, {push: 1.10})]},
  {name: 's08', why: 'Wide profil Ten melayang tembus tiga pohon', keys: [K(R.s08, ['pos:10.4,1.65,0,2.15'], 'FS', 4, 6, 50, {push: 1.05})]},
  {name: 's09', why: 'ANGLE 3 high angle sepuluh bandit mengepung Ten', keys: [K(R.s09, ['pos:16,0.85,0,2.5'], 'FS', 0, 54, 50, {push: 1.07})]},
  {name: 's10', why: 'Close-up insert kantong satu koin setengah roti', keys: [K(R.s10, ['pos:16,1.0,0.65,0.78'], 'CU', -8, 8, 42, {push: 1.12, ecu: true})]},
  {name: 's11', why: 'MCU bos bandit iba tambah dua koin', keys: [K(R.s11, ['pos:16.42,1.28,-0.25,1.02'], 'MCU', -14, 4, 44, {push: 1.10})]},
  {name: 's12', why: 'ANGLE 4 tracking Ten lari ke gerbang ELF INTOWN', keys: [
    K(R.s12, ['pos:20.6,1.05,0.6,1.3'], 'FS', 20, 5, 48, {push: 1.0}),
    K(R.s12 + 1.35, ['pos:21.7,1.05,0.6,1.3'], 'FS', 18, 5, 48, {move: 'dolly', dur: 1.35, push: 1.03}),
    K(R.s12 + 2.7, ['pos:22.8,1.05,0.6,1.3'], 'FS', 16, 5, 48, {move: 'dolly', dur: 1.35, push: 1.06})]},
  {name: 's13', why: 'ANGLE 5 POV ujung panah melesat ke wajah Ten langit penuh panah', keys: [K(R.s13, ['pos:24.2,1.45,0.4,0.95'], 'MCU', 0, 3, 48, {push: 1.18, ecu: true})]},
  {name: 's14', why: 'ANGLE 6 ECU mata biru ke merah rambut memanjang', keys: [K(R.s14, ['pos:24.2,1.40,0.4,0.60'], 'ECU', -6, 2, 40, {push: 1.16, ecu: true})]},
  {name: 's15', why: 'ANGLE 7 orbit 360 panah membeku di udara sup beku', keys: [
    K(R.s15, ['pos:24.2,1.25,0.4,1.62'], 'FS', -72, 10, 50, {push: 1.0}),
    K(R.s15 + 1.3, ['pos:24.2,1.25,0.4,1.62'], 'FS', 0, 12, 50, {move: 'arc', dur: 1.3, push: 1.04}),
    K(R.s15 + 2.6, ['pos:24.2,1.25,0.4,1.62'], 'FS', 74, 10, 50, {move: 'arc', dur: 1.3, push: 1.08})]},
  {name: 's16', why: 'Medium dark elf dan elf sup ikut beku', keys: [K(R.s16, ['pos:26.85,1.05,-0.6,1.08'], 'MS', 12, 6, 46, {push: 1.08})]},
  {name: 's17', why: 'MCU Aduh panah beku jatuh kena kepala mode serius mati', keys: [K(R.s17, ['pos:24.2,1.35,0.4,0.8'], 'MCU', 14, 5, 44, {push: 1.10})]},
  {name: 's18', why: 'ANGLE 8a dutch angle pintu pohon raksasa terbuka Merlin keluar', keys: [K(R.s18, ['pos:28.05,1.45,-1.35,1.78'], 'FS', -10, 4, 50, {push: 1.08, roll: 14, roll1: -8})]},
  {name: 's19', why: 'ANGLE 8b over-the-shoulder bahu Merlin menatap Ten', keys: [K(R.s19, ['pos:27.1,1.25,-0.2,1.55'], 'MS', -16, 5, 46, {push: 1.07})]},
  {name: 's20', why: 'Two-shot profil Ten Merlin sparring', keys: [K(R.s20, ['pos:27.5,1.2,-0.5,1.65'], 'MS', 0, 5, 46, {push: 1.07})]},
  {name: 's21', why: 'MCU gas Ten semangat', keys: [K(R.s21, ['pos:26.7,1.35,-0.4,0.8'], 'MCU', -12, 4, 44, {push: 1.12})]},
  {name: 's22', why: 'Wide elf berkemas dark elf ukur badan peti mati', keys: [K(R.s22, ['pos:27.25,1.25,-0.95,2.35'], 'FS', 6, 8, 52, {push: 1.06})]},
  {name: 's23', why: 'Low angle jentik Merlin bulan turun atas kepala Ten', keys: [K(R.s23, ['pos:27.35,2.15,-0.4,2.0'], 'FS', -8, -7, 54, {push: 1.07})]},
  {name: 's24', why: 'ECU keringat sebesar semangka Ten senyum kaku', keys: [K(R.s24, ['pos:26.85,1.42,-0.2,0.62'], 'ECU', 10, 3, 42, {push: 1.12, ecu: true})]},
  {name: 's25', why: 'Title card BERSAMBUNG NEVERMORE EPISODE 4 SAMBUTAN SERIBU PANAH', keys: [K(R.s25, ['pos:0,2.2,-1,1.9'], 'WS', 0, 5, 42, {push: 1.07})]},
];
export const KICKS: Kick[] = []; export const WHIPS: Whip[] = []; export const FLASHES: Flash[] = [];
