// Nevermore Episode 5 "Ten vs Archmage Merlin" — arena sparring Elfintown
// (pohon bercahaya, platform penjaga elf/dark elf + crowd bergerak, peti mati
// gag Ep4, bulan rendah sisa Ep4, gerbang terkunci, lingkaran sihir).
// Ten desain resmi: awal sok yakin -> keringat panik -> mata kedip merah
// sesaat di cliffhanger (BUKAN mode serius penuh, rambut tetap pendek).
// Merlin sandal tidur + cangkir teh, aura membesar. Tanpa dialog tambahan.
// Timing VO asli 27,17 dtk: TALK = rentang baris vo/timing.json.
// Ten TIDAK bicara episode ini (narator + penjaga + Merlin saja).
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
  {voice: 'nevermore5/voice.m4a', bed: null};   // mix VO+bed+SFX jadi satu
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
  ten: [],
  darkelf: [[0.15, 2.55]],
  elf: [],
  merlin: [[10.76, 15.09]],
  deathknight: [], ogre: [], bandit: [],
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
        <meshStandardMaterial color="#5c0d08" emissive="#8c1408" emissiveIntensity={0.55 * serious}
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
        <meshStandardMaterial color="#ff4433" emissive="#cc1100" emissiveIntensity={1.5 * serious} />
      </mesh>
      <pointLight position={[0, 1.35, 0.55]} intensity={1.05 * serious} distance={3.2} color="#ff5544" />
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
    <Sign p={[0, -0.14, 0.01]} w={0.84} h={0.26} text="5 MENIT →" bg="#e8d9ae" fg="#b8322e" />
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
const DeathKnight: React.FC<{p: V3; ry?: number; t: number; kneeTremble?: number}> =
  ({p, ry = 0, t, kneeTremble = 0}) => {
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
      <B p={[0, 1.05, 0]} s={[0.17, 2.15, 0.055]} c="#9fd4ee" e="#2e7ab8" ei={0.55} />
      <B p={[0, 1.05, 0.04]} s={[0.05, 2.05, 0.03]} c="#e6f6fd" e="#7fc8ff" ei={0.8} />
      <Cone p={[0, -0.10, 0]} r={0.10} h={0.34} c="#c8ecfa" rot={[Math.PI, 0, 0]} />
      <B p={[0, 2.18, 0]} s={[0.72, 0.13, 0.16]} c="#6e7682" />
      <Cyl p={[0, 2.42, 0]} rt={0.065} rb={0.075} h={0.42} c="#171a20" />
      <Sph p={[0, 2.70, 0]} r={0.11} c="#57e6ff" e="#00ccff" ei={1.4} />
    </group>
    {/* helm bertanduk + mata cyan + rahang bergerak saat bicara */}
    <group position={[0, 3.78, 0.02]}>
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
const Ogre: React.FC<{p: V3; ry?: number; t: number; mood?: 'roar' | 'sad' | 'calm'; punchK?: number}> =
  ({p, ry = 0, t, mood = 'calm', punchK = 0}) => {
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
const ElfChar: React.FC<{p: V3; ry?: number; t: number; expr?: RExpr; bow?: boolean}> =
  ({p, ry = 0, t, expr = 'neutral', bow}) => (
  <Char who="maya" p={p} ry={ry} expr={expr} t={t} talk={talkAt(t, TALK.elf)}
        arms={bow ? {flex: 1.25, abd: 0.65, elbow: 0.30, k: 1} : {flex: 0.65, abd: 0.80, elbow: 0.45, k: 1}}>
    <Robe c="#2e7a4a" h={1.04} />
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
    {bow && <Bow p={[0.58, 1.15, 0.35]} ry={-0.5} />}
  </Char>);

/** Dark elf: kulit ungu, rambut putih panjang, telinga sangat panjang. */
const DarkElf: React.FC<{p: V3; ry?: number; t: number; bow?: boolean; measure?: boolean}> =
  ({p, ry = 0, t, bow, measure}) => (
  <group position={p} rotation={[0, ry, 0]}>
    <Mini t={t} phase={1.7} skin="#7a6a8c" cloth="#2e2438" hair="#e8e6f0"
          ears="darkelf" longHair="#e8e6f0" still talk={talkAt(t, TALK.darkelf)} scale={1.06} />
    <B p={[0, 1.02, 0.24]} s={[0.34, 0.12, 0.06]} c="#8c5aa8" />
    <Sph p={[0, 1.16, 0.26]} r={0.05} c="#b45cff" e="#8c3ae8" ei={0.9} />
    {bow && <Bow p={[0.52, 1.12, 0.30]} ry={-0.5} dark />}
    {measure && <TapeMeasure p={[-0.48, 0, 0.30]} />}
  </group>);

/** Merlin: janggut putih panjang, jubah biru, sandal tidur, cangkir teh. Tanpa topi. */
const Merlin: React.FC<{p: V3; ry?: number; t: number; expr?: RExpr; snap?: number; sip?: boolean}> =
  ({p, ry = 0, t, expr = 'neutral', snap = 0, sip}) => (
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
    {/* cangkir teh di tangan kiri */}
    <TeaCup p={[-0.56, sip ? 1.32 : 1.02, 0.42]} t={t} />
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
    <mesh position={[13, -0.02, -2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[105, 54]} /><meshStandardMaterial color="#4a9440" roughness={1} />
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
      <Sign p={[0.28, 1.14, 0]} w={1.95} h={0.46} text="5 MENIT SAJA" bg="#1d3a26" fg="#b8f0c8" />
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
    const y = 2.42 + row * 0.82 + Math.cos(i * 1.9) * 0.20;
    const z = -0.25 - row * 0.72 - (i % 3) * 0.30;
    const fall = frozen ? 0 : (t * 0.55 + i * 0.13) % 0.55;
    return <Arrow key={'skyarrow' + i} p={[x, y - fall, z + fall * 1.5]}
                  r={[0.62, (24.2 - x) * 0.045, Math.sin(i * 3.1) * 0.16]}
                  s={0.92} frozen={frozen} dark={i % 2 === 0} />;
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

export const SetBefore: React.FC<P> = ({f, cam}) => {
  const sh = shotAt(f), t = f / 30, n = sh.name;
  const lt = t - (SHOT_REAL[n] ?? 0);
  const TENP: V3 = [25.3, 0, -0.2], MERP: V3 = [27.7, 0, -0.6];
  // aura Merlin: kecil di wide, MEMBESAR low angle, penuh sesudah tantangan
  const auraK = n === 's03' ? 0.30 : n === 's04' ? 0.45
    : n === 's05' ? 0.45 + sm(lt / 1.25) * 0.75
    : n === 's08' || n === 's09' ? 0.85
    : n === 's10' ? 0.85 + Math.sin(lt * 9) * 0.18
    : n === 's11' || n === 's12' ? 1.0
    : n === 's14' ? 1.25 : 0;
  const glowK = n === 's10' ? 0.25 + sm(lt / 0.8) * 0.75
    : ['s11', 's12', 's13', 's14', 's15'].includes(n) ? 1 : 0.22;
  // ECU mata: kedip merah sesaat lalu biru lagi + freeze (bukan serius penuh)
  const redBlink = n === 's15' ? (lt > 0.38 && lt < 0.82 ? sm((lt - 0.38) / 0.10) * (1 - sm((lt - 0.70) / 0.12)) : 0) : 0;
  const frozen = n === 's15' && lt > 0.82;
  const tenT = frozen ? 23.6 : t;
  const tenExpr: RExpr = n === 's03' ? 'grin'
    : n === 's04' ? (lt < 0.85 ? 'grin' : 'worried')
    : n === 's08' ? 'grin'
    : n === 's15' ? 'worried'
    : ['s06', 's11', 's12', 's13'].includes(n) ? 'scared' : 'worried';
  const tenArms = n === 's03' || n === 's08' ? {flex: 0.95, abd: 1.0, elbow: 0.30, k: 1}
    : n === 's11' ? {flex: 1.65, abd: 1.05, elbow: 0.35, k: 1}
    : n === 's07' ? {flex: 1.35, abd: 0.85, elbow: 0.40, k: 1}
    : {flex: 0.55, abd: 0.80, elbow: 0.55, k: 1};
  const inArena = ['s03', 's04', 's05', 's06', 's08', 's09', 's10', 's11', 's12', 's13', 's14', 's15'].includes(n);
  return (<>
    {n !== 's16' && <World t={t} doorK={1} />}
    <FaceKey n={n} cam={cam} />
    {n !== 's16' && <pointLight position={[cam.x, cam.y + 1.5, cam.z]} intensity={0.5} distance={14} color="#bfe0ff" />}
    {n !== 's16' && <CrowdElf t={t} />}
    {n !== 's16' && <Arena t={t} glow={glowK} cheer={n === 's02' || n === 's12'} />}
    {n !== 's16' && <GateLock t={t} shake={n === 's07' ? sm((lt - 0.25) / 0.3) : 0} />}
    {/* bulan rendah sisa Ep4, masih menggantung di atas Elfintown */}
    {n !== 's16' && <Moon p={[24.5, 6.4, -9.0]} r={1.05} />}
    {!['s01', 's02', 's16'].includes(n) && <Archers t={t} />}

    {/* ---- ANGLE 1 ECU penjaga dark elf panik di platform ---- */}
    {n === 's01' && (<>
      <group position={[28.35, 2.93, -2.55]}>
        <DarkElf p={[0, 0, 0]} ry={-0.05} t={t} bow />
      </group>
      <group position={[29.30, 2.93, -2.85]}>
        <ElfChar p={[0, 0, 0]} ry={-0.25} t={t} expr="wow" bow />
      </group>
      <group position={[28.35, 3.55, -2.55]} scale={0.55}><SweatDrops p={[0, 0, 0]} t={t} /></group>
      {/* arena + Ten/Merlin kecil jauh di bawah */}
      <Ten p={TENP} ry={0.85} expr="grin" t={t} arms={tenArms} />
      <Merlin p={MERP} ry={-0.85} t={t} expr="neutral" />
    </>)}

    {/* ---- crowd terkesiap, peti mati digeser mendekat ---- */}
    {n === 's02' && (<>
      <group position={[28.35, 2.93, -2.55]}><DarkElf p={[0, 0, 0]} ry={0.10} t={t} bow /></group>
      <group position={[22.15, 2.63, -2.35]}><ElfChar p={[0, 0, 0]} ry={0.35} t={t} expr="wow" bow /></group>
      <Coffin p={[lerp(30.9, 29.75, sm(lt / 0.7)), 0, 0.75]} ry={-0.35} />
      <group position={[lerp(31.55, 30.40, sm(lt / 0.7)), 0, 0.45]} rotation={[0, -1.15, 0]}>
        <Mini t={t} phase={0.8} skin="#f1d7b8" cloth="#3e7a5c" hair="#d9c27a" ears="elf" longHair="#d9c27a" still />
      </group>
      <Ten p={TENP} ry={0.85} expr="grin" t={t} arms={tenArms} />
      <Merlin p={MERP} ry={-0.85} t={t} expr="neutral" />
      <MerlinAura p={MERP} t={t} k={0.30} />
    </>)}

    {/* ---- arena: Ten sok yakin -> keringat panik; Merlin aura membesar ---- */}
    {inArena && (<>
      <Ten p={n === 's13' ? [TENP[0] + Math.sin(t * 31) * 0.022, 0, TENP[2]] : TENP}
           ry={n === 's04' || n === 's06' || n === 's13' || n === 's15' ? 0.14 : 0.85}
           expr={tenExpr} t={tenT} lean={n === 's03' ? 0.05 : 0.11}
           bow={n === 's14' ? -0.24 : 0} arms={tenArms} redBlink={redBlink} />
      {(n === 's06' || n === 's13' || n === 's11') &&
        <SweatDrops p={TENP} t={t} big={n === 's13' ? sm(lt / 0.8) : 0} />}
      <Merlin p={n === 's09' ? [27.15, 0, 1.05] : MERP}
              ry={n === 's09' ? 2.75 : n === 's05' || n === 's10' || n === 's14' ? -0.18 : -0.85}
              t={t} expr={n === 's09' || n === 's14' ? 'grin' : 'neutral'}
              snap={n === 's09' ? 0.55 : 0} sip={n === 's10'} />
      <MerlinAura p={n === 's09' ? [27.15, 0, 1.05] : MERP} t={t} k={auraK} />
      {/* peti mati gag menunggu di tepi arena */}
      <Coffin p={[29.75, 0, 0.75]} ry={-0.35} />
      {n === 's12' && <DarkElf p={[28.95, 0, 0.55]} ry={-0.55} t={t} measure />}
      {n === 's03' && (<>
        <ElfChar p={[24.15, 0, -1.95]} ry={0.65} t={t} expr="wow" />
        <DarkElf p={[28.95, 0, -2.05]} ry={-0.70} t={t} />
      </>)}
    </>)}

    {/* ---- ANGLE 5 dutch gerbang terkunci: Ten melirik jalan kabur ---- */}
    {n === 's07' && (<>
      <Ten p={[23.85, 0, -1.55]} ry={0.95} expr="worried" t={t} lean={0.16} arms={tenArms} />
      <SweatDrops p={[23.85, 0, -1.55]} t={t} />
      <group position={[22.15, 2.63, -2.35]}><ElfChar p={[0, 0, 0]} ry={0.55} t={t} expr="neutral" bow /></group>
      <group position={[28.35, 2.93, -2.55]}><DarkElf p={[0, 0, 0]} ry={-0.35} t={t} bow /></group>
      <Merlin p={MERP} ry={-0.85} t={t} expr="neutral" sip />
      <MerlinAura p={MERP} t={t} k={0.85} />
      <Coffin p={[29.75, 0, 0.75]} ry={-0.35} />
    </>)}

    {/* ---- title card ---- */}
    {n === 's16' && (<>
      <mesh position={[0, 2.4, -3.6]}>
        <planeGeometry args={[44, 26]} />
        <meshBasicMaterial color="#07040f" />
      </mesh>
      {Array.from({length: 26}, (_, i) => (
        <Sph key={'titlestar' + i}
             p={[-4.6 + (i % 9) * 1.15 + Math.sin(i * 3.7) * 0.3, 0.6 + Math.floor(i / 9) * 1.9 + Math.cos(i * 2.3) * 0.35, -3.45]}
             r={0.035} c="#ffeeb8" e="#ffdf8a" ei={1.4} />))}
      <Moon p={[2.55, 4.35, -3.35]} r={0.52} />
      <Sign p={[0, 3.62, -3.4]} w={4.4} h={0.72} text="BERSAMBUNG" bg="#07040f" fg="#b8f0c8" />
      <Sign p={[0, 2.72, -3.4]} w={6.4} h={1.30} text="NEVERMORE" bg="#07040f" fg="#ffd76a" />
      <Sign p={[0, 1.82, -3.4]} w={3.6} h={0.60} text="EPISODE 5" bg="#07040f" fg="#b45cff" />
      <Sign p={[0, 1.08, -3.4]} w={6.4} h={0.62} text="TEN VS ARCHMAGE MERLIN" bg="#07040f" fg="#7fd4ff" />
      {/* lingkaran sihir kecil + peti mati gag di bawah judul */}
      <mesh position={[-2.35, 0.42, -3.35]} rotation={[0.4, 0, 0]}>
        <torusGeometry args={[0.42, 0.045, 8, 36]} />
        <meshStandardMaterial color="#57c8ff" emissive="#2288ff" emissiveIntensity={1.4} />
      </mesh>
      <group position={[2.45, -0.55, -3.35]} scale={0.62}><Coffin p={[0, 0, 0]} ry={0.25} /></group>
    </>)}
  </>);
};
export const SetAfter: React.FC<P> = () => null;
