// Nevermore Episode 3 set: bukit dua matahari, piramida, Bronx Town, Sekte Hao, pelabuhan pasir.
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
  {voice: 'nevermore3/voice.m4a', bed: null};   // mix VO+bed+SFX sudah jadi satu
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
  ten: [[4.46,5.91],[8.55,9.88],[10.58,13.71],[14.75,15.55],[24.96,27.05],[27.21,30.71],[32.21,33.73],[45.10,45.90],[47.78,48.64]],
  poseidon: [[6.07,8.39],[46.06,47.62]],
  guard: [[13.87,14.59],[15.71,18.26]],
  kidd: [[18.86,21.41],[23.11,23.77],[33.89,35.21],[36.01,41.22],[41.38,44.94]],
  mermaid: [[21.57,22.95]],
  jack: [], firaun: [], murid: [],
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
  soot?: boolean; sit?: number; lean?: number; arms?: CharP['arms']; staff?: boolean;
  redBlink?: number; bow?: number}> =
  ({p, ry = 0, expr = 'neutral', t, serious = 0, soot, sit, lean, arms, staff = true, redBlink = 0, bow = 0}) => (
  <Char who="ten" p={p} ry={ry} expr={expr} t={t} sit={sit} lean={lean} arms={arms}
        talk={talkAt(t, TALK.ten)} scale={1 + serious * 0.07} nod={bow}>
    <group position={[0, sit ? -0.52 * sit : 0, 0]}>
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
    {/* jubah berkibar tertiup angin (panel belakang bergelombang) */}
    {[0, 1, 2].map((i) => (
      <B key={'cape' + i} p={[Math.sin(t * 3.2 + i * 1.1) * 0.07, 0.78 - i * 0.24, -0.40 - i * 0.10]}
         s={[0.62 - i * 0.05, 0.30, 0.05]} c="#101116" r={[0.35 + Math.sin(t * 3.2 + i) * 0.16, 0, Math.sin(t * 2.6 + i) * 0.08]} />))}
    {redBlink > 0.03 && <pointLight position={[0, 1.35, 0.6]} intensity={2.2 * redBlink} distance={3.0} color="#ff4433" />}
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
    <B p={[0, 1.345, 0.265]} s={[0.44, 0.20, 0.035]} c="#fff5ee" />
    {/* mata ANIME STYLE: besar vertikal, iris besar, highlight, garis atas tebal,
        alis tipis; normal iris biru, serius iris merah menyala */}
    {[-0.135, 0.135].map((x) => (<group key={'eye' + x} position={[x, 1.325, 0.295]}>
      <Sph p={[0, 0, 0]} r={0.068} c="#ffffff" s={[0.82, 1.42, 0.38]} />
      <Sph p={[0, -0.008, 0.018]} r={0.041 + serious * 0.008}
           c={(serious > 0.4 || redBlink > 0.4) ? '#e8110c' : '#1f6fe8'} s={[0.82, 1.42, 0.42]}
           e={(serious > 0.4 || redBlink > 0.4) ? '#ff1100' : '#0d4fb8'} ei={0.75 + serious * 1.7 + redBlink * 1.6} />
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
      </group>
  </Char>);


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

const Firaun: React.FC<{p: V3; ry?: number; t: number; expr?: RExpr; kebab?: boolean}> =
  ({p, ry = 0, t, expr = 'smile', kebab}) => (
  <Char who="dad" p={p} ry={ry} expr={expr} t={t} talk={talkAt(t, TALK.firaun)}
        arms={kebab ? {flex: 1.05, abd: 0.3, elbow: 0.15, k: 1} : {flex: 1.25 + Math.sin(t * 2.4) * 0.22, abd: 0.25, elbow: 0.55, k: 1}}>
    <Robe c="#f6ead2" /><Beard y={1.18} c="#e8b83a" s={0.78} />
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


// ---------- langit Nevermore: dua matahari + aurora siang + Bifrost ----------
const Sky: React.FC<{t: number}> = ({t}) => (<group>
  {/* matahari emas ala Ra (kiri) + piringan bersayap */}
  <Sph p={[-17, 13.5, -42]} r={2.9} c="#ffd76a" e="#ffaa00" ei={1.5} />
  <Sph p={[-17, 13.5, -41.6]} r={2.15} c="#ffe94d" e="#ffcc22" ei={1.6} />
  {[-1, 1].map((sg) => (
    <B key={'wing' + sg} p={[-17 + sg * 4.7, 13.9, -42]} s={[6.2, 0.5, 0.3]} c="#d9a84e"
       e="#aa7700" ei={0.55} r={[0, 0, sg * -0.16]} />))}
  {/* matahari pucat ala Nordik (kanan) + cincin es */}
  <Sph p={[-13.2, 16.2, -44]} r={2.1} c="#eaf4ff" e="#bcd9ff" ei={1.25} />
  <mesh position={[-13.2, 16.2, -43.6]} rotation={[0.25, 0.3, 0]}>
    <torusGeometry args={[3.6, 0.15, 8, 44]} />
    <meshStandardMaterial color="#bfe3ff" emissive="#7fb8e8" emissiveIntensity={0.8} roughness={0.4} />
  </mesh>
  {/* aurora siang hari: pita hijau-ungu bergelombang */}
  {[0, 1, 2].map((row) => (
    <group key={'aur' + row}>
      {Array.from({length: 22}, (_, i) => {
        const x = -34 + i * 3.2;
        const y = 19.5 - row * 1.7 + Math.sin(i * 0.55 + t * 0.5 + row) * 1.15;
        return <B key={'a' + i} p={[x, y, -46 - row * 1.5]} s={[3.3, 1.15 - row * 0.22, 0.12]}
                  c={row === 1 ? '#b45cff' : '#2ee6a8'} e={row === 1 ? '#8c3ae8' : '#12b981'}
                  ei={0.85 - row * 0.18} r={[0, 0, Math.cos(i * 0.55 + t * 0.5 + row) * 0.34]} />;
      })}
    </group>))}
  {/* Bifrost samar melintang: busur pelangi tipis */}
  {['#ff5a5a', '#ffb02a', '#ffe94d', '#4ade80', '#38bdf8', '#b45cff'].map((c, band) => (
    <group key={'bif' + band}>
      {Array.from({length: 17}, (_, i) => {
        const a = Math.PI * (0.08 + i / 16 * 0.84);
        const r = 34 - band * 0.85;
        return <B key={'bb' + i} p={[Math.cos(a) * r, Math.sin(a) * r * 0.62 - 2, -48]}
                  s={[4.4, 0.8, 0.12]} c={c} e={c} ei={0.42} r={[0, 0, a - Math.PI / 2]} />;
      })}
    </group>))}
  {/* awan */}
  {[[-15, 10.5, -30], [6, 12, -34], [22, 10, -30], [-32, 12.5, -34]].map((p, i) => (
    <group key={'cl' + i} position={[p[0] + Math.sin(t * 0.06 + i * 2) * 0.8, p[1], p[2]]}>
      <Sph p={[0, 0, 0]} r={1.6} c="#ffffff" s={[1.8, 0.52, 1]} />
      <Sph p={[1.7, -0.18, 0]} r={1.15} c="#f2f7ff" s={[1.5, 0.48, 1]} />
    </group>))}
</group>);

const House2: React.FC<{x: number; z?: number; c: string; roof: string; w?: number; ry?: number}> =
  ({x, z = -8.5, c, roof, w = 3.2, ry = 0}) => (
  <group position={[x, 0, z]} rotation={[0, ry, 0]}>
    <B p={[0, 1.35, 0]} s={[w, 2.7, 2.4]} c={c} />
    {/* rangka kayu timber */}
    {[-0.48, 0, 0.48].map((k) => <B key={'tb' + k} p={[k * w, 1.35, 1.22]} s={[0.16, 2.7, 0.06]} c="#6b4a2c" />)}
    <B p={[0, 2.62, 1.22]} s={[w, 0.18, 0.06]} c="#6b4a2c" />
    <B p={[0, 0.12, 1.22]} s={[w, 0.2, 0.06]} c="#6b4a2c" />
    <Cone p={[0, 3.55, 0]} r={w * 0.80} h={1.8} c={roof} rot={[0, Math.PI / 4, 0]} />
    <B p={[-w * 0.27, 1.55, 1.22]} s={[0.58, 0.75, 0.06]} c="#ffe9a8" e="#ffca55" ei={0.4} />
    <B p={[w * 0.27, 1.55, 1.22]} s={[0.58, 0.75, 0.06]} c="#bfe3ff" />
    <B p={[0, 0.68, 1.22]} s={[0.8, 1.36, 0.08]} c="#5a3d22" />
  </group>);

/** Patung Zeus retak di Bronx Town. */
const ZeusStatue: React.FC<{p: V3}> = ({p}) => (
  <group position={p}>
    <B p={[0, 0.45, 0]} s={[1.5, 0.9, 1.5]} c="#9aa0aa" />
    <B p={[0, 1.05, 0]} s={[1.15, 0.35, 1.15]} c="#aeb4be" />
    <Cyl p={[0, 1.95, 0]} rt={0.34} rb={0.48} h={1.5} c="#c3c9d2" />
    <Sph p={[0, 3.02, 0]} r={0.34} c="#cdd3dc" s={[0.95, 1.05, 0.95]} />
    <Beard y={2.78} c="#d7dce4" s={0.95} />
    <Cyl p={[-0.52, 2.35, 0]} rt={0.13} rb={0.11} h={1.05} c="#c3c9d2" r={[0, 0, 0.55]} />
    {/* lengan kanan patah jatuh di tanah */}
    <Cyl p={[0.95, 0.22, 0.55]} rt={0.12} rb={0.10} h={0.95} c="#b8bec8" r={[1.25, 0, 0.4]} />
    <Cyl p={[0.52, 2.62, 0]} rt={0.14} rb={0.13} h={0.42} c="#c3c9d2" r={[0, 0, -0.7]} />
    {/* retakan gelap di badan + alas */}
    {[[0.18, 2.3, 0.40, 0.5], [-0.15, 1.85, 0.44, -0.4], [0.30, 0.55, 0.76, 0.35], [-0.35, 0.35, 0.76, -0.55]].map((q, i) => (
      <B key={'cr' + i} p={[q[0], q[1], q[2]]} s={[0.045, 0.62, 0.03]} c="#4a4f58" r={[0, 0, q[3]]} />))}
    <Sign p={[0, 0.48, 0.78]} w={1.25} h={0.34} text="ZEUS" bg="#5a6068" fg="#e8ecf2" />
  </group>);

/** Pagoda Sekte Hao hitam-merah + lentera melayang + kabut tipis. */
const Pagoda: React.FC<{p: V3; t: number}> = ({p, t}) => (
  <group position={p}>
    {[0, 1, 2, 3].map((i) => {
      const w = 4.6 - i * 0.85, y = i * 1.85;
      return (<group key={'tier' + i}>
        <B p={[0, y + 0.85, 0]} s={[w, 1.7, w * 0.82]} c={i % 2 ? '#241a20' : '#1b141c'} />
        {[-0.32, 0, 0.32].map((k) => (
          <B key={'win' + k} p={[k * w, y + 0.95, w * 0.42]} s={[0.42, 0.62, 0.06]}
             c="#ffb02a" e="#ff8800" ei={0.85} />))}
        <Cone p={[0, y + 2.05, 0]} r={w * 0.86} h={0.95} c="#8c1420" rot={[0, Math.PI / 4, 0]} />
        <B p={[0, y + 1.72, 0]} s={[w * 1.22, 0.14, w * 1.02]} c="#5c0d16" />
        {[-1, 1].map((sg) => (
          <Cone key={'eave' + sg} p={[sg * w * 0.62, y + 1.95, w * 0.42]} r={0.16} h={0.55}
                c="#8c1420" rot={[0, 0, sg * -0.8]} />))}
      </group>);
    })}
    <Cyl p={[0, 8.15, 0]} rt={0.05} rb={0.09} h={1.15} c="#d9a84e" />
    <Sph p={[0, 8.85, 0]} r={0.20} c="#ffb02a" e="#ff8800" ei={1.1} />
    <Sign p={[0, 3.15, 1.98]} w={2.5} h={0.62} text="SEKTE HAO" bg="#14090c" fg="#ffcf5a" />
    {/* tangga batu lebar */}
    {[0, 1, 2, 3, 4].map((i) => (
      <B key={'st' + i} p={[0, 0.14 + i * 0.17, 3.6 - i * 0.55]} s={[3.4 - i * 0.25, 0.28, 0.62]} c="#8a8f98" />))}
    {/* lentera melayang mengelilingi pagoda */}
    {Array.from({length: 10}, (_, i) => {
      const a = i / 10 * Math.PI * 2 + t * 0.16;
      const r = 3.6 + (i % 3) * 0.55;
      return (<group key={'lant' + i}
        position={[Math.cos(a) * r, 1.6 + (i % 4) * 1.15 + Math.sin(t * 1.6 + i * 1.7) * 0.16, Math.sin(a) * r * 0.72 + 0.8]}>
        <Sph p={[0, 0, 0]} r={0.21} c="#ff5a3a" e="#ff3300" ei={1.0} s={[1, 1.18, 1]} />
        <Cyl p={[0, 0.27, 0]} rt={0.09} rb={0.11} h={0.09} c="#3a2414" />
        <Cyl p={[0, -0.34, 0]} rt={0.02} rb={0.05} h={0.24} c="#d9a84e" />
        <pointLight intensity={0.55} distance={2.4} color="#ff7744" />
      </group>);
    })}
    {/* kabut tipis di kaki pagoda */}
    {[[-2.6, 0.35, 2.6], [0.4, 0.28, 3.4], [2.8, 0.4, 2.2], [-1.2, 0.5, 1.2], [1.8, 0.32, 4.2]].map((q, i) => (
      <mesh key={'fog' + i} position={[(q[0] + Math.sin(t * 0.35 + i * 2) * 0.35), q[1], q[2]]} scale={[1.9, 0.34, 1.0]}>
        <sphereGeometry args={[1.05, 18, 12]} />
        <meshStandardMaterial color="#dfe8f2" transparent opacity={0.42} roughness={1} depthWrite={false} />
      </mesh>))}
  </group>);

/** Murid Sekte Hao sombong. */
const Murid: React.FC<{p: V3; ry?: number; t: number; point?: boolean; sandal?: boolean}> =
  ({p, ry = 0, t, point, sandal}) => (
  <Char who="sam" p={p} ry={ry} expr="angry" t={t} talk={talkAt(t, TALK.murid)}
        arms={point ? {flex: 1.45, abd: 0.35, elbow: 0.1, k: 1} : {flex: 0.5, abd: 1.05, elbow: 0.35, k: 1}}
        lean={point ? 0.16 : 0.05}>
    <Robe c="#f2ead8" h={1.02} />
    <B p={[0, 0.92, 0.30]} s={[0.52, 0.13, 0.06]} c="#8c1420" r={[0, 0, 0.5]} />
    <B p={[0, 0.80, 0.32]} s={[0.50, 0.10, 0.06]} c="#8c1420" />
    <Sph p={[0, 1.52, -0.03]} r={0.27} c="#141116" s={[1.05, 0.6, 1.0]} />
    <Sph p={[0, 1.74, -0.05]} r={0.13} c="#141116" />
    <Cyl p={[0, 1.66, -0.05]} rt={0.14} rb={0.14} h={0.07} c="#d9a84e" />
    <Cyl p={[0.34, 1.86, -0.05]} rt={0.025} rb={0.025} h={0.5} c="#d9a84e" r={[0, 0, 1.25]} />
    {sandal && <group position={[-0.62, 1.62, 0.30]} rotation={[0.4, 0.3, 0.9]}>
      <B p={[0, 0, 0]} s={[0.17, 0.045, 0.42]} c="#c9973f" />
      <B p={[0, 0.05, 0.08]} s={[0.15, 0.05, 0.06]} c="#7a4a2a" />
      <B p={[0, 0.05, -0.10]} s={[0.15, 0.05, 0.06]} c="#7a4a2a" />
    </group>}
  </Char>);

/** Jack Sparrow: topi bajak laut, dreadlock manik, jubah kapten. */
const Jack: React.FC<{p: V3; ry?: number; t: number; expr?: RExpr}> =
  ({p, ry = 0, t, expr = 'grin'}) => (
  <Char who="dad" p={p} ry={ry} expr={expr} t={t} talk={talkAt(t, TALK.jack)}
        arms={{flex: 0.85, abd: 0.75, elbow: 0.45, k: 1}} lean={0.06}
        tilt={Math.sin(t * 1.8) * 0.06}>
    <Robe c="#4a3226" h={1.05} />
    <B p={[0, 0.98, 0.30]} s={[0.54, 0.16, 0.07]} c="#7a2e1d" />
    <Sph p={[0, 0.98, 0.36]} r={0.075} c="#d9a84e" s={[1.25, 0.9, 0.5]} />
    <B p={[-0.30, 0.78, 0.24]} s={[0.10, 0.55, 0.06]} c="#2e4a6e" r={[0, 0, 0.18]} />
    {/* dreadlock + manik-manik */}
    {[-0.30, -0.20, 0.20, 0.30].map((x, i) => (
      <group key={'dread' + i}>
        <Cyl p={[x, 1.42, -0.02]} rt={0.045} rb={0.038} h={0.62} c="#241a14" r={[0, 0, x * 0.7]} />
        <Sph p={[x * 1.18, 1.16, 0.02]} r={0.05} c={i % 2 ? '#d9a84e' : '#b8322e'} />
      </group>))}
    <Beard y={1.34} c="#2c1e14" s={0.72} />
    {[-0.09, 0.09].map((x) => (
      <group key={'braid' + x}>
        <Cyl p={[x, 1.12, 0.30]} rt={0.035} rb={0.03} h={0.42} c="#241a14" />
        <Sph p={[x, 0.90, 0.32]} r={0.045} c="#d9a84e" />
      </group>))}
    {/* topi tricorn bajak laut */}
    <group position={[0, 1.86, 0]} rotation={[0.08, 0.15, -0.10]}>
      <Cyl p={[0, 0, 0]} rt={0.46} rb={0.50} h={0.07} c="#33241a" />
      <Sph p={[0, 0.10, 0]} r={0.30} c="#3e2c1e" s={[1.05, 0.72, 1.0]} />
      {[-1, 1].map((sg) => (
        <B key={'brim' + sg} p={[sg * 0.44, 0.10, 0]} s={[0.30, 0.06, 0.62]} c="#33241a" r={[0, 0, sg * 0.55]} />))}
      <B p={[0, 0.10, -0.44]} s={[0.62, 0.06, 0.28]} c="#33241a" r={[-0.55, 0, 0]} />
      <Sign p={[0, 0.16, 0.30]} w={0.34} h={0.22} text="☠" bg="#33241a" fg="#f2ead8" />
    </group>
    {/* kompas di tangan */}
    <group position={[0.56, 0.92, 0.40]} rotation={[-0.5, -0.3, 0]}>
      <Cyl p={[0, 0, 0]} rt={0.13} rb={0.13} h={0.05} c="#d9a84e" />
      <Cyl p={[0, 0.03, 0]} rt={0.10} rb={0.10} h={0.02} c="#f6ead2" />
      <B p={[0, 0.05, 0]} s={[0.03, 0.02, 0.17]} c="#b8322e" r={[0, 0.7, 0]} />
    </group>
  </Char>);

/** Kapal kayu raksasa berlayar di atas pasir. */
const Ship: React.FC<{p: V3; t: number; sail?: number}> = ({p, t, sail = 1}) => (
  <group position={p} rotation={[Math.sin(t * 0.9) * 0.018, -0.22, Math.sin(t * 0.7) * 0.022]}>
    {/* lambung */}
    <B p={[0, 1.05, 0]} s={[7.6, 1.7, 2.5]} c="#6b4a2c" />
    <B p={[0, 1.95, 0]} s={[8.0, 0.28, 2.85]} c="#8a5f36" />
    <B p={[0, 0.42, 0]} s={[6.4, 0.75, 1.9]} c="#54381f" />
    <Cone p={[4.35, 1.25, 0]} r={1.28} h={1.9} c="#6b4a2c" rot={[0, 0, -Math.PI / 2]} />
    <B p={[-3.85, 1.95, 0]} s={[0.9, 1.9, 2.3]} c="#7a5230" />
    {[-2.6, -1.3, 0, 1.3, 2.6].map((x) => (
      <Sph key={'port' + x} p={[x, 1.15, 1.28]} r={0.21} c="#ffe9a8" e="#ffca55" ei={0.65} s={[1, 1, 0.35]} />))}
    <Sign p={[0, 1.62, 1.30]} w={3.4} h={0.55} text="SS NEVERMORE" bg="#3d2b16" fg="#ffd76a" />
    {/* tiang + layar */}
    {[-2.2, 0.4, 2.7].map((x, i) => (
      <group key={'mast' + i} position={[x, 0, 0]}>
        <Cyl p={[0, 4.6, 0]} rt={0.09} rb={0.13} h={5.6} c="#54381f" />
        <B p={[0, 6.55, 0]} s={[2.5 - i * 0.35, 0.09, 0.09]} c="#6b4a2c" />
        <B p={[0, 5.15, 0]} s={[2.9 - i * 0.35, 0.09, 0.09]} c="#6b4a2c" />
        <group scale={[1, sail, 1]} position={[0, 7.35 * (1 - sail), 0]}>
          <B p={[0, 5.85, 0.10]} s={[2.35 - i * 0.35, 1.35, 0.06]} c="#f6ead2" r={[0, 0, Math.sin(t * 1.4 + i) * 0.03]} />
          <B p={[0, 4.35, 0.10]} s={[2.75 - i * 0.35, 1.45, 0.06]} c="#efe0c4" r={[0, 0, Math.sin(t * 1.2 + i * 2) * 0.035]} />
        </group>
        <Sign p={[0, 4.35, 0.16]} w={0.95} h={0.95} text="☠" bg="#efe0c4" fg="#241a14" />
      </group>))}
    <B p={[0.4, 7.95, 0]} s={[1.15, 0.5, 0.05]} c="#141116" r={[0, 0, Math.sin(t * 3) * 0.10]} />
    <Sign p={[0.4, 7.95, 0.04]} w={0.62} h={0.42} text="☠" bg="#141116" fg="#f2ead8" />
    {/* gelombang pasir di lambung */}
    {[-3, -1, 1.2, 3.2].map((x, i) => (
      <Sph key={'sand' + i} p={[x, 0.12, 1.55]} r={0.85} c="#e8c98f" s={[1.7, 0.38, 0.8]} />))}
  </group>);

/** Bayangan raksasa di balik kabut (ending). */
const GiantShadow: React.FC<{p: V3; k: number}> = ({p, k}) => (
  <group position={p} scale={0.7 + k * 0.45}>
    <Cyl p={[0, 3.4, 0]} rt={1.15} rb={1.85} h={6.8} c="#141a26" />
    <Sph p={[0, 7.6, 0]} r={1.25} c="#141a26" s={[0.92, 1.08, 0.92]} />
    {[-1, 1].map((sg) => (
      <group key={'garm' + sg}>
        <Cyl p={[sg * 1.85, 4.6, 0]} rt={0.42} rb={0.34} h={4.6} c="#141a26" r={[0, 0, sg * 0.38]} />
        <Cone p={[sg * 0.85, 8.85, 0]} r={0.34} h={1.35} c="#141a26" rot={[0, 0, sg * -0.35]} />
      </group>))}
    <Sph p={[-0.42, 7.75, 1.05]} r={0.14} c="#ff3322" e="#ff1100" ei={2.0} />
    <Sph p={[0.42, 7.75, 1.05]} r={0.14} c="#ff3322" e="#ff1100" ei={2.0} />
  </group>);


// ---------- karakter Ep3: kru aneh + marine ----------
const Poseidon: React.FC<{p: V3; ry?: number; t: number; expr?: RExpr}> =
  ({p, ry = 0, t, expr = 'angry'}) => (
  <Char who="dad" p={p} ry={ry} expr={expr} t={t} talk={talkAt(t, TALK.poseidon)}
        arms={{flex: 1.15, abd: 0.55, elbow: 0.25, k: 1}} lean={0.08}>
    <Robe c="#1d6e8c" h={1.05} /><Beard y={1.30} c="#e8f2f8" s={0.95} />
    <Sph p={[0, 1.86, -0.04]} r={0.30} c="#dfeaf2" s={[1.15, 0.62, 1.05]} />
    {/* mahkota kerang emas */}
    {[-0.22, -0.11, 0, 0.11, 0.22].map((x, i) => (
      <Cone key={'crown' + i} p={[x, 2.08 + (i === 2 ? 0.09 : 0), 0.02]} r={0.075} h={0.30} c="#d9a84e" />))}
    <B p={[0, 1.94, 0.10]} s={[0.58, 0.11, 0.34]} c="#c9973f" />
    {/* SENDOK raksasa di tangan (jelas bukan trisula): gagang + cekungan oval */}
    <group position={[0.58, 1.02, 0.42]} rotation={[0.25, 0, -0.35]}>
      <Cyl p={[0, 0.28, 0]} rt={0.035} rb={0.045} h={1.15} c="#c8ccd4" />
      <Sph p={[0, 0.98, 0]} r={0.21} c="#e2e6ee" s={[0.82, 1.25, 0.30]} />
      <Sph p={[0, 0.98, 0.045]} r={0.155} c="#aeb6c2" s={[0.78, 1.2, 0.28]} />
      <Sph p={[-0.05, 1.10, 0.09]} r={0.035} c="#ffffff" e="#ffffff" ei={0.9} />
    </group>
    {/* sabuk rumput laut + bintang laut */}
    <B p={[0, 0.84, 0.30]} s={[0.54, 0.12, 0.06]} c="#2e7a4a" />
    <Sph p={[0.18, 0.84, 0.35]} r={0.085} c="#ff9a3a" s={[1, 1, 0.45]} />
  </Char>);

const OctopusMan: React.FC<{p: V3; t: number}> = ({p, t}) => (
  <group position={p}>
    <Char who="ollie" p={[0, 0.42, 0]} expr="grin" t={t}
          arms={{flex: 0.7, abd: 1.15, elbow: 0.5, k: 1}}>
      <Robe c="#7a3a8c" h={0.9} />
      <Sph p={[0, 1.62, -0.02]} r={0.30} c="#9e57b8" s={[1.08, 0.85, 1.0]} />
      {[-0.16, 0, 0.16].map((x) => <Sph key={'suck' + x} p={[x, 1.78, 0.16]} r={0.05} c="#e2b8f0" />)}
    </Char>
    {/* enam tentakel ungu berayun menggantikan kaki */}
    {[0, 1, 2, 3, 4, 5].map((i) => {
      const a = i / 6 * Math.PI * 2;
      return (<group key={'tent' + i} position={[Math.cos(a) * 0.30, 0.52, Math.sin(a) * 0.30]}
                     rotation={[Math.sin(a) * 0.55, 0, -Math.cos(a) * 0.55]}>
        <Cyl p={[0, -0.24, 0]} rt={0.085} rb={0.045} h={0.55} c="#8c4aa8"
             r={[Math.sin(t * 3.4 + i * 1.3) * 0.22, 0, Math.cos(t * 3.1 + i) * 0.22]} />
        <Sph p={[0, -0.52, 0]} r={0.06} c="#b87ac8" />
        <Sph p={[0.05, -0.30, 0.06]} r={0.032} c="#e2b8f0" />
      </group>);
    })}
  </group>);

const FishKing: React.FC<{p: V3; t: number}> = ({p, t}) => (
  <Char who="sam" p={p} expr="neutral" t={t} arms={{flex: 0.45, abd: 0.7, elbow: 0.4, k: 1}}>
    <Robe c="#14405e" h={1.02} />
    {/* kepala ikan: moncong, mata samping besar, sirip, insang */}
    <Sph p={[0, 1.48, 0.05]} r={0.32} c="#3e8cae" s={[0.92, 1.02, 1.12]} />
    <Cone p={[0, 1.38, 0.42]} r={0.16} h={0.34} c="#57a8c4" rot={[Math.PI / 2, 0, 0]} />
    <B p={[0, 1.30, 0.52]} s={[0.20, 0.045, 0.05]} c="#7a2e3e" />
    {[-1, 1].map((sg) => (<group key={'fish' + sg}>
      <Sph p={[sg * 0.26, 1.56, 0.18]} r={0.085} c="#ffffff" />
      <Sph p={[sg * 0.30, 1.56, 0.22]} r={0.045} c="#10131c" />
      <Cone p={[sg * 0.38, 1.34, -0.05]} r={0.14} h={0.42} c="#2e7a9e" rot={[0, 0, sg * -1.25]} />
      <B p={[sg * 0.28, 1.36, 0.05]} s={[0.035, 0.30, 0.22]} c="#2e6e8c" r={[0, 0, sg * 0.25]} />
    </group>))}
    <Cone p={[0, 1.88, -0.10]} r={0.16} h={0.42} c="#57c4a8" rot={[-0.5, 0, 0]} />
    {/* mahkota emas raja laut dalam + permata */}
    <Cyl p={[0, 1.86, 0.08]} rt={0.27} rb={0.30} h={0.17} c="#d9a84e" />
    {[-0.20, -0.10, 0, 0.10, 0.20].map((x, i) => (
      <Cone key={'fc' + i} p={[x, 2.06 + (i === 2 ? 0.08 : 0), 0.08]} r={0.06} h={0.26} c="#e8b83a" />))}
    <Sph p={[0, 1.86, 0.38]} r={0.055} c="#e8110c" e="#aa0000" ei={0.7} />
    {/* jubah sisik + ekor ikan kecil di belakang */}
    {[0.72, 0.92, 1.12].map((y) => (
      <mesh key={'scale' + y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.40, 0.035, 8, 28]} />
        <meshStandardMaterial color="#57c4a8" roughness={0.5} />
      </mesh>))}
  </Char>);

const OneLeg: React.FC<{p: V3; t: number}> = ({p, t}) => {
  const hop = Math.abs(Math.sin(t * 5.2)) * 0.30;
  return (<group position={[p[0], p[1] + hop, p[2]]} rotation={[0, Math.sin(t * 2.6) * 0.35, Math.sin(t * 5.2) * 0.07]}>
    <Char who="kid" p={[0, 0.30, 0]} expr="grin" t={t}
          arms={{flex: 0.9, abd: 1.25, elbow: 0.35, k: 1}}>
      <Robe c="#b8543e" h={0.82} />
      <Sph p={[0, 1.42, -0.03]} r={0.26} c="#2a1d14" s={[1.05, 0.6, 1.0]} />
      <B p={[0, 1.56, 0.20]} s={[0.44, 0.09, 0.22]} c="#d9a84e" />
    </Char>
    {/* SATU kaki saja di tengah + sepatu besar */}
    <Cyl p={[0, 0.02, 0]} rt={0.085} rb={0.075} h={0.62} c="#33363f" />
    <B p={[0, -0.30, 0.07]} s={[0.20, 0.11, 0.36]} c="#14161e" />
  </group>);
};

const Guard: React.FC<{p: V3; ry?: number; t: number; point?: boolean}> =
  ({p, ry = 0, t, point}) => (
  <Char who="dad" p={p} ry={ry} expr="angry" t={t} talk={talkAt(t, TALK.guard)}
        arms={point ? {flex: 1.5, abd: 0.3, elbow: 0.08, k: 1} : {flex: 0.55, abd: 0.85, elbow: 0.4, k: 1}}
        lean={0.10}>
    <Robe c="#2e4a6e" h={1.05} />
    <B p={[0, 1.02, 0.30]} s={[0.56, 0.30, 0.07]} c="#c8ccd4" />
    <Sph p={[0, 1.06, 0.36]} r={0.09} c="#d9a84e" s={[1, 1.15, 0.5]} />
    <Beard y={1.30} c="#3a3f4a" s={0.8} />
    {/* helm penjaga + jambul merah */}
    <Sph p={[0, 1.80, -0.02]} r={0.33} c="#8a929e" s={[1.08, 0.78, 1.05]} />
    <B p={[0, 1.68, 0.26]} s={[0.56, 0.08, 0.20]} c="#6e7682" />
    <B p={[0, 2.06, -0.02]} s={[0.10, 0.26, 0.58]} c="#b8322e" />
    {/* tombak */}
    <group position={[-0.58, 0, 0.18]}>
      <Cyl p={[0, 1.15, 0]} rt={0.035} rb={0.045} h={2.3} c="#6b4a2c" />
      <Cone p={[0, 2.52, 0]} r={0.11} h= {0.45} c="#d5dae2" />
    </group>
    {/* perisai identitas */}
    <group position={[0.58, 0.85, 0.28]} rotation={[0, -0.25, 0]}>
      <B p={[0, 0, 0]} s={[0.52, 0.72, 0.07]} c="#24406e" />
      <Sign p={[0, 0.08, 0.05]} w={0.44} h={0.30} text="ID" bg="#24406e" fg="#ffd76a" />
    </group>
  </Char>);

const Kidd: React.FC<{p: V3; ry?: number; t: number; expr?: RExpr; tremble?: number}> =
  ({p, ry = 0, t, expr = 'angry', tremble = 0}) => (
  <group position={[p[0] + Math.sin(t * 31) * 0.022 * tremble, p[1], p[2]]}
         rotation={[0, ry + Math.sin(t * 27) * 0.03 * tremble, Math.sin(t * 35) * 0.02 * tremble]}>
    <Char who="dad" p={[0, 0, 0]} expr={expr} t={t} talk={talkAt(t, TALK.kidd)}
          arms={{flex: 1.25, abd: 0.65, elbow: 0.3, k: 1}} lean={0.14}>
      <Robe c="#f2ead8" h={1.05} />
      <B p={[0, 1.00, 0.30]} s={[0.58, 0.34, 0.07]} c="#1d3a5e" />
      {[-0.16, 0, 0.16].map((x) => <Sph key={'btn' + x} p={[x, 1.00, 0.36]} r={0.045} c="#d9a84e" />)}
      <B p={[0, 0.76, 0.30]} s={[0.56, 0.11, 0.06]} c="#14161e" />
      <Beard y={1.30} c="#5c3a20" s={0.82} />
      {/* topi kapten marine putih-biru + jangkar */}
      <group position={[0, 1.88, 0]} rotation={[0.05, 0, -0.06]}>
        <Cyl p={[0, 0, 0]} rt={0.42} rb={0.46} h={0.10} c="#1d3a5e" />
        <Sph p={[0, 0.12, 0]} r={0.31} c="#f6f2e8" s={[1.08, 0.66, 1.02]} />
        <Sign p={[0, 0.02, 0.44]} w={0.30} h={0.24} text="⚓" bg="#1d3a5e" fg="#ffd76a" />
      </group>
      {/* pedang terhunus */}
      <group position={[0.62, 1.18, 0.38]} rotation={[0.5, 0, -0.85]}>
        <Cyl p={[0, 0, 0]} rt={0.035} rb={0.04} h={0.30} c="#3a2414" />
        <B p={[0, 0.55, 0]} s={[0.055, 0.85, 0.10]} c="#d5dae2" />
        <Cone p={[0, 1.06, 0]} r={0.055} h= {0.20} c="#e8ecf2" />
      </group>
    </Char>
  </group>);

const Mermaid: React.FC<{p: V3; t: number}> = ({p, t}) => (
  <group position={p} rotation={[0, 0.35, 0]}>
    <Char who="maya" p={[0, 0.52, 0]} expr="grin" t={t} talk={talkAt(t, TALK.mermaid)}
          arms={{flex: 0.65, abd: 0.95, elbow: 0.55, k: 1}} tilt={0.10}>
      <Cyl p={[0, 0.92, 0]} rt={0.30} rb={0.34} h={0.48} c="#e86a9e" />
      {[-1, 1].map((sg) => <Sph key={'shell' + sg} p={[sg * 0.14, 1.02, 0.30]} r={0.105} c="#ff8fb3" s={[1, 1, 0.55]} />)}
      {/* rambut panjang merah bergelombang + bintang laut */}
      <Sph p={[0, 1.52, -0.08]} r={0.30} c="#c23a2e" s={[1.18, 0.72, 1.05]} />
      <B p={[0, 1.05, -0.26]} s={[0.52, 0.95, 0.12]} c="#c23a2e" />
      {[-1, 1].map((sg) => <B key={'mh' + sg} p={[sg * 0.34, 1.12, 0.02]} s={[0.13, 0.80, 0.30]} c="#d94a3a" />)}
      <Sph p={[0.28, 1.62, 0.16]} r={0.085} c="#ffb02a" s={[1, 1, 0.5]} />
    </Char>
    {/* ekor ikan hijau melengkung + sirip ekor */}
    {[0, 1, 2, 3].map((i) => (
      <Sph key={'tail' + i} p={[Math.sin(t * 3.2 + i * 0.8) * 0.07, 0.62 - i * 0.17, -0.08 - i * 0.10]}
           r={0.30 - i * 0.045} c={i % 2 ? '#2e9e7a' : '#35b88c'} s={[0.95, 0.9, 1.0]} />))}
    {[-1, 1].map((sg) => (
      <Cone key={'fin' + sg} p={[sg * 0.30, 0.10, -0.52]} r={0.24} h={0.62} c="#57d8b0"
            rot={[1.15, 0, sg * -0.85]} />))}
  </group>);

const GiantClam: React.FC<{p: V3; t: number; frozen?: number}> = ({p, t, frozen = 0}) => {
  const open = frozen > 0.4 ? 0.12 : 0.42 + Math.sin(t * 2.6) * 0.16;
  return (<group position={p} rotation={[0, -0.4, 0]}>
    <Sph p={[0, 0.42, 0]} r={0.85} c="#8c6ab8" s={[1.25, 0.62, 1.0]} />
    <group position={[0, 0.62, -0.55]} rotation={[-open, 0, 0]}>
      <Sph p={[0, 0.28, 0.42]} r={0.85} c="#a87ac8" s={[1.25, 0.55, 1.0]} />
      {[-0.6, -0.3, 0, 0.3, 0.6].map((x) => (
        <Cone key={'ridge' + x} p={[x, 0.62, 0.42]} r={0.10} h={0.34} c="#7a4aa8" />))}
    </group>
    <Sph p={[0, 0.72, 0.18]} r={0.34} c="#f2e8f8" e="#d8c8f0" ei={0.55} />
    <Sph p={[-0.34, 0.86, 0.55]} r={0.085} c="#14161e" />
    <Sph p={[0.34, 0.86, 0.55]} r={0.085} c="#14161e" />
    {[-0.55, -0.28, 0, 0.28, 0.55].map((x) => (
      <Cone key={'tooth' + x} p={[x, 0.60, 0.78]} r={0.06} h={0.20} c="#f6f2e8" rot={[Math.PI, 0, 0]} />))}
    {[-1, 1].map((sg) => (
      <group key={'clamleg' + sg} position={[sg * 0.55, 0.22, 0.35]} rotation={[Math.sin(t * 5 + sg) * 0.4, 0, 0]}>
        <Cyl p={[0, -0.16, 0]} rt={0.09} rb={0.07} h={0.36} c="#6e4a9e" />
        <B p={[0, -0.36, 0.05]} s={[0.20, 0.09, 0.30]} c="#4a2e6e" />
      </group>))}
  </group>);
};

const Whale: React.FC<{p: V3; t: number; frozen?: number; fall?: number}> =
  ({p, t, frozen = 0, fall = 0}) => (
  <group position={p} rotation={[fall * 0.5, -0.35, fall * 0.85 + Math.sin(t * 1.6) * 0.05 * (1 - frozen)]}>
    <Sph p={[0, 0, 0]} r={1.05} c={frozen > 0.4 ? '#7ab8d8' : '#4a7ab8'} s={[1.0, 0.88, 2.15]} />
    <Sph p={[0, -0.38, 0.35]} r={0.88} c={frozen > 0.4 ? '#c8e6f5' : '#d8e8f2'} s={[0.88, 0.72, 1.9]} />
    <Sph p={[0, 0.10, 2.05]} r={0.78} c={frozen > 0.4 ? '#7ab8d8' : '#4a7ab8'} s={[0.95, 0.85, 1.05]} />
    <B p={[0, -0.28, 2.55]} s={[0.85, 0.16, 0.45]} c="#2e4a6e" />
    {[-1, 1].map((sg) => (<group key={'wh' + sg}>
      <Sph p={[sg * 0.58, 0.34, 2.35]} r={0.11} c="#10131c" />
      <Sph p={[sg * 0.62, 0.40, 2.42]} r={0.04} c="#ffffff" e="#ffffff" ei={0.8} />
      <Cone p={[sg * 1.25, -0.35, 0.75]} r={0.30} h={1.25} c={frozen > 0.4 ? '#6aa8c8' : '#3e6aa8'}
            rot={[0.3, 0, sg * -1.15]} />
      <Cone p={[sg * 0.62, 0.28, -2.55]} r={0.42} h= {1.15} c={frozen > 0.4 ? '#6aa8c8' : '#3e6aa8'}
            rot={[-1.25, 0, sg * -0.75]} />
    </group>))}
    <Cone p={[0, 0.95, -0.9]} r={0.26} h={0.62} c={frozen > 0.4 ? '#6aa8c8' : '#3e6aa8'} rot={[-0.45, 0, 0]} />
    {/* semburan air dari kepala (berhenti saat beku) */}
    {frozen < 0.4 && [0, 1, 2, 3, 4].map((i) => (
      <Sph key={'spout' + i} p={[Math.sin(i * 2.4) * 0.16, 1.05 + i * 0.24 + Math.sin(t * 6 + i) * 0.05, 1.85]}
           r={0.11 - i * 0.012} c="#bfe8ff" e="#7fc8ff" ei={0.5} s={[0.8, 1.5, 0.8]} />))}
    {/* topi marine kecil di kepala paus */}
    <group position={[0.3, 0.92, 2.0]} rotation={[0.1, 0, -0.18]}>
      <Cyl p={[0, 0, 0]} rt={0.30} rb={0.33} h= {0.08} c="#1d3a5e" />
      <Sph p={[0, 0.09, 0]} r={0.23} c="#f6f2e8" s={[1.08, 0.66, 1.02]} />
    </group>
  </group>);

/** Lapisan es membeku: balok transparan + kristal es + salju di kepala. */
const IceShell: React.FC<{p: V3; h?: number; w?: number; k: number}> =
  ({p, h = 2.15, w = 1.05, k}) => k < 0.05 ? null : (
  <group position={p} scale={[1, Math.max(0.12, k), 1]}>
    <mesh position={[0, h / 2, 0]}>
      <boxGeometry args={[w, h, w * 0.92]} />
      <meshStandardMaterial color="#a8dcf5" transparent opacity={0.42} roughness={0.15}
        emissive="#4a9ec8" emissiveIntensity={0.35} depthWrite={false} />
    </mesh>
    {[-0.42, -0.14, 0.16, 0.44].map((x, i) => (
      <Cone key={'ice' + i} p={[x * w, h + 0.16, (i % 2 ? 0.22 : -0.18)]} r={0.11}
            h={0.42 + (i % 3) * 0.14} c="#c8ecfa" e="#7fc8e8" ei={0.5}
            rot={[0, 0, (i - 1.5) * 0.22]} />))}
    <Sph p={[0, h + 0.04, 0]} r={w * 0.42} c="#eef8fd" s={[1.15, 0.32, 1.0]} />
    {[-0.5, 0.5].map((x) => (
      <Cone key={'iceside' + x} p={[x * w, h * 0.42, 0.30]} r={0.10} h={0.55} c="#b8e2f5"
            e="#7fc8e8" ei={0.45} rot={[0.5, 0, x * -0.7]} />))}
  </group>);

/** Cahaya sihir berputar di tangan/tongkat Ten mode serius. */
const MagicSwirl: React.FC<{p: V3; t: number; k: number}> = ({p, t, k}) => k < 0.05 ? null : (
  <group position={p}>
    {[0, 1].map((ring) => (
      <mesh key={'ring' + ring} rotation={[Math.PI / 2.4 + ring * 0.7, t * (2.6 + ring), ring * 1.2]}>
        <torusGeometry args={[0.52 + ring * 0.22, 0.035, 8, 40]} />
        <meshStandardMaterial color={ring ? '#7fd4ff' : '#ff5544'}
          emissive={ring ? '#2288ff' : '#cc1100'} emissiveIntensity={1.6 * k} />
      </mesh>))}
    {Array.from({length: 10}, (_, i) => {
      const a = t * 3.4 + i / 10 * Math.PI * 2;
      return <Sph key={'spark' + i}
        p={[Math.cos(a) * (0.55 + (i % 3) * 0.16), Math.sin(t * 4 + i * 1.7) * 0.30, Math.sin(a) * 0.55]}
        r={0.045} c={i % 2 ? '#bfe8ff' : '#ff8a7a'} e={i % 2 ? '#57c8ff' : '#ff3322'} ei={1.5 * k} />;
    })}
    <pointLight intensity={2.4 * k} distance={3.4} color="#ff6655" />
  </group>);

const World: React.FC<{t: number; shot: string}> = ({t, shot}) => (
  <group>
    <Sky t={t} />
    <mesh position={[14, -0.02, -2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[110, 52]} /><meshStandardMaterial color="#69b84e" roughness={1} />
    </mesh>
    <mesh position={[20, 0.005, 0.6]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[40, 5.6]} /><meshStandardMaterial color="#b8ab93" roughness={1} />
    </mesh>
    <mesh position={[17, 0.01, -5]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[34, 26]} /><meshStandardMaterial color="#ecd29a" roughness={1} />
    </mesh>
    {/* Bronx Town di belakang dermaga: gerbang + papan identitas + rumah kayu */}
    <group position={[20, 0, -12.5]}>
      <Cyl p={[-3.1, 2.4, 0]} rt={0.85} rb={1.05} h={4.8} c="#8a6a48" />
      <Cyl p={[3.1, 2.4, 0]} rt={0.85} rb={1.05} h={4.8} c="#8a6a48" />
      <Cone p={[-3.1, 5.6, 0]} r={1.35} h={1.7} c="#7a4a2c" />
      <Cone p={[3.1, 5.6, 0]} r={1.35} h={1.7} c="#7a4a2c" />
      <B p={[0, 4.35, 0]} s={[7.4, 0.85, 1.15]} c="#a87f52" />
      <Sign p={[0, 4.35, 0.62]} w={6.6} h={0.80} text="BRONX TOWN" bg="#3d2b16" fg="#ffd76a" />
    </group>
    <Sign p={[20, 2.85, -11.55]} w={5.6} h={1.05} text={"BRONX TOWN:\nHarap Bawa Identitas"} bg="#24406e" fg="#ffe94d" />
    <Cyl p={[17.6, 1.0, -11.6]} rt={0.06} rb={0.07} h={2.0} c="#5a3d22" />
    <Cyl p={[22.4, 1.0, -11.6]} rt={0.06} rb={0.07} h={2.0} c="#5a3d22" />
    <House2 x={13.6} z={-13.5} c="#e8d3ae" roof="#b8543e" />
    <House2 x={26.6} z={-13.5} c="#f2e2c4" roof="#3e7a8c" w={3.0} />
    <House2 x={10.4} z={-14.5} c="#f6ead2" roof="#7a4a8c" w={2.8} />
    <ZeusStatue p={[24.6, 0, -8.8]} />
    <group position={[28.6, 0, -14.5]}>
      <Cone p={[0, 1.35, 0]} r={2.1} h={2.7} c="#e0b45c" rot={[0, Math.PI / 4, 0]} />
      <Cone p={[0, 2.62, 0]} r={0.42} h={0.55} c="#ffd76a" rot={[0, Math.PI / 4, 0]} />
    </group>
    {/* dermaga kayu di atas pasir */}
    <group position={[20.5, 0, 0.8]}>
      {Array.from({length: 13}, (_, i) => (
        <B key={'dock' + i} p={[-3.7 + i * 0.62, 0.42, 0]} s={[0.56, 0.12, 3.4]} c={i % 2 ? '#8a5f36' : '#7a5230'} />))}
      {[-3.5, -1.2, 1.2, 3.5].map((x) => [-1.45, 1.45].map((z) => (
        <Cyl key={'post' + x + z} p={[x, 0.05, z]} rt={0.09} rb={0.11} h={0.85} c="#54381f" />)))}
      {[[4.3, -1.9], [4.85, -1.4], [-4.4, -2.0]].map((q, i) => (
        <group key={'barrel' + i} position={[q[0], 0, q[1]]}>
          <Cyl p={[0, 0.42, 0]} rt={0.30} rb={0.34} h={0.85} c="#7a5230" />
          <Cyl p={[0, 0.68, 0]} rt={0.345} rb={0.345} h={0.07} c="#3a3f4a" />
          <Cyl p={[0, 0.18, 0]} rt={0.35} rb={0.35} h={0.07} c="#3a3f4a" />
        </group>))}
    </group>
    {/* gangplank naik kapal */}
    <B p={[16.9, 1.05, -4.9]} s={[0.85, 0.12, 4.6]} c="#8a5f36" r={[-0.42, 0.25, 0]} />
    {/* gundukan pasir + kaktus */}
    {[[12.5, -3], [29, -4], [13, 3.5], [30, 3]].map((q, i) => (
      <Sph key={'dune' + i} p={[q[0], -0.35, q[1]]} r={2.2} c="#e8c98f" s={[1.6, 0.42, 1.0]} />))}
    {/* hutan Elfin Town di kanan (arah Ten kabur) */}
    {[[27.5, -1.5], [29.2, 0.8], [28.4, 3.0], [30.6, -2.6], [31.2, 1.6], [26.8, 4.2]].map((q, i) => (
      <group key={'tree' + i} position={[q[0], 0, q[1]]}>
        <Cyl p={[0, 1.15, 0]} rt={0.16} rb={0.28} h={2.3} c="#5a3d22" />
        <Sph p={[0, 3.05, 0]} r={1.25} c={i % 2 ? '#2e7a4a' : '#35913c'} s={[1.15, 1.05, 1.05]} />
        <Sph p={[0.75, 2.45, 0.3]} r={0.82} c="#3f9440" />
        <Sph p={[-0.72, 2.55, -0.25]} r={0.78} c="#2e8c52" />
        <Sph p={[0.3, 3.55, 0.55]} r={0.16} c="#ff8fb3" e="#e86a9e" ei={0.5} />
      </group>))}
    <Sign p={[26.4, 1.75, 2.6]} w={2.5} h={0.58} text="ELFIN TOWN →" bg="#1d3a26" fg="#b8f0c8" ry={-0.35} />
    <Cyl p={[26.4, 0.75, 2.6]} rt={0.05} rb={0.06} h={1.5} c="#5a3d22" />
    {/* kabut laut di sekitar kapal */}
    {[[14.5, 1.5, -10.5], [20, 1.9, -12], [25.5, 1.4, -10.8], [17, 0.8, -9.6], [23, 0.7, -9.2]].map((q, i) => (
      <mesh key={'mist' + i} position={[q[0] + Math.sin(t * 0.35 + i * 2.1) * 0.7, q[1], q[2]]} scale={[2.2, 0.6, 1.0]}>
        <sphereGeometry args={[2.3, 18, 12]} />
        <meshStandardMaterial color="#e6edf5" transparent opacity={0.46} roughness={1} depthWrite={false} />
      </mesh>))}
  </group>
);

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
                     intensity={2.4} distance={3.6} decay={1.8} color="#dfeaff" />;
};

export const SetBefore: React.FC<P> = ({f, cam}) => {
  const sh = shotAt(f), t = f / 30, n = sh.name;
  const lt = t - (SHOT_REAL[n] ?? 0);
  const serious = n === 's12' ? sm(lt / 1.35) : (n === 's13' || n === 's14' || n === 's15' || n === 's16') ? 1 : 0;
  const freeze = n === 's13' ? sm((lt - 0.55) / 1.9) : (n === 's14' || n === 's15' || n === 's16' || n === 's17' || n === 's18' || n === 's19' || n === 's20') ? 1 : 0;
  const whaleFall = n === 's13' ? sm((lt - 2.55) / 0.85) : freeze;
  const whaleY = 4.55 - whaleFall * 3.35 + (freeze < 0.4 ? Math.sin(t * 1.5) * 0.16 : 0);
  const board = n === 's01' ? sm(lt / 3.4) : 1;
  const run = n === 's20' ? sm(lt / 1.75) : 0;
  const sweat = n === 's05' ? (lt % 1.65) / 1.65 : 0;
  const crewDeck = n === 's01' || n === 's02' || n === 's03' || n === 's04' || n === 's05' || n === 's19';
  const marine = ['s09','s10','s11','s12','s13','s14','s15','s16','s17'].includes(n);
  return (<>
    {n !== 's21' && n !== 's22' && <World t={t} shot={n} />}
    <FaceKey n={n} cam={cam} />
    {serious < 0.4 && n !== 's21' && n !== 's22' &&
      <pointLight position={[cam.x, cam.y + 1.5, cam.z]} intensity={0.55} distance={14} color="#7fb8ff" />}
    {serious >= 0.4 &&
      <pointLight position={[20, 2.6, 2.6]} intensity={2.6 * serious} distance={11} color="#ff4433" />}
    {/* kapal Jack + Jack di geladak */}
    {(crewDeck || n === 's06' || n === 's19' || n === 's17') && (<>
      <Ship p={[19.8, 0.15, -8.4]} t={t} />
      <Jack p={[23.15, 2.12, -7.7]} ry={-0.45} t={t} />
    </>)}
    {/* kru aneh berbaris di geladak */}
    {crewDeck && (<>
      <Poseidon p={[19.35, 2.12, -8.05]} ry={0.15} t={t} expr={n === 's03' ? 'angry' : 'neutral'} />
      <OctopusMan p={[20.55, 2.12, -8.15]} t={t} />
      <FishKing p={[21.65, 2.12, -8.05]} t={t} />
      <OneLeg p={[22.55, 2.12, -7.55]} t={t} />
    </>)}
    {n === 's01' && (
      <Ten p={[16.55 + board * 1.55, 0.55 + board * 1.57, -3.55 - board * 3.15]} ry={2.65}
           expr="worried" t={t} lean={0.16}
           arms={{flex: 0.75, abd: 0.65, elbow: 0.4, k: 1}} />)}
    {n === 's02' && (
      <Ten p={[20.15, 2.12, -5.35]} ry={3.02} expr="wow" t={t} lean={0.10} />)}
    {n === 's03' && (
      <Ten p={[18.35, 2.12, -6.55]} ry={2.45} expr="worried" t={t} />)}
    {n === 's04' && (
      <Ten p={[18.55, 2.12, -7.15]} ry={1.30} expr="neutral" t={t} lean={0.06} />)}
    {n === 's05' && (<>
      <Ten p={[18.6, 2.12, -6.8]} ry={0.10} expr="neutral" t={t} staff={false}
           arms={{flex: 0.30, abd: 0.35, elbow: 0.5, k: 1}} />
      {/* tetes keringat jatuh dari pelipis */}
      <Sph p={[18.94, 3.62 - sweat * 0.85, -6.42]} r={0.075} c="#57c8ff"
           s={[0.72, 1.55, 0.72]} e="#2288ff" ei={0.65} />
    </>)}
    {(n === 's06' || n === 's07' || n === 's08') && (<>
      <Ten p={[20, 0.48, 0.9]} ry={0.55} expr={n === 's07' ? 'worried' : 'wow'} t={t} lean={0.10} />
      <Guard p={[21.65, 0.48, -0.55]} ry={-0.55} t={t} point={n === 's08'} />
    </>)}
    {/* pasukan marine + paus melayang */}
    {marine && (<>
      <Guard p={[21.65, 0.48, -0.55]} ry={-0.55} t={t} point={freeze < 0.4} />
      <Kidd p={[22.35, 0.48, -1.25]} ry={-0.35} t={t}
            expr={n === 's14' || n === 's15' || n === 's16' ? 'scared' : 'angry'}
            tremble={n === 's14' || n === 's15' || n === 's16' ? 1 : 0} />
      <Mermaid p={[18.15, 0.48, -1.65]} t={t} />
      <GiantClam p={[23.55, 0.48, 0.75]} t={t} frozen={freeze} />
      <Whale p={[20.4, whaleY, -3.9]} t={t} frozen={freeze} fall={whaleFall} />
      {/* lapisan es pasukan membeku */}
      <IceShell p={[21.65, 0.48, -0.55]} k={freeze} />
      <IceShell p={[18.15, 0.48, -1.65]} h={2.0} k={freeze} />
      <IceShell p={[23.55, 0.48, 0.75]} h={1.55} w={1.9} k={freeze} />
      {n === 's13' && <IceShell p={[22.35, 0.48, -1.25]} k={freeze} />}
      {freeze > 0.4 && <IceShell p={[20.4, Math.max(0.1, whaleY - 1.05), -3.9]} h={2.1} w={2.5} k={freeze} />}
      {/* es merambat di sepatu Kidd saat interogasi */}
      {(n === 's14' || n === 's15' || n === 's16') && (
        <IceShell p={[22.35, 0.48, -1.25]} h={0.62} w={0.95}
                  k={n === 's16' ? sm(lt / 1.1) : 0.55} />)}
    </>)}
    {(n === 's09' || n === 's10' || n === 's11' || n === 's12' || n === 's13' ||
      n === 's14' || n === 's15' || n === 's16' || n === 's17' || n === 's18') && (<>
      <Ten p={[20, 0.48, 0.9]} ry={n === 's12' ? 0.12 : serious > 0.4 ? 0.85 : 0.55}
           expr={serious > 0.4 ? 'angry' : n === 's18' ? 'grin' : 'scared'} t={t}
           serious={serious} lean={serious > 0.4 ? 0.05 : 0.16}
           arms={serious > 0.4 ? {flex: 1.35, abd: 0.85, elbow: 0.25, k: 1}
                                : {flex: 0.85, abd: 0.75, elbow: 0.4, k: 1}} />
      <MagicSwirl p={[20.62, 2.35, 1.15]} t={t} k={serious} />
      {n === 's13' && (<>
        {/* gelombang es menyebar dari Ten */}
        <mesh position={[20, 0.55, 0.4]} rotation={[-Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.6 + freeze * 3.6, 0.09, 8, 44]} />
          <meshStandardMaterial color="#a8dcf5" emissive="#57b8e8" emissiveIntensity={0.9}
            transparent opacity={0.75} depthWrite={false} />
        </mesh>
        {Array.from({length: 14}, (_, i) => {
          const a = i / 14 * Math.PI * 2;
          const r = 0.8 + freeze * (2.4 + (i % 3) * 0.7);
          return <Cone key={'frost' + i}
            p={[20 + Math.cos(a) * r, 0.62 + freeze * 0.25, 0.4 + Math.sin(a) * r * 0.72]}
            r={0.13} h={0.55 + freeze * 0.5} c="#c8ecfa" e="#7fc8e8" ei={0.55}
            rot={[Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4]} />;
        })}
      </>)}
    </>)}
    {n === 's19' && (
      <Ten p={[20, 0.48, 0.9]} ry={2.75} expr="wow" t={t} lean={0.12} />)}
    {n === 's20' && (<>
      {/* pasukan beku tertinggal, Ten kabur ke hutan */}
      <Guard p={[21.65, 0.48, -0.55]} ry={-0.55} t={t} />
      <IceShell p={[21.65, 0.48, -0.55]} k={1} />
      <Mermaid p={[18.15, 0.48, -1.65]} t={t} />
      <IceShell p={[18.15, 0.48, -1.65]} h={2.0} k={1} />
      <Whale p={[20.4, 1.2, -3.9]} t={t} frozen={1} fall={1} />
      <Ten p={[20.4 + run * 6.4, 0.48 + Math.abs(Math.sin(t * 9.5)) * 0.14, 0.9 - run * 0.5]}
           ry={1.35} expr="scared" t={t} lean={0.34}
           arms={{flex: 0.9 + Math.sin(t * 9.5) * 0.55, abd: 0.55, elbow: 0.7, k: 1}} />
    </>)}
    {n === 's21' && (<>
      <mesh position={[0, 2.4, -3.6]}>
        <planeGeometry args={[44, 26]} />
        <meshBasicMaterial color="#050308" />
      </mesh>
      <Sign p={[0, 3.15, -3.4]} w={5.6} h={0.85} text="Next: Elfin Town" bg="#050308" fg="#b8f0c8" />
      <Sign p={[0, 2.05, -3.4]} w={6.6} h={0.72} text="hutan elf yang tidak" bg="#050308" fg="#7fd4ff" />
      <Sign p={[0, 1.30, -3.4]} w={6.6} h={0.72} text="seindah kelihatannya..." bg="#050308" fg="#7fd4ff" />
    </>)}
    {n === 's22' && (<>
      <mesh position={[0, 2.4, -3.6]}>
        <planeGeometry args={[44, 26]} />
        <meshBasicMaterial color="#050308" />
      </mesh>
      <Sign p={[0, 3.30, -3.4]} w={6.4} h={1.45} text="NEVERMORE" bg="#050308" fg="#ffd76a" />
      <Sign p={[0, 2.30, -3.4]} w={3.4} h={0.60} text="EPISODE 3" bg="#050308" fg="#b45cff" />
      <Sign p={[0, 1.55, -3.4]} w={6.2} h={0.62} text="KAPAL PARA MAKHLUK ANEH" bg="#050308" fg="#7fd4ff" />
    </>)}
  </>);
};
export const SetAfter: React.FC<P> = () => null;
