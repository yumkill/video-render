// Nevermore Ep3 camera: 9 angle berbeda permintaan Ihsan + variasi shot tambahan.
import {K, type Take, type Kick, type Whip, type Flash, type Props} from '../../engine/camera/takes_api';
import {SHOT_REAL as R} from './timeline';
export const PROPS: Props = {};
export const TAKES: Take[] = [
  {name: 's01', why: 'ANGLE 1 wide establishing kapal Jack di kabut Ten naik curiga', keys: [K(R.s01, ['pos:18.4,2.3,-6.6,2.75'], 'EWS', -10, 4, 50, {push: 1.07})]},
  {name: 's02', why: 'ANGLE 2 over-the-shoulder bahu Ten ke kru aneh berbaris', keys: [K(R.s02, ['pos:20.7,2.9,-8.0,2.15'], 'WS', 6, 5, 48, {push: 1.05})]},
  {name: 's03', why: 'Medium Poseidon pegang sendok tersinggung', keys: [K(R.s03, ['pos:19.35,3.15,-8.05,1.12'], 'MCU', -12, 5, 44, {push: 1.08})]},
  {name: 's04', why: 'Two-shot profil Ten-Poseidon deadpan', keys: [K(R.s04, ['pos:19.2,2.95,-7.5,1.5'], 'MS', 4, 6, 44, {push: 1.07})]},
  {name: 's05', why: 'ANGLE 3 close-up wajah datar Ten tetes keringat', keys: [K(R.s05, ['pos:18.6,3.48,-6.8,0.62'], 'CU', -8, 4, 42, {push: 1.12, ecu: true})]},
  {name: 's06', why: 'ANGLE 4 low angle dermaga Bronx Town papan identitas guard', keys: [K(R.s06, ['pos:20.6,1.7,-1.6,2.0'], 'WS', -6, -6, 50, {push: 1.06})]},
  {name: 's07', why: 'Medium close-up Ten ragu menjawab identitas', keys: [K(R.s07, ['pos:20,1.35,0.9,0.72'], 'MCU', 14, 5, 44, {push: 1.12})]},
  {name: 's08', why: 'Medium guard menunjuk memerintah tangkap', keys: [K(R.s08, ['pos:21.2,1.5,-0.5,1.35'], 'MS', -14, 4, 44, {push: 1.08})]},
  {name: 's09', why: 'ANGLE 5 dutch angle marine menyerbu paus melayang', keys: [K(R.s09, ['pos:20.6,1.9,-1.2,2.6'], 'WS', 10, 7, 50, {push: 1.1, roll: 15, roll1: -11})]},
  {name: 's10', why: 'Medium close-up putri duyung genit', keys: [K(R.s10, ['pos:18.15,1.95,-1.65,1.02'], 'MCU', -16, 6, 44, {push: 1.1})]},
  {name: 's11', why: 'Dutch angle balik Kidd membentak FOKUS', keys: [K(R.s11, ['pos:22.35,1.65,-1.25,1.0'], 'MCU', -18, 3, 44, {push: 1.18, roll: -14, roll1: 10})]},
  {name: 's12', why: 'ANGLE 6 ECU mata biru ke merah slow-mo rambut memanjang', keys: [K(R.s12, ['pos:20,1.85,0.9,0.52'], 'ECU', -6, 3, 40, {push: 1.22, ecu: true})]},
  {name: 's13', why: 'ANGLE 7 orbit 360 mantra Glacial Silence pasukan membeku', keys: [
    K(R.s13, ['pos:20,1.6,0.2,2.3'], 'WS', -72, 10, 50, {push: 1.0}),
    K(R.s13 + 1.7, ['pos:20,1.6,0.2,2.3'], 'WS', 0, 12, 50, {move: 'arc', dur: 1.7, push: 1.04}),
    K(R.s13 + 3.4, ['pos:20,1.6,0.2,2.3'], 'WS', 74, 10, 50, {move: 'arc', dur: 1.7, push: 1.08})]},
  {name: 's14', why: 'ANGLE 8 dolly zoom interogasi Kidd gemetar latar menjauh', keys: [K(R.s14, ['pos:22.3,1.5,-1.2,0.9'], 'MCU', -10, 4, 38, {push: 0.86, fov1: 60})]},
  {name: 's15', why: 'Over-shoulder Ten serius ke Kidd terbata', keys: [K(R.s15, ['pos:22.1,1.55,-1.1,1.25'], 'MS', -20, 6, 44, {push: 1.08})]},
  {name: 's16', why: 'Low angle es merambat sepatu Kidd menyerah bocorkan Dajjal', keys: [
    K(R.s16, ['pos:21.6,0.75,-0.5,1.15'], 'MS', -8, -3, 46, {push: 1.05}),
    K(R.s16 + 2.2, ['pos:22.3,1.5,-1.2,0.95'], 'MCU', -14, 4, 44, {move: 'arc', dur: 1.8, push: 1.08})]},
  {name: 's17', why: "ANGLE 9 bird's eye dermaga pasukan beku Ten normal", keys: [K(R.s17, ['pos:20.6,0.9,-0.6,3.0'], 'WS', 0, 63, 50, {push: 1.05})]},
  {name: 's18', why: 'Medium Ten lega mata biru rambut pendek', keys: [K(R.s18, ['pos:20,1.35,0.9,0.8'], 'MCU', -14, 5, 44, {push: 1.1})]},
  {name: 's19', why: 'Wide kapal Poseidon berteriak tiket kapal', keys: [K(R.s19, ['pos:19.6,3.1,-7.8,2.45'], 'WS', 8, 6, 50, {push: 1.06})]},
  {name: 's20', why: 'Tracking menyamping Ten lari ke hutan', keys: [K(R.s20, ['pos:23.9,1.25,0.7,1.65'], 'FS', 4, 3, 46, {push: 1.05})]},
  {name: 's21', why: 'Cut to black teks Next Elfin Town', keys: [K(R.s21, ['pos:0,2.2,-1,1.9'], 'WS', 0, 4, 42, {push: 1.05})]},
  {name: 's22', why: 'Judul NEVERMORE EPISODE 3 Kapal Para Makhluk Aneh', keys: [K(R.s22, ['pos:0,2.2,-1,1.9'], 'WS', 0, 6, 42, {push: 1.08})]},
];
export const KICKS: Kick[] = []; export const WHIPS: Whip[] = []; export const FLASHES: Flash[] = [];
