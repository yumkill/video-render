// Nevermore Episode 6 "Ujian Sang Archmage" — perjalanan Elfintown:
// peta salah 30 MENIT, Death Knight helm terbang, ogre diet kaki beku,
// bandit iba dua koin, hujan panah cicilan membeku, Merlin sandal teh,
// jentik mana ungu montage dunia, api biru langka Ten mode serius,
// wajah seram Merlin, teko teh berkedip. Timing VO asli 71,87 dtk:
// TALK = rentang baris vo/timing.json per karakter (narator tanpa mulut).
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
  {voice: 'nevermore6/voice.m4a', bed: null};   // mix VO+bed+SFX jadi satu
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
  ten: [[6.872, 7.758], [11.137, 12.545], [15.452, 16.812], [19.723, 21.76], [23.418, 24.427], [31.569, 33.363], [37.122, 37.432], [47.746, 50.884], [61.589, 62.208]],
  deathknight: [[5.059, 6.692], [8.008, 9.108]],
  ogre: [[9.958, 10.957], [12.725, 13.577]],
  bandit: [[14.427, 15.202], [17.562, 19.173]],
  kapten: [[21.91, 22.318]],
  elf1: [[25.377, 26.608], [37.712, 38.937], [55.257, 56.884], [65.098, 68.474]],
  elf2: [[26.788, 28.586], [39.117, 40.245], [54.422, 55.077]],
  merlin: [[29.636, 31.369], [33.563, 36.942], [43.444, 47.396], [52.134, 54.142], [57.204, 61.239], [63.158, 64.448]],
  sherlock: [[41.695, 42.594]],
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
const wrapX = (x: number) => 19 + ((x - 19) % 16 + 16) % 16;   // jalur crowd plaza Elfintown x 19..35
type MiniP = {t: number; phase: number; skin: string; cloth: string; hair: string;
  scale?: number; ears?: 'elf' | 'darkelf' | 'goblin' | 'kitsune' | 'none';
  beard?: string; tusks?: boolean; longHair?: string; tail?: boolean;
  collar?: boolean; umbrella?: boolean; bulk?: number; talk?: number; still?: boolean};
const Mini: React.FC<MiniP> = ({t, phase, skin, cloth, hair, scale = 1, ears = 'none',
  beard, tusks, longHair, tail, collar, umbrella, bulk = 1, talk = 0, still}) => {
  const sw = still ? 0 : Math.sin(t * 6.2 + phase), bob = still ? 0 : Math.abs(Math.cos(t * 6.2 + phase)) * 0.045;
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
    <B p={[0, 1.27 - talk * 0.02, 0.21]} s={[0.10, 0.028 + talk * 0.10, 0.03]} c="#5c2e22" />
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
  soot?: boolean; burnt?: boolean; sit?: number; lean?: number; arms?: CharP['arms']; staff?: boolean;
  redBlink?: number; bow?: number}> =
  ({p, ry = 0, expr = 'neutral', t, serious = 0, soot, burnt, sit, lean, arms, staff = true, redBlink = 0, bow = 0}) => (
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
    {redBlink > 0.03 && <pointLight position={[0, 1.35, 0.6]} intensity={1.35 * redBlink} distance={3.0} color="#ff4433" />}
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
      <mesh position={[0, 0.95, -0.05]} scale={[1, 1.18, 1]}>
        <sphereGeometry args={[0.78, 20, 16]} />
        <meshStandardMaterial color="#160a2e" emissive="#2a1660" emissiveIntensity={0.55 * serious}
          transparent opacity={0.08 * serious} roughness={1} depthWrite={false} />
      </mesh>
      <B p={[Math.sin(t * 5.2) * 0.07, 1.00, -0.31]} s={[0.56, 1.18 * serious + 0.1, 0.12]} c="#0d0b0a" r={[0.10, 0, Math.sin(t * 5.2) * 0.10]} />
      <B p={[-0.35 + Math.sin(t * 6.1) * 0.05, 1.06, -0.04]} s={[0.13, 1.0 * serious + 0.1, 0.30]} c="#141110" r={[0, 0, Math.sin(t * 6.1) * 0.13]} />
      <B p={[0.35 + Math.cos(t * 5.7) * 0.05, 1.06, -0.04]} s={[0.13, 1.0 * serious + 0.1, 0.30]} c="#141110" r={[0, 0, Math.cos(t * 5.7) * 0.13]} />
      {[-0.18, -0.06, 0.06, 0.18].map((x) => (
        <B key={'strand' + x} p={[x, 0.98, -0.385]} s={[0.055, 1.05 * serious + 0.1, 0.04]}
           c="#1d1917" r={[0.10, 0, 0]} />))}
      <mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.72, 0.045, 10, 40]} />
        <meshStandardMaterial color="#1c2a6e" emissive="#2255ff" emissiveIntensity={1.5 * serious} />
      </mesh>
      <pointLight position={[0, 1.35, 0.55]} intensity={1.05 * serious} distance={3.2} color="#4488ff" />
    </>)}
    {soot && (<>
      <Sph p={[0, 1.34, 0.19]} r={0.20} c="#241d1a" s={[1.25, 0.95, 0.35]} />
      <B p={[-0.11, 1.47, 0.24]} s={[0.17, 0.045, 0.03]} c="#0d0a09" r={[0, 0, 0.5]} />
      <B p={[0.11, 1.47, 0.24]} s={[0.17, 0.045, 0.03]} c="#0d0a09" r={[0, 0, -0.5]} />
    </>)}
    {burnt && (<>
      {/* cold open: jubah/baju GOSONG (bercak arang + tepi terbakar cokelat)
          + sepatu merah TINGGAL SATU (kaki kiri telanjang) + asap tipis */}
      <Sph p={[-0.16, 1.02, 0.30]} r={0.17} c="#1c1410" s={[1.1, 1.25, 0.42]} />
      <Sph p={[0.20, 0.72, 0.34]} r={0.14} c="#241a12" s={[1.0, 1.3, 0.4]} />
      <Sph p={[0.05, 0.48, 0.40]} r={0.13} c="#17100c" s={[1.35, 0.9, 0.38]} />
      {[-0.28, -0.05, 0.18, 0.34].map((x, i) => (
        <Cone key={'char' + i} p={[x, 0.30, 0.30 - Math.abs(x) * 0.35]} r={0.075}
              h={0.20 + (i % 2) * 0.08} c={i % 2 ? '#3a2416' : '#120d0a'} rot={[Math.PI, 0, x * 0.6]} />))}
      <Sph p={[0.30, 1.24, 0.24]} r={0.09} c="#2c1e14" s={[1, 1, 0.45]} />
      {/* kaki kiri telanjang menutupi sepatu merah rig: kulit sangat putih + jari */}
      <B p={[-0.17, 0.055, 0.10]} s={[0.20, 0.11, 0.40]} c="#f8ede3" />
      {[-0.06, 0, 0.06].map((dx) => (
        <Sph key={'toe' + dx} p={[-0.17 + dx, 0.045, 0.32]} r={0.038} c="#f3e2d2" s={[0.9, 0.75, 1.1]} />))}
      <B p={[-0.17, 0.16, 0.02]} s={[0.19, 0.16, 0.22]} c="#8a7a68" />
      {/* asap gosong naik dari bahu */}
      {[0, 1, 2].map((i) => (
        <mesh key={'smoke' + i} position={[-0.28 + Math.sin(t * 1.7 + i * 2.1) * 0.09,
              1.42 + ((t * 0.35 + i * 0.33) % 1) * 0.75, 0.05]} scale={[1, 0.72, 1]}>
          <sphereGeometry args={[0.11 + i * 0.035, 14, 10]} />
          <meshStandardMaterial color="#9aa0aa" transparent opacity={0.42} roughness={1} depthWrite={false} />
        </mesh>))}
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
          emissive={serious > 0.4 ? '#1144cc' : '#2c3448'} emissiveIntensity={0.85 + serious * 1.1} />
      </mesh>
      <Sph p={[-0.045, 1.90, 0.085]} r={0.020} c="#ffffff" e="#ffffff" ei={1.6} s={[0.7, 1.6, 0.5]} />
      <Sph p={[0.055, 1.72, 0.08]} r={0.013} c="#dfe8ff" e="#cdd9ff" ei={1.4} />
      {serious > 0.4 && <pointLight position={[0, 1.82, 0.25]} intensity={3.2} distance={3.4} color="#3388ff" />}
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


// ---------- props Ep4 ----------
const MapProp: React.FC<{p: V3; ry?: number; tilt?: number}> = ({p, ry = 0, tilt = 0}) => (
  <group position={p} rotation={[tilt, ry, 0.04]}>
    <B p={[0, 0, -0.02]} s={[0.92, 0.68, 0.035]} c="#e8d9ae" />
    <Sign p={[0, 0.16, 0.01]} w={0.84} h={0.30} text="ELF INTOWN" bg="#e8d9ae" fg="#5a3d22" />
    <Sign p={[0, -0.14, 0.01]} w={0.84} h={0.26} text="30 MENIT →" bg="#e8d9ae" fg="#b8322e" />
    {[-0.32, -0.16, 0, 0.16, 0.32].map((x, i) => (
      <Sph key={'route' + i} p={[x, -0.02 + Math.sin(i * 1.4) * 0.035, 0.03]} r={0.022} c="#8c5a2e" />))}
    <Sph p={[0.34, 0.02, 0.035]} r={0.045} c="#b8322e" e="#8c1408" ei={0.5} />
  </group>);
const Coin: React.FC<{p: V3; s?: number; r?: V3}> = ({p, s = 1, r = [Math.PI / 2.3, 0, 0.3]}) => (
  <group position={p} rotation={r} scale={s}>
    <Cyl p={[0, 0, 0]} rt={0.11} rb={0.11} h={0.035} c="#ffd76a" e="#aa7700" ei={0.45} />
    <Cyl p={[0, 0.02, 0]} rt={0.075} rb={0.075} h={0.012} c="#ffe94d" e="#cc9900" ei={0.5} />
  </group>);
const BreadHalf: React.FC<{p: V3; s?: number}> = ({p, s = 1}) => (
  <group position={p} scale={s} rotation={[0.3, 0.4, 0.2]}>
    <Sph p={[0, 0, 0]} r={0.17} c="#c98a4a" s={[1.25, 0.78, 0.9]} />
    <Sph p={[0.13, 0.01, 0.02]} r={0.135} c="#f2e2c4" s={[0.45, 0.82, 0.88]} />
    {[-0.10, 0.0, 0.08].map((x, i) => (
      <B key={'score' + i} p={[x, 0.115, 0]} s={[0.035, 0.03, 0.16]} c="#a86e34" r={[0, 0, 0.5]} />))}
  </group>);
const Pouch: React.FC<{p: V3; s?: number; open?: number}> = ({p, s = 1, open = 1}) => (
  <group position={p} scale={s}>
    <Sph p={[0, -0.10, 0]} r={0.30} c="#7a5230" s={[1.05, 1.12, 0.95]} />
    <Sph p={[0, -0.16, 0.10]} r={0.24} c="#8a5f36" s={[1.0, 1.0, 0.8]} />
    <Cyl p={[0, 0.20, 0]} rt={0.17 * open + 0.05} rb={0.13} h={0.20} c="#6b4a2c" />
    <mesh position={[0, 0.30, 0]} rotation={[Math.PI / 2, 0, 0]}>
      <torusGeometry args={[0.16 * open + 0.04, 0.035, 8, 24]} />
      <meshStandardMaterial color="#54381f" roughness={0.9} />
    </mesh>
    <B p={[0.16, 0.08, 0.16]} s={[0.05, 0.30, 0.05]} c="#3a2a1c" r={[0.2, 0, -0.35]} />
    <B p={[-0.15, -0.02, 0.20]} s={[0.16, 0.20, 0.04]} c="#a87f52" r={[0, 0, 0.25]} />
  </group>);
/** Anak panah menunjuk +z (ujung di +z). frozen = berlapis es. */
const Arrow: React.FC<{p: V3; r?: V3; s?: number; frozen?: boolean; dark?: boolean}> =
  ({p, r = [0, 0, 0], s = 1, frozen, dark}) => (
  <group position={p} rotation={r} scale={s}>
    <Cyl p={[0, 0, 0]} rt={0.028} rb={0.032} h={1.05} c={frozen ? '#9fd4ee' : '#8a5f36'} r={[Math.PI / 2, 0, 0]} />
    <Cone p={[0, 0, 0.66]} r={0.085} h={0.30} c={frozen ? '#c8ecfa' : '#d5dae2'} rot={[Math.PI / 2, 0, 0]} />
    {frozen && <Cone p={[0.05, 0.06, 0.42]} r={0.05} h={0.24} c="#e6f6fd" e="#7fc8e8" ei={0.6} rot={[1.1, 0, -0.5]} />}
    {[0, 1, 2].map((i) => {
      const a = i / 3 * Math.PI * 2;
      return <B key={'fletch' + i} p={[Math.cos(a) * 0.075, Math.sin(a) * 0.075, -0.48]}
                s={[0.035, 0.17, 0.30]} c={dark ? '#3a2a4a' : frozen ? '#b8e2f5' : '#3e9e6e'}
                r={[0, 0, a + Math.PI / 2]} />;
    })}
  </group>);
const Bow: React.FC<{p: V3; ry?: number; dark?: boolean}> = ({p, ry = 0, dark}) => (
  <group position={p} rotation={[0, ry, 0]}>
    <mesh rotation={[0, 0, -Math.PI / 2]}>
      <torusGeometry args={[0.52, 0.032, 8, 28, Math.PI * 1.15]} />
      <meshStandardMaterial color={dark ? '#2e2438' : '#6b4a2c'} roughness={0.85} />
    </mesh>
    <Cyl p={[-0.30, 0, 0]} rt={0.008} rb={0.008} h={0.98} c="#e8e2d2" />
  </group>);
const SoupPot: React.FC<{p: V3; t: number; frozen?: boolean}> = ({p, t, frozen}) => (
  <group position={p}>
    <Cyl p={[0, 0.34, 0]} rt={0.42} rb={0.34} h={0.58} c="#3a3f4a" />
    <Cyl p={[0, 0.64, 0]} rt={0.44} rb={0.44} h={0.07} c="#2c3038" />
    <Cyl p={[0, 0.66, 0]} rt={0.38} rb={0.38} h={0.045} c={frozen ? '#a8dcf5' : '#e8862a'}
         e={frozen ? '#57b8e8' : '#aa5500'} ei={frozen ? 0.5 : 0.35} />
    {[-0.18, 0.05, 0.20].map((x, i) => (
      <Sph key={'veg' + i} p={[x, 0.70, (i - 1) * 0.13]} r={0.065}
           c={frozen ? '#c8ecfa' : i % 2 ? '#4ade80' : '#ffcf5a'} />))}
    <group position={[0.22, 0.78, 0.05]} rotation={[0, 0, frozen ? -0.75 : -0.45]}>
      <Cyl p={[0, 0.20, 0]} rt={0.028} rb={0.034} h={0.52} c={frozen ? '#9fd4ee' : '#c8ccd4'} />
      <Sph p={[0, -0.08, 0]} r={0.10} c={frozen ? '#c8ecfa' : '#e2e6ee'} s={[0.85, 0.55, 1.1]} />
    </group>
    {frozen && [-0.3, 0, 0.3].map((x, i) => (
      <Cone key={'potice' + i} p={[x, 0.86, (i % 2 ? 0.18 : -0.15)]} r={0.07} h={0.34}
            c="#c8ecfa" e="#7fc8e8" ei={0.55} rot={[0, 0, (i - 1) * 0.3]} />))}
    {!frozen && [0, 1, 2].map((i) => (
      <mesh key={'steam' + i} position={[Math.sin(t * 2 + i * 2.2) * 0.12, 0.92 + ((t * 0.4 + i * 0.33) % 1) * 0.55, 0]}
            scale={[1, 0.75, 1]}>
        <sphereGeometry args={[0.10 + i * 0.03, 14, 10]} />
        <meshStandardMaterial color="#ffffff" transparent opacity={0.45} roughness={1} depthWrite={false} />
      </mesh>))}
    {[-0.22, 0.22].map((x) => <B key={'potleg' + x} p={[x, 0.03, 0.18]} s={[0.10, 0.08, 0.10]} c="#26282f" />)}
    <Sph p={[0, 0.05, 0.42]} r={0.13} c="#ff7a2a" e="#cc4400" ei={0.8} s={[1.3, 0.55, 0.8]} />
  </group>);
const Coffin: React.FC<{p: V3; ry?: number}> = ({p, ry = 0}) => (
  <group position={p} rotation={[0, ry, 0]}>
    <B p={[0, 0.95, 0]} s={[0.78, 1.9, 0.34]} c="#5a3d22" r={[0, 0, 0.06]} />
    <B p={[0, 1.52, 0.19]} s={[0.92, 0.85, 0.06]} c="#6b4a2c" r={[0, 0, 0.06]} />
    <B p={[0, 0.52, 0.19]} s={[0.64, 1.05, 0.06]} c="#6b4a2c" r={[0, 0, 0.06]} />
    <Sign p={[0, 1.55, 0.24]} w={0.62} h={0.30} text="PETI" bg="#3d2b16" fg="#ffd76a" />
    {[-0.30, 0.30].map((x) => <Sph key={'coffinhandle' + x} p={[x, 0.95, 0.24]} r={0.055} c="#d9a84e" />)}
  </group>);
const Suitcase: React.FC<{p: V3; ry?: number; c?: string; open?: boolean}> =
  ({p, ry = 0, c = '#8c4a3e', open}) => (
  <group position={p} rotation={[0, ry, 0]}>
    <B p={[0, 0.30, 0]} s={[0.72, 0.58, 0.30]} c={c} />
    <B p={[0, 0.30, 0.16]} s={[0.74, 0.10, 0.03]} c="#3a2a1c" />
    {[-0.20, 0.20].map((x) => <B key={'strap' + x} p={[x, 0.30, 0.16]} s={[0.09, 0.58, 0.03]} c="#3a2a1c" />)}
    <mesh position={[0, 0.66, 0]} rotation={[0, 0, 0]}>
      <torusGeometry args={[0.16, 0.032, 8, 20, Math.PI]} />
      <meshStandardMaterial color="#3a2a1c" roughness={0.9} />
    </mesh>
    {open && (<>
      <B p={[0, 0.68, -0.30]} s={[0.72, 0.52, 0.08]} c={c} r={[-0.85, 0, 0]} />
      <Sph p={[-0.16, 0.66, 0.02]} r={0.17} c="#7fd4ff" s={[1.1, 0.7, 0.9]} />
      <Sph p={[0.18, 0.70, -0.02]} r={0.15} c="#ff8fb3" s={[1.1, 0.75, 0.9]} />
      <Sph p={[0.02, 0.78, 0.06]} r={0.13} c="#ffe94d" s={[1.1, 0.7, 0.9]} />
    </>)}
  </group>);
const TeaCup: React.FC<{p: V3; t: number}> = ({p, t}) => (
  <group position={p}>
    <Cyl p={[0, -0.055, 0]} rt={0.13} rb={0.10} h={0.025} c="#f6f2e8" />
    <Cyl p={[0, 0.02, 0]} rt={0.105} rb={0.075} h={0.13} c="#ffffff" />
    <Cyl p={[0, 0.085, 0]} rt={0.095} rb={0.095} h={0.018} c="#b86a2e" />
    <mesh position={[0.125, 0.02, 0]} rotation={[0, 0, -Math.PI / 2]}>
      <torusGeometry args={[0.055, 0.016, 8, 18, Math.PI]} />
      <meshStandardMaterial color="#ffffff" roughness={0.5} />
    </mesh>
    {[0, 1].map((i) => (
      <mesh key={'teasteam' + i} position={[Math.sin(t * 2.6 + i * 2.4) * 0.035, 0.17 + ((t * 0.5 + i * 0.5) % 1) * 0.20, 0]}>
        <sphereGeometry args={[0.032 + i * 0.01, 12, 8]} />
        <meshStandardMaterial color="#ffffff" transparent opacity={0.55} roughness={1} depthWrite={false} />
      </mesh>))}
  </group>);
const TapeMeasure: React.FC<{p: V3}> = ({p}) => (
  <group position={p}>
    <B p={[0, 0.85, 0]} s={[0.09, 1.7, 0.025]} c="#ffe94d" />
    {[0.15, 0.45, 0.75, 1.05, 1.35, 1.62].map((y, i) => (
      <B key={'tick' + i} p={[i % 2 ? 0.015 : 0, y, 0.02]} s={[i % 2 ? 0.05 : 0.085, 0.022, 0.012]} c="#3a2a1c" />))}
    <B p={[0, 1.74, 0]} s={[0.16, 0.07, 0.05]} c="#b8322e" />
  </group>);

// ---------- karakter Ep4 ----------
/** Death knight raksasa: zirah gelap, helm bertanduk, mata cyan menyala,
 *  pedang raksasa, lutut gemetar (kneeTremble) dengar kata cicilan. */
const DeathKnight: React.FC<{p: V3; ry?: number; t: number; kneeTremble?: number; helmFly?: number; bowHead?: number}> =
  ({p, ry = 0, t, kneeTremble = 0, helmFly = 0, bowHead = 0}) => {
  const talk = talkAt(t, TALK.deathknight);
  const jit = Math.sin(t * 39) * 0.045 * kneeTremble;
  const jit2 = Math.cos(t * 43) * 0.045 * kneeTremble;
  return (
  <group position={p} rotation={[0, ry, 0]}>
    {/* jubah compang-camping merah gelap */}
    {[0, 1, 2].map((i) => (
      <B key={'dkcape' + i} p={[Math.sin(t * 2.2 + i) * 0.08, 2.45 - i * 0.85, -0.62 - i * 0.10]}
         s={[1.55 - i * 0.14, 1.05, 0.09]} c="#4a0f16" r={[0.16 + Math.sin(t * 2.2 + i) * 0.07, 0, 0]} />))}
    {/* kaki zirah + lutut gemetar */}
    {[-1, 1].map((sg) => (<group key={'dkleg' + sg}>
      <Cyl p={[sg * 0.42, 1.42, 0]} rt={0.30} rb={0.26} h={1.05} c="#2c3038" />
      <group position={[sg * 0.42 + (sg < 0 ? jit : jit2), 0.92, 0.16]}>
        <Sph p={[0, 0, 0]} r={0.27} c="#454c58" s={[1, 0.92, 0.85]} />
        <Cone p={[0, 0.02, 0.26]} r={0.11} h={0.34} c="#6e7682" rot={[Math.PI / 2.2, 0, 0]} />
        {kneeTremble > 0.25 && [-0.30, 0.30].map((dx) => (
          <B key={'tremble' + dx} p={[dx, 0.16, 0.10]} s={[0.035, 0.24, 0.035]} c="#bfe8ff"
             e="#57c8ff" ei={0.7} r={[0, 0, dx * 1.4]} />))}
      </group>
      <Cyl p={[sg * 0.44 + (sg < 0 ? jit * 0.5 : jit2 * 0.5), 0.48, 0.02]} rt={0.24} rb={0.20} h={0.88} c="#23262e" />
      <B p={[sg * 0.46, 0.09, 0.16]} s={[0.42, 0.18, 0.78]} c="#171a20" />
      <Cone p={[sg * 0.46, 0.10, 0.62]} r={0.13} h={0.36} c="#2c3038" rot={[Math.PI / 2, 0, 0]} />
    </group>))}
    {/* rok zirah + badan dada tulang */}
    {[0, 1, 2, 3].map((i) => (
      <B key={'tasset' + i} p={[-0.57 + i * 0.38, 1.82, 0.34]} s={[0.34, 0.52, 0.09]} c="#343a44" r={[0.14, 0, 0]} />))}
    <B p={[0, 2.62, 0]} s={[1.42, 1.35, 0.88]} c="#2c3038" />
    <B p={[0, 2.78, 0.46]} s={[1.20, 0.95, 0.10]} c="#3d434e" />
    {[2.98, 2.72, 2.46].map((y, i) => (
      <mesh key={'rib' + i} position={[0, y, 0.52]} rotation={[0.25, 0, 0]} scale={[1, 0.62, 1]}>
        <torusGeometry args={[0.42 - i * 0.05, 0.045, 8, 24, Math.PI]} />
        <meshStandardMaterial color="#d8dce2" roughness={0.6} />
      </mesh>))}
    <Sph p={[0, 3.08, 0.52]} r={0.15} c="#e8ecf2" s={[0.9, 1.05, 0.6]} />
    <Sph p={[-0.055, 3.10, 0.62]} r={0.032} c="#57e6ff" e="#00ccff" ei={1.8} />
    <Sph p={[0.055, 3.10, 0.62]} r={0.032} c="#57e6ff" e="#00ccff" ei={1.8} />
    {/* bahu berduri + lengan */}
    {[-1, 1].map((sg) => (<group key={'dkarm' + sg}>
      <Sph p={[sg * 0.88, 3.18, 0]} r={0.46} c="#454c58" s={[1.1, 0.82, 1.05]} />
      {[0, 1, 2].map((i) => (
        <Cone key={'spike' + i} p={[sg * (0.82 + i * 0.16), 3.52 - i * 0.10, -0.10 + i * 0.12]}
              r={0.09} h={0.42} c="#8a929e" rot={[0, 0, sg * -0.45]} />))}
      <Cyl p={[sg * 1.02, 2.62, 0.06]} rt={0.24} rb={0.20} h={0.95} c="#2c3038" r={[0.12, 0, sg * 0.18]} />
      <Cyl p={[sg * 1.14, 1.95, 0.16]} rt={0.20} rb={0.23} h={0.80} c="#343a44" r={[0.25, 0, sg * 0.10]} />
      <Sph p={[sg * 1.20, 1.52, 0.28]} r={0.24} c="#23262e" s={[0.95, 1.1, 1.0]} />
      {[-0.12, 0, 0.12].map((dx) => (
        <Cone key={'claw' + dx} p={[sg * 1.20 + dx, 1.28, 0.34]} r={0.045} h={0.24} c="#aeb6c2" rot={[Math.PI, 0, 0]} />))}
    </group>))}
    {/* pedang raksasa tertancap di tanah tangan kanan */}
    <group position={[1.42, 0, 0.55]} rotation={[0.10, 0, -0.16]}>
      <B p={[0, 1.05, 0]} s={[0.17, 2.15, 0.055]} c="#57ff8a" e="#12cc44" ei={0.95} />
      <B p={[0, 1.05, 0.04]} s={[0.05, 2.05, 0.03]} c="#d8ffe2" e="#35ff77" ei={1.2} />
      <Cone p={[0, -0.10, 0]} r={0.10} h={0.34} c="#aef2c8" e="#12cc44" ei={0.8} rot={[Math.PI, 0, 0]} />
      <B p={[0, 2.18, 0]} s={[0.72, 0.13, 0.16]} c="#6e7682" />
      <Cyl p={[0, 2.42, 0]} rt={0.065} rb={0.075} h={0.42} c="#171a20" />
      <Sph p={[0, 2.70, 0]} r={0.11} c="#57ff8a" e="#12cc44" ei={1.6} />
      <pointLight position={[0, 1.4, 0.5]} intensity={1.5} distance={3.2} color="#35ff77" />
    </group>
    {/* tengkorak di bawah helm (terbaca saat helm terbang kena ledakan) */}
    <group position={[0, 3.82 - bowHead * 0.22, 0.06 + bowHead * 0.14]} rotation={[bowHead * 0.5, 0, 0]}>
      <Sph p={[0, 0, 0]} r={0.40} c="#e8e2d2" s={[0.92, 1.05, 0.95]} />
      {[-0.15, 0.15].map((x) => <Sph key={'skulleye' + x} p={[x, 0.06, 0.34]} r={0.085} c="#14161e" s={[1, 1.15, 0.5]} />)}
      {[-0.15, 0.15].map((x) => <Sph key={'skullglow' + x} p={[x, 0.06, 0.40]} r={0.038} c="#aef2ff" e="#00ccff" ei={2.2} />)}
      {[-0.18, -0.09, 0, 0.09, 0.18].map((x) => <B key={'skullteeth' + x} p={[x, -0.34, 0.30]} s={[0.05, 0.15, 0.04]} c="#d8d2c2" />)}
    </group>
    {/* helm bertanduk + mata cyan + rahang bergerak saat bicara; helmFly = terbang kena ledakan */}
    <group position={[helmFly * 2.1, 3.78 + helmFly * 1.7 - bowHead * 0.22, 0.02 + bowHead * 0.14]} rotation={[helmFly * 2.4 + bowHead * 0.5, 0, helmFly * 1.5]}>
      <Sph p={[0, 0.10, -0.04]} r={0.52} c="#343a44" s={[0.95, 1.08, 0.98]} />
      <B p={[0, -0.06, 0.40]} s={[0.72, 0.62, 0.22]} c="#23262e" />
      <B p={[0, 0.16, 0.52]} s={[0.60, 0.10, 0.05]} c="#0d0f14" />
      {[-0.17, 0.17].map((x) => (
        <Sph key={'dkeye' + x} p={[x, 0.16, 0.54]} r={0.062} c="#aef2ff" e="#00ccff" ei={2.4} s={[1.25, 0.72, 0.5]} />))}
      <pointLight position={[0, 0.18, 0.85]} intensity={1.1} distance={2.6} color="#57e6ff" />
      {[-0.24, -0.12, 0, 0.12, 0.24].map((x) => (
        <B key={'dkteeth' + x} p={[x, -0.28, 0.52]} s={[0.055, 0.16, 0.04]} c="#d8dce2" />))}
      <B p={[0, -0.46 - talk * 0.13, 0.40]} s={[0.58, 0.16, 0.24]} c="#2c3038" />
      {[-1, 1].map((sg) => (<group key={'horn' + sg}>
        <Cone p={[sg * 0.62, 0.42, -0.05]} r={0.15} h={0.85} c="#d8dce2" rot={[0, 0, sg * -0.95]} />
        <Cone p={[sg * 0.98, 0.78, -0.05]} r={0.10} h={0.60} c="#e8ecf2" rot={[0, 0, sg * -0.38]} />
      </group>))}
      <B p={[0, 0.72, -0.18]} s={[0.13, 0.52, 0.85]} c="#4a0f16" r={[-0.25, 0, 0]} />
    </group>
    {/* api hantu cyan + kabut kaki */}
    {[-0.9, 0.2, 1.0].map((x, i) => (
      <Sph key={'ghost' + i} p={[x + Math.sin(t * 2.4 + i * 2) * 0.14, 0.55 + Math.sin(t * 3 + i) * 0.16, 0.75]}
           r={0.13} c="#57e6ff" e="#00aacc" ei={1.5} s={[0.8, 1.45, 0.8]} />))}
    {[[-1.1, 0.22, 0.5], [0.4, 0.18, 0.9], [1.3, 0.25, 0.2]].map((q, i) => (
      <mesh key={'dkfog' + i} position={[q[0] + Math.sin(t * 0.4 + i * 2) * 0.25, q[1], q[2]]} scale={[1.8, 0.4, 1]}>
        <sphereGeometry args={[0.85, 16, 12]} />
        <meshStandardMaterial color="#cfdce8" transparent opacity={0.40} roughness={1} depthWrite={false} />
      </mesh>))}
  </group>);
};

/** Ogre setinggi menara: hijau besar, perut buncit, taring; mood roar/sad/punch. */
const Ogre: React.FC<{p: V3; ry?: number; t: number; mood?: 'roar' | 'sad' | 'calm'; punchK?: number; carryTree?: boolean; frozenFeet?: number}> =
  ({p, ry = 0, t, mood = 'calm', punchK = 0, carryTree, frozenFeet = 0}) => {
  const talk = talkAt(t, TALK.ogre);
  const sad = mood === 'sad';
  const armR = mood === 'roar' ? -2.35 : sad ? -0.25 - punchK * 2.0 : -0.35;
  return (
  <group position={p} rotation={[0, ry, sad ? Math.sin(t * 1.6) * 0.02 : 0]}>
    {[-1, 1].map((sg) => (<group key={'ogleg' + sg}>
      <Cyl p={[sg * 0.55, 0.95, 0]} rt={0.42} rb={0.36} h={1.35} c="#5c4632" />
      <Cyl p={[sg * 0.58, 0.32, 0.05]} rt={0.34} rb={0.30} h={0.62} c="#6f9e4a" />
      <B p={[sg * 0.60, 0.11, 0.30]} s={[0.62, 0.22, 1.05]} c="#5f8c3e" />
      {[-0.18, 0, 0.18].map((dx) => (
        <Sph key={'ogtoe' + dx} p={[sg * 0.60 + dx, 0.10, 0.84]} r={0.11} c="#7fae56" s={[0.9, 0.75, 1.1]} />))}
    </group>))}
    {/* perut buncit + rompi kulit + sabuk */}
    <Sph p={[0, 2.05, 0.08]} r={1.02} c="#7fae56" s={[1.08, 1.12, 0.95]} />
    <Sph p={[0, 1.82, 0.55]} r={0.78} c="#9cc473" s={[0.95, 0.95, 0.72]} />
    {[-1, 1].map((sg) => (
      <B key={'vest' + sg} p={[sg * 0.78, 2.45, 0.42]} s={[0.52, 1.25, 0.42]} c="#6e4a2a" r={[0.08, sg * -0.30, sg * 0.10]} />))}
    <mesh position={[0, 1.52, 0.10]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 0.92, 1]}>
      <torusGeometry args={[0.98, 0.13, 10, 32]} />
      <meshStandardMaterial color="#4a3423" roughness={0.9} />
    </mesh>
    <Sph p={[0, 1.50, 1.02]} r={0.20} c="#d9a84e" s={[1.25, 0.9, 0.5]} />
    {/* lengan raksasa; kanan mengangkat saat roar / memukul */}
    <group position={[-1.12, 2.85, 0]} rotation={[mood === 'roar' ? -2.1 : 0.18, 0, 0.38]}>
      <Cyl p={[0, -0.62, 0]} rt={0.36} rb={0.30} h={1.30} c="#6f9e4a" />
      <Sph p={[0, -1.42, 0.05]} r={0.42} c="#7fae56" s={[0.95, 1.1, 1.0]} />
      {[-0.22, 0, 0.22].map((dx) => (
        <Sph key={'ogfinger' + dx} p={[dx, -1.78, 0.18]} r={0.13} c="#6f9e4a" s={[0.85, 1.25, 0.9]} />))}
    </group>
    <group position={[1.12, 2.85, 0]} rotation={[armR, 0, -0.38 - punchK * 0.3]}>
      <Cyl p={[0, -0.62, 0]} rt={0.36} rb={0.30} h={1.30} c="#6f9e4a" />
      <Sph p={[0, -1.42, 0.05]} r={0.44} c="#7fae56" s={[0.95, 1.1, 1.0]} />
      {[-0.22, 0, 0.22].map((dx) => (
        <Sph key={'ogfingerR' + dx} p={[dx, -1.80, 0.18]} r={0.13} c="#6f9e4a" s={[0.85, 1.25, 0.9]} />))}
    </group>
    {carryTree && (<group position={[1.85, 3.55, -0.15]} rotation={[0.15, 0, -0.55]}>
      <Cyl p={[0, 0.9, 0]} rt={0.16} rb={0.30} h={2.6} c="#5a3d22" />
      <Sph p={[0, 2.65, 0]} r={1.05} c="#2e7a4a" s={[1.15, 1.0, 1.05]} />
      <Sph p={[0.7, 2.15, 0.25]} r={0.68} c="#35913c" />
      <Sph p={[-0.65, 2.3, -0.2]} r={0.62} c="#2e8c52" />
      {[-0.5, 0.1, 0.55].map((x, i) => <Sph key={'treeapple' + i} p={[x, 2.35 + (i % 2) * 0.4, 0.75]} r={0.11} c="#e83a3a" />)}
    </group>)}
    {frozenFeet > 0.03 && (<>
      <IceShell p={[-0.60, 0, 0.28]} h={1.05} w={0.95} k={frozenFeet} />
      <IceShell p={[0.60, 0, 0.28]} h={1.05} w={0.95} k={frozenFeet} />
    </>)}
    {/* kepala besar: alis, mata, hidung, mulut bicara, taring, telinga */}
    <group position={[0, 3.78, 0.10]} rotation={[sad ? 0.16 : mood === 'roar' ? -0.10 : 0, 0, sad ? 0.07 : 0]}>
      <Sph p={[0, 0, 0]} r={0.78} c="#7fae56" s={[1.02, 0.98, 0.94]} />
      <Sph p={[0, -0.34, 0.42]} r={0.52} c="#8fbc62" s={[1.05, 0.72, 0.78]} />
      <B p={[0, 0.38, 0.62]} s={[1.05, 0.24, 0.30]} c="#5f8c3e" r={[0.12, 0, 0]} />
      {[-1, 1].map((sg) => (<group key={'ogeye' + sg}>
        <Sph p={[sg * 0.30, 0.16, 0.68]} r={0.13} c="#ffffff" s={[1, 1.1, 0.55]} />
        <Sph p={[sg * 0.30, sad ? 0.10 : 0.16, 0.78]} r={0.062} c="#14161e" />
        <B p={[sg * 0.30, 0.42, 0.72]} s={[0.34, 0.09, 0.06]} c="#3e5a28"
           r={[0, 0, sad ? sg * -0.55 : sg * 0.45]} />
        <Cone p={[sg * 0.86, 0.10, -0.02]} r={0.20} h={0.62} c="#6f9e4a" rot={[0, 0, sg * -1.25]} />
        <Cone p={[sg * 0.34, -0.62, 0.72]} r={0.085} h={0.42} c="#f4efe2" rot={[0.12, 0, sg * -0.10]} />
      </group>))}
      <Sph p={[0, -0.08, 0.80]} r={0.19} c="#6f9e4a" s={[1.15, 0.85, 0.8]} />
      {[-0.08, 0.08].map((x) => <Sph key={'nostril' + x} p={[x, -0.16, 0.94]} r={0.045} c="#3e5a28" />)}
      <B p={[0, -0.52 - talk * 0.05, 0.78]} s={[0.62, 0.13 + talk * 0.30 + (mood === 'roar' ? 0.16 : 0), 0.10]} c="#4a1e1e" />
      {[-0.20, -0.07, 0.07, 0.20].map((x) => (
        <B key={'ogteeth' + x} p={[x, -0.40, 0.84]} s={[0.09, 0.13, 0.05]} c="#f4efe2" />))}
      {sad && (<>
        <B p={[0, -0.72, 0.72]} s={[0.40, 0.07, 0.06]} c="#3e5a28" r={[0, 0, 0.12]} />
        {[-0.30, 0.30].map((x, i) => (<group key={'tear' + i}>
          {[0, 1, 2].map((j) => (
            <Sph key={'drop' + j} p={[x + Math.sin(t * 3 + j) * 0.03, -0.05 - ((t * 1.15 + j * 0.33 + i * 0.17) % 1) * 1.05, 0.80]}
                 r={0.075} c="#57c8ff" s={[0.72, 1.6, 0.72]} e="#2288ff" ei={0.55} />))}
        </group>))}
      </>)}
      {[-0.22, 0, 0.22].map((x, i) => (
        <Cone key={'oghair' + i} p={[x, 0.82, -0.08]} r={0.13} h={0.48} c="#2e4a22" rot={[-0.25, 0, x * 0.9]} />))}
    </group>
  </group>);
};

/** Bos bandit: bandana merah, penutup mata, janggut, iba di akhir. */
const BanditBoss: React.FC<{p: V3; ry?: number; t: number; expr?: RExpr; dropCoin?: boolean}> =
  ({p, ry = 0, t, expr = 'angry', dropCoin}) => (
  <Char who="dad" p={p} ry={ry} expr={expr} t={t} talk={talkAt(t, TALK.bandit)}
        arms={dropCoin ? {flex: 1.05, abd: 0.45, elbow: 0.35, k: 1}
                        : {flex: 1.35, abd: 0.55, elbow: 0.20, k: 1}} lean={0.10}>
    <Robe c="#4a3a2c" h={1.02} /><Beard y={1.28} c="#241a14" s={0.85} />
    <B p={[0, 1.00, 0.30]} s={[0.56, 0.42, 0.07]} c="#6e5636" />
    <B p={[0, 0.78, 0.32]} s={[0.54, 0.11, 0.06]} c="#241a14" />
    <Sph p={[0.20, 0.78, 0.37]} r={0.07} c="#d9a84e" s={[1.2, 0.85, 0.5]} />
    {/* bandana merah + simpul */}
    <Sph p={[0, 1.78, -0.03]} r={0.335} c="#b8322e" s={[1.12, 0.72, 1.06]} />
    <B p={[0, 1.66, 0.27]} s={[0.60, 0.13, 0.10]} c="#8c1f1c" />
    <B p={[0.36, 1.52, -0.08]} s={[0.13, 0.42, 0.05]} c="#b8322e" r={[0, 0, -0.25]} />
    <Sph p={[0.34, 1.72, -0.05]} r={0.09} c="#8c1f1c" />
    {/* penutup mata + tali */}
    <Sph p={[-0.14, 1.50, 0.30]} r={0.105} c="#14161e" s={[1.05, 0.95, 0.45]} />
    <B p={[0, 1.58, 0.28]} s={[0.58, 0.045, 0.04]} c="#14161e" r={[0, 0, -0.28]} />
    {/* belati di pinggang */}
    <group position={[-0.42, 0.72, 0.28]} rotation={[0.3, 0, 0.65]}>
      <Cyl p={[0, 0.10, 0]} rt={0.035} rb={0.04} h={0.22} c="#3a2414" />
      <B p={[0, -0.14, 0]} s={[0.05, 0.30, 0.09]} c="#d5dae2" />
    </group>
  </Char>);

/** Bandit kecil berkerudung (Mini + hood + masker + belati). */
const BanditMini: React.FC<{p: V3; ry: number; t: number; phase: number; c: string; skin: string}> =
  ({p, ry, t, phase, c, skin}) => (
  <group position={p} rotation={[0, ry, 0]}>
    <Mini t={t} phase={phase} skin={skin} cloth={c} hair={c} still bulk={1.08} />
    <Cone p={[0, 1.66, -0.04]} r={0.34} h={0.58} c={c} rot={[-0.18, 0, 0]} />
    <B p={[0, 1.30, 0.20]} s={[0.36, 0.16, 0.06]} c="#2c2620" />
    <group position={[0.40, 0.78, 0.22]} rotation={[0.9, 0, -0.5]}>
      <Cyl p={[0, 0, 0]} rt={0.028} rb={0.032} h={0.20} c="#3a2414" />
      <B p={[0, 0.24, 0]} s={[0.045, 0.30, 0.08]} c="#d5dae2" />
    </group>
  </group>);

/** Elf: telinga runcing, rambut pirang panjang, jubah hijau, busur. */
const ElfChar: React.FC<{p: V3; ry?: number; t: number; expr?: RExpr; bow?: boolean; talkKey?: string; captain?: boolean}> =
  ({p, ry = 0, t, expr = 'neutral', bow, talkKey = 'elf1', captain}) => (
  <Char who="maya" p={p} ry={ry} expr={expr} t={t} talk={talkAt(t, TALK[talkKey] ?? [])}
        arms={bow ? {flex: 1.25, abd: 0.65, elbow: 0.30, k: 1} : {flex: 0.65, abd: 0.80, elbow: 0.45, k: 1}}>
    <Robe c="#2e7a4a" h={1.04} />
    <Sph p={[0, 1.42, 0.22]} r={0.21} c="#fff0dd" s={[0.95, 1.05, 0.55]} />
    {[-0.085, 0.085].map((x) => <Sph key={'elfeye' + x} p={[x, 1.46, 0.40]} r={0.032} c="#1d3a26" s={[0.85, 1.3, 0.45]} />)}
    <B p={[0, 1.30, 0.41]} s={[0.09, 0.03 + talkAt(t, TALK[talkKey] ?? []) * 0.07, 0.03]} c="#8c4a3e" />
    <B p={[0, 0.98, 0.30]} s={[0.50, 0.14, 0.06]} c="#d9a84e" />
    <Sph p={[0, 1.60, -0.08]} r={0.30} c="#e8d28a" s={[1.15, 0.70, 1.05]} />
    <B p={[0, 1.08, -0.27]} s={[0.50, 0.95, 0.12]} c="#e8d28a" />
    {[-1, 1].map((sg) => (<group key={'elf' + sg}>
      <B p={[sg * 0.33, 1.16, 0.0]} s={[0.12, 0.78, 0.28]} c="#dfc478" />
      <Cone p={[sg * 0.42, 1.52, 0]} r={0.065} h={0.42} c="#f1d7b8" rot={[0, 0, sg * -1.20]} />
    </group>))}
    <mesh position={[0, 1.70, 0.10]} rotation={[1.25, 0, 0]}>
      <torusGeometry args={[0.24, 0.028, 8, 28]} />
      <meshStandardMaterial color="#d9a84e" roughness={0.4} />
    </mesh>
    <Sph p={[0, 1.62, 0.32]} r={0.05} c="#35d8a0" e="#12b981" ei={0.8} />
    {captain && (<>
      <Cone p={[0, 2.08, -0.10]} r={0.20} h={0.78} c="#e83a3a" rot={[-0.35, 0, 0]} />
      {[-1, 1].map((sg) => <Sph key={'capshoulder' + sg} p={[sg * 0.42, 1.28, 0.05]} r={0.19} c="#d9a84e" s={[1.1, 0.65, 1.0]} />)}
      <B p={[0, 0.98, 0.32]} s={[0.34, 0.22, 0.05]} c="#b8322e" />
    </>)}
    {bow && <Bow p={[0.58, 1.15, 0.35]} ry={-0.5} />}
  </Char>);

/** Dark elf: kulit ungu, rambut putih panjang, telinga sangat panjang. */
const DarkElf: React.FC<{p: V3; ry?: number; t: number; bow?: boolean; measure?: boolean; talkKey?: string; scream?: boolean}> =
  ({p, ry = 0, t, bow, measure, talkKey = 'elf2', scream}) => (
  <group position={p} rotation={[0, ry, scream ? Math.sin(t * 26) * 0.05 : 0]}>
    <Mini t={t} phase={1.7} skin="#7a6a8c" cloth="#2e2438" hair="#e8e6f0"
          ears="darkelf" longHair="#e8e6f0" still talk={scream ? 1 : talkAt(t, TALK[talkKey] ?? [])} scale={1.06} />
    {[-0.09, 0.09].map((x) => (<group key={'darkeye' + x}>
      <Sph p={[x, 1.50, 0.235]} r={0.042} c="#ffffff" s={[0.85, 1.25, 0.45]} />
      <Sph p={[x, 1.50, 0.265]} r={0.020} c="#b45cff" e="#8c3ae8" ei={0.9} />
    </group>))}
    <B p={[0, 1.34, 0.25]} s={[0.10, 0.035 + (scream ? 0.10 : talkAt(t, TALK[talkKey] ?? []) * 0.08), 0.03]} c="#2c1428" />
    <B p={[0, 1.02, 0.24]} s={[0.34, 0.12, 0.06]} c="#8c5aa8" />
    <Sph p={[0, 1.16, 0.26]} r={0.05} c="#b45cff" e="#8c3ae8" ei={0.9} />
    {bow && <Bow p={[0.52, 1.12, 0.30]} ry={-0.5} dark />}
    {measure && <TapeMeasure p={[-0.48, 0, 0.30]} />}
  </group>);

/** Merlin: janggut putih panjang, jubah biru, sandal tidur, cangkir teh. Tanpa topi. */
const Merlin: React.FC<{p: V3; ry?: number; t: number; expr?: RExpr; snap?: number; sip?: boolean; scary?: number; cupDrop?: number; noCup?: boolean}> =
  ({p, ry = 0, t, expr = 'neutral', snap = 0, sip, scary = 0, cupDrop = 0, noCup}) => (
  <Char who="dad" p={p} ry={ry} expr={expr} t={t} talk={talkAt(t, TALK.merlin)}
        arms={snap > 0.05 ? {flex: 2.15, abd: 0.55, elbow: 0.25, k: 1}
              : sip ? {flex: 1.55, abd: 0.35, elbow: 0.85, k: 1}
              : {flex: 0.85, abd: 0.55, elbow: 0.55, k: 1}} lean={0.04}>
    <Robe c="#2456a8" h={1.10} />
    <B p={[0, 0.86, 0.32]} s={[0.54, 0.12, 0.06]} c="#d9a84e" />
    {[-0.16, 0, 0.16].map((x, i) => (
      <Sph key={'star' + i} p={[x, 1.08 - Math.abs(x) * 0.4, 0.34]} r={0.045} c="#ffd76a" e="#cc9900" ei={0.7} />))}
    <Beard y={1.26} c="#f2f2f6" s={1.08} />
    {/* rambut putih panjang samping/belakang, TANPA topi */}
    <Sph p={[0, 1.82, -0.08]} r={0.32} c="#ececf2" s={[1.14, 0.66, 1.04]} />
    <B p={[0, 1.28, -0.30]} s={[0.54, 1.02, 0.13]} c="#e2e2ea" />
    {[-1, 1].map((sg) => (<group key={'merhair' + sg}>
      <B p={[sg * 0.35, 1.34, -0.02]} s={[0.13, 0.92, 0.30]} c="#ececf2" />
      <B p={[sg * 0.15, 1.64, 0.30]} s={[0.17, 0.055, 0.05]} c="#f2f2f6" r={[0, 0, sg * -0.14]} />
    </group>))}
    {/* cangkir teh di tangan kiri; cupDrop = jatuh kaget api biru */}
    {!noCup && <group position={[-0.56 - cupDrop * 0.35, (sip ? 1.32 : 1.02) - cupDrop * 0.92, 0.42 + cupDrop * 0.25]} rotation={[cupDrop * 2.2, 0, cupDrop * 1.4]}>
      <TeaCup p={[0, 0, 0]} t={t} />
    </group>}
    {cupDrop > 0.75 && <Sph p={[-0.95, 0.06, 0.72]} r={0.22} c="#b86a2e" s={[1.5, 0.22, 1.2]} />}
    {scary > 0.03 && (<group>
      {/* wajah GELAP + senyum melebar terlalu jauh (cliffhanger ujian) */}
      <Sph p={[0, 1.60, 0.24]} r={0.32} c="#120e1c" s={[1.02, 1.12, 0.55]} />
      {[-0.13, 0.13].map((x) => <Sph key={'scaryeye' + x} p={[x, 1.70, 0.42]} r={0.045} c="#ffe94d" e="#ffcc22" ei={2.2 * scary} s={[1.3, 0.75, 0.5]} />)}
      <B p={[0, 1.44, 0.43]} s={[0.62 * scary + 0.1, 0.15, 0.05]} c="#f6f2e8" />
      {[-0.24, -0.12, 0, 0.12, 0.24].map((x) => <B key={'scaryteeth' + x} p={[x * scary, 1.44, 0.465]} s={[0.028, 0.15, 0.02]} c="#3a2a1c" />)}
      {[-1, 1].map((sg) => <B key={'scarybrow' + sg} p={[sg * 0.14, 1.82, 0.40]} s={[0.20, 0.045, 0.04]} c="#000000" r={[0, 0, sg * -0.55]} />)}
      <pointLight position={[0, 1.65, 0.9]} intensity={1.3 * scary} distance={3} color="#8c5aff" />
    </group>)}
    {/* sandal tidur pink berbulu */}
    {[-1, 1].map((sg) => (<group key={'slipper' + sg} position={[sg * 0.20, 0.02, 0.16]}>
      <B p={[0, 0.035, 0.06]} s={[0.24, 0.07, 0.46]} c="#ff8fb3" />
      <Sph p={[0, 0.10, 0.20]} r={0.13} c="#ffb3c8" s={[0.95, 0.62, 1.15]} />
      <Sph p={[0, 0.16, 0.30]} r={0.07} c="#ffffff" />
    </group>))}
    {snap > 0.05 && (<group position={[0.72, 2.02, 0.42]}>
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const a = i / 6 * Math.PI * 2 + t * 6;
        return <Sph key={'snap' + i} p={[Math.cos(a) * 0.20 * snap, Math.sin(a) * 0.20 * snap, 0]}
                    r={0.040} c="#ffe94d" e="#ffcc22" ei={1.8 * snap} />;
      })}
      <Sph p={[0, 0, 0]} r={0.075} c="#ffffff" e="#ffe94d" ei={2.0 * snap} />
      <pointLight intensity={1.6 * snap} distance={3} color="#ffe9a8" />
    </group>)}
  </Char>);

/** Pejalan crowd plaza: elf/dark elf bergerak di jalur belakang (tak menutup subjek/caption). */
const Walker: React.FC<{t: number; z: number; dir: 1 | -1; speed: number; off: number;
  children: React.ReactNode}> = ({t, z, dir, speed, off, children}) => (
  <group position={[wrapX(off + dir * speed * t), 0, z]} rotation={[0, dir > 0 ? Math.PI / 2 : -Math.PI / 2, 0]}>
    {children}
  </group>);
const CrowdElf: React.FC<{t: number; frozen?: boolean}> = ({t, frozen}) => {
  const tt = frozen ? 7.3 : t;   // membeku: posisi/ayunan berhenti
  return (<group>
    <Walker t={tt} z={-3.5} dir={1} speed={1.02} off={20.5}><Mini t={tt} phase={0} skin="#f1d7b8" cloth="#3e7a5c" hair="#d9c27a" ears="elf" longHair="#d9c27a" still={frozen} /></Walker>
    <Walker t={tt} z={-3.5} dir={1} speed={0.94} off={24.8}><Mini t={tt} phase={2} skin="#7a6a8c" cloth="#2e2438" hair="#e8e6f0" ears="darkelf" longHair="#e8e6f0" still={frozen} /></Walker>
    <Walker t={tt} z={-3.5} dir={1} speed={1.10} off={29.2}><Mini t={tt} phase={4} skin="#f6e2c8" cloth="#7a9e4a" hair="#b8b0a0" ears="elf" longHair="#b8b0a0" scale={0.92} still={frozen} /></Walker>
    <Walker t={tt} z={-3.5} dir={1} speed={0.98} off={33.0}><Mini t={tt} phase={1} skin="#6b5a7a" cloth="#1f2a3a" hair="#f0eef6" ears="darkelf" longHair="#f0eef6" scale={0.96} still={frozen} /></Walker>
    <Walker t={tt} z={-5.0} dir={-1} speed={0.90} off={22.6}><Mini t={tt} phase={3} skin="#e8c9a8" cloth="#5c7a9e" hair="#8a6a3a" ears="elf" longHair="#8a6a3a" scale={0.86} still={frozen} /></Walker>
    <Walker t={tt} z={-5.0} dir={-1} speed={1.0} off={27.4}><Mini t={tt} phase={5} skin="#7a6a8c" cloth="#3a2a44" hair="#d8d4e8" ears="darkelf" longHair="#d8d4e8" scale={0.88} still={frozen} /></Walker>
    <Walker t={tt} z={-5.0} dir={-1} speed={0.96} off={31.8}><Mini t={tt} phase={0.6} skin="#f1d7b8" cloth="#9e6a8c" hair="#e8d28a" ears="elf" longHair="#e8d28a" scale={0.84} still={frozen} /></Walker>
  </group>);
};

// ---------- dunia: hutan berkabut -> Elfintown ----------
const Tree: React.FC<{p: V3; s?: number; glow?: boolean; dead?: boolean; hole?: boolean; shake?: number}> =
  ({p, s = 1, glow, dead, hole, shake = 0}) => (
  <group position={p} scale={s} rotation={[0, 0, Math.sin(shake * 40) * 0.03 * Math.min(1, shake)]}>
    <Cyl p={[0, 1.5, 0]} rt={0.20} rb={0.38} h={3.0} c={dead ? '#4a423c' : '#5a3d22'} />
    <Cyl p={[0.42, 2.35, 0]} rt={0.09} rb={0.14} h={1.25} c={dead ? '#4a423c' : '#5a3d22'} r={[0, 0, -0.75]} />
    <Cyl p={[-0.40, 2.65, 0.08]} rt={0.08} rb={0.12} h={1.1} c={dead ? '#554a42' : '#6b4a2c'} r={[0.2, 0, 0.8]} />
    {hole && (<>
      <mesh position={[0, 1.55, 0.30]}>
        <torusGeometry args={[0.34, 0.085, 10, 24]} />
        <meshStandardMaterial color="#3d2b16" roughness={0.95} />
      </mesh>
      <Sph p={[0, 1.55, 0.24]} r={0.32} c="#1c1410" s={[1, 1.12, 0.42]} />
    </>)}
    {!dead && (<>
      <Sph p={[0, 3.85, 0]} r={1.45} c={glow ? '#2e8c6e' : '#2e7a4a'} s={[1.18, 1.05, 1.08]} />
      <Sph p={[0.95, 3.15, 0.35]} r={0.95} c={glow ? '#35a87e' : '#35913c'} />
      <Sph p={[-0.92, 3.30, -0.28]} r={0.90} c="#2e8c52" />
      <Sph p={[0.25, 4.55, 0.45]} r={0.78} c={glow ? '#57c4a0' : '#3f9440'} />
      {glow && [[-0.8, 3.5, 0.9], [0.7, 4.1, 0.85], [0.1, 3.0, 1.05], [1.25, 3.3, 0.6], [-1.2, 3.9, 0.5]].map((q, i) => (
        <Sph key={'gloworb' + i} p={q as V3} r={0.11} c="#aef2c8" e="#35d88c" ei={1.5} />))}
      {[[-0.6, 3.1, 1.0], [0.55, 3.6, 1.05], [1.05, 2.9, 0.75]].map((q, i) => (
        <Sph key={'blossom' + i} p={q as V3} r={0.13} c="#ff8fb3" e="#e86a9e" ei={0.45} />))}
    </>)}
    {dead && [[0.75, 3.05, 0], [-0.72, 3.35, 0.1], [0.15, 3.65, -0.1]].map((q, i) => (
      <Cyl key={'deadbranch' + i} p={q as V3} rt={0.035} rb={0.075} h={1.15} c="#4a423c"
           r={[0, 0, (i - 1) * 0.85]} />))}
  </group>);

const TreeHouse: React.FC<{p: V3; s?: number; c: string; roof: string}> =
  ({p, s = 1, c, roof}) => (
  <group position={p} scale={s}>
    <Cyl p={[0, 1.7, 0]} rt={0.34} rb={0.55} h={3.4} c="#5a3d22" />
    <Sph p={[0, 5.15, 0]} r={1.85} c="#2e8c52" s={[1.25, 1.0, 1.1]} />
    <Sph p={[1.25, 4.45, 0.4]} r={1.15} c="#35913c" />
    <Sph p={[-1.2, 4.6, -0.3]} r={1.05} c="#2e7a4a" />
    {/* rumah kayu melingkar di batang + atap daun */}
    <Cyl p={[0, 2.95, 0]} rt={1.02} rb={1.12} h={1.45} c={c} />
    <Cone p={[0, 4.05, 0]} r={1.45} h={0.95} c={roof} />
    {[-0.55, 0.55].map((x) => (
      <B key={'thwin' + x} p={[x, 3.05, 0.98]} s={[0.42, 0.55, 0.07]} c="#ffe9a8" e="#ffca55" ei={0.85} />))}
    <B p={[0, 2.72, 1.06]} s={[0.55, 1.0, 0.08]} c="#5a3d22" />
    <mesh position={[0, 2.22, 0]} rotation={[Math.PI / 2, 0, 0]}>
      <torusGeometry args={[1.28, 0.09, 8, 32]} />
      <meshStandardMaterial color="#7a5230" roughness={0.9} />
    </mesh>
    {[-0.9, -0.45, 0, 0.45, 0.9].map((x, i) => (
      <Sph key={'thlantern' + i} p={[x, 2.02, 1.12 - Math.abs(x) * 0.35]} r={0.10}
           c="#ffd76a" e="#ffaa22" ei={1.2} s={[0.9, 1.15, 0.9]} />))}
    {/* tangga spiral sederhana */}
    {[0, 1, 2, 3, 4].map((i) => (
      <B key={'thstep' + i} p={[Math.sin(i * 0.85) * 0.85, 0.35 + i * 0.42, Math.cos(i * 0.85) * 0.85]}
         s={[0.55, 0.09, 0.34]} c="#8a5f36" r={[0, i * 0.85, 0]} />))}
  </group>);

/** Gerbang kota pohon bercahaya + papan ELF INTOWN. */
const Gate: React.FC<{t: number}> = ({t}) => (
  <group position={[25.2, 0, -3.4]}>
    {[-2.7, 2.7].map((x, i) => (<group key={'gatepost' + i} position={[x, 0, 0]}>
      <Cyl p={[0, 2.6, 0]} rt={0.52} rb={0.82} h={5.2} c="#5a3d22" />
      <Sph p={[0, 5.9, 0]} r={1.75} c={i ? '#2e8c6e' : '#2e8c52'} s={[1.2, 1.05, 1.1]} />
      <Sph p={[i ? 0.9 : -0.9, 5.1, 0.4]} r={1.05} c="#35913c" />
      {[[0.5, 4.6, 0.9], [-0.6, 5.4, 0.8], [0.1, 6.4, 0.9]].map((q, j) => (
        <Sph key={'gateorb' + j} p={q as V3} r={0.13} c="#aef2c8" e="#35d88c" ei={1.6} />))}
      {/* lentera gantung di tiang gerbang */}
      <Cyl p={[i ? -0.85 : 0.85, 3.85, 0.55]} rt={0.025} rb={0.025} h={0.65} c="#3a2a1c" />
      <Sph p={[i ? -0.85 : 0.85, 3.42, 0.55]} r={0.21} c="#ffd76a" e="#ffaa22" ei={1.35} s={[0.92, 1.18, 0.92]} />
      <pointLight position={[i ? -0.85 : 0.85, 3.42, 0.9]} intensity={0.9} distance={4.2} color="#ffca55" />
    </group>))}
    {/* lengkung cabang + papan nama kota */}
    <mesh position={[0, 4.55, 0]} rotation={[0, 0, 0]}>
      <torusGeometry args={[2.75, 0.30, 10, 36, Math.PI]} />
      <meshStandardMaterial color="#6b4a2c" roughness={0.9} />
    </mesh>
    {[-2.0, -1.0, 0, 1.0, 2.0].map((x, i) => (
      <Sph key={'archleaf' + i} p={[x, 4.75 + Math.cos(x * 0.55) * 0.85, 0.25]} r={0.62}
           c={i % 2 ? '#35a87e' : '#2e8c52'} s={[1.15, 0.8, 0.9]} />))}
    <Sign p={[0, 5.55, 0.55]} w={4.6} h={1.05} text="ELF INTOWN" bg="#1d3a26" fg="#b8f0c8" />
    <Sign p={[-2.7, 2.75, 0.92]} w={2.3} h={0.58} text="ELF INTOWN" bg="#1d3a26" fg="#b8f0c8" ry={0.18} />
    {[-1.7, 1.7].map((x) => <Cyl key={'signrope' + x} p={[x, 6.25, 0.45]} rt={0.028} rb={0.028} h={0.55} c="#3a2a1c" />)}
    {/* kunang-kunang gerbang */}
    {Array.from({length: 12}, (_, i) => (
      <Sph key={'firefly' + i}
           p={[Math.sin(t * 0.7 + i * 2.4) * 3.1, 1.1 + (i % 4) * 0.85 + Math.sin(t * 1.8 + i) * 0.18, 1.3 + Math.cos(i * 1.7) * 0.8]}
           r={0.055} c="#d8ffb0" e="#9ee83a" ei={1.6} />))}
  </group>);

/** Pohon raksasa berpintu rumah Merlin; pintu membuka (openK 0..1). */
const DoorTree: React.FC<{t: number; openK: number}> = ({t, openK}) => (
  <group position={[29.9, 0, -3.9]}>
    <Cyl p={[0, 3.1, 0]} rt={1.05} rb={1.65} h={6.2} c="#54381f" />
    {[-0.9, 0.9].map((x) => (
      <Cyl key={'root' + x} p={[x, 0.35, 0.75]} rt={0.22} rb={0.42} h={1.7} c="#4a3423" r={[1.05, 0, x * -0.45]} />))}
    <Sph p={[0, 7.35, 0]} r={2.65} c="#256e42" s={[1.28, 1.02, 1.12]} />
    <Sph p={[1.85, 6.35, 0.5]} r={1.55} c="#2e8c52" />
    <Sph p={[-1.8, 6.55, -0.4]} r={1.45} c="#2e7a4a" />
    <Sph p={[0.4, 8.35, 0.6]} r={1.35} c="#35913c" />
    {[[1.4, 7.2, 1.6], [-1.5, 7.6, 1.3], [0.2, 6.6, 2.0]].map((q, i) => (
      <Sph key={'doororb' + i} p={q as V3} r={0.14} c="#aef2c8" e="#35d88c" ei={1.5} />))}
    {/* lubang pintu bercahaya hangat */}
    <B p={[0, 1.55, 1.18]} s={[1.55, 3.1, 0.30]} c="#2c1c10" />
    <B p={[0, 1.55, 1.30]} s={[1.34, 2.9, 0.10]} c="#ffca55" e="#ff9922" ei={0.55 + openK * 0.9} />
    <mesh position={[0, 3.12, 1.34]}>
      <torusGeometry args={[0.82, 0.13, 10, 28, Math.PI]} />
      <meshStandardMaterial color="#7a5230" roughness={0.9} />
    </mesh>
    {/* dua daun pintu kayu membuka keluar */}
    {[-1, 1].map((sg) => (
      <group key={'door' + sg} position={[sg * 0.72, 0, 1.42]} rotation={[0, sg * openK * 1.85, 0]}>
        <B p={[-sg * 0.36, 1.52, 0]} s={[0.72, 3.0, 0.10]} c="#6b4a2c" />
        {[0.65, 1.52, 2.38].map((y) => (
          <B key={'doorband' + y} p={[-sg * 0.36, y, 0.07]} s={[0.70, 0.13, 0.05]} c="#3a3f4a" />))}
        <Sph p={[-sg * 0.62, 1.52, 0.12]} r={0.075} c="#d9a84e" />
        <Sph p={[-sg * 0.36, 2.55, 0.08]} r={0.16} c="#bfe3ff" e="#7fb8e8" ei={0.5} s={[1, 1.25, 0.4]} />
      </group>))}
    <Sign p={[0, 3.62, 1.55]} w={1.9} h={0.48} text="MERLIN" bg="#1d2a4a" fg="#ffd76a" />
    {/* jendela bundar + lentera + kotak pos */}
    <Sph p={[-1.05, 3.9, 0.95]} r={0.34} c="#ffe9a8" e="#ffca55" ei={1.0} s={[1, 1, 0.45]} />
    <Sph p={[1.12, 4.45, 0.82]} r={0.27} c="#ffe9a8" e="#ffca55" ei={0.9} s={[1, 1, 0.45]} />
    <group position={[1.45, 0, 1.55]}>
      <Cyl p={[0, 0.55, 0]} rt={0.05} rb={0.06} h={1.1} c="#5a3d22" />
      <B p={[0, 1.28, 0]} s={[0.52, 0.42, 0.42]} c="#2456a8" />
      <Sign p={[0, 1.28, 0.23]} w={0.46} h={0.30} text="POS" bg="#2456a8" fg="#ffffff" />
    </group>
    {openK > 0.1 && <pointLight position={[0, 1.8, 2.2]} intensity={2.2 * openK} distance={6} color="#ffca55" />}
    <Sph p={[Math.sin(t * 0.9) * 2.2, 2.6 + Math.sin(t * 1.7) * 0.3, 2.1]} r={0.06} c="#d8ffb0" e="#9ee83a" ei={1.6} />
  </group>);

/** Bulan yang turun berhenti di atas kepala Ten (jentik Merlin). */
const Moon: React.FC<{p: V3; r?: number}> = ({p, r = 1.25}) => (
  <group position={p}>
    <Sph p={[0, 0, 0]} r={r} c="#f2ead2" e="#d8cfa8" ei={0.75} />
    {[[-0.38, 0.30, 0.92], [0.30, -0.22, 0.98], [0.52, 0.42, 0.82], [-0.15, -0.52, 0.94]].map((q, i) => (
      <Sph key={'crater' + i} p={[q[0] * r, q[1] * r, q[2] * r]} r={(0.20 - i * 0.025) * r}
           c="#d8cfae" s={[1, 1, 0.42]} />))}
    <mesh scale={[1, 1, 1]}>
      <sphereGeometry args={[r * 1.22, 24, 18]} />
      <meshStandardMaterial color="#ffeeb8" transparent opacity={0.20} roughness={1} depthWrite={false}
        emissive="#ffdf8a" emissiveIntensity={0.5} />
    </mesh>
    <pointLight intensity={2.6} distance={11} color="#ffeeb8" />
  </group>);

const FogBank: React.FC<{t: number; pts: V3[]; op?: number}> = ({t, pts, op = 0.42}) => (<group>
  {pts.map((q, i) => (
    <mesh key={'fog' + i} position={[q[0] + Math.sin(t * 0.32 + i * 2.1) * 0.65, q[1], q[2]]} scale={[2.3, 0.55, 1.05]}>
      <sphereGeometry args={[1.9, 18, 12]} />
      <meshStandardMaterial color="#e2ecf4" transparent opacity={op} roughness={1} depthWrite={false} />
    </mesh>))}
</group>);

const World: React.FC<{t: number; doorK: number}> = ({t, doorK}) => (
  <group>
    {/* langit: matahari + awan + kanopi jauh */}
    <Sph p={[-14, 14.5, -42]} r={2.7} c="#ffd76a" e="#ffaa00" ei={1.45} />
    <Sph p={[-14, 14.5, -41.6]} r={2.0} c="#ffe94d" e="#ffcc22" ei={1.55} />
    {[[-20, 11, -34], [2, 12.5, -38], [24, 11.5, -34], [40, 12, -38]].map((p, i) => (
      <group key={'cloud' + i} position={[p[0] + Math.sin(t * 0.06 + i * 2) * 0.9, p[1], p[2]]}>
        <Sph p={[0, 0, 0]} r={1.7} c="#ffffff" s={[1.9, 0.52, 1]} />
        <Sph p={[1.8, -0.2, 0]} r={1.2} c="#f2f7ff" s={[1.5, 0.48, 1]} />
      </group>))}
    {Array.from({length: 15}, (_, i) => (
      <Sph key={'canopy' + i} p={[-16 + i * 4.1, 6.8 + (i % 3) * 0.9, -17 - (i % 2) * 2.5]}
           r={3.1} c={i % 2 ? '#256e42' : '#2e7a4a'} s={[1.25, 0.95, 1]} />))}
    {/* tanah hutan + jalan setapak + plaza Elfintown */}
    <mesh position={[30, -0.02, -2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[195, 60]} /><meshStandardMaterial color="#4a9440" roughness={1} />
    </mesh>
    <mesh position={[11, 0.005, 0.55]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[46, 3.6]} /><meshStandardMaterial color="#b39a72" roughness={1} />
    </mesh>
    <mesh position={[26.5, 0.012, -0.7]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[17, 9.5]} /><meshStandardMaterial color="#c9b18a" roughness={1} />
    </mesh>
    <mesh position={[26.5, 0.02, -0.7]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <circleGeometry args={[3.4, 36]} /><meshStandardMaterial color="#a8c686" roughness={1} />
    </mesh>
    {/* batu jalan + rumput + jamur bercahaya + bunga */}
    {Array.from({length: 22}, (_, i) => (
      <Sph key={'stone' + i} p={[-6 + i * 1.85, 0.03, 0.55 + Math.sin(i * 2.3) * 1.25]}
           r={0.30} c="#9aa0aa" s={[1.35, 0.32, 0.95]} />))}
    {Array.from({length: 26}, (_, i) => (
      <Cone key={'grass' + i} p={[-7 + i * 1.72 + Math.sin(i * 3.1) * 0.5, 0.20, -1.9 - (i % 4) * 0.85]}
            r={0.17} h={0.42} c={i % 2 ? '#35913c' : '#2e8c52'} />))}
    {[[-2.6, -1.8], [4.2, -2.4], [14.2, -2.2], [19.4, -2.6], [31.5, 1.8]].map((q, i) => (
      <group key={'shroom' + i} position={[q[0], 0, q[1]]}>
        <Cyl p={[0, 0.16, 0]} rt={0.09} rb={0.13} h={0.32} c="#f2e2c4" />
        <Cone p={[0, 0.42, 0]} r={0.30} h={0.30} c={i % 2 ? '#57c4e8' : '#e85a7a'}
              e={i % 2 ? '#2288bb' : '#aa2244'} ei={0.55} />
        <Sph p={[0.12, 0.48, 0.16]} r={0.045} c="#ffffff" e="#ffffff" ei={0.7} />
      </group>))}
    {/* hutan: pohon mati dekat death knight, pohon hidup, pohon bercahaya Elfintown */}
    <Tree p={[-3.4, 0, -3.6]} s={1.25} dead />
    <Tree p={[4.6, 0, -4.4]} s={1.4} dead />
    <Tree p={[-5.2, 0, -6.5]} s={1.55} />
    <Tree p={[1.8, 0, -7.2]} s={1.7} />
    <Tree p={[6.8, 0, -6.8]} s={1.5} />
    <Tree p={[11.8, 0, -6.2]} s={1.65} />
    <Tree p={[15.2, 0, -7.4]} s={1.8} />
    <Tree p={[18.6, 0, -6.4]} s={1.55} glow />
    <Tree p={[21.2, 0, -7.8]} s={1.7} glow />
    <Tree p={[34.6, 0, -6.6]} s={1.75} glow />
    <Tree p={[37.2, 0, -3.8]} s={1.5} glow />
    <Tree p={[-6.8, 0, 2.8]} s={1.15} />
    <Tree p={[12.6, 0, 4.8]} s={1.05} />
    <Tree p={[19.0, 0, 3.8]} s={1.2} glow />
    {/* papan penunjuk cold open */}
    <group position={[-1.85, 0, -1.75]} rotation={[0, 0.28, 0]}>
      <Cyl p={[0, 0.95, 0]} rt={0.06} rb={0.08} h={1.9} c="#5a3d22" />
      <Sign p={[0.35, 1.72, 0]} w={2.15} h={0.52} text="ELF INTOWN →" bg="#3d2b16" fg="#ffd76a" />
      <Sign p={[0.28, 1.14, 0]} w={1.95} h={0.46} text="30 MENIT SAJA" bg="#1d3a26" fg="#b8f0c8" />
    </group>
    {/* Elfintown: gerbang, rumah pohon, pintu Merlin */}
    <Gate t={t} />
    <TreeHouse p={[20.6, 0, -9.2]} s={1.05} c="#e8d3ae" roof="#2e8c6e" />
    <TreeHouse p={[25.8, 0, -10.4]} s={1.2} c="#f2e2c4" roof="#b8543e" />
    <TreeHouse p={[31.8, 0, -9.6]} s={1.1} c="#e2d8f2" roof="#3e7a8c" />
    <TreeHouse p={[35.8, 0, -8.2]} s={0.95} c="#f6ead2" roof="#7a4a8c" />
    <DoorTree t={t} openK={doorK} />
    {/* platform pemanah di cabang gerbang */}
    {[[22.15, 2.55, -2.35], [28.35, 2.85, -2.55]].map((q, i) => (
      <group key={'platform' + i} position={q as V3}>
        <Cyl p={[0, -1.25, -0.35]} rt={0.17} rb={0.30} h={2.6} c="#5a3d22" />
        <Cyl p={[0, 0, 0]} rt={0.95} rb={1.05} h={0.16} c="#8a5f36" />
        {[-0.7, -0.35, 0, 0.35, 0.7].map((x) => (
          <B key={'rail' + x} p={[x, 0.42, 0.82 - Math.abs(x) * 0.35]} s={[0.07, 0.72, 0.07]} c="#6b4a2c" />))}
        <B p={[0, 0.76, 0.72]} s={[1.55, 0.07, 0.07]} c="#6b4a2c" />
      </group>))}
    {/* kabut hutan + kabut plaza tipis */}
    <FogBank t={t} pts={[[-2.5, 0.85, -4.6], [2.8, 1.05, -5.4], [7.5, 0.8, -4.8], [12.5, 0.95, -5.6], [16.5, 0.75, -4.6]]} />
    <FogBank t={t} pts={[[21.5, 0.55, -4.4], [30.5, 0.6, -5.2]]} op={0.30} />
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

/** Pemanah elf + dark elf di platform gerbang. */
const Archers: React.FC<{t: number; frozen?: boolean}> = ({t, frozen}) => (<>
  <group position={[22.15, 2.63, -2.35]}>
    <Mini t={frozen ? 7.3 : t} phase={0.4} skin="#f1d7b8" cloth="#3e7a5c" hair="#d9c27a"
          ears="elf" longHair="#d9c27a" still />
    <Bow p={[0.42, 1.18, 0.34]} ry={-0.65} />
    <Arrow p={[0.30, 1.24, 0.42]} r={[0.35, -0.65, 0]} s={0.85} frozen={frozen} />
  </group>
  <group position={[28.35, 2.93, -2.55]}>
    <Mini t={frozen ? 7.3 : t} phase={2.2} skin="#7a6a8c" cloth="#2e2438" hair="#e8e6f0"
          ears="darkelf" longHair="#e8e6f0" still />
    <Bow p={[-0.42, 1.18, 0.34]} ry={0.65} dark />
    <Arrow p={[-0.30, 1.24, 0.42]} r={[0.35, 0.65, 0]} s={0.85} frozen={frozen} dark />
  </group>
</>);

/** Langit penuh panah elf + dark elf (POV / membeku). */
const ArrowSky: React.FC<{t: number; frozen?: boolean; k?: number}> =
  ({t, frozen, k = 1}) => (<group>
  {Array.from({length: 44}, (_, i) => {
    const col = i % 11, row = Math.floor(i / 11);
    const x = 20.4 + col * 0.78 + Math.sin(i * 2.7) * 0.22;
    const y = 2.25 + row * 0.78 + Math.cos(i * 1.9) * 0.20;
    const z = 0.45 - row * 0.62 - (i % 3) * 0.30;
    const fall = frozen ? 0 : (t * 0.55 + i * 0.13) % 0.55;
    return <Arrow key={'skyarrow' + i} p={[x, y - fall, z + fall * 1.5]}
                  r={[0.62, (24.2 - x) * 0.045, Math.sin(i * 3.1) * 0.16]}
                  s={1.28} frozen={frozen} dark={i % 2 === 0} />;
  })}
  {k > 0.05 && Array.from({length: 10}, (_, i) => (
    <Arrow key={'streak' + i}
           p={[21.6 + i * 0.58, 2.05 + (i % 3) * 0.55, 1.15 - (i % 2) * 0.5]}
           r={[0.48, (i - 4.5) * 0.07, 0]} s={0.8} frozen={frozen} dark={i % 2 === 1} />))}
</group>);

/** Cincin panah membeku mengelilingi Ten mode serius. */
const FrozenRing: React.FC<{t: number; k: number}> = ({t, k}) => (<group>
  {Array.from({length: 34}, (_, i) => {
    const a = i / 34 * Math.PI * 2;
    const r = lerp(3.3, 1.85 + (i % 3) * 0.34, k);
    const x = 24.2 + Math.cos(a) * r, z = 0.4 + Math.sin(a) * r * 0.78;
    const y = 0.75 + (i % 5) * 0.48 + Math.sin(i * 2.3) * 0.14;
    return <Arrow key={'ringarrow' + i} p={[x, y, z]}
                  r={[0.28, -a - Math.PI / 2 + Math.PI, 0]} s={0.95} frozen dark={i % 2 === 0} />;
  })}
  {Array.from({length: 16}, (_, i) => {
    const a = i / 16 * Math.PI * 2, r = 0.75 + k * (1.7 + (i % 3) * 0.55);
    return <Cone key={'frostspike' + i}
      p={[24.2 + Math.cos(a) * r, 0.16 + k * 0.20, 0.4 + Math.sin(a) * r * 0.75]}
      r={0.13} h={0.45 + k * 0.55} c="#c8ecfa" e="#7fc8e8" ei={0.55}
      rot={[Math.sin(a) * 0.42, 0, -Math.cos(a) * 0.42]} />;
  })}
  <mesh position={[24.2, 0.05, 0.4]} rotation={[-Math.PI / 2, 0, 0]}>
    <torusGeometry args={[0.55 + k * 2.7, 0.085, 8, 48]} />
    <meshStandardMaterial color="#a8dcf5" emissive="#57b8e8" emissiveIntensity={0.9}
      transparent opacity={0.75} depthWrite={false} />
  </mesh>
</group>);


// ---------- Ep5: arena sparring Elfintown ----------
/** Lingkaran sihir arena: cincin rune menyala (glow 0..1), tiang bendera,
 *  papan ARENA SPARRING, platform penonton elf/dark elf bergerak. */
const Arena: React.FC<{t: number; glow: number; cheer?: boolean}> = ({t, glow, cheer}) => (
  <group>
    {/* cincin sihir di tanah plaza */}
    {[2.62, 2.18].map((r, i) => (
      <mesh key={'ring' + i} position={[26.5, 0.045 + i * 0.012, -0.4]} rotation={[-Math.PI / 2, 0, 0]}>
        <torusGeometry args={[r, 0.055 - i * 0.014, 8, 56]} />
        <meshStandardMaterial color={i ? '#ffd76a' : '#57c8ff'}
          emissive={i ? '#cc9900' : '#2288ff'} emissiveIntensity={0.25 + glow * 1.7}
          transparent opacity={0.55 + glow * 0.45} depthWrite={false} />
      </mesh>))}
    {/* rune berputar perlahan mengelilingi lingkaran */}
    {Array.from({length: 16}, (_, i) => {
      const a = i / 16 * Math.PI * 2 + t * (0.12 + glow * 0.35);
      return <B key={'rune' + i}
        p={[26.5 + Math.cos(a) * 2.40, 0.10 + Math.sin(t * 2.4 + i * 1.7) * 0.05 * glow, -0.4 + Math.sin(a) * 2.40]}
        s={[0.20, 0.05, 0.11]} c={i % 2 ? '#ffd76a' : '#7fd4ff'}
        e={i % 2 ? '#cc9900' : '#2288ff'} ei={0.3 + glow * 1.8} r={[0, -a, 0]} />;
    })}
    {glow > 0.4 && Array.from({length: 12}, (_, i) => {
      const a = t * 1.6 + i / 12 * Math.PI * 2;
      return <Sph key={'arenaspark' + i}
        p={[26.5 + Math.cos(a) * 2.45, 0.35 + ((t * 0.7 + i * 0.23) % 1) * 1.5, -0.4 + Math.sin(a) * 2.45]}
        r={0.045} c="#bfe8ff" e="#57c8ff" ei={1.6 * glow} />;
    })}
    {glow > 0.4 && <pointLight position={[26.5, 1.2, -0.4]} intensity={1.8 * glow} distance={7} color="#7fd4ff" />}
    {/* tiang bendera sudut arena */}
    {[[23.0, -3.9], [30.0, -3.9]].map((q, i) => (
      <group key={'flag' + i} position={[q[0], 0, q[1]]}>
        <Cyl p={[0, 1.7, 0]} rt={0.05} rb={0.07} h={3.4} c="#5a3d22" />
        <Sph p={[0, 3.48, 0]} r={0.10} c="#ffd76a" e="#cc9900" ei={0.8} />
        <B p={[i % 2 ? -0.42 : 0.42, 3.05 + Math.sin(t * 3.4 + i * 1.6) * 0.05, 0]}
           s={[0.85, 0.52, 0.04]} c={i % 2 ? '#2456a8' : '#2e7a4a'}
           r={[0, Math.sin(t * 2.8 + i) * 0.22, Math.sin(t * 3.4 + i) * 0.10]} />
        <Sph p={[i % 2 ? -0.42 : 0.42, 3.05, 0.04]} r={0.13} c="#ffd76a" e="#cc9900" ei={0.7} s={[1, 1, 0.4]} />
      </group>))}
    <Sign p={[26.5, 3.05, -3.05]} w={3.6} h={0.72} text="ARENA SPARRING" bg="#1d3a26" fg="#b8f0c8" />
    {[-1.45, 1.45].map((x) => <Cyl key={'arenapost' + x} p={[26.5 + x, 1.35, -3.05]} rt={0.06} rb={0.08} h={2.7} c="#5a3d22" />)}
    {/* platform penonton bertingkat kiri-kanan: elf + dark elf bergerak/bersorak */}
    {[-1, 1].map((side) => (
      <group key={'stand' + side} position={[26.5 + side * 4.35, 0, -1.7]} rotation={[0, side * -0.42, 0]}>
        {[0, 1, 2].map((row) => (
          <B key={'tier' + row} p={[0, 0.28 + row * 0.52, -row * 0.62]} s={[2.7, 0.56 + row * 0.52, 0.72]} c="#7a5230" />))}
        {Array.from({length: 9}, (_, i) => {
          const row = Math.floor(i / 3), col = i % 3;
          const bounce = cheer ? Math.abs(Math.sin(t * 7 + i * 1.9)) * 0.16
                               : Math.abs(Math.sin(t * 2.6 + i * 2.3)) * 0.045;
          const dark = (i + (side > 0 ? 1 : 0)) % 2 === 0;
          return (
            <group key={'fan' + i} position={[-0.85 + col * 0.85, 0.56 + row * 0.52 + bounce, -row * 0.62]}
                   rotation={[0, side * 0.42 + Math.sin(t * 2.2 + i) * 0.14, 0]} scale={0.82}>
              <Mini t={t} phase={i * 1.7 + side} still
                    skin={dark ? '#7a6a8c' : '#f1d7b8'}
                    cloth={dark ? '#2e2438' : ['#3e7a5c', '#7a9e4a', '#9e6a8c'][i % 3]}
                    hair={dark ? '#e8e6f0' : '#d9c27a'}
                    ears={dark ? 'darkelf' : 'elf'}
                    longHair={dark ? '#e8e6f0' : '#d9c27a'} />
            </group>);
        })}
      </group>))}
  </group>);

/** Aura Archmage Merlin membesar (k 0..1.3): kubah cahaya biru-emas berputar. */
const MerlinAura: React.FC<{p: V3; t: number; k: number}> = ({p, t, k}) => k < 0.04 ? null : (
  <group position={p}>
    <mesh position={[0, 1.12, 0]} scale={[1, 1.22, 1]}>
      <sphereGeometry args={[0.72 + k * 0.55, 24, 18]} />
      <meshStandardMaterial color="#57c8ff" emissive="#2266cc" emissiveIntensity={0.55 * k}
        transparent opacity={0.13 + k * 0.10} roughness={1} depthWrite={false} />
    </mesh>
    {[0, 1].map((ring) => (
      <mesh key={'auraring' + ring} position={[0, 0.55 + ring * 0.95, 0]}
            rotation={[Math.PI / 2 + Math.sin(t * 1.8 + ring * 2) * 0.30, t * (1.4 + ring * 0.7), 0]}>
        <torusGeometry args={[0.85 + k * 0.55 + ring * 0.22, 0.040, 8, 44]} />
        <meshStandardMaterial color={ring ? '#ffd76a' : '#7fd4ff'}
          emissive={ring ? '#cc9900' : '#2288ff'} emissiveIntensity={1.5 * k} />
      </mesh>))}
    {Array.from({length: 14}, (_, i) => {
      const a = t * 2.6 + i / 14 * Math.PI * 2;
      const r = 0.95 + k * 0.5 + (i % 3) * 0.16;
      return <Sph key={'auraspark' + i}
        p={[Math.cos(a) * r, 0.35 + ((t * 0.9 + i * 0.19) % 1) * 2.1, Math.sin(a) * r]}
        r={0.050} c={i % 2 ? '#ffeeb8' : '#bfe8ff'} e={i % 2 ? '#ffcc22' : '#57c8ff'} ei={1.7 * k} />;
    })}
    {/* angin aura: daun beterbangan keluar */}
    {Array.from({length: 8}, (_, i) => {
      const a = i / 8 * Math.PI * 2 + t * 0.9;
      const r = 1.1 + ((t * 0.8 + i * 0.31) % 1) * 1.7 * k;
      return <Sph key={'auraleaf' + i} p={[Math.cos(a) * r, 0.25 + ((i * 37) % 10) / 6, Math.sin(a) * r]}
                  r={0.09} c={i % 2 ? '#4ade80' : '#2e8c52'} s={[1.3, 0.5, 0.85]} />;
    })}
    <pointLight position={[0, 1.5, 0.4]} intensity={2.6 * k} distance={6.5} color="#7fd4ff" />
  </group>);

/** Gerbang Elfintown TERKUNCI: pintu kayu tertutup + rantai + gembok raksasa. */
const GateLock: React.FC<{t: number; shake?: number}> = ({t, shake = 0}) => (
  <group position={[25.2, 0, -3.05]} rotation={[0, 0, Math.sin(t * 34) * 0.012 * shake]}>
    {[-1, 1].map((sg) => (
      <group key={'gatedoor' + sg} position={[sg * 0.92, 0, 0]}>
        <B p={[0, 1.45, 0]} s={[1.82, 2.9, 0.16]} c="#6b4a2c" />
        {[0.55, 1.45, 2.35].map((y) => (
          <B key={'gateband' + y} p={[0, y, 0.11]} s={[1.78, 0.16, 0.05]} c="#3a3f4a" />))}
        {[-0.55, 0, 0.55].map((x) => (
          <B key={'gateplank' + x} p={[x, 1.45, 0.09]} s={[0.07, 2.86, 0.04]} c="#54381f" />))}
      </group>))}
    {/* rantai diagonal dua arah */}
    {[0.62, -0.62].map((ang, ci) => (
      <group key={'chain' + ci} position={[0, 1.55, 0.30]} rotation={[0, 0, ang]}>
        {Array.from({length: 11}, (_, i) => (
          <mesh key={'link' + i} position={[-1.65 + i * 0.33, 0, 0]} rotation={[0, i % 2 ? Math.PI / 2 : 0, 0]}>
            <torusGeometry args={[0.115, 0.035, 8, 16]} />
            <meshStandardMaterial color="#8a919e" metalness={0.85} roughness={0.35} />
          </mesh>))}
      </group>))}
    {/* gembok raksasa emas di tengah */}
    <group position={[0, 1.42, 0.48]} rotation={[0, 0, Math.sin(t * 2.2) * 0.06 + shake * Math.sin(t * 30) * 0.10]}>
      <mesh position={[0, 0.30, 0]}>
        <torusGeometry args={[0.24, 0.065, 10, 22, Math.PI]} />
        <meshStandardMaterial color="#c8ccd4" metalness={0.9} roughness={0.25} />
      </mesh>
      <B p={[0, -0.08, 0]} s={[0.62, 0.62, 0.24]} c="#d9a84e" />
      <Sph p={[0, 0.02, 0.14]} r={0.085} c="#3a2a1c" s={[1, 1.25, 0.5]} />
      <B p={[0, -0.16, 0.14]} s={[0.07, 0.18, 0.05]} c="#3a2a1c" />
      <pointLight position={[0, 0.2, 0.7]} intensity={0.9} distance={3} color="#ffd76a" />
    </group>
    <Sign p={[0, 3.28, 0.22]} w={2.5} h={0.56} text="SPARRING!" bg="#3d2b16" fg="#ffd76a" />
  </group>);

/** Keringat panik Ten: tetes beterbangan + (big) tetes raksasa bergaris. */
const SweatDrops: React.FC<{p: V3; t: number; big?: number}> = ({p, t, big = 0}) => (
  <group position={p}>
    {[-0.46, -0.30, 0.30, 0.46].map((x, i) => (
      <Sph key={'sweat' + i}
           p={[x + Math.sin(t * 6 + i * 2.1) * 0.05, 1.58 - ((t * 0.85 + i * 0.27) % 1) * 0.62, 0.20]}
           r={0.058} c="#57c8ff" s={[0.72, 1.55, 0.72]} e="#2288ff" ei={0.65} />))}
    {big > 0.03 && (
      <group position={[0.62, 1.48 - big * 0.14, 0.14]} scale={0.45 + big * 0.55}>
        <Sph p={[0, -0.18, 0]} r={0.36} c="#57c8ff" s={[0.88, 1.12, 0.88]} e="#2288ff" ei={0.45} />
        <Cone p={[0, 0.30, 0]} r={0.20} h={0.55} c="#57c8ff" e="#2288ff" ei={0.45} />
        <Sph p={[-0.13, 0.02, 0.30]} r={0.075} c="#ffffff" e="#ffffff" ei={1.1} s={[0.7, 1.5, 0.5]} />
        {[-0.16, 0, 0.16].map((x, i) => (
          <B key={'bigstripe' + i} p={[x, -0.20, 0.30]} s={[0.045, 0.52, 0.04]} c="#2e9e6e" r={[0, 0, x * 0.8]} />))}
      </group>)}
  </group>);


// ---------- komponen baru Ep6 ----------
/** Mana ungu Merlin memenuhi dunia: langit ungu, kubah, tanah retak, wisps.
 *  split>0: kubah terbelah dua oleh api biru Ten. */
const PurpleMana: React.FC<{cx: number; cz: number; t: number; k: number; split?: number; noDome?: boolean}> =
  ({cx, cz, t, k, split = 0, noDome}) => k < 0.03 ? null : (
  <group>
    <mesh position={[cx, 6.5, cz - 11]}>
      <planeGeometry args={[46, 20]} />
      <meshBasicMaterial color="#3a1660" transparent opacity={0.52 * k} depthWrite={false} />
    </mesh>
    {!noDome && [-1, 1].map((sg) => (
      <mesh key={'manadome' + sg} position={[cx + sg * (split * 2.6), 1.6, cz]} scale={[1, 0.82, 1]}>
        <sphereGeometry args={[4.6, 24, 16]} />
        <meshStandardMaterial color="#8c3ae8" emissive="#5c1ab8" emissiveIntensity={0.55 * k}
          transparent opacity={0.10 * k} roughness={1} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>))}
    {/* tanah retak bercahaya ungu */}
    {Array.from({length: 9}, (_, i) => {
      const a = i / 9 * Math.PI * 2 + 0.4;
      return <B key={'crack' + i}
        p={[cx + Math.cos(a) * (1.1 + (i % 3) * 0.85), 0.035, cz + Math.sin(a) * (1.1 + (i % 3) * 0.85)]}
        s={[1.15 + (i % 3) * 0.4, 0.035, 0.13]} c="#2a0f4a" e="#8c3ae8" ei={1.1 * k} r={[0, -a, 0]} />;
    })}
    {Array.from({length: 18}, (_, i) => {
      const a = t * 0.9 + i / 18 * Math.PI * 2;
      return <Sph key={'manawisp' + i}
        p={[cx + Math.cos(a) * (3.1 + (i % 4) * 0.7), 0.5 + ((t * 0.55 + i * 0.21) % 1) * 3.0, cz + Math.sin(a) * (3.1 + (i % 4) * 0.7)]}
        r={0.045} c="#d8b0ff" e="#9b4dff" ei={1.7 * k} s={[0.8, 1.5, 0.8]} />;
    })}
    <pointLight position={[cx, 3.2, cz + 1.5]} intensity={2.2 * k} distance={11} color="#9b4dff" />
  </group>);

/** Api BIRU langka dari tangan Ten membelah mana ungu (kerucut berlapis + percik). */
const BlueFlame: React.FC<{p: V3; t: number; k: number}> = ({p, t, k}) => k < 0.03 ? null : (
  <group position={p}>
    {[0, 1, 2].map((i) => (
      <Cone key={'blueflame' + i} p={[0.70 + i * 0.55, Math.sin(t * 11 + i * 2) * 0.07, 0]}
            r={0.44 - i * 0.09} h={1.65 - i * 0.22}
            c={i === 2 ? '#bfe8ff' : i === 1 ? '#35a8ff' : '#1166ff'}
            e={i === 2 ? '#7fd4ff' : '#2288ff'} ei={1.9 * k} rot={[0, 0, -Math.PI / 2]} />))}
    {Array.from({length: 14}, (_, i) => (
      <Sph key={'bluespark' + i}
        p={[0.25 + ((t * 1.6 + i * 0.29) % 1) * 1.9, Math.sin(t * 9 + i * 2.4) * 0.34, Math.cos(t * 7 + i) * 0.30]}
        r={0.05} c="#bfe8ff" e="#35a8ff" ei={1.9 * k} />))}
    <Sph p={[0, 0, 0]} r={0.20} c="#7fd4ff" e="#2288ff" ei={2.0 * k} s={[1, 1.25, 1]} />
    <pointLight position={[0.7, 0.2, 0.4]} intensity={3.0 * k} distance={6} color="#35a8ff" />
  </group>);

/** Ledakan sihir Ten menghantam Death Knight. */
const Explosion: React.FC<{p: V3; t: number; k: number}> = ({p, t, k}) => k < 0.03 ? null : (
  <group position={p} scale={0.4 + k * 0.9}>
    <Sph p={[0, 0, 0]} r={0.62} c="#ff8a2a" e="#ee5500" ei={1.6} s={[1.15, 1, 1]} />
    <Sph p={[0.18, 0.22, 0.25]} r={0.42} c="#ffd76a" e="#ffaa00" ei={1.8} />
    <Sph p={[-0.25, -0.15, 0.30]} r={0.34} c="#fff2c8" e="#ffcc22" ei={1.9} />
    {Array.from({length: 10}, (_, i) => {
      const a = i / 10 * Math.PI * 2;
      return <Cone key={'boomspike' + i} p={[Math.cos(a) * 0.85, Math.sin(a) * 0.85, 0.15]}
                   r={0.13} h={0.75} c={i % 2 ? '#ff8a2a' : '#ffd76a'} e="#ee7700" ei={1.4}
                   rot={[0, 0, a - Math.PI / 2]} />;
    })}
    <pointLight intensity={3.2 * k} distance={7} color="#ffaa33" />
  </group>);

/** Petir menyambar saat Merlin keluar / jentik. */
const Lightning: React.FC<{p: V3; t: number; k?: number}> = ({p, t, k = 1}) => (
  <group position={p}>
    {[[0, 0, 0], [0.22, -0.75, 0], [-0.05, -1.5, 0], [0.18, -2.25, 0]].map((q, i) => (
      <B key={'bolt' + i} p={q as V3} s={[0.11, 0.85, 0.11]} c="#ffe94d" e="#ffcc22" ei={2.0 * k}
         r={[0, 0, i % 2 ? 0.42 : -0.38]} />))}
    <pointLight intensity={2.0 * k} distance={6} color="#ffe9a8" />
  </group>);

/** Teko teh Merlin yang BERKEDIP (murid terakhir) di meja kecil. */
const Teapot: React.FC<{p: V3; t: number; blink?: boolean}> = ({p, t, blink = true}) => {
  const lid = blink && (t % 1.7) < 0.14 ? 0.12 : 1;
  return (
  <group position={p}>
    <Cyl p={[0, -0.52, 0]} rt={0.30} rb={0.36} h={0.08} c="#5a3d22" />
    <Cyl p={[0, -0.82, 0]} rt={0.06} rb={0.09} h={0.55} c="#4a3423" />
    <Sph p={[0, 0, 0]} r={0.34} c="#2456a8" s={[1.12, 0.92, 1.0]} />
    <Sph p={[0, 0.10, 0.16]} r={0.26} c="#2e6ac8" s={[1.05, 0.8, 0.8]} />
    <Cone p={[0.42, 0.10, 0.05]} r={0.11} h={0.42} c="#2456a8" rot={[0, 0, -1.05]} />
    <mesh position={[-0.40, 0.05, 0]} rotation={[0, 0, Math.PI / 2]}>
      <torusGeometry args={[0.17, 0.045, 10, 22, Math.PI]} />
      <meshStandardMaterial color="#1d4488" roughness={0.6} />
    </mesh>
    <Cyl p={[0, 0.32, 0]} rt={0.16} rb={0.20} h={0.09} c="#d9a84e" />
    <Sph p={[0, 0.42, 0]} r={0.065} c="#ffd76a" e="#cc9900" ei={0.7} />
    {/* mata berkedip di badan teko */}
    {[-0.13, 0.13].map((x) => (<group key={'teapoteye' + x} position={[x, 0.08, 0.33]} scale={[1, lid, 1]}>
      <Sph p={[0, 0, 0]} r={0.075} c="#ffffff" s={[0.85, 1.25, 0.45]} />
      <Sph p={[0, -0.01, 0.035]} r={0.038} c="#14161e" s={[0.85, 1.25, 0.45]} />
      <Sph p={[-0.015, 0.03, 0.06]} r={0.014} c="#ffffff" e="#ffffff" ei={1.2} />
    </group>))}
    <B p={[0, -0.14, 0.34]} s={[0.16, 0.035, 0.03]} c="#10244a" r={[0, 0, 0.15]} />
    {[0, 1].map((i) => (
      <mesh key={'potsteam' + i} position={[0.55 + Math.sin(t * 2.4 + i * 2.2) * 0.05, 0.38 + ((t * 0.45 + i * 0.5) % 1) * 0.35, 0.05]}>
        <sphereGeometry args={[0.05 + i * 0.018, 12, 8]} />
        <meshStandardMaterial color="#ffffff" transparent opacity={0.55} roughness={1} depthWrite={false} />
      </mesh>))}
  </group>);
};

/** Montage Mesir: piramida + Fir'aun terbangun dari sarkofagus, mana ungu. */
const EgyptSet: React.FC<{t: number}> = ({t}) => (
  <group position={[44, 0, -1]}>
    <mesh position={[0, 6, -9]}><planeGeometry args={[40, 18]} />
      <meshBasicMaterial color="#3a1660" transparent opacity={0.55} depthWrite={false} /></mesh>
    <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <circleGeometry args={[7.5, 32]} /><meshStandardMaterial color="#e0c184" roughness={1} /></mesh>
    {[[-3.6, -4.6, 3.4], [3.9, -5.2, 2.5], [0.4, -6.4, 4.4]].map((q, i) => (
      <mesh key={'pyramid' + i} position={[q[0], q[2] / 2, q[1]]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <coneGeometry args={[q[2] * 0.95, q[2], 4]} />
        <meshStandardMaterial color={i === 2 ? '#d9b878' : '#c9a864'} roughness={0.95} flatShading />
      </mesh>))}
    <Sph p={[-4.6, 5.6, -7]} r={0.85} c="#ffd76a" e="#ffaa00" ei={1.3} />
    {/* sarkofagus emas terbuka */}
    <B p={[0, 0.42, 0.4]} s={[1.15, 0.85, 2.3]} c="#d9a84e" />
    <B p={[0, 0.92, 0.4]} s={[1.25, 0.16, 2.4]} c="#b8862e" />
    <group position={[-1.05, 0.75, 0.4]} rotation={[0, 0, 1.15]}>
      <B p={[0, 0, 0]} s={[1.1, 0.14, 2.3]} c="#e8bc5e" />
      <Sph p={[0, 0.12, -0.8]} r={0.30} c="#2456a8" s={[1, 0.5, 1.2]} />
    </group>
    {/* Fir'aun duduk terbangun, nemes belang biru-emas */}
    <group position={[0, 0.95, -0.15]} rotation={[-0.18, 0.15, 0]}>
      <Mini t={t} phase={0} skin="#b87a4a" cloth="#f2ead2" hair="#14161e" still scale={1.28} />
      {[-0.22, -0.11, 0, 0.11, 0.22].map((x, i) => (
        <B key={'nemes' + i} p={[x, 1.52, 0.02]} s={[0.10, 0.62, 0.52]} c={i % 2 ? '#d9a84e' : '#2456a8'} r={[0.12, 0, x * 0.7]} />))}
      <Cone p={[0, 1.78, 0.22]} r={0.07} h={0.30} c="#d9a84e" e="#aa7700" ei={0.6} rot={[0.4, 0, 0]} />
      <B p={[0, 1.02, 0.26]} s={[0.44, 0.34, 0.06]} c="#d9a84e" />
      <Cone p={[0, 1.08, 0.30]} r={0.06} h={0.34} c="#2456a8" rot={[Math.PI, 0, 0]} />
    </group>
    <Sign p={[0, 3.35, -2.6]} w={2.6} h={0.62} text="MESIR" bg="#3d2b16" fg="#ffd76a" />
    {[-3.2, 3.4].map((x, i) => (<group key={'palm' + i} position={[x, 0, -1.6]}>
      <Cyl p={[0, 1.5, 0]} rt={0.11} rb={0.18} h={3.0} c="#7a5230" r={[0, 0, i ? -0.16 : 0.16]} />
      {[0, 1, 2, 3, 4].map((j) => {
        const a = j / 5 * Math.PI * 2;
        return <Cone key={'frond' + j} p={[Math.cos(a) * 0.75, 3.25, Math.sin(a) * 0.75]}
                     r={0.16} h={1.6} c="#2e8c52" rot={[Math.sin(a) * 1.15, 0, -Math.cos(a) * 1.15]} />;
      })}
    </group>))}
    <PurpleMana cx={0} cz={0} t={t} k={0.85} noDome />
  </group>);

/** Montage padang: kuda Genghis Khan menolak jalan (kaki menancap, kepala menoleh). */
const SteppeSet: React.FC<{t: number}> = ({t}) => (
  <group position={[56, 0, -1]}>
    <mesh position={[0, 6, -9]}><planeGeometry args={[40, 18]} />
      <meshBasicMaterial color="#3a1660" transparent opacity={0.5} depthWrite={false} /></mesh>
    <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <circleGeometry args={[7.5, 32]} /><meshStandardMaterial color="#7aa84e" roughness={1} /></mesh>
    {Array.from({length: 16}, (_, i) => (
      <Cone key={'steppegrass' + i} p={[-5 + (i % 8) * 1.45, 0.22, -2.6 + Math.floor(i / 8) * 3.6]}
            r={0.20} h={0.5} c={i % 2 ? '#5c9440' : '#8cbc5a'} />))}
    {[[-4.4, -5.5], [4.6, -6.0]].map((q, i) => (
      <group key={'ger' + i} position={[q[0], 0, q[1]]}>
        <Cyl p={[0, 0.75, 0]} rt={1.25} rb={1.35} h={1.5} c="#f2ead2" />
        <Cone p={[0, 1.95, 0]} r={1.5} h={0.95} c="#c8b890" />
        <B p={[0, 0.62, 1.28]} s={[0.55, 1.1, 0.08]} c="#b8322e" />
      </group>))}
    {/* kuda menolak: badan miring mundur, kaki depan menancap */}
    <group position={[0.2, 0, 0.2]} rotation={[0, -0.35, 0.05]}>
      <Sph p={[0, 1.55, 0]} r={0.78} c="#9c6638" s={[1.55, 0.92, 0.82]} />
      <Cyl p={[1.15, 2.05, 0]} rt={0.26} rb={0.38} h={1.05} c="#7a4a2c" r={[0, 0, -0.75]} />
      <group position={[1.72, 2.42, 0]} rotation={[0, 0.85, 0.35]}>
        <B p={[0.28, 0, 0]} s={[0.85, 0.42, 0.44]} c="#8a5636" />
        <B p={[0.72, -0.10, 0]} s={[0.38, 0.34, 0.38]} c="#6e4226" />
        {[-0.13, 0.13].map((z) => <Sph key={'horseeye' + z} p={[0.30, 0.12, z * 1.7]} r={0.055} c="#14161e" />)}
        {[-0.14, 0.14].map((z) => <Cone key={'horseear' + z} p={[-0.12, 0.36, z]} r={0.09} h={0.34} c="#6e4226" rot={[0, 0, 0.5]} />)}
      </group>
      <B p={[0.85, 2.35, 0]} s={[0.85, 0.55, 0.14]} c="#2c1c10" r={[0, 0, -0.75]} />
      <Cone p={[-1.35, 1.55, 0]} r={0.20} h={1.15} c="#2c1c10" rot={[0, 0, 0.55]} />
      {[[-0.85, -0.34], [-0.85, 0.34], [0.85, -0.34], [0.85, 0.34]].map((q, i) => (
        <group key={'horseleg' + i} position={[q[0], 0, q[1]]} rotation={[0, 0, i > 1 ? -0.30 : 0.22]}>
          <Cyl p={[0, 0.62, 0]} rt={0.15} rb={0.11} h={1.25} c="#6e4226" />
          <B p={[0.06, 0.06, 0]} s={[0.34, 0.13, 0.24]} c="#3a2a1c" />
        </group>))}
      <B p={[-0.05, 2.18, 0]} s={[0.85, 0.16, 0.95]} c="#b8322e" />
      <B p={[-0.05, 2.32, 0]} s={[0.62, 0.14, 0.72]} c="#d9a84e" />
      {/* Genghis Khan di pelana, menarik tali kekang */}
      <group position={[-0.05, 2.30, 0]} rotation={[0, Math.PI / 2, 0]} scale={0.92}>
        <Mini t={t} phase={1} skin="#e8c9a8" cloth="#5c6e8c" hair="#241a14" still beard="#241a14" bulk={1.15} />
        <Sph p={[0, 1.66, -0.02]} r={0.30} c="#8a6a4a" s={[1.1, 0.62, 1.05]} />
        <Cone p={[0, 1.92, 0]} r={0.16} h={0.34} c="#b8322e" />
      </group>
      <Cyl p={[1.05, 2.35, 0.28]} rt={0.022} rb={0.022} h={1.35} c="#3a2a1c" r={[0, 0, 1.15]} />
    </group>
    <Sign p={[0, 3.6, -2.8]} w={3.0} h={0.62} text="PADANG KHAN" bg="#2c3a1c" fg="#d8f0b8" />
    <PurpleMana cx={0} cz={0} t={t} k={0.8} noDome />
  </group>);

/** Montage London berkabut: Sherlock Holmes + lampu gas + gedung. */
const LondonSet: React.FC<{t: number}> = ({t}) => (
  <group position={[68, 0, -1]}>
    <mesh position={[0, 6, -9]}><planeGeometry args={[40, 18]} />
      <meshBasicMaterial color="#2c2440" transparent opacity={0.72} depthWrite={false} /></mesh>
    <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <circleGeometry args={[7.5, 32]} /><meshStandardMaterial color="#4a4a55" roughness={1} /></mesh>
    {[[-3.9, -4.2, 4.6], [-1.2, -5.0, 5.8], [1.8, -4.6, 5.0], [4.3, -4.0, 4.0]].map((q, i) => (
      <group key={'londonbldg' + i} position={[q[0], 0, q[1]]}>
        <B p={[0, q[2] / 2, 0]} s={[2.3, q[2], 1.6]} c={i % 2 ? '#3d3648' : '#4a3f3a'} />
        <Cone p={[0, q[2] + 0.55, 0]} r={1.75} h={1.1} c="#26222e" />
        {Array.from({length: 8}, (_, j) => (
          <B key={'win' + j} p={[-0.65 + (j % 3) * 0.65, 1.1 + Math.floor(j / 3) * 1.35, 0.83]}
             s={[0.36, 0.55, 0.05]} c="#ffe9a8" e="#ffca55" ei={(j + i) % 3 === 0 ? 0.25 : 1.0} />))}
      </group>))}
    {[-2.7, 2.9].map((x, i) => (<group key={'gaslamp' + i} position={[x, 0, -1.4]}>
      <Cyl p={[0, 1.35, 0]} rt={0.05} rb={0.08} h={2.7} c="#1c1e24" />
      <Sph p={[0, 2.95, 0]} r={0.24} c="#ffe9a8" e="#ffca55" ei={1.7} s={[0.9, 1.15, 0.9]} />
      <Cone p={[0, 3.32, 0]} r={0.34} h={0.30} c="#1c1e24" />
      <pointLight position={[0, 2.95, 0.5]} intensity={1.6} distance={5} color="#ffca55" />
    </group>))}
    {/* Sherlock: mantel cokelat, deerstalker, kaca pembesar, mulut bicara */}
    <group position={[0, 0, 0.3]} rotation={[0, 0.18, 0]}>
      <Mini t={t} phase={2} skin="#f1d7b8" cloth="#5c4632" hair="#3a2a1c" still
            talk={talkAt(t, TALK.sherlock)} scale={1.28} />
      <B p={[0, 0.95, 0.24]} s={[0.46, 0.62, 0.07]} c="#6e5636" />
      <Sph p={[0, 1.66, -0.02]} r={0.29} c="#6e5636" s={[1.12, 0.58, 1.05]} />
      <B p={[0, 1.58, 0.30]} s={[0.42, 0.06, 0.24]} c="#5c4632" />
      <B p={[0, 1.58, -0.32]} s={[0.42, 0.06, 0.24]} c="#5c4632" />
      {[-1, 1].map((sg) => <B key={'deerflap' + sg} p={[sg * 0.27, 1.48, 0]} s={[0.07, 0.30, 0.34]} c="#6e5636" />)}
      <group position={[0.48, 1.28, 0.42]} rotation={[0.4, -0.3, 0]}>
        <mesh><torusGeometry args={[0.17, 0.028, 8, 24]} />
          <meshStandardMaterial color="#d9a84e" metalness={0.8} roughness={0.35} /></mesh>
        <Cyl p={[0, -0.30, 0]} rt={0.028} rb={0.034} h={0.34} c="#3a2414" />
        <Sph p={[0, 0, 0.01]} r={0.155} c="#bfe8ff" s={[1, 1, 0.18]} e="#57c8ff" ei={0.35} />
      </group>
      <Cyl p={[-0.42, 0.75, 0.28]} rt={0.035} rb={0.04} h={0.55} c="#3a2414" r={[0.9, 0, 0.4]} />
      <Sph p={[-0.52, 0.98, 0.48]} r={0.075} c="#8a5f36" />
    </group>
    <Sign p={[0, 3.85, -2.9]} w={2.8} h={0.62} text="LONDON" bg="#1c1e2e" fg="#bfe8ff" />
    <FogBank t={t} pts={[[-2.6, 0.65, -1.8], [2.4, 0.8, -2.4], [0, 0.45, 1.6]]} op={0.30} />
    <PurpleMana cx={0} cz={0} t={t} k={0.55} noDome />
  </group>);

/** Paduan suara elf + nada musik (Merlin keluar). */
const ElfChoir: React.FC<{t: number}> = ({t}) => (
  <group>
    {[[-1.5, '#3e7a5c', '#f1d7b8', '#d9c27a', 'elf'], [-0.75, '#2e2438', '#7a6a8c', '#e8e6f0', 'darkelf'],
      [0.75, '#7a9e4a', '#f6e2c8', '#b8b0a0', 'elf'], [1.5, '#3a2a44', '#6b5a7a', '#f0eef6', 'darkelf']].map((q, i) => (
      <group key={'choir' + i} position={[29.9 + (q[0] as number), Math.abs(Math.sin(t * 3.2 + i * 1.4)) * 0.07, -2.85]} scale={0.98}>
        <Mini t={t} phase={i * 1.6} skin={q[2] as string} cloth={q[1] as string} hair={q[3] as string}
              ears={q[4] as 'elf' | 'darkelf'} longHair={q[3] as string} still talk={0.55 + Math.sin(t * 7 + i * 2) * 0.35} />
      </group>))}
    {[-1.15, -0.35, 0.45, 1.25].map((x, i) => (
      <group key={'note' + i} position={[29.9 + x, 2.15 + ((t * 0.5 + i * 0.27) % 1) * 0.9, -2.7]}>
        <Sph p={[0, 0, 0]} r={0.09} c="#ffd76a" e="#cc9900" ei={1.1} s={[1.15, 0.85, 0.6]} />
        <B p={[0.10, 0.22, 0]} s={[0.04, 0.46, 0.04]} c="#ffd76a" />
        <B p={[0.17, 0.42, 0]} s={[0.16, 0.10, 0.04]} c="#ffd76a" r={[0, 0, -0.4]} />
      </group>))}
  </group>);

/** Tas Ten terbuka: setengah roti + peta salah menyembul. */
const OpenBag: React.FC<{p: V3; s?: number}> = ({p, s = 1}) => (
  <group position={p} scale={s}>
    <Pouch p={[0, 0, 0]} open={1.25} />
    <BreadHalf p={[-0.16, 0.42, 0.10]} s={0.95} />
    <group position={[0.24, 0.48, -0.02]} rotation={[-0.25, -0.35, 0.30]} scale={0.62}>
      <MapProp p={[0, 0, 0]} />
    </group>
  </group>);


export const SetBefore: React.FC<P> = ({f, cam}) => {
  const sh = shotAt(f), t = f / 30, n = sh.name;
  const lt = t - (SHOT_REAL[n] ?? 0);
  const TENP: V3 = [25.3, 0, -0.2], MERP: V3 = [27.7, 0, -0.6];
  const montage = ['s29', 's30', 's31'].includes(n);
  const plaza = ['s15', 's16', 's17', 's18', 's19', 's20', 's21', 's22', 's23', 's24',
    's25', 's26', 's27', 's28', 's32', 's33', 's34', 's35', 's36', 's37', 's38',
    's39', 's40', 's41', 's42', 's43', 's44'].includes(n);
  const serious = n === 's35' ? sm(lt / 0.55)
    : ['s36', 's37', 's38', 's39', 's40', 's41', 's42', 's43', 's44'].includes(n) ? 1 : 0;
  const purpleK = n === 's28' ? sm(lt / 0.45)
    : ['s32', 's33', 's34', 's35', 's36'].includes(n) ? 1
    : ['s37', 's38', 's39', 's40'].includes(n) ? 0.45
    : ['s41', 's42', 's43', 's44'].includes(n) ? 0.6 : 0;
  const doorK = n === 's21' ? sm(lt / 0.7)
    : ['s22', 's23', 's24', 's25', 's26', 's27', 's28', 's32', 's33', 's34', 's35',
       's36', 's37', 's38', 's39', 's40', 's41', 's43', 's44'].includes(n) ? 1 : 0;
  const tenExpr: RExpr = n === 's15' ? 'grin'
    : ['s17', 's19', 's21', 's26'].includes(n) ? 'wow'
    : ['s32', 's34'].includes(n) ? 'scared'
    : ['s04', 's25', 's40'].includes(n) ? 'neutral'
    : n === 's23' ? 'grin' : 'worried';
  const raiseArm = {flex: 2.35, abd: 0.45, elbow: 0.15, k: 1};
  const castArm = {flex: 1.75, abd: 0.75, elbow: 0.30, k: 1};
  const calmArm = {flex: 0.55, abd: 0.80, elbow: 0.55, k: 1};
  return (<>
    {n !== 's45' && <World t={t} doorK={doorK} />}
    <FaceKey n={n} cam={cam} />
    {n !== 's45' && <pointLight position={[cam.x, cam.y + 1.5, cam.z]} intensity={0.5} distance={14} color="#bfe0ff" />}
    {plaza && <CrowdElf t={t} />}
    {purpleK > 0.03 && !montage &&
      <PurpleMana cx={26.5} cz={-0.4} t={t} k={purpleK} split={n === 's36' ? sm(lt / 0.8) : 0} />}

    {/* ---- s01 ANGLE 1 drone: Ten jalan ke Elfintown, papan 30 MENIT ---- */}
    {n === 's01' && (<>
      <Ten p={[-1.5 + lt * 0.55, 0, 0.55]} ry={1.25} expr="grin" t={t} arms={calmArm} />
      <group position={[-0.55 + lt * 0.55, 1.02, 0.95]} rotation={[-0.35, 0.5, 0.1]} scale={0.8}>
        <MapProp p={[0, 0, 0]} />
      </group>
      <Sign p={[1.9, 2.5, -2.2]} w={3.4} h={0.8} text="ELF INTOWN 30 MENIT →" bg="#3d2b16" fg="#ffd76a" ry={0.15} />
    </>)}
    {/* ---- s02 MCU Ten pegang peta salah ---- */}
    {n === 's02' && (<>
      <Ten p={[-0.6, 0, 0.55]} ry={0.35} expr="worried" t={t} arms={castArm} />
      <group position={[0.02, 0.78, 1.02]} rotation={[-0.30, 0.35, 0.08]} scale={0.82}>
        <MapProp p={[0, 0, 0]} />
      </group>
      <SweatDrops p={[-0.6, 0, 0.55]} t={t} />
    </>)}
    {/* ---- s03 ANGLE 2 low DK pedang hijau; s04 Ten; s05 DK sensitif ---- */}
    {(n === 's03' || n === 's04' || n === 's05' || n === 's06') && (<>
      <DeathKnight p={[2.6, 0, -0.2]} ry={n === 's04' ? -0.9 : -0.25} t={t}
                   bowHead={n === 's05' ? sm(lt / 0.6) : 0}
                   helmFly={n === 's06' ? sm(lt / 0.55) : 0}
                   kneeTremble={n === 's05' ? 0.7 : 0} />
      <Ten p={[0.9, 0, 0.4]} ry={n === 's04' ? 0.55 : 1.05} expr={tenExpr} t={t}
           arms={n === 's06' ? castArm : calmArm} lean={n === 's06' ? 0.14 : 0.05} />
      {n === 's06' && <Explosion p={[2.15, 2.75, 0.35]} t={t} k={0.55 + sm(lt / 0.4) * 0.45} />}
      {n === 's06' && <Ogre p={[5.9, 0, -0.6]} ry={-0.7} t={t} mood="roar" carryTree />}
    </>)}
    {/* ---- s07 ANGLE 2 low ogre bawa pohon; s08 Ten kurus; s09 ogre diet ---- */}
    {(n === 's07' || n === 's08' || n === 's09' || n === 's10') && (<>
      <Ogre p={[7.2, 0, -0.3]} ry={n === 's08' ? -0.85 : -0.30} t={t}
            mood={n === 's09' ? 'sad' : 'roar'} carryTree={n !== 's10'}
            frozenFeet={n === 's10' ? sm(lt / 0.45) : 0} />
      <Ten p={n === 's10' ? [5.6 + lt * 2.6, 0, 0.5 + lt * 0.5] : [5.6, 0, 0.5]}
           ry={n === 's10' ? 1.35 : 0.75} expr={n === 's08' ? 'worried' : 'scared'} t={t}
           arms={n === 's10' ? castArm : raiseArm} lean={n === 's10' ? 0.30 : 0.08} />
      {n === 's09' && <Sign p={[6.15, 0.95, 1.25]} w={1.7} h={0.55} text="DIET!" bg="#1d3a26" fg="#b8f0c8" ry={0.3} />}
      {n === 's10' && <BanditBoss p={[13.2, 0, -0.2]} ry={-0.8} t={t} expr="angry" />}
    </>)}
    {/* ---- s11-s14 bandit: tas roti+peta, dua koin ---- */}
    {(n === 's11' || n === 's12' || n === 's13' || n === 's14') && (<>
      <BanditBoss p={[13.2, 0, -0.2]} ry={n === 's11' ? -0.35 : -0.85} t={t}
                  expr={n === 's14' ? 'worried' : 'angry'} dropCoin={n === 's14'} />
      <BanditMini p={[14.35, 0, -1.15]} ry={-0.7} t={t} phase={1} c="#3a3f4a" skin="#e8c9a8" />
      <BanditMini p={[14.1, 0, 0.85]} ry={-1.0} t={t} phase={3} c="#5c4632" skin="#b87a4a" />
      <BanditMini p={[12.7, 0, -1.7]} ry={-0.4} t={t} phase={5} c="#2e3a2c" skin="#f1d7b8" />
      <Ten p={[11.8, 0, 0.5]} ry={n === 's12' ? 0.45 : 0.95} expr="worried" t={t} arms={castArm} />
      {(n === 's12' || n === 's13' || n === 's14') &&
        <OpenBag p={[12.35, n === 's13' ? 0.72 : 0.62, 0.85]} s={n === 's13' ? 1.3 : 1.05} />}
      {n === 's13' && <Sign p={[12.35, 2.05, 0.4]} w={1.15} h={0.5} text="..." bg="#241f2e" fg="#ffffff" />}
      {n === 's14' && (<>
        <Coin p={[12.45, 1.38, 1.18]} s={1.6} />
        <Coin p={[12.72, 1.16, 1.28]} s={1.6} r={[1.1, 0.4, 0.8]} />
        <Sign p={[13.9, 2.45, -0.9]} w={1.9} h={0.55} text="KASIHAN..." bg="#3d2b16" fg="#ffd76a" ry={-0.25} />
      </>)}
    </>)}
    {/* ---- s15 gerbang Elfintown Ten melambai; kapten + elf platform ---- */}
    {(n === 's15' || n === 's16' || n === 's17' || n === 's18' || n === 's19' || n === 's20') && (<>
      <group position={[22.15, 2.63, -2.35]}>
        <ElfChar p={[0, 0, 0]} ry={0.25} t={t} expr={n === 's16' ? 'angry' : 'wow'} bow captain talkKey="kapten" />
      </group>
      <group position={[21.25, 2.63, -2.75]} scale={0.92}>
        <ElfChar p={[0, 0, 0]} ry={0.45} t={t} expr="wow" bow talkKey="elf1" />
      </group>
      <group position={[28.35, 2.93, -2.55]}>
        <DarkElf p={[0, 0, 0]} ry={-0.25} t={t} bow talkKey="elf2" scream={n === 's20'} />
      </group>
    </>)}
    {n === 's15' && (<>
      <Ten p={[24.2, 0, 0.4]} ry={2.85} expr="grin" t={t} arms={raiseArm} />
      {[-0.5, 0, 0.5].map((dx, i) => (
        <B key={'wave' + i} p={[24.75 + dx * 0.5, 2.15 + Math.abs(dx) * 0.4, 0.15]}
           s={[0.05, 0.34, 0.05]} c="#ffd76a" e="#cc9900" ei={0.9} r={[0, 0, dx]} />))}
    </>)}
    {/* ---- s17 ANGLE 3 POV panah; s18 jurus; s19 ANGLE 4 orbit beku ---- */}
    {n === 's17' && (<>
      <ArrowSky t={t} />
      {/* tangan Ten terangkat di foreground POV + tongkat */}
      <group position={[25.4, 0.18, 2.2]} rotation={[0.3, 0, -0.25]} scale={0.85}>
        <Cyl p={[0, 0.35, 0]} rt={0.09} rb={0.11} h={0.75} c="#17181d" />
        <Sph p={[0, 0.82, 0]} r={0.14} c="#fff5ee" s={[0.9, 1.15, 0.9]} />
        {[-0.09, -0.03, 0.03, 0.09].map((x) => (
          <Cyl key={'povfinger' + x} p={[x, 1.05, 0]} rt={0.028} rb={0.034} h={0.30} c="#fff5ee" r={[0, 0, x * 1.6]} />))}
      </group>
      {/* musik berhenti: nada patah bersilang merah */}
      <group position={[22.7, 4.85, -1.4]}>
        <Sph p={[0, 0, 0]} r={0.17} c="#ffffff" s={[1.15, 0.85, 0.6]} />
        <B p={[0.18, 0.38, 0]} s={[0.07, 0.8, 0.07]} c="#ffffff" />
        <B p={[0, 0.25, 0.12]} s={[0.85, 0.11, 0.05]} c="#e83a3a" r={[0, 0, 0.75]} />
        <B p={[0, 0.25, 0.12]} s={[0.85, 0.11, 0.05]} c="#e83a3a" r={[0, 0, -0.75]} />
      </group>
    </>)}
    {(n === 's18' || n === 's19' || n === 's20') && (<>
      <Ten p={[24.2, 0, 0.4]} ry={n === 's19' ? 0.30 : 0.55} expr={tenExpr} t={t}
           arms={raiseArm} lean={0.06} />
      {n === 's18' && <ArrowSky t={t} frozen={lt > 0.55} k={0.7} />}
      {n === 's18' && <FrozenRing t={t} k={sm(lt / 0.8) * 0.75} />}
      {(n === 's19' || n === 's20') && <FrozenRing t={t} k={1} />}
      {(n === 's19' || n === 's20') && (<>
        {/* satu panah sejari dari hidung Ten + label cicilan */}
        <Arrow p={[24.2, 1.44, 1.02]} r={[0, Math.PI, 0]} s={1.05} frozen />
        <Sign p={[24.2, 1.02, 1.55]} w={1.05} h={0.34} text="CICILAN" bg="#3d2b16" fg="#ffd76a" />
        <Sign p={[24.2, 1.02, 1.53]} w={1.05} h={0.34} text="CICILAN" bg="#3d2b16" fg="#ffd76a" ry={Math.PI} />
        <Cyl p={[24.2, 1.24, 1.35]} rt={0.016} rb={0.016} h={0.42} c="#8a5f36" r={[0.5, 0, 0]} />
      </>)}
    </>)}
    {/* ---- s21 Merlin keluar kabut + petir + paduan suara ---- */}
    {n === 's21' && (<>
      <FogBank t={t} pts={[[29.9, 0.7, -2.2], [28.6, 0.55, -1.6], [31.2, 0.6, -1.8]]} op={0.22} />
      <Lightning p={[28.35, 5.6, -3.2]} t={t} k={lt < 0.5 ? 1 : 0.35} />
      <Lightning p={[31.55, 5.9, -3.4]} t={t} k={lt > 0.35 && lt < 0.8 ? 1 : 0.3} />
      <ElfChoir t={t} />
      <Merlin p={[29.9, 0, -0.85]} ry={-0.15} t={t} expr="neutral" sip />
      <Ten p={[27.6, 0, -0.5]} ry={1.05} expr="wow" t={t} arms={calmArm} />
      <ElfChar p={[24.0, 0, -1.9]} ry={0.85} t={t} expr="wow" talkKey="elf1" />
      <DarkElf p={[28.95, 0, 0.55]} ry={-0.7} t={t} talkKey="elf2" />
    </>)}
    {/* ---- s22 ANGLE 5 OTS; s23 Ten; s24 two-shot; s25 Oke ---- */}
    {(n === 's22' || n === 's23' || n === 's24' || n === 's25') && (<>
      <Ten p={n === 's22' ? [25.4, 0, 0.95] : TENP}
           ry={n === 's22' ? 2.35 : n === 's24' ? 0.85 : 0.30}
           expr={tenExpr} t={t} arms={n === 's24' ? castArm : calmArm} />
      <Merlin p={n === 's22' ? [28.3, 0, -1.2] : MERP} ry={n === 's24' ? -0.85 : -0.45} t={t}
              expr={n === 's24' ? 'grin' : 'neutral'} sip={n === 's23'} />
      <ElfChar p={[24.0, 0, -1.9]} ry={0.85} t={t} expr="wow" talkKey="elf1" />
      <DarkElf p={[28.95, 0, 0.55]} ry={-0.7} t={t} talkKey="elf2" />
      <Coffin p={[29.75, 0, 0.75]} ry={-0.35} />
    </>)}
    {/* ---- s26 elf1; s27 ukur peti M/L ---- */}
    {(n === 's26' || n === 's27') && (<>
      <ElfChar p={n === 's26' ? [24.0, 0, -1.9] : [28.55, 0, -0.55]} ry={n === 's26' ? 0.55 : -0.5}
               t={t} expr="wow" talkKey="elf1" />
      <DarkElf p={[28.95, 0, 0.55]} ry={-0.55} t={t} talkKey="elf2" measure={n === 's27'} />
      <Coffin p={[29.75, 0, 0.75]} ry={-0.35} />
      {n === 's27' && (<>
        <Sign p={[29.25, 2.25, 0.85]} w={0.72} h={0.52} text="M?" bg="#3d2b16" fg="#ffd76a" ry={-0.3} />
        <Sign p={[30.35, 2.25, 0.65]} w={0.72} h={0.52} text="L?" bg="#3d2b16" fg="#7fd4ff" ry={-0.3} />
      </>)}
      <Ten p={TENP} ry={0.85} expr="grin" t={t} arms={calmArm} />
      <Merlin p={MERP} ry={-0.85} t={t} expr="grin" sip />
    </>)}
    {/* ---- s28 jentik KLIK ---- */}
    {n === 's28' && (<>
      <Merlin p={MERP} ry={-0.35} t={t} expr="grin" snap={1} />
      <Sign p={[28.3, 2.32, -0.2]} w={1.15} h={0.52} text="KLIK!" bg="#2a0f4a" fg="#d8b0ff" ry={-0.3} />
      <Lightning p={[26.2, 5.4, -3.4]} t={t} k={0.8} />
      <Ten p={TENP} ry={0.85} expr="wow" t={t} arms={calmArm} lean={0.16} />
      <ElfChar p={[24.0, 0, -1.9]} ry={0.85} t={t} expr="wow" talkKey="elf1" />
      <DarkElf p={[28.95, 0, 0.55]} ry={-0.7} t={t} talkKey="elf2" />
    </>)}
    {/* ---- montage dunia ---- */}
    {n === 's29' && <EgyptSet t={t} />}
    {n === 's30' && <SteppeSet t={t} />}
    {n === 's31' && <LondonSet t={t} />}
    {/* ---- s32 ANGLE 6 high angle sesak; s33 Merlin; s34 Ten terengah ---- */}
    {(n === 's32' || n === 's33' || n === 's34') && (<>
      <Ten p={TENP} ry={n === 's34' ? 0.45 : 0.85} expr="scared" t={t}
           sit={n === 's34' ? 0.35 : 0.85} lean={0.38} arms={calmArm} />
      <SweatDrops p={TENP} t={t} big={n === 's34' ? 0.35 : 0} />
      <Merlin p={MERP} ry={n === 's33' ? -0.30 : -0.85} t={t} expr="neutral" sip={n === 's33'} />
      <ElfChar p={[24.0, 0, -1.9]} ry={0.85} t={t} expr="wow" talkKey="elf1" />
      <DarkElf p={[28.95, 0, 0.55]} ry={-0.7} t={t} talkKey="elf2" measure />
      <Coffin p={[29.75, 0, 0.75]} ry={-0.35} />
    </>)}
    {/* ---- s35 ANGLE 7 ECU mata; s36 api biru membelah mana ---- */}
    {(n === 's35' || n === 's36') && (<>
      <Ten p={TENP} ry={n === 's35' ? 0.18 : 0.85} expr={n === 's35' ? 'neutral' : 'angry'} t={t}
           serious={serious} sit={n === 's35' ? 0.45 * (1 - serious) : 0}
           lean={n === 's36' ? 0.18 : 0.05} arms={n === 's36' ? castArm : calmArm} staff={n !== 's36'} />
      {n === 's36' && <BlueFlame p={[25.95, 1.38, 0.05]} t={t} k={sm(lt / 0.5)} />}
      {n === 's35' && <BlueFlame p={[25.85, 0.95, 0.35]} t={t} k={serious * 0.55} />}
      <Merlin p={MERP} ry={n === 's36' ? -0.55 : -0.85} t={t} expr="wow"
              cupDrop={n === 's36' ? sm((lt - 0.25) / 0.7) : 0} />
      <ElfChar p={[24.0, 0, -1.9]} ry={0.85} t={t} expr="wow" talkKey="elf1" />
      <DarkElf p={[28.95, 0, 0.55]} ry={-0.7} t={t} talkKey="elf2" scream={n === 's36'} />
      <Coffin p={[29.75, 0, 0.75]} ry={-0.35} />
      <Teapot p={[28.55, 1.02, -1.45]} t={t} />
    </>)}
    {/* ---- s37-s40 peti batal/simpan, Merlin akui, Ten ujian apa ---- */}
    {(n === 's37' || n === 's38' || n === 's39' || n === 's40') && (<>
      <Ten p={TENP} ry={n === 's40' ? 0.30 : 0.85} expr={n === 's40' ? 'neutral' : 'worried'} t={t}
           serious={1} arms={calmArm} />
      <Merlin p={MERP} ry={n === 's39' ? -0.40 : -0.85} t={t}
              expr={n === 's39' ? 'grin' : 'neutral'} noCup={n === 's37' || n === 's38'} sip={n === 's39'} />
      <DarkElf p={[28.95, 0, 0.55]} ry={-0.55} t={t} talkKey="elf2" measure={n === 's37'} />
      <ElfChar p={n === 's38' ? [28.55, 0, -0.55] : [24.0, 0, -1.9]}
               ry={n === 's38' ? -0.5 : 0.85} t={t} expr="wow" talkKey="elf1" />
      <Coffin p={[29.75, 0, 0.75]} ry={-0.35} />
      {n === 's38' && <Sign p={[29.4, 2.35, 0.85]} w={1.55} h={0.54}
                            text={lt < 0.95 ? 'BATAL!' : 'SIMPAN DULU'} bg="#3d2b16" fg="#ffd76a" ry={-0.3} />}
      <Teapot p={[28.55, 1.02, -1.45]} t={t} />
    </>)}
    {/* ---- s41 ANGLE 8 dutch+crash zoom Merlin seram ---- */}
    {n === 's41' && (<>
      <Merlin p={MERP} ry={-0.22} t={t} expr="grin" scary={sm(lt / 0.8)} noCup />
      <Ten p={TENP} ry={0.85} expr="worried" t={t} serious={1} arms={calmArm} />
      <ElfChar p={[24.6, 0, -1.6]} ry={0.7} t={t} expr="scared" talkKey="elf1" />
      <DarkElf p={[28.95, 0, 0.55]} ry={-0.7} t={t} talkKey="elf2" scream />
      <Teapot p={[28.55, 1.02, -1.45]} t={t} />
    </>)}
    {/* ---- s42 elf jerit mengunci pintu ---- */}
    {n === 's42' && (<>
      <ElfChar p={[29.15, 0, -1.55]} ry={2.6} t={t} expr="scared" talkKey="elf1" />
      <DarkElf p={[30.65, 0, -1.55]} ry={-2.6} t={t} talkKey="elf2" scream />
      {/* rantai + gembok di pintu pohon Merlin */}
      <group position={[29.9, 1.55, -2.35]}>
        {[0.55, -0.55].map((ang, ci) => (
          <group key={'doorchain' + ci} rotation={[0, 0, ang]}>
            {Array.from({length: 9}, (_, i) => (
              <mesh key={'doorlink' + i} position={[-1.15 + i * 0.29, 0, 0]} rotation={[0, i % 2 ? Math.PI / 2 : 0, 0]}>
                <torusGeometry args={[0.095, 0.032, 8, 16]} />
                <meshStandardMaterial color="#8a919e" metalness={0.85} roughness={0.35} />
              </mesh>))}
          </group>))}
        <B p={[0, -0.28, 0.18]} s={[0.52, 0.52, 0.20]} c="#d9a84e" />
        <mesh position={[0, 0.08, 0.18]}><torusGeometry args={[0.20, 0.055, 10, 22, Math.PI]} />
          <meshStandardMaterial color="#c8ccd4" metalness={0.9} roughness={0.25} /></mesh>
        <Sph p={[0, -0.20, 0.30]} r={0.07} c="#3a2a1c" s={[1, 1.25, 0.5]} />
      </group>
      <Merlin p={[27.7, 0, -0.6]} ry={-0.5} t={t} expr="grin" scary={1} noCup />
      <Ten p={[26.2, 0, 0.3]} ry={0.95} expr="worried" t={t} serious={1} arms={calmArm} />
    </>)}
    {/* ---- s43 elf1 gemetar teko; s44 ECU teko berkedip ---- */}
    {(n === 's43' || n === 's44') && (<>
      <ElfChar p={[24.6, 0, -1.2]} ry={0.45} t={t} expr="scared" talkKey="elf1" />
      <SweatDrops p={[24.6, 0, -1.2]} t={t} />
      <Teapot p={[28.55, 1.02, -1.45]} t={t} />
      <Merlin p={MERP} ry={-0.7} t={t} expr="grin" scary={n === 's43' ? 0.55 : 0} noCup />
      <Ten p={TENP} ry={0.85} expr="worried" t={t} serious={1} arms={calmArm} />
      <DarkElf p={[28.95, 0, 0.55]} ry={-0.7} t={t} talkKey="elf2" />
    </>)}
    {/* ---- title card ---- */}
    {n === 's45' && (<>
      <mesh position={[0, 2.4, -3.6]}>
        <planeGeometry args={[44, 26]} />
        <meshBasicMaterial color="#0d0618" />
      </mesh>
      {Array.from({length: 26}, (_, i) => (
        <Sph key={'titlestar' + i}
             p={[-4.6 + (i % 9) * 1.15 + Math.sin(i * 3.7) * 0.3, 0.6 + Math.floor(i / 9) * 1.9 + Math.cos(i * 2.3) * 0.35, -3.45]}
             r={0.035} c="#ffeeb8" e="#ffdf8a" ei={1.4} />))}
      <Moon p={[2.55, 4.35, -3.35]} r={0.52} />
      <Sign p={[0, 3.62, -3.4]} w={4.4} h={0.72} text="BERSAMBUNG" bg="#0d0618" fg="#b8f0c8" />
      <Sign p={[0, 2.72, -3.4]} w={6.4} h={1.30} text="NEVERMORE" bg="#0d0618" fg="#ffd76a" />
      <Sign p={[0, 1.82, -3.4]} w={3.6} h={0.60} text="EPISODE 6" bg="#0d0618" fg="#b45cff" />
      <Sign p={[0, 1.08, -3.4]} w={6.6} h={0.62} text="UJIAN SANG ARCHMAGE" bg="#0d0618" fg="#7fd4ff" />
      <group position={[-2.45, 0.15, -3.3]} scale={0.85}><Teapot p={[0, 0, 0]} t={t} /></group>
      <BlueFlame p={[1.9, 0.35, -3.3]} t={t} k={0.9} />
    </>)}
  </>);
};
export const SetAfter: React.FC<P> = () => null;
