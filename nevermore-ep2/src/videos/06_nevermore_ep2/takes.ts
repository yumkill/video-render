// Nevermore Ep2 camera: 10 angle berbeda permintaan Ihsan + variasi shot tambahan.
import {K, type Take, type Kick, type Whip, type Flash, type Props} from '../../engine/camera/takes_api';
import {SHOT_REAL as R} from './timeline';
export const PROPS: Props = {};
export const TAKES: Take[] = [
  {name: 's01', why: 'ANGLE 1 low angle heroik Ten puncak bukit dua matahari Bifrost', keys: [K(R.s01, ['pos:-20,2.55,-1.2,1.55'], 'FS', -12, -16, 46, {push: 1.08})]},
  {name: 's02', why: 'ANGLE 2 extreme close-up wajah Ten mata anime biru kalung hijau', keys: [K(R.s02, ['pos:-12.85,1.32,0.2,0.74'], 'CU', -6, 4, 42, {push: 1.1, ecu: true})]},
  {name: 's03', why: 'ANGLE 3 over-the-shoulder belakang Ten ke Firaun janggut emas', keys: [
    K(R.s03, ['pos:-11.55,1.25,-0.75,1.18'], 'MS', 8, 6, 44, {push: 1.04}),
    K(R.s03 + 2.8, ['pos:-11.55,1.35,-0.75,0.85'], 'MCU', -16, 8, 44, {move: 'arc', dur: 1.6, push: 1.06})]},
  {name: 's04', why: 'Two-shot profil samping Ten bertanya ke Firaun', keys: [K(R.s04, ['pos:-12,1.1,-0.15,1.38'], 'MS', 4, 8, 44, {push: 1.08})]},
  {name: 's05', why: 'Medium close-up Firaun mengelus janggut emas cuek', keys: [K(R.s05, ['pos:-11.7,1.32,-0.4,0.78'], 'MCU', -14, 8, 44, {push: 1.1})]},
  {name: 's06', why: "ANGLE 4 bird's eye top-down Ten masuk gerbang Bronx Town crowd menoleh", keys: [K(R.s06, ['pos:0,0.8,-0.7,2.7'], 'WS', 0, 62, 50, {push: 1.06})]},
  {name: 's07', why: 'ANGLE 5 tracking menyamping setinggi pinggang Ten jalan lewati Mead & Kebab patung Zeus', keys: [
    K(R.s07, ['pos:0,0.95,0.9,2.35'], 'FS', 6, 2, 44, {push: 1.05})]},
  {name: 's08', why: 'ANGLE 6 POV Ten mendongak pagoda Sekte Hao lentera melayang', keys: [K(R.s08, ['pos:12,4.9,-6.4,2.0'], 'WS', 4, -15, 48, {push: 1.07})]},
  {name: 's09', why: 'Medium shot rendah murid Hao menunjuk mengejek di tangga', keys: [K(R.s09, ['pos:12,1.75,-3.4,1.55'], 'MS', -10, -6, 44, {push: 1.08})]},
  {name: 's10', why: 'ANGLE 7 dutch angle miring murid mengusir sandal terbang ke kamera', keys: [K(R.s10, ['pos:12,1.35,0.1,1.75'], 'MS', 12, 6, 46, {push: 1.1, roll: 16, roll1: -12})]},
  {name: 's11', why: 'ANGLE 8 close-up profil Ten menunduk mata berkedip merah', keys: [K(R.s11, ['pos:12,1.30,0.6,0.62'], 'CU', -20, 6, 42, {push: 1.14, ecu: true})]},
  {name: 's12', why: 'ANGLE 9 low angle dermaga topi Jack muncul dari belakang Ten kapal pasir', keys: [K(R.s12, ['pos:20.5,1.55,0.55,1.2'], 'MS', -16, -7, 46, {push: 1.08})]},
  {name: 's13', why: 'Medium close-up reaksi Ten kaget Benarkah', keys: [K(R.s13, ['pos:20.15,1.22,0.85,0.72'], 'MCU', 20, 6, 44, {push: 1.16})]},
  {name: 's14', why: 'Two-shot Jack-Ten kapal raksasa pasir sphinx parkir', keys: [K(R.s14, ['pos:20.6,1.1,0.5,1.55'], 'MS', -8, 8, 44, {push: 1.07})]},
  {name: 's15', why: 'ANGLE 10 aerial pull-back crane out kapal berlayar ke kabut bayangan raksasa', keys: [K(R.s15, ['pos:25,3.0,-6.2,3.4'], 'EWS', -14, 28, 50, {push: 0.88, crane: 0.6})]},
  {name: 's16', why: 'Judul NEVERMORE EPISODE 2 Mencari Merlin full-screen', keys: [K(R.s16, ['pos:0,2.2,-1,1.9'], 'WS', 0, 6, 42, {push: 1.08})]},
];
export const KICKS: Kick[] = []; export const WHIPS: Whip[] = []; export const FLASHES: Flash[] = [];
