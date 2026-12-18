// Nevermore Ep1 camera: satu shot per baris VO + montase visual + jerit + judul.
import {K, type Take, type Kick, type Whip, type Flash, type Props} from '../../engine/camera/takes_api';
import {SHOT_REAL as R} from './timeline';
export const PROPS: Props = {};
export const TAKES: Take[] = [
  {name: 's01', why: 'HOOK: Ten utuh kiri depan, Zeus vs Thor berantem parkir petir', keys: [K(R.s01, ['pos:-0.1,1.05,0,1.78'], 'FS', 0, 10, 42, {push: 1.06})]},
  {name: 's02', why: 'Thor teriak soal parkir', keys: [K(R.s02, ['pos:1.0,1.1,0,0.85'], 'MS', -18, 8, 42, {push: 1.1})]},
  {name: 's03', why: 'Ten bangun di padang, papan gerbang NEVERMORE utuh di belakang', keys: [K(R.s03, ['pos:-9,1.15,0,1.38'], 'MS', 0, 8, 42, {push: 1.05})]},
  {name: 's04', why: 'Ten panik close-up', keys: [K(R.s04, ['pos:-9,1.15,0,0.55'], 'CU', -12, 6, 44, {push: 1.12})]},
  {name: 's05', why: 'Sphinx menghadang Ten', keys: [K(R.s05, ['pos:0,0.95,0,1.35'], 'MS', 10, 8, 42, {push: 1.05})]},
  {name: 's06', why: 'Ten jawab MANUSIA', keys: [K(R.s06, ['pos:-0.9,1.1,0,0.6'], 'CU', 14, 6, 44, {push: 1.1})]},
  {name: 's07', why: 'Sphinx menangis, bahan habis', keys: [K(R.s07, ['pos:0.9,0.85,0,0.85'], 'MS', -14, 10, 42, {push: 1.08})]},
  {name: 's08', why: 'Anubis: mati dulu', keys: [K(R.s08, ['pos:0,1.0,0,1.35'], 'MS', -10, 8, 42, {push: 1.05})]},
  {name: 's09', why: 'Odin satu mata + kartu BPJS besar', keys: [K(R.s09, ['pos:0.9,1.05,0,0.95'], 'MS', 16, 8, 42, {push: 1.1})]},
  {name: 's10', why: 'Kitsune kurir minta alamat lengkap', keys: [K(R.s10, ['pos:0,0.95,0,1.35'], 'MS', 12, 8, 42, {push: 1.05})]},
  {name: 'montase_satpam', why: 'Beat visual: dewa satpam, papan NEVERMORE utuh terbaca', keys: [K(R.montase_satpam, ['pos:-9,1.45,-1.4,1.85'], 'FS', 4, 10, 42, {push: 1.05})]},
  {name: 'montase_kebab', why: 'Beat visual: warung kebab piramida Firaun', keys: [K(R.montase_kebab, ['pos:8,1.2,-2,1.7'], 'FS', -8, 10, 42, {push: 1.06})]},
  {name: 'montase_arthur', why: 'Beat visual: Arthur jualan pedang', keys: [K(R.montase_arthur, ['pos:13,1.2,-2,1.7'], 'FS', 10, 10, 42, {push: 1.06})]},
  {name: 's11', why: 'Di bawah Yggdrasil, apel jatuh ke kepala', keys: [K(R.s11, ['pos:-5,1.0,0,1.25'], 'MS', -12, 10, 42, {push: 1.06})]},
  {name: 's12', why: 'Deklarasi mage terbaik', keys: [K(R.s12, ['pos:-5,1.0,0,0.9'], 'MS', 14, 6, 42, {push: 1.1})]},
  {name: 's13', why: 'Tongkat meledak, alis hangus', keys: [K(R.s13, ['pos:-5,1.05,0,0.95'], 'MS', -16, 8, 42, {push: 1.08})]},
  {name: 'jerit', why: 'Jerit SFX close-up', keys: [K(R.jerit, ['pos:-5,1.2,0,0.55'], 'CU', 10, 6, 44, {push: 1.12})]},
  {name: 's14', why: 'Minotaur menyerang warung kebab', keys: [K(R.s14, ['pos:8,1.15,-1,1.75'], 'FS', -12, 10, 42, {push: 1.06})]},
  {name: 's15', why: 'Ten gemetar menghadapi Minotaur', keys: [K(R.s15, ['pos:8,1.05,0,1.55'], 'MS', 12, 8, 42, {push: 1.05})]},
  {name: 's16', why: 'Mode serius mulai: mata merah rambut memanjang', keys: [K(R.s16, ['pos:7.1,1.15,0,0.62'], 'CU', -10, 6, 44, {push: 1.14})]},
  {name: 's17', why: 'Mantra mode serius, beam ke Minotaur', keys: [K(R.s17, ['pos:8,1.1,0,1.65'], 'FS', 8, 8, 42, {push: 1.1})]},
  {name: 's18', why: 'Minotaur terpental', keys: [K(R.s18, ['pos:8,1.2,0,1.75'], 'FS', -14, 12, 42, {push: 1.05})]},
  {name: 's19', why: 'Ten ambruk: aku lapar', keys: [K(R.s19, ['pos:8,0.85,0,1.25'], 'MS', 14, 10, 42, {push: 1.06})]},
  {name: 's20', why: 'Firaun sodorkan kebab, berbisik', keys: [K(R.s20, ['pos:8,1.0,0,1.15'], 'MS', -12, 8, 42, {push: 1.1})]},
  {name: 's21', why: 'Judul NEVERMORE layar hitam + slogan caption', keys: [K(R.s21, ['pos:0,1.5,-1,1.9'], 'WS', 0, 6, 42, {push: 1.08})]},
];
export const KICKS: Kick[] = []; export const WHIPS: Whip[] = []; export const FLASHES: Flash[] = [];
