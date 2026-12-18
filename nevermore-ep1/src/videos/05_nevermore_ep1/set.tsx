// Nevermore Episode 1 set: kota abad pertengahan prosedural di atas engine Roblox kit.
// Karakter = cast Roblox + overlay kostum/props (Ten, Zeus, Thor, Anubis, Odin,
// kitsune, Firaun, Minotaur, satpam, Arthur); Sphinx bentuk prosedural sederhana.
// Keterbatasan jujur: kostum overlay sederhana, bukan model karakter baru penuh.
import React from 'react';
import * as THREE from 'three';
import type {Tod} from '../../engine/look/look';
import {useMats, type Mats} from '../../engine/kits/grocery/store';
import {Roblox, type RWho, type RExpr} from '../../engine/chars/roblox';
import {shotAt} from '../../engine/core/clock';
import {SHOT_REAL} from './timeline';
import {TAKES} from './takes';
import {MOUTH} from './mouth';
import type {Stage} from './stage';

export const AUDIO: {voice: string | null; bed: string | null} =
  {voice: 'nevermore/voice.m4a', bed: null};   // mix VO+bed+SFX sudah jadi satu
export const useSetData = () => useMats();
type P = {d: Mats; f: number; st: Stage; cam: THREE.Vector3; vel: (THREE.Vector3 | null)[]; tod: Tod};
const sm = (x: number) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

/** lip sync: mulut ikut loudness VO, hanya saat baris karakter ini bicara */
const talkAt = (t: number, ranges: [number, number][]) => {
  if (!ranges.some(([a, b]) => t >= a - 0.03 && t <= b + 0.03)) return 0;
  const v = MOUTH[Math.round(t * 30)] ?? 0; return v * (0.75 + 0.25 * Math.sin(t * 31));
};
const TALK: Record<string, [number, number][]> = {
  ten: [[5.84, 8.97], [11.57, 12.95], [27.79, 30.29], [35.24, 36.63], [39.83, 45.51], [48.29, 50.21]],
  thor: [[2.22, 3.66]], sphinx: [[9.13, 11.41], [13.11, 16.48]],
  anubis: [[16.64, 19.21]], odin: [[19.37, 20.80]], kitsune: [[20.95, 22.18]],
  firaun: [[50.37, 52.07]],
};

// ---------- primitif ----------
type V3 = [number, number, number];
const B: React.FC<{p: V3; s: V3; c: string; r?: V3; e?: string; ei?: number}> =
  ({p, s, c, r = [0, 0, 0], e, ei = 0}) => (
  <mesh position={p} rotation={r} castShadow receiveShadow>
    <boxGeometry args={s} />
    <meshStandardMaterial color={c} roughness={0.85} emissive={e ?? '#000000'} emissiveIntensity={ei} />
  </mesh>);
const Cyl: React.FC<{p: V3; rt: number; rb: number; h: number; c: string; r?: V3; e?: string; ei?: number}> =
  ({p, rt, rb, h, c, r = [0, 0, 0], e, ei = 0}) => (
  <mesh position={p} rotation={r} castShadow receiveShadow>
    <cylinderGeometry args={[rt, rb, h, 14]} />
    <meshStandardMaterial color={c} roughness={0.85} emissive={e ?? '#000000'} emissiveIntensity={ei} />
  </mesh>);
const Sph: React.FC<{p: V3; r: number; c: string; s?: V3; e?: string; ei?: number}> =
  ({p, r, c, s = [1, 1, 1], e, ei = 0}) => (
  <mesh position={p} scale={s} castShadow>
    <sphereGeometry args={[r, 18, 14]} />
    <meshStandardMaterial color={c} roughness={0.8} emissive={e ?? '#000000'} emissiveIntensity={ei} />
  </mesh>);
const Cone: React.FC<{p: V3; r: number; h: number; c: string; rot?: V3; e?: string; ei?: number}> =
  ({p, r, h, c, rot = [0, 0, 0], e, ei = 0}) => (
  <mesh position={p} rotation={rot} castShadow>
    <coneGeometry args={[r, h, 12]} />
    <meshStandardMaterial color={c} roughness={0.85} emissive={e ?? '#000000'} emissiveIntensity={ei} />
  </mesh>);

// ---------- papan teks ----------
const TEXC = new Map<string, THREE.Texture>();
function textTex(text: string, bg: string, fg: string) {
  const key = text + bg + fg;
  if (TEXC.has(key)) return TEXC.get(key)!;
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = bg; g.fillRect(0, 0, 1024, 256);
  g.strokeStyle = fg; g.lineWidth = 14; g.strokeRect(14, 14, 996, 228);
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  const lines = text.split('\n');
  const fs = lines.length > 1 ? 92 : Math.min(150, 1500 / Math.max(6, text.length));
  g.font = `900 ${fs}px Arial, sans-serif`;
  lines.forEach((ln, i) => g.fillText(ln, 512, 128 + (i - (lines.length - 1) / 2) * (fs + 14)));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  TEXC.set(key, t); return t;
}
const Sign: React.FC<{p: V3; w: number; h: number; text: string; bg?: string; fg?: string; ry?: number}> =
  ({p, w, h, text, bg = '#5a3d22', fg = '#ffe9b8', ry = 0}) => (
  <mesh position={p} rotation={[0, ry, 0]} castShadow>
    <planeGeometry args={[w, h]} />
    <meshStandardMaterial map={textTex(text, bg, fg)} roughness={0.85} side={THREE.DoubleSide} />
  </mesh>);


// ---------- crowd multi-ras lalu-lalang (revisi Ihsan) ----------
// Bergerak sungguhan: posisi x wrap sepanjang jalan, kaki/lengan berayun,
// naga terbang mengepak. Dua jalur belakang supaya tidak menutupi tokoh/caption.
const wrapX = (x: number) => -17 + ((x + 17) % 36 + 36) % 36;
type MiniP = {t: number; phase: number; skin: string; cloth: string; hair: string;
  scale?: number; ears?: 'elf' | 'darkelf' | 'goblin' | 'kitsune' | 'none';
  beard?: string; tusks?: boolean; longHair?: string; tail?: boolean;
  collar?: boolean; umbrella?: boolean; bulk?: number};
const Mini: React.FC<MiniP> = ({t, phase, skin, cloth, hair, scale = 1, ears = 'none',
  beard, tusks, longHair, tail, collar, umbrella, bulk = 1}) => {
  const sw = Math.sin(t * 6.2 + phase), bob = Math.abs(Math.cos(t * 6.2 + phase)) * 0.045;
  return (
  <group scale={scale} position={[0, bob, 0]}>
    {/* kaki berayun */}
    {[-1, 1].map((sg) => (
      <group key={'leg' + sg} position={[sg * 0.11 * bulk, 0.52, 0]} rotation={[sw * sg * 0.55, 0, 0]}>
        <B p={[0, -0.24, 0]} s={[0.15 * bulk, 0.5, 0.17]} c="#33363f" />
        <B p={[0, -0.50, 0.05]} s={[0.16 * bulk, 0.09, 0.26]} c="#1d1e24" />
      </group>))}
    {/* badan / jubah */}
    <Cyl p={[0, 0.82, 0]} rt={0.24 * bulk} rb={0.34 * bulk} h={0.68} c={cloth} />
    <B p={[0, 1.02, 0.20 * bulk]} s={[0.30 * bulk, 0.34, 0.08]} c={cloth} />
    {/* lengan berayun berlawanan kaki */}
    {[-1, 1].map((sg) => (
      <group key={'arm' + sg} position={[sg * 0.30 * bulk, 1.08, 0]} rotation={[sw * -sg * 0.5, 0, sg * 0.14]}>
        <Cyl p={[0, -0.22, 0]} rt={0.075 * bulk} rb={0.065 * bulk} h={0.46} c={cloth} />
        <Sph p={[0, -0.48, 0]} r={0.075 * bulk} c={skin} />
      </group>))}
    {/* kepala */}
    <Sph p={[0, 1.38, 0]} r={0.235} c={skin} s={[0.95, 1.05, 0.95]} />
    <Sph p={[-0.085, 1.40, 0.20]} r={0.028} c="#14161e" />
    <Sph p={[0.085, 1.40, 0.20]} r={0.028} c="#14161e" />
    <B p={[0, 1.27, 0.21]} s={[0.10, 0.028, 0.03]} c="#7a4a3a" />
    {/* rambut */}
    <Sph p={[0, 1.55, -0.04]} r={0.24} c={hair} s={[1.05, 0.62, 1.0]} />
    {longHair && (<>
      <B p={[0, 1.16, -0.20]} s={[0.42, 0.78, 0.11]} c={longHair} />
      <B p={[-0.25, 1.22, 0.02]} s={[0.10, 0.62, 0.26]} c={longHair} />
      <B p={[0.25, 1.22, 0.02]} s={[0.10, 0.62, 0.26]} c={longHair} />
    </>)}
    {/* telinga per ras */}
    {ears === 'elf' && [-1, 1].map((sg) => (
      <Cone key={'ear' + sg} p={[sg * 0.30, 1.48, 0]} r={0.055} h={0.30} c={skin}
            rot={[0, 0, sg * -1.15]} />))}
    {ears === 'darkelf' && [-1, 1].map((sg) => (
      <Cone key={'ear' + sg} p={[sg * 0.36, 1.54, 0]} r={0.05} h={0.46} c={skin}
            rot={[0, 0, sg * -1.30]} />))}
    {ears === 'goblin' && [-1, 1].map((sg) => (
      <Cone key={'ear' + sg} p={[sg * 0.34, 1.42, 0]} r={0.09} h={0.38} c={skin}
            rot={[0, 0, sg * -1.45]} />))}
    {ears === 'kitsune' && [-1, 1].map((sg) => (
      <Cone key={'ear' + sg} p={[sg * 0.15, 1.70, 0]} r={0.09} h={0.30} c="#e86a2a"
            rot={[0, 0, sg * -0.18]} />))}
    {tail && <Cone p={[0.30, 0.62, -0.34]} r={0.14} h={0.80} c="#e86a2a" rot={[2.45, 0, -0.5]} />}
    {beard && (<>
      <Sph p={[0, 1.16, 0.14]} r={0.20} c={beard} s={[1.0, 1.25, 0.75]} />
      <Sph p={[0, 0.98, 0.16]} r={0.15} c={beard} s={[0.9, 1.2, 0.7]} />
    </>)}
    {tusks && [-1, 1].map((sg) => (
      <Cone key={'tusk' + sg} p={[sg * 0.10, 1.28, 0.21]} r={0.032} h={0.15} c="#f4efe2" />))}
    {/* vampire: kerah tinggi hitam-merah + taring kecil + payung hitam */}
    {collar && (<>
      <B p={[0, 1.34, -0.20]} s={[0.56, 0.52, 0.10]} c="#141116" r={[-0.18, 0, 0]} />
      <B p={[0, 1.34, -0.145]} s={[0.48, 0.44, 0.04]} c="#8c1420" r={[-0.18, 0, 0]} />
      {[-1, 1].map((sg) => (
        <Cone key={'fang' + sg} p={[sg * 0.055, 1.235, 0.215]} r={0.018} h={0.075}
              c="#ffffff" rot={[Math.PI, 0, 0]} />))}
    </>)}
    {umbrella && (<group position={[0.34, 0, 0.10]} rotation={[0, 0, -0.10]}>
      <Cyl p={[0, 1.55, 0]} rt={0.022} rb={0.022} h={1.35} c="#26282f" />
      <Cone p={[0, 2.22, 0]} r={0.78} h={0.34} c="#141116" />
      <Cone p={[0, 2.24, 0]} r={0.80} h={0.10} c="#8c1420" />
      <Sph p={[0, 2.44, 0]} r={0.045} c="#8c1420" />
    </group>)}
  </group>);
};
const MiniMinotaur: React.FC<{t: number; phase: number}> = ({t, phase}) => {
  const sw = Math.sin(t * 5.4 + phase), bob = Math.abs(Math.cos(t * 5.4 + phase)) * 0.05;
  return (<group scale={1.12} position={[0, bob, 0]}>
    {[-1, 1].map((sg) => (
      <group key={'leg' + sg} position={[sg * 0.14, 0.55, 0]} rotation={[sw * sg * 0.5, 0, 0]}>
        <B p={[0, -0.26, 0]} s={[0.20, 0.54, 0.22]} c="#4a3423" />
        <B p={[0, -0.54, 0.05]} s={[0.21, 0.10, 0.30]} c="#2c1e14" />
      </group>))}
    <Cyl p={[0, 0.88, 0]} rt={0.34} rb={0.42} h={0.72} c="#6e4526" />
    {[-1, 1].map((sg) => (
      <group key={'arm' + sg} position={[sg * 0.42, 1.14, 0]} rotation={[sw * -sg * 0.45, 0, sg * 0.18]}>
        <Cyl p={[0, -0.26, 0]} rt={0.11} rb={0.09} h={0.55} c="#7a4a2a" />
        <Sph p={[0, -0.57, 0]} r={0.10} c="#5c3a20" />
      </group>))}
    <B p={[0, 1.52, 0.04]} s={[0.50, 0.52, 0.48]} c="#7a4a2a" />
    <B p={[0, 1.38, 0.34]} s={[0.36, 0.26, 0.26]} c="#c9977a" />
    <Sph p={[-0.13, 1.60, 0.28]} r={0.035} c="#ff3322" e="#cc1100" ei={0.7} />
    <Sph p={[0.13, 1.60, 0.28]} r={0.035} c="#ff3322" e="#cc1100" ei={0.7} />
    {[-1, 1].map((sg) => (<group key={'horn' + sg}>
      <Cone p={[sg * 0.44, 1.66, 0]} r={0.085} h={0.55} c="#e8e2d2" rot={[0, 0, sg * -1.35]} />
      <Cone p={[sg * 0.66, 1.86, 0]} r={0.055} h={0.32} c="#e8e2d2" rot={[0, 0, sg * -0.45]} />
    </group>))}
  </group>);
};
const Dragon: React.FC<{t: number; phase: number; c: string; belly: string}> = ({t, phase, c, belly}) => {
  const flap = Math.sin(t * 7 + phase) * 0.75;
  return (<group>
    <Sph p={[0, 0, 0]} r={0.34} c={c} s={[0.9, 0.85, 1.7]} />
    <Sph p={[0, -0.10, 0.18]} r={0.27} c={belly} s={[0.75, 0.7, 1.5]} />
    <Cyl p={[0, 0.22, 0.58]} rt={0.13} rb={0.19} h={0.5} c={c} r={[0.7, 0, 0]} />
    <Sph p={[0, 0.42, 0.82]} r={0.21} c={c} s={[0.9, 0.85, 1.15]} />
    <B p={[0, 0.34, 1.04]} s={[0.26, 0.16, 0.30]} c={c} />
    <Sph p={[-0.11, 0.50, 0.96]} r={0.04} c="#14161e" />
    <Sph p={[0.11, 0.50, 0.96]} r={0.04} c="#14161e" />
    {[-1, 1].map((sg) => (<group key={'d' + sg}>
      <Cone p={[sg * 0.13, 0.66, 0.70]} r={0.05} h={0.28} c="#e8e2d2" rot={[-0.5, 0, sg * -0.3]} />
      <group position={[sg * 0.24, 0.26, 0.05]} rotation={[0, 0, sg * flap]}>
        <B p={[sg * 0.55, 0.10, -0.05]} s={[1.05, 0.045, 0.55]} c={c} r={[0, sg * -0.25, sg * 0.18]} />
        <B p={[sg * 0.95, 0.02, -0.28]} s={[0.55, 0.04, 0.40]} c={belly} r={[0, sg * -0.45, sg * 0.1]} />
      </group>
      <Cyl p={[sg * 0.20, -0.36, 0.28]} rt={0.07} rb={0.06} h={0.34} c={c} r={[0.4, 0, sg * 0.2]} />
    </group>))}
    {[0, 1, 2, 3].map((i) => (
      <Sph key={'dt' + i} p={[Math.sin(t * 5 + phase - i * 0.7) * 0.08 * i, -0.02 - i * 0.03, -0.55 - i * 0.24]}
           r={0.16 - i * 0.028} c={c} />))}
    <Cone p={[0, 0.02, -1.62]} r={0.13} h={0.34} c={belly} rot={[-Math.PI / 2, 0, 0]} />
  </group>);
};
const Centaur: React.FC<{t: number; phase: number}> = ({t, phase}) => {
  const sw = Math.sin(t * 6.6 + phase);
  return (<group scale={0.95}>
    <Sph p={[0, 0.78, -0.25]} r={0.42} c="#8a5f36" s={[0.85, 0.85, 1.75]} />
    {([[-0.20, 0.28], [0.20, 0.28], [-0.20, -0.78], [0.20, -0.78]] as [number, number][]).map(([x, z], i) => (
      <group key={'cleg' + i} position={[x, 0.62, z]} rotation={[sw * (i % 2 ? 1 : -1) * 0.55, 0, 0]}>
        <Cyl p={[0, -0.30, 0]} rt={0.085} rb={0.065} h={0.62} c="#7a5230" />
        <B p={[0, -0.62, 0.04]} s={[0.15, 0.09, 0.22]} c="#3a2a1c" />
      </group>))}
    <Cone p={[0, 0.85, -1.12]} r={0.13} h={0.75} c="#4a3423" rot={[2.7, 0, 0]} />
    <Cyl p={[0, 1.32, 0.38]} rt={0.21} rb={0.27} h={0.62} c="#3e6e8c" />
    {[-1, 1].map((sg) => (
      <group key={'carm' + sg} position={[sg * 0.28, 1.52, 0.38]} rotation={[sw * -sg * 0.45, 0, sg * 0.15]}>
        <Cyl p={[0, -0.22, 0]} rt={0.07} rb={0.06} h={0.46} c="#3e6e8c" />
        <Sph p={[0, -0.48, 0]} r={0.07} c="#e2b496" />
      </group>))}
    <Sph p={[0, 1.82, 0.40]} r={0.23} c="#e2b496" s={[0.95, 1.05, 0.95]} />
    <Sph p={[0, 1.99, 0.34]} r={0.235} c="#4a2c18" s={[1.05, 0.62, 1.0]} />
    <B p={[0, 1.52, 0.16]} s={[0.40, 0.72, 0.10]} c="#4a2c18" />
    <Sph p={[-0.085, 1.84, 0.60]} r={0.028} c="#14161e" />
    <Sph p={[0.085, 1.84, 0.60]} r={0.028} c="#14161e" />
  </group>);
};
/** Satu pejalan crowd: jalur, arah, kecepatan, offset awal. */
const Walker: React.FC<{t: number; z: number; dir: 1 | -1; speed: number; off: number;
  children: React.ReactNode}> = ({t, z, dir, speed, off, children}) => (
  <group position={[wrapX(off + dir * speed * t), 0, z]} rotation={[0, dir > 0 ? Math.PI / 2 : -Math.PI / 2, 0]}>
    {children}
  </group>);
const Crowd: React.FC<{t: number}> = ({t}) => (<group>
  {/* jalur dekat (z=-1.7) ke kanan */}
  <Walker t={t} z={-1.7} dir={1} speed={1.05} off={0}><Mini t={t} phase={0} skin="#f1d7b8" cloth="#3e7a5c" hair="#d9c27a" ears="elf" longHair="#d9c27a" /></Walker>
  <Walker t={t} z={-1.7} dir={1} speed={0.92} off={-10.5}><Mini t={t} phase={2} skin="#6f9e4a" cloth="#5c4632" hair="#14161e" tusks bulk={1.35} scale={1.08} /></Walker>
  <Walker t={t} z={-1.7} dir={1} speed={1.12} off={-7}><Mini t={t} phase={4} skin="#e2b496" cloth="#8c4a3e" hair="#2a1d14" /></Walker>
  <Walker t={t} z={-1.7} dir={1} speed={0.98} off={7.2}><Mini t={t} phase={1} skin="#f6e8e4" cloth="#1c1420" hair="#141116" longHair="#241a2e" collar umbrella /></Walker>
  <Walker t={t} z={-1.7} dir={1} speed={1.0} off={-14.5}><MiniMinotaur t={t} phase={3} /></Walker>
  <Walker t={t} z={-1.7} dir={1} speed={1.08} off={3.6}><Mini t={t} phase={5} skin="#7a6a8c" cloth="#2e2438" hair="#e8e6f0" ears="darkelf" longHair="#e8e6f0" /></Walker>
  <Walker t={t} z={-1.7} dir={1} speed={0.95} off={-3.5}><Mini t={t} phase={2.5} skin="#d9a878" cloth="#6e5636" hair="#8a4a2a" beard="#a85a2a" scale={0.72} bulk={1.25} /></Walker>
  <Walker t={t} z={-1.7} dir={1} speed={1.18} off={10.6}><Mini t={t} phase={0.7} skin="#f1c7a4" cloth="#e86a2a" hair="#c2541e" ears="kitsune" tail scale={0.92} /></Walker>
  <Walker t={t} z={-1.7} dir={1} speed={1.02} off={14}><Centaur t={t} phase={1.4} /></Walker>
  {/* jalur jauh (z=-2.95, lebih kecil) ke kiri */}
  <Walker t={t} z={-2.95} dir={-1} speed={0.9} off={-10.5}><Mini t={t} phase={1.2} skin="#8a5a3c" cloth="#3e5a8c" hair="#14100e" scale={0.85} /></Walker>
  <Walker t={t} z={-2.95} dir={-1} speed={1.0} off={-9}><Mini t={t} phase={3.4} skin="#7fae56" cloth="#4a3a28" hair="#2e4a22" ears="goblin" scale={0.62} /></Walker>
  <Walker t={t} z={-2.95} dir={-1} speed={0.88} off={-15.5}><Mini t={t} phase={5.1} skin="#f6e8e4" cloth="#241428" hair="#e8e6f0" longHair="#3a2a44" collar umbrella scale={0.88} /></Walker>
  <Walker t={t} z={-2.95} dir={-1} speed={0.96} off={-1}><Mini t={t} phase={0.4} skin="#5f8c3e" cloth="#3a2e22" hair="#0d0b0a" tusks bulk={1.4} scale={0.95} /></Walker>
  <Walker t={t} z={-2.95} dir={-1} speed={1.04} off={3}><Mini t={t} phase={2.8} skin="#e8c9a8" cloth="#5c7a9e" hair="#b8b0a0" ears="elf" longHair="#b8b0a0" scale={0.86} /></Walker>
  <Walker t={t} z={-2.95} dir={-1} speed={0.92} off={7}><Mini t={t} phase={4.4} skin="#6b5a7a" cloth="#1f2a3a" hair="#f0eef6" ears="darkelf" longHair="#f0eef6" scale={0.86} /></Walker>
  <Walker t={t} z={-2.95} dir={-1} speed={0.98} off={11}><MiniMinotaur t={t} phase={0.9} /></Walker>
  <Walker t={t} z={-2.95} dir={-1} speed={1.06} off={15}><Mini t={t} phase={3.9} skin="#c98a66" cloth="#7a8c3e" hair="#3a2416" scale={0.85} /></Walker>
  {/* naga kecil terbang di atas jalan */}
  <group position={[wrapX(-6 + 2.3 * t), 3.55 + Math.sin(t * 2.1) * 0.22, -3.6]} rotation={[0, Math.PI / 2, 0]}>
    <Dragon t={t} phase={0} c="#3e9e6e" belly="#b8e6c8" />
  </group>
  <group position={[wrapX(9 - 1.9 * t), 3.7 + Math.cos(t * 1.7) * 0.25, -5.2]} rotation={[0, -Math.PI / 2, 0]} scale={0.82}>
    <Dragon t={t} phase={2.4} c="#8c4a9e" belly="#e2c8f0" />
  </group>
</group>);

// ---------- dunia Nevermore ----------
const Bolt: React.FC<{p: V3; s?: number; ry?: number}> = ({p, s = 1, ry = 0}) => (
  <group position={p} rotation={[0, ry, 0]} scale={s}>
    <B p={[0.12, 0.85, 0]} s={[0.34, 0.95, 0.14]} c="#ffd21f" r={[0, 0, 0.5]} e="#ffaa00" ei={0.85} />
    <B p={[-0.14, 0.18, 0]} s={[0.3, 0.85, 0.14]} c="#ffe94d" r={[0, 0, 0.55]} e="#ffaa00" ei={0.85} />
  </group>);
const House: React.FC<{x: number; c: string; roof: string; w?: number}> = ({x, c, roof, w = 3.4}) => (
  <group position={[x, 0, -10.5]}>
    <B p={[0, 1.5, 0]} s={[w, 3, 2.6]} c={c} />
    <Cone p={[0, 3.9, 0]} r={w * 0.78} h={1.9} c={roof} rot={[0, Math.PI / 4, 0]} />
    <B p={[-w * 0.28, 1.7, 1.32]} s={[0.62, 0.8, 0.06]} c="#ffe9a8" e="#ffca55" ei={0.35} />
    <B p={[w * 0.28, 1.7, 1.32]} s={[0.62, 0.8, 0.06]} c="#bfe3ff" />
    <B p={[0, 0.75, 1.32]} s={[0.85, 1.5, 0.08]} c="#5a3d22" />
    <B p={[0, 3.02, 1.32]} s={[w, 0.18, 0.1]} c="#6b4a2c" />
  </group>);
const World: React.FC<{t: number}> = ({t}) => (
  <group>
    {/* padang rumput + jalan batu kota */}
    <mesh position={[2, -0.02, -2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[90, 46]} /><meshStandardMaterial color="#69b84e" roughness={1} />
    </mesh>
    <mesh position={[2, 0.005, 0.6]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[64, 5.4]} /><meshStandardMaterial color="#b8ab93" roughness={1} />
    </mesh>
    {Array.from({length: 26}, (_, i) => (
      <B key={'st' + i} p={[-24 + i * 2.1, 0.012, 0.6 + ((i * 37) % 5 - 2) * 0.9]}
         s={[1.7, 0.02, 0.09]} c="#9c8f76" />))}
    {/* rumput + bunga */}
    {Array.from({length: 60}, (_, i) => {
      const x = -22 + ((i * 53) % 520) / 10, z = -7 + ((i * 29) % 110) / 10;
      return <Cone key={'g' + i} p={[x, 0.11, z > 2.6 ? z : z - 3.4]} r={0.09} h={0.24}
                   c={i % 7 === 0 ? '#ff8fb3' : '#4e9c3c'} />;
    })}
    {/* gunung jauh + awan */}
    <Cone p={[-26, 3.4, -26]} r={9} h={7.5} c="#7d94b8" />
    <Cone p={[30, 3.0, -28]} r={11} h={6.5} c="#8aa5c4" />
    {[[-16, 8.5, -20], [4, 9.5, -24], [20, 8.8, -21]].map((p, i) => (
      <group key={'cl' + i} position={[p[0] + Math.sin(t * 0.05 + i) * 0.6, p[1], p[2]]}>
        <Sph p={[0, 0, 0]} r={1.5} c="#ffffff" s={[1.7, 0.55, 1]} />
        <Sph p={[1.5, -0.15, 0]} r={1.1} c="#ffffff" s={[1.5, 0.5, 1]} />
      </group>))}
    {/* gerbang kota abad pertengahan (x=-9) */}
    <group position={[-9, 0, -8.5]}>
      <Cyl p={[-3.1, 2.6, 0]} rt={1.05} rb={1.25} h={5.2} c="#a79b88" />
      <Cyl p={[3.1, 2.6, 0]} rt={1.05} rb={1.25} h={5.2} c="#a79b88" />
      <Cone p={[-3.1, 6.1, 0]} r={1.55} h={1.9} c="#7a4a8c" />
      <Cone p={[3.1, 6.1, 0]} r={1.55} h={1.9} c="#7a4a8c" />
      <B p={[0, 4.55, 0]} s={[7.6, 1.15, 1.5]} c="#b3a68f" />
      <B p={[0, 2.2, -0.4]} s={[3.6, 4.4, 0.5]} c="#4a3520" />
      {/* papan digantung lebih rendah di bawah balok supaya teks utuh terbaca (revisi) */}
      <Cyl p={[-1.7, 3.95, 0.8]} rt={0.035} rb={0.035} h={0.55} c="#3a3f4a" />
      <Cyl p={[1.7, 3.95, 0.8]} rt={0.035} rb={0.035} h={0.55} c="#3a3f4a" />
      <Sign p={[0, 3.30, 0.8]} w={4.4} h={0.95} text="NEVERMORE" bg="#3d2b16" fg="#ffd76a" />
      <Bolt p={[-3.1, 7.15, 0]} s={0.55} /><Bolt p={[3.1, 7.15, 0]} s={0.55} />
    </group>
    {/* rumah-rumah kota */}
    <House x={-2.5} c="#f2e2c4" roof="#b8543e" />
    <House x={1.8} c="#e8d3ae" roof="#7a4a8c" w={3.0} />
    <House x={5.6} c="#f6ead2" roof="#3e7a8c" w={3.2} />
    <House x={16.5} c="#f2e2c4" roof="#b8543e" w={3.6} />
    {/* parkir petir (x=0, z=-3.2): dua petir, satu makan dua tempat */}
    <group position={[0, 0, -3.4]}>
      {[-2.2, -0.75, 0.75, 2.2].map((x) => (
        <B key={'pk' + x} p={[x, 0.015, 0]} s={[0.09, 0.03, 2.4]} c="#ffffff" />))}
      <Bolt p={[-1.45, 0.55, 0]} s={1.25} />
      <Bolt p={[0.75, 0.55, 0]} s={1.25} ry={0.5} />
      <Sign p={[0, 2.35, -0.6]} w={2.9} h={0.62} text="PARKIR PETIR" bg="#24406e" fg="#ffe94d" />
      <Cyl p={[-1.6, 1.0, -0.6]} rt={0.05} rb={0.05} h={2.0} c="#5a3d22" />
      <Cyl p={[1.6, 1.0, -0.6]} rt={0.05} rb={0.05} h={2.0} c="#5a3d22" />
    </group>
    {/* Yggdrasil (x=-5) */}
    <group position={[-5, 0, -4.6]}>
      <Cyl p={[0, 1.9, 0]} rt={0.42} rb={0.72} h={3.8} c="#6b4a2c" />
      <Cyl p={[-0.95, 3.6, 0]} rt={0.16} rb={0.3} h={2.2} c="#6b4a2c" r={[0, 0, 0.65]} />
      <Cyl p={[0.95, 3.7, 0]} rt={0.16} rb={0.3} h={2.3} c="#6b4a2c" r={[0, 0, -0.6]} />
      <Sph p={[0, 5.5, 0]} r={2.15} c="#3f9440" s={[1.25, 0.92, 1.05]} />
      <Sph p={[-1.9, 4.7, 0.3]} r={1.35} c="#4cab4a" />
      <Sph p={[1.9, 4.8, -0.2]} r={1.45} c="#35913c" />
      <Sph p={[0.4, 6.6, 0]} r={1.3} c="#55b84e" />
      {Array.from({length: 14}, (_, i) => (
        <Sph key={'ap' + i} p={[-2 + ((i * 41) % 40) / 10, 4.3 + ((i * 23) % 24) / 10, 1.15]}
             r={0.11} c="#e83a30" />))}
      <Sign p={[0, 1.15, 0.78]} w={1.9} h={0.45} text="YGGDRASIL" bg="#3d2b16" fg="#b8ffb0" />
    </group>
    {/* warung kebab piramida (x=8) */}
    <group position={[8, 0, -4.4]}>
      <B p={[0, 0.95, 0]} s={[3.6, 1.9, 2.0]} c="#e8c98f" />
      <Cone p={[0, 3.15, 0]} r={2.85} h={2.5} c="#d9a84e" rot={[0, Math.PI / 4, 0]} />
      <B p={[0, 1.25, 1.02]} s={[2.9, 1.15, 0.08]} c="#5a3d22" />
      <B p={[0, 0.55, 1.25]} s={[3.3, 0.14, 0.7]} c="#8a5f36" />
      <Sign p={[0, 2.25, 1.06]} w={3.3} h={0.68} text="KEBAB PIRAMIDA" bg="#7a2e1d" fg="#ffd76a" />
      <Sign p={[-1.95, 1.15, 1.1]} w={1.05} h={0.55} text={"KEBAB\n10K"} bg="#fff6df" fg="#7a2e1d" />
      <Cyl p={[1.15, 1.15, 1.3]} rt={0.16} rb={0.22} h={0.85} c="#9c5a34" />
      <Sph p={[1.15, 1.62, 1.3]} r={0.2} c="#b06a3a" s={[1, 1.25, 1]} />
    </group>
    {/* lapak pedang Arthur (x=13) */}
    <group position={[13, 0, -4.4]}>
      <B p={[0, 0.55, 0.6]} s={[3.2, 0.16, 1.1]} c="#8a5f36" />
      <B p={[-1.45, 1.5, -0.4]} s={[0.16, 3.0, 0.16]} c="#6b4a2c" />
      <B p={[1.45, 1.5, -0.4]} s={[0.16, 3.0, 0.16]} c="#6b4a2c" />
      <B p={[0, 3.05, -0.15]} s={[3.5, 0.16, 1.7]} c="#a83a4a" r={[0.22, 0, 0]} />
      <Sign p={[0, 2.5, 0.55]} w={2.9} h={0.6} text="PEDANG ARTHUR" bg="#3d2b16" fg="#ffd76a" />
      {[-1.0, -0.35, 0.35, 1.0].map((x, i) => (
        <group key={'sw' + i} position={[x, 0.68, 0.6]} rotation={[0, 0, (i - 1.5) * 0.13]}>
          <B p={[0, 0.42, 0]} s={[0.07, 0.85, 0.03]} c="#cfd8e6" e="#9fb6d8" ei={0.25} />
          <B p={[0, 0.02, 0]} s={[0.3, 0.06, 0.06]} c="#d9a84e" />
        </group>))}
    </group>
    {/* lentera jalan */}
    {[-12, -3, 4, 11].map((x) => (
      <group key={'ln' + x} position={[x, 0, 2.9]}>
        <Cyl p={[0, 1.5, 0]} rt={0.05} rb={0.07} h={3.0} c="#3a3f4a" />
        <Sph p={[0, 3.15, 0]} r={0.17} c="#ffe9a8" e="#ffca55" ei={0.7} />
      </group>))}
    <Crowd t={t} />
  </group>
);

// ---------- karakter + overlay ----------
const HEAD_Y: Record<string, number> = {kid: 1.30, dad: 1.62, ollie: 1.55, sam: 1.18, maya: 1.16};
type CharP = {who: RWho; p: V3; ry?: number; expr?: RExpr; talk?: number; t: number;
  scale?: number; sit?: number; lean?: number; nod?: number; tilt?: number;
  arms?: {flex: number; abd: number; elbow: number; k?: number}; wave?: number;
  children?: React.ReactNode};
const Char: React.FC<CharP> = ({who, p, ry = 0, expr = 'neutral', talk, t, scale = 1,
  sit, lean, nod, tilt, arms, wave, children}) => (
  <group position={p} rotation={[0, ry, 0]} scale={scale}>
    <Roblox c={{who, p: [0, 0, 0], ry: 0, expr, talk, t, blink: true, sit, lean, nod, tilt, arms, wave, waveT: t}} />
    {children}
  </group>);

/** Ten redesign (Ihsan): mage rapih — jubah panjang HITAM belah depan di atas
 *  mata kaki, kalung HIJAU di dada, rambut hitam LURUS tanpa hiasan kepala,
 *  jeans hitam + sepatu merah (spec 'ten'), kulit sangat putih, mata biru.
 *  Mode serius: mata merah menyala + rambut lurus memanjang. */
const Ten: React.FC<{p: V3; ry?: number; expr?: RExpr; t: number; serious?: number;
  soot?: boolean; sit?: number; lean?: number; arms?: CharP['arms']; staff?: boolean}> =
  ({p, ry = 0, expr = 'neutral', t, serious = 0, soot, sit, lean, arms, staff = true}) => (
  <Char who="ten" p={p} ry={ry} expr={expr} t={t} sit={sit} lean={lean} arms={arms}
        talk={talkAt(t, TALK.ten)} scale={1 + serious * 0.07}>
    {/* jubah hitam: badan atas rapih pas badan */}
    <Cyl p={[0, 0.94, 0]} rt={0.335} rb={0.37} h={0.52} c="#17181d" />
    <Cyl p={[0, 1.16, 0]} rt={0.30} rb={0.335} h={0.14} c="#101116" />
    {/* rok jubah panjang belah depan (celah di +z) sampai di atas mata kaki:
        jeans hitam + sepatu merah terbaca di celah dan di bawah kelim */}
    <mesh position={[0, 0.58, 0]} castShadow>
      <cylinderGeometry args={[0.38, 0.47, 0.50, 28, 1, true, 0.74, Math.PI * 2 - 1.48]} />
      <meshStandardMaterial color="#17181d" roughness={0.88} side={THREE.DoubleSide} />
    </mesh>
    {/* lis tepi belahan depan + kelim bawah */}
    {[-1, 1].map((sg) => (
      <B key={'trim' + sg} p={[sg * 0.30, 0.59, 0.32]} s={[0.045, 0.52, 0.045]}
         c="#2e3138" r={[0.10, 0, sg * -0.10]} />))}
    <mesh position={[0, 0.34, 0]} rotation={[Math.PI / 2, 0, 0]}>
      <torusGeometry args={[0.465, 0.022, 8, 36]} />
      <meshStandardMaterial color="#2e3138" roughness={0.85} />
    </mesh>
    {/* sabuk + lengan jubah rapih */}
    <B p={[0, 0.80, 0.30]} s={[0.46, 0.07, 0.05]} c="#0c0d10" />
    <Sph p={[0, 0.80, 0.34]} r={0.045} c="#3f4652" s={[1.3, 0.8, 0.5]} />
    <Cone p={[-0.42, 0.90, 0.02]} r={0.15} h={0.48} c="#17181d" rot={[0, 0, 0.30]} />
    <Cone p={[0.42, 0.90, 0.02]} r={0.15} h={0.48} c="#17181d" rot={[0, 0, -0.30]} />
    {/* kalung HIJAU jelas di dada: rantai manik + liontin zamrud */}
    <mesh position={[0, 1.10, 0.24]} rotation={[1.12, 0, 0]}>
      <torusGeometry args={[0.155, 0.026, 10, 32]} />
      <meshStandardMaterial color="#17b26a" emissive="#0a7a44" emissiveIntensity={0.55} roughness={0.35} />
    </mesh>
    {[-0.11, -0.055, 0, 0.055, 0.11].map((x, i) => (
      <Sph key={'bead' + i} p={[x, 1.005 - Math.abs(x) * 0.55, 0.375]} r={0.028}
           c="#22c55e" e="#0a7a44" ei={0.6} />))}
    <Cone p={[0, 0.925, 0.385]} r={0.062} h={0.15} c="#10b981" rot={[Math.PI, 0, 0]}
          e="#059669" ei={0.95} />
    <Sph p={[0, 1.005, 0.385]} r={0.035} c="#34d399" e="#059669" ei={0.9} />
    {/* rambut hitam LURUS rapih pendek, TANPA hiasan kepala apa pun:
        panel atas rata + poni lurus rata di dahi + sisi rata */}
    <Sph p={[0, 1.615, -0.06]} r={0.29} c="#0d0b0a" s={[1.30, 0.58, 1.20]} />
    <B p={[0, 1.575, 0.205]} s={[0.52, 0.15, 0.10]} c="#0d0b0a" r={[0.10, 0, 0]} />
    {[-0.20, -0.10, 0, 0.10, 0.20].map((x) => (
      <B key={'fringe' + x} p={[x, 1.545, 0.235]} s={[0.085, 0.15, 0.045]} c="#141110" />))}
    <B p={[-0.335, 1.44, 0.02]} s={[0.09, 0.34, 0.34]} c="#0d0b0a" />
    <B p={[0.335, 1.44, 0.02]} s={[0.09, 0.34, 0.34]} c="#0d0b0a" />
    <B p={[0, 1.46, -0.26]} s={[0.58, 0.42, 0.10]} c="#0d0b0a" />
    {/* mata ANIME STYLE: besar vertikal, iris besar, highlight, garis atas tebal,
        alis tipis; normal iris biru, serius iris merah menyala */}
    {[-0.105, 0.105].map((x) => (<group key={'eye' + x} position={[x, 1.325, 0.225]}>
      <Sph p={[0, 0, 0]} r={0.058} c="#ffffff" s={[0.78, 1.38, 0.38]} />
      <Sph p={[0, -0.008, 0.018]} r={0.041 + serious * 0.008}
           c={serious > 0.4 ? '#e8110c' : '#1f6fe8'} s={[0.82, 1.42, 0.42]}
           e={serious > 0.4 ? '#ff1100' : '#0d4fb8'} ei={0.75 + serious * 1.7} />
      <Sph p={[0, -0.01, 0.034]} r={0.019} c="#0a0a12" s={[0.8, 1.5, 0.4]} />
      <Sph p={[-0.016, 0.030, 0.045]} r={0.0135} c="#ffffff" e="#ffffff" ei={0.9} />
      <Sph p={[0.018, -0.034, 0.045]} r={0.0075} c="#ffffff" e="#ffffff" ei={0.8} />
      <mesh position={[0, 0.012, 0.030]} scale={[0.82, 1.42, 1]}>
        <torusGeometry args={[0.056, 0.0135, 8, 24, Math.PI]} />
        <meshStandardMaterial color="#0d0b0a" roughness={0.6} />
      </mesh>
      <B p={[0, 0.128, 0.012]} s={[0.125, 0.020, 0.028]} c="#241a14" r={[0, 0, x < 0 ? 0.10 : -0.10]} />
    </group>))}
    {serious > 0.05 && (<>
      {/* rambut lurus memanjang: panel rata jatuh ke punggung + helai lurus samping */}
      <B p={[0, 1.00, -0.31]} s={[0.56, 1.18 * serious + 0.1, 0.12]} c="#0d0b0a" r={[0.10, 0, 0]} />
      <B p={[-0.35, 1.06, -0.04]} s={[0.13, 1.0 * serious + 0.1, 0.30]} c="#141110" />
      <B p={[0.35, 1.06, -0.04]} s={[0.13, 1.0 * serious + 0.1, 0.30]} c="#141110" />
      {[-0.18, -0.06, 0.06, 0.18].map((x) => (
        <B key={'strand' + x} p={[x, 0.98, -0.385]} s={[0.055, 1.05 * serious + 0.1, 0.04]}
           c="#1d1917" r={[0.10, 0, 0]} />))}
      <mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.72, 0.045, 10, 40]} />
        <meshStandardMaterial color="#ff4433" emissive="#cc1100" emissiveIntensity={1.5 * serious} />
      </mesh>
      <pointLight position={[0, 1.35, 0.55]} intensity={2.6 * serious} distance={3.2} color="#ff5544" />
    </>)}
    {soot && (<>
      <Sph p={[0, 1.34, 0.19]} r={0.20} c="#241d1a" s={[1.25, 0.95, 0.35]} />
      <B p={[-0.11, 1.47, 0.24]} s={[0.17, 0.045, 0.03]} c="#0d0a09" r={[0, 0, 0.5]} />
      <B p={[0.11, 1.47, 0.24]} s={[0.17, 0.045, 0.03]} c="#0d0a09" r={[0, 0, -0.5]} />
    </>)}
    {staff && (<group position={[0.52, 0, 0.14]} scale={1.12} rotation={[0, 0, serious > 0.4 ? -0.28 : -0.08]}>
      {/* tongkat hitam */}
      <Cyl p={[0, 0.74, 0]} rt={0.034} rb={0.046} h={1.48} c="#101116" />
      <Cyl p={[0, 0.30, 0]} rt={0.052} rb={0.052} h={0.10} c="#26282f" />
      <Cyl p={[0, 1.42, 0]} rt={0.055} rb={0.045} h={0.12} c="#26282f" />
      {/* crystal HITAM cerah/berkilau (oktahedron mengkilap + kilau putih) */}
      <mesh position={[0, 1.80, 0]} rotation={[0, 0.5, 0]} scale={[0.82, 1.55, 0.82]} castShadow>
        <octahedronGeometry args={[0.135, 0]} />
        <meshStandardMaterial color="#232733" metalness={0.92} roughness={0.12}
          emissive={serious > 0.4 ? '#5c0d08' : '#2c3448'} emissiveIntensity={0.85 + serious * 1.1} />
      </mesh>
      <Sph p={[-0.045, 1.90, 0.085]} r={0.020} c="#ffffff" e="#ffffff" ei={1.6} s={[0.7, 1.6, 0.5]} />
      <Sph p={[0.055, 1.72, 0.08]} r={0.013} c="#dfe8ff" e="#cdd9ff" ei={1.4} />
      {serious > 0.4 && <pointLight position={[0, 1.82, 0.25]} intensity={3.2} distance={3.4} color="#ff3322" />}
      {/* ornamen TANGAN MANUSIA: telapak menangkup crystal dari bawah,
          empat jari melengkung mencengkeram sisi crystal + ibu jari di depan */}
      <Sph p={[0, 1.565, -0.01]} r={0.115} c="#23252c" s={[1.15, 0.72, 1.05]} />
      <B p={[0, 1.50, -0.02]} s={[0.17, 0.13, 0.17]} c="#1b1c22" />
      {[-0.105, -0.037, 0.037, 0.105].map((x, i) => {
        const lift = [0.86, 1.0, 0.97, 0.82][i];
        return (<group key={'finger' + i}>
          <Sph p={[x, 1.615, 0.055]} r={0.034} c="#2b2e36" s={[0.9, 1.25, 0.9]} />
          <Cyl p={[x * 1.12, 1.615 + 0.085 * lift, 0.045]} rt={0.026} rb={0.031}
               h={0.17 * lift} c="#23252c" r={[0.18, 0, x * -1.1]} />
          <Sph p={[x * 1.22, 1.705 + 0.085 * lift, 0.028]} r={0.030} c="#2b2e36" />
          <Cyl p={[x * 0.92, 1.765 + 0.085 * lift, 0.045]} rt={0.020} rb={0.026}
               h={0.13 * lift} c="#23252c" r={[0.55, 0, x * 2.6]} />
          <Sph p={[x * 0.55, 1.825 + 0.085 * lift, 0.075]} r={0.023} c="#343842" s={[0.9, 1.2, 0.9]} />
        </group>);
      })}
      {/* ibu jari mencengkeram dari depan-bawah */}
      <Cyl p={[-0.115, 1.66, 0.085]} rt={0.028} rb={0.034} h={0.20} c="#23252c" r={[0.35, 0, -0.55]} />
      <Sph p={[-0.075, 1.765, 0.115]} r={0.030} c="#2b2e36" s={[0.9, 1.25, 0.9]} />
    </group>)}
  </Char>);

const Beard: React.FC<{y: number; c: string; s?: number}> = ({y, c, s = 1}) => (
  <group>
    {[[0.17, 0.235, 0.20], [0.04, 0.22, 0.23], [-0.09, 0.185, 0.24],
      [-0.21, 0.145, 0.23], [-0.32, 0.10, 0.20]].map(([dy, r, z], i) => (
      <Sph key={'bd' + i} p={[0, y + dy * s, z * s]} r={r * s} c={c} s={[1.08, 0.66, 0.62]} />))}
    {[-1, 1].map((sg) => (
      <Sph key={'sb' + sg} p={[sg * 0.235 * s, y + 0.10 * s, 0.10 * s]} r={0.13 * s}
           c={c} s={[0.62, 1.55, 0.85]} />))}
    {/* kumis dua gumpal di atas janggut */}
    {[-1, 1].map((sg) => (
      <Sph key={'ms' + sg} p={[sg * 0.085 * s, y + 0.27 * s, 0.25 * s]} r={0.075 * s}
           c={c} s={[1.35, 0.55, 0.6]} />))}
  </group>);
const Robe: React.FC<{c: string; h?: number}> = ({c, h = 1.0}) => (
  <Cyl p={[0, 0.58, 0]} rt={0.34} rb={0.48} h={h} c={c} />);

const Zeus: React.FC<{p: V3; t: number; expr?: RExpr}> = ({p, t, expr = 'angry'}) => (
  <Char who="ollie" p={p} expr={expr} t={t} arms={{flex: 0.9, abd: 0.7, elbow: 0.4, k: 1}}>
    <Robe c="#f4efe2" /><Beard y={1.28} c="#f2f2f2" s={1.15} />
    <mesh position={[0, 1.78, 0]} rotation={[Math.PI / 2.3, 0, 0]}>
      <torusGeometry args={[0.24, 0.045, 8, 24]} />
      <meshStandardMaterial color="#3f9440" roughness={0.9} />
    </mesh>
    <Bolt p={[0.62, 0.95, 0.25]} s={0.62} />
  </Char>);
const Thor: React.FC<{p: V3; t: number; expr?: RExpr}> = ({p, t, expr = 'angry'}) => (
  <Char who="dad" p={p} expr={expr} t={t} talk={talkAt(t, TALK.thor)}
        arms={{flex: 1.1, abd: 0.5, elbow: 0.3, k: 1}}>
    <Robe c="#7a8899" /><Beard y={1.36} c="#a85a2a" />
    <Sph p={[0, 1.86, 0]} r={0.27} c="#b9c4d4" s={[1.15, 0.72, 1.1]} />
    <Cone p={[-0.36, 1.92, 0]} r={0.09} h={0.42} c="#e8e2d2" rot={[0, 0, 1.15]} />
    <Cone p={[0.36, 1.92, 0]} r={0.09} h={0.42} c="#e8e2d2" rot={[0, 0, -1.15]} />
    <B p={[0, 0.95, -0.30]} s={[0.72, 1.25, 0.09]} c="#b8322e" r={[0.1, 0, 0]} />
    <group position={[0.58, 1.05, 0.22]} rotation={[0, 0, -0.5]}>
      <Cyl p={[0, 0, 0]} rt={0.04} rb={0.04} h={0.55} c="#6b4a2c" />
      <B p={[0, 0.36, 0]} s={[0.42, 0.24, 0.24]} c="#9aa8ba" />
    </group>
  </Char>);
/** Sphinx beneran (revisi): badan singa berbaring, kaki depan menjulur,
 *  kepala manusia + nemes Mesir biru-emas bergaris, ekor melengkung. */
const Sphinx: React.FC<{p: V3; t: number; cry?: number}> = ({p, t, cry = 0}) => (
  <group position={p} rotation={[0, -0.32, 0]} scale={1.12}>
    {/* badan singa berbaring + paha belakang */}
    <Sph p={[0, 0.50, -0.55]} r={0.56} c="#d9a84e" s={[0.98, 0.80, 1.95]} />
    <Sph p={[-0.44, 0.44, -1.08]} r={0.35} c="#c9973f" s={[0.72, 0.95, 1.35]} />
    <Sph p={[0.44, 0.44, -1.08]} r={0.35} c="#c9973f" s={[0.72, 0.95, 1.35]} />
    <Sph p={[-0.50, 0.17, -0.55]} r={0.20} c="#c9973f" s={[0.8, 0.6, 1.5]} />
    <Sph p={[0.50, 0.17, -0.55]} r={0.20} c="#c9973f" s={[0.8, 0.6, 1.5]} />
    {/* dada tegak + kaki depan menjulur ke depan */}
    <Sph p={[0, 0.76, 0.30]} r={0.49} c="#e0b45c" s={[1.02, 1.18, 0.92]} />
    {[-0.28, 0.28].map((x) => (<group key={'leg' + x}>
      <Cyl p={[x, 0.24, 0.78]} rt={0.145} rb={0.17} h={1.25} c="#d9a84e" r={[Math.PI / 2, 0, 0]} />
      <Sph p={[x, 0.17, 1.42]} r={0.20} c="#e0b45c" s={[1.0, 0.62, 1.4]} />
      {[-0.09, 0, 0.09].map((dx) => (
        <B key={'toe' + dx} p={[x + dx, 0.20, 1.68]} s={[0.035, 0.10, 0.05]} c="#8a5f36" />))}
    </group>))}
    {/* ekor melengkung ke atas + jambul */}
    {[[0.48, 0.42, -1.55], [0.62, 0.62, -1.72], [0.68, 0.88, -1.78], [0.66, 1.12, -1.72]].map((q, i) => (
      <Sph key={'tail' + i} p={q as V3} r={0.085} c="#c9973f" />))}
    <Cone p={[0.64, 1.34, -1.66]} r={0.13} h={0.34} c="#8a5f36" rot={[0.35, 0, 0.15]} />
    {/* leher + kerah emas */}
    <Cyl p={[0, 1.22, 0.36]} rt={0.21} rb={0.31} h={0.58} c="#e8b07d" />
    <mesh position={[0, 1.06, 0.36]} rotation={[Math.PI / 2.25, 0, 0]}>
      <torusGeometry args={[0.34, 0.075, 10, 28]} />
      <meshStandardMaterial color="#d9a84e" roughness={0.4} />
    </mesh>
    {/* kepala manusia */}
    <Sph p={[0, 1.62, 0.38]} r={0.34} c="#eec27a" s={[0.92, 1.06, 0.96]} />
    <Sph p={[0, 1.40, 0.52]} r={0.17} c="#eec27a" s={[1.0, 0.75, 0.8]} />
    <Cone p={[0, 1.56, 0.72]} r={0.05} h={0.16} c="#e0a86a" rot={[1.35, 0, 0]} />
    <Sph p={[-0.13, 1.68, 0.68]} r={0.042} c="#1c1614" />
    <Sph p={[0.13, 1.68, 0.68]} r={0.042} c="#1c1614" />
    <B p={[-0.13, 1.78, 0.68]} s={[0.15, 0.035, 0.03]} c="#3a2a18" r={[0, 0, 0.18]} />
    <B p={[0.13, 1.78, 0.68]} s={[0.15, 0.035, 0.03]} c="#3a2a18" r={[0, 0, -0.18]} />
    <B p={[0, 1.44, 0.68]} s={[0.17, 0.04, 0.03]} c="#a85a3a" />
    {/* nemes: mahkota + flap samping bergaris biru-emas */}
    <Sph p={[0, 1.90, 0.30]} r={0.39} c="#2456a8" s={[1.28, 0.58, 1.18]} />
    <B p={[0, 1.84, 0.66]} s={[0.58, 0.13, 0.10]} c="#d9a84e" />
    {[-1, 1].map((sg) => (<group key={'nem' + sg}>
      <B p={[sg * 0.43, 1.48, 0.30]} s={[0.24, 1.0, 0.58]} c="#2456a8" r={[0, 0, sg * -0.07]} />
      {[1.78, 1.58, 1.38, 1.18].map((yy) => (
        <B key={'stripe' + yy} p={[sg * 0.45, yy, 0.30]} s={[0.26, 0.075, 0.60]} c="#d9a84e" r={[0, 0, sg * -0.07]} />))}
    </group>))}
    <B p={[0, 1.50, -0.02]} s={[0.78, 0.95, 0.16]} c="#1d4486" />
    {/* uraeus di dahi + janggut palsu bertumpuk */}
    <Sph p={[0, 1.94, 0.70]} r={0.065} c="#d9a84e" e="#aa7700" ei={0.5} s={[0.8, 1.25, 0.8]} />
    {[1.32, 1.22, 1.12].map((yy, i) => (
      <B key={'fb' + i} p={[0, yy, 0.62]} s={[0.11 - i * 0.015, 0.09, 0.07]} c="#2456a8" />))}
    {cry > 0 && [-0.13, 0.13].map((x) => (
      <Sph key={'tear' + x} p={[x, 1.56 - ((t * 0.9) % 0.6), 0.72]} r={0.055}
           c="#57c8ff" s={[0.7, 1.6, 0.7]} e="#2288ff" ei={0.5} />))}
  </group>);
const Anubis: React.FC<{p: V3; t: number}> = ({p, t}) => (
  <Char who="sam" p={p} expr="neutral" t={t} talk={talkAt(t, TALK.anubis)}>
    <Robe c="#22242e" />
    <Cone p={[-0.16, 1.62, 0]} r={0.09} h={0.55} c="#14161e" rot={[0, 0, 0.12]} />
    <Cone p={[0.16, 1.62, 0]} r={0.09} h={0.55} c="#14161e" rot={[0, 0, -0.12]} />
    <B p={[0, 1.12, 0.28]} s={[0.26, 0.2, 0.34]} c="#1c1e28" />
    <Sph p={[0, 1.14, 0.47]} r={0.055} c="#0d0e14" />
    <mesh position={[0, 1.02, 0.08]} rotation={[Math.PI / 2.4, 0, 0]}>
      <torusGeometry args={[0.26, 0.06, 8, 24]} />
      <meshStandardMaterial color="#d9a84e" roughness={0.5} />
    </mesh>
    <Sph p={[-0.10, 1.24, 0.20]} r={0.032} c="#ffd21f" e="#ffaa00" ei={1.0} />
    <Sph p={[0.10, 1.24, 0.20]} r={0.032} c="#ffd21f" e="#ffaa00" ei={1.0} />
  </Char>);
const Odin: React.FC<{p: V3; t: number}> = ({p, t}) => (
  <Char who="ollie" p={p} expr="neutral" t={t} talk={talkAt(t, TALK.odin)}
        arms={{flex: 0.85, abd: 0.35, elbow: 0.25, k: 1}}>
    <Robe c="#4a5a78" /><Beard y={1.26} c="#c9c9c9" s={1.1} />
    <Cyl p={[-0.11, 1.58, 0.24]} rt={0.085} rb={0.085} h={0.035} c="#14161e" r={[Math.PI / 2, 0, 0]} />
    <B p={[0, 1.66, 0.22]} s={[0.55, 0.05, 0.03]} c="#14161e" r={[0, 0, 0.42]} />
    <Cyl p={[-0.58, 0.95, 0.1]} rt={0.035} rb={0.04} h={1.9} c="#6b4a2c" />
    <Cone p={[-0.58, 2.05, 0.1]} r={0.09} h={0.34} c="#cfd8e6" />
    {/* kartu BPJS besar di tangan */}
    <group position={[0.42, 0.98, 0.42]} rotation={[-0.12, -0.25, 0]}>
      <B p={[0, 0, -0.015]} s={[0.62, 0.42, 0.03]} c="#ffffff" />
      <Sign p={[0, 0, 0.005]} w={0.6} h={0.4} text={"BPJS\nKesehatan"} bg="#0a8a4a" fg="#ffffff" />
    </group>
  </Char>);
const Kitsune: React.FC<{p: V3; t: number}> = ({p, t}) => (
  <Char who="maya" p={[p[0], p[1] + Math.abs(Math.sin(t * 5)) * 0.05, p[2]]} expr="smile" t={t}
        talk={talkAt(t, TALK.kitsune)} arms={{flex: 0.95, abd: 0.25, elbow: 0.2, k: 1}}>
    <Robe c="#e86a2a" h={0.9} />
    <Cone p={[-0.17, 1.48, 0]} r={0.11} h={0.4} c="#e86a2a" rot={[0, 0, 0.18]} />
    <Cone p={[0.17, 1.48, 0]} r={0.11} h={0.4} c="#e86a2a" rot={[0, 0, -0.18]} />
    <Cone p={[-0.20, 1.66, 0]} r={0.055} h={0.16} c="#ffffff" rot={[0, 0, 0.18]} />
    <Cone p={[0.20, 1.66, 0]} r={0.055} h={0.16} c="#ffffff" rot={[0, 0, -0.18]} />
    <Cone p={[0.42, 0.55, -0.42]} r={0.17} h={0.95} c="#e86a2a" rot={[2.5, 0, -0.55]} />
    <Cone p={[0.62, 0.95, -0.62]} r={0.12} h={0.4} c="#ffffff" rot={[2.5, 0, -0.55]} />
    <group position={[0, 0.82, 0.42]}>
      <B p={[0, 0, 0]} s={[0.55, 0.42, 0.42]} c="#c9973f" />
      <B p={[0, 0.22, 0]} s={[0.57, 0.05, 0.1]} c="#8a5f36" />
      <Sign p={[0, 0.02, 0.22]} w={0.42} h={0.24} text="PAKET" bg="#fff6df" fg="#7a2e1d" />
    </group>
  </Char>);
const Kebab: React.FC<{p: V3; r?: V3}> = ({p, r = [0, 0, 0.4]}) => (
  <group position={p} rotation={r}>
    <Cyl p={[0, 0, 0]} rt={0.02} rb={0.02} h={0.62} c="#d9c9a8" />
    <Sph p={[0, 0.16, 0]} r={0.11} c="#9c5a34" s={[1, 1.3, 1]} />
    <Sph p={[0, 0.02, 0]} r={0.10} c="#b06a3a" s={[1, 1.2, 1]} />
    <Sph p={[0, -0.12, 0]} r={0.09} c="#7ab648" />
    <Cone p={[0, -0.30, 0]} r={0.13} h={0.34} c="#f2e2c4" rot={[Math.PI, 0, 0]} />
  </group>);
const Firaun: React.FC<{p: V3; t: number; expr?: RExpr; kebab?: boolean}> =
  ({p, t, expr = 'smile', kebab}) => (
  <Char who="dad" p={p} expr={expr} t={t} talk={talkAt(t, TALK.firaun)}
        arms={kebab ? {flex: 1.05, abd: 0.3, elbow: 0.15, k: 1} : undefined}>
    <Robe c="#f6ead2" />
    <B p={[0, 1.92, 0]} s={[0.62, 0.24, 0.55]} c="#2456a8" />
    <B p={[-0.38, 1.55, 0.02]} s={[0.2, 0.85, 0.48]} c="#2456a8" />
    <B p={[0.38, 1.55, 0.02]} s={[0.2, 0.85, 0.48]} c="#2456a8" />
    {[-0.2, 0, 0.2].map((x) => (
      <B key={'nm' + x} p={[x, 1.92, 0.29]} s={[0.1, 0.26, 0.03]} c="#d9a84e" />))}
    <Sph p={[0, 2.08, 0.2]} r={0.07} c="#d9a84e" e="#aa7700" ei={0.5} />
    <mesh position={[0, 1.28, 0.1]} rotation={[Math.PI / 2.4, 0, 0]}>
      <torusGeometry args={[0.3, 0.07, 8, 24]} />
      <meshStandardMaterial color="#d9a84e" roughness={0.45} />
    </mesh>
    {kebab && <group scale={1.35}><Kebab p={[0.50, 0.82, 0.42]} /></group>}
  </Char>);
const Minotaur: React.FC<{p: V3; t: number; ry?: number; rz?: number; expr?: RExpr}> =
  ({p, t, ry = 0, rz = 0, expr = 'angry'}) => (
  <group position={p} rotation={[0, ry, rz]}>
    <Char who="dad" p={[0, 0, 0]} expr={expr} t={t} scale={1.24}
          arms={{flex: 0.7, abd: 0.85, elbow: 0.5, k: 1}}>
      <Robe c="#6e4526" h={1.1} />
      <B p={[0, 1.66, 0.06]} s={[0.58, 0.6, 0.55]} c="#7a4a2a" />
      <B p={[0, 1.48, 0.42]} s={[0.42, 0.3, 0.3]} c="#c9977a" />
      <Sph p={[-0.11, 1.50, 0.58]} r={0.045} c="#4a2c18" />
      <Sph p={[0.11, 1.50, 0.58]} r={0.045} c="#4a2c18" />
      <mesh position={[0, 1.36, 0.55]} rotation={[0.3, 0, 0]}>
        <torusGeometry args={[0.11, 0.022, 8, 20]} />
        <meshStandardMaterial color="#d9a84e" roughness={0.4} />
      </mesh>
      <Sph p={[-0.16, 1.78, 0.34]} r={0.045} c="#ff2211" e="#ff0000" ei={1.2} />
      <Sph p={[0.16, 1.78, 0.34]} r={0.045} c="#ff2211" e="#ff0000" ei={1.2} />
      <Cone p={[-0.52, 1.86, 0]} r={0.11} h={0.72} c="#e8e2d2" rot={[0, 0, 1.35]} />
      <Cone p={[0.52, 1.86, 0]} r={0.11} h={0.72} c="#e8e2d2" rot={[0, 0, -1.35]} />
      <Cone p={[-0.78, 2.08, 0]} r={0.07} h={0.4} c="#e8e2d2" rot={[0, 0, 0.5]} />
      <Cone p={[0.78, 2.08, 0]} r={0.07} h={0.4} c="#e8e2d2" rot={[0, 0, -0.5]} />
    </Char>
  </group>);
const Satpam: React.FC<{p: V3; t: number}> = ({p, t}) => (
  <Char who="sam" p={p} expr="neutral" t={t} wave={0.85}>
    <Robe c="#24406e" h={0.95} />
    <Cyl p={[0, 1.42, 0]} rt={0.26} rb={0.28} h={0.16} c="#1c3054" />
    <B p={[0, 1.36, 0.30]} s={[0.4, 0.05, 0.24]} c="#141f38" />
    <Sph p={[0, 1.44, 0.27]} r={0.055} c="#d9a84e" e="#aa7700" ei={0.4} />
    <Sign p={[0, 0.92, 0.36]} w={0.52} h={0.2} text="SATPAM" bg="#24406e" fg="#ffffff" />
    <B p={[0.3, 0.78, 0.3]} s={[0.05, 0.22, 0.05]} c="#cfd8e6" />
  </Char>);
const Arthur: React.FC<{p: V3; t: number}> = ({p, t}) => (
  <Char who="dad" p={p} expr="smile" t={t} wave={0.7}>
    <Robe c="#8c2e3e" />
    <B p={[0, 0.95, -0.30]} s={[0.72, 1.25, 0.09]} c="#6e1f30" r={[0.1, 0, 0]} />
    <Cyl p={[0, 1.94, 0]} rt={0.27} rb={0.29} h={0.2} c="#d9a84e" />
    {[-0.2, -0.07, 0.07, 0.2].map((x) => (
      <Cone key={'cr' + x} p={[x, 2.14, 0.1]} r={0.06} h={0.22} c="#d9a84e" />))}
    <Beard y={1.38} c="#d8d8d8" s={0.85} />
  </Char>);

// ---------- face key mengikuti subjek ----------
const SUBJ: Record<string, THREE.Vector3> = Object.fromEntries(TAKES.map((tk) => {
  const m = /pos:([-\d.]+),([-\d.]+),([-\d.]+)/.exec(tk.keys[0].sub[0]);
  return [tk.name, m ? new THREE.Vector3(+m[1], +m[2], +m[3]) : new THREE.Vector3()];
}));
const FaceKey: React.FC<{n: string; cam: THREE.Vector3}> = ({n, cam}) => {
  const s = SUBJ[n]; if (!s) return null;
  const d = new THREE.Vector3(cam.x - s.x, 0, cam.z - s.z);
  if (d.lengthSq() < 1e-6) d.set(0, 0, 1);
  d.normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), 0.8);
  return <pointLight position={[s.x + d.x * 1.2, s.y + 0.6, s.z + d.z * 1.2]}
                     intensity={2.4} distance={3.6} decay={1.8} color="#ffe2c4" />;
};

export const SetBefore: React.FC<P> = ({f, cam}) => {
  const sh = shotAt(f), t = f / 30, n = sh.name;
  const lt = t - (SHOT_REAL[n] ?? 0);
  const appleY = lerp(3.1, 1.62, sm(lt / 2.2));
  const boom = n === 's13' ? sm((lt - 0.45) / 0.25) * (1 - sm((lt - 1.25) / 0.4)) : 0;
  const fly = n === 's18' ? sm(lt / 1.5) : 0;
  return (<>
    {n !== 's21' && <World t={t} />}
    <FaceKey n={n} cam={cam} />
    {n === 's01' && (<>
      {/* revisi hook: Ten utuh di kiri depan, wajah/jubah jelas, dewa berantem di kanan */}
      <Ten p={[-1.52, 0, 0.55]} ry={0.55} expr="wow" t={t} lean={0.1} />
      <Zeus p={[-0.30, 0, -0.5]} t={t} /><Thor p={[1.20, 0, -0.4]} t={t} />
    </>)}
    {n === 's02' && (<>
      <Zeus p={[-0.7, 0, -0.9]} t={t} expr="worried" /><Thor p={[1.0, 0, 0]} t={t} />
    </>)}
    {n === 's03' && <Ten p={[-9, 0, 0]} expr="wow" t={t} lean={0.14} />}
    {n === 's04' && <Ten p={[-9, 0, 0]} expr="scared" t={t}
                        arms={{flex: 1.5, abd: 0.9, elbow: 0.4, k: 1}} />}
    {n === 's05' && (<>
      <Ten p={[-1.0, 0, 0]} expr="worried" t={t} /><Sphinx p={[1.0, 0, -0.2]} t={t} />
    </>)}
    {n === 's06' && (<>
      <Ten p={[-0.9, 0, 0]} expr="angry" t={t} lean={0.18}
           arms={{flex: 1.3, abd: 0.4, elbow: 0.2, k: 1}} />
      <Sphinx p={[1.15, 0, -0.5]} t={t} />
    </>)}
    {n === 's07' && (<>
      <Ten p={[-1.25, 0, -0.4]} expr="worried" t={t} /><Sphinx p={[0.9, 0, 0]} t={t} cry={1} />
    </>)}
    {n === 's08' && (<>
      <Ten p={[-1.0, 0, 0]} expr="scared" t={t} /><Anubis p={[1.0, 0, 0]} t={t} />
    </>)}
    {n === 's09' && (<>
      <Ten p={[-1.15, 0, -0.3]} expr="worried" t={t} /><Odin p={[0.9, 0, 0]} t={t} />
    </>)}
    {n === 's10' && (<>
      <Ten p={[-1.0, 0, 0]} expr="sad" t={t} /><Kitsune p={[1.0, 0, 0]} t={t} />
    </>)}
    {n === 'montase_satpam' && <Satpam p={[-9, 0, -1.05]} t={t} />}
    {n === 'montase_kebab' && <Firaun p={[8, 0, -2.2]} t={t} kebab />}
    {n === 'montase_arthur' && <Arthur p={[13, 0, -2.2]} t={t} />}
    {n === 's11' && (<>
      <Ten p={[-5, 0, 0]} expr="sad" t={t} sit={1} staff={false} />
      <Sph p={[-5, appleY, 0.25]} r={0.14} c="#e83a30" />
      <Cyl p={[-5, appleY + 0.16, 0.25]} rt={0.02} rb={0.02} h={0.14} c="#6b4a2c" />
    </>)}
    {n === 's12' && <Ten p={[-5, 0, 0]} expr="grin" t={t} lean={-0.06}
                        arms={{flex: 1.4, abd: 0.6, elbow: 0.2, k: 1}} />}
    {(n === 's13' || n === 'jerit') && (<>
      <Ten p={[-5, 0, 0]} expr="scared" t={t} soot={lt > 0.5 || n === 'jerit'}
           arms={{flex: 1.7, abd: 1.0, elbow: 0.3, k: 1}} />
      {boom > 0.02 && (<group position={[-4.48, 1.78, 0.3]} scale={boom}>
        <Sph p={[0, 0, 0]} r={0.42} c="#ff9a2a" e="#ff6600" ei={1.4} s={[1.25, 1, 1]} />
        {Array.from({length: 8}, (_, i) => {
          const a = i / 8 * Math.PI * 2;
          return <Cone key={'ex' + i} p={[Math.cos(a) * 0.62, Math.sin(a) * 0.62, 0]}
                       r={0.13} h={0.55} c="#ffd21f" rot={[0, 0, a - Math.PI / 2]}
                       e="#ffaa00" ei={1.1} />;
        })}
      </group>)}
    </>)}
    {n === 's14' && (<>
      <Firaun p={[6.9, 0, -2.0]} t={t} expr="scared" />
      <Minotaur p={[9.1, 0, -1.2]} t={t} ry={-0.5} />
    </>)}
    {n === 's15' && (<>
      <Ten p={[7.1, 0, 0]} expr="scared" t={t} lean={-0.12}
           arms={{flex: 1.2, abd: 0.3, elbow: 0.5, k: 1}} />
      <Minotaur p={[9.05, 0, -0.4]} t={t} ry={-0.35} />
    </>)}
    {n === 's16' && (<>
      <Ten p={[7.1, 0, 0]} expr="angry" t={t} serious={sm(lt / 1.0)} />
      <Minotaur p={[8.9, 0, -1.1]} t={t} ry={-0.4} expr="worried" />
    </>)}
    {n === 's17' && (<>
      <Ten p={[7.1, 0, 0]} expr="angry" t={t} serious={1}
           arms={{flex: 1.5, abd: 0.55, elbow: 0.15, k: 1}} />
      <Minotaur p={[9.05, 0, -0.4]} t={t} ry={-0.35} expr="scared" />
      {lt > 0.7 && (<>
        <Cyl p={[8.38, 1.56, 0.05]} rt={0.13} rb={0.30} h={1.75} c="#ff5544"
             r={[0, 0, Math.PI / 2 - 0.29]} e="#ff1100" ei={1.8} />
        <Sph p={[9.05, 1.35, -0.2]} r={0.55} c="#ffb02a" e="#ff7700" ei={1.5} s={[1, 1.15, 0.7]} />
        <pointLight position={[8.2, 1.5, 0.8]} intensity={7} distance={6} color="#ff6644" />
      </>)}
    </>)}
    {n === 's18' && (<>
      <Ten p={[7.1, 0, 0]} expr="wow" t={t} serious={1 - sm(lt / 1.2)} />
      <Minotaur p={[9.0 + fly * 2.6, fly * 2.1, -0.4 - fly * 0.8]} t={t}
                ry={-0.35} rz={fly * 2.4} expr="scared" />
    </>)}
    {n === 's19' && (<>
      <Ten p={[7.6, 0, 0]} expr="sad" t={t} sit={1} lean={0.3} staff={false} />
      <Firaun p={[8.85, 0, -0.5]} t={t} kebab />
    </>)}
    {n === 's20' && (<>
      <Ten p={[7.45, 0, 0]} expr="wow" t={t} lean={0.1} />
      <Firaun p={[8.65, 0, -0.2]} t={t} kebab />
    </>)}
    {n === 's21' && (<>
      <mesh position={[0, 2.4, -3.6]}>
        <planeGeometry args={[44, 26]} />
        <meshBasicMaterial color="#050308" />
      </mesh>
      <Sign p={[0, 2.95, -3.4]} w={6.4} h={1.55} text="NEVERMORE" bg="#050308" fg="#ffd76a" />
      <Sign p={[0, 1.95, -3.4]} w={3.0} h={0.62} text="EPISODE 1" bg="#050308" fg="#b45cff" />
      <Bolt p={[-3.7, 2.6, -3.3]} s={0.8} /><Bolt p={[3.7, 2.6, -3.3]} s={0.8} ry={0.6} />
    </>)}
  </>);
};
export const SetAfter: React.FC<P> = () => null;
