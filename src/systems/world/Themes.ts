import { ENVS } from '../../data/realm';
import { LOOKS, type Look } from './Ground';

export interface Theme {
  /** Set below from the ground table. */
  look: Look; id: string;
  sky: [number, string][]; far: string; mid: string; near: string; haze: string;
  soil: string; deep: string; edge: string; moss: string; mossLit: string; trunk: string;
  ambient: number; fog: number; fogAlpha: number; cave: boolean; eclipse: { x: number; y: number; r: number } | null;
  weather: 'leaves' | 'storm' | 'spores' | 'ash' | 'motes' | 'drizzle' | 'embers' | 'snow' | 'blizzard'; town?: boolean; style?: string; hazard?: 'lava' | 'ice' | 'bog' | 'void'; rays: number; plant: string; ambience: 'forest' | 'rain' | 'cave' | 'wind';
}
type Raw = Omit<Theme, 'look' | 'id'>;
const RAW: Record<string, Raw> = {
  woods: {
    sky: [[0, '#07131f'], [0.4, '#123a45'], [0.72, '#2f7a74'], [1, '#8fc9a4']],
    far: '#2e6e6c', mid: '#174548', near: '#0c2a30', haze: '143,201,170',
    soil: '#1a3a38', deep: '#04090d', edge: '#2d5a50', moss: '#2f6f4d', mossLit: '#7cc47a', trunk: '#103036',
    ambient: 0x6f93a0, fog: 0x9fe0c4, fogAlpha: 0.13, cave: false, eclipse: { x: 860, y: 330, r: 92 }, weather: 'leaves', rays: 0.17, plant: '#5fb07a', ambience: 'forest',
  },
  canopy: {
    sky: [[0, '#060b18'], [0.45, '#1a2b48'], [0.8, '#3f5f7d'], [1, '#86a5ad']],
    far: '#37546c', mid: '#1c3349', near: '#0e1f30', haze: '134,165,185',
    soil: '#2a3640', deep: '#05080e', edge: '#4a5a60', moss: '#3a6458', mossLit: '#86bba0', trunk: '#152a3a',
    ambient: 0x7486a4, fog: 0x9db8d8, fogAlpha: 0.15, cave: false, eclipse: { x: 700, y: 300, r: 120 }, weather: 'storm', rays: 0.05, plant: '#64a08c', ambience: 'rain',
  },
  burrow: {
    sky: [[0, '#04060c'], [0.5, '#0b1a26'], [1, '#12303a']],
    far: '#15343f', mid: '#0d222d', near: '#07141c', haze: '60,140,150',
    soil: '#22303a', deep: '#030508', edge: '#3d5560', moss: '#2a5a62', mossLit: '#5fc4c0', trunk: '#0b1a22',
    ambient: 0x5a7086, fog: 0x4fb8b0, fogAlpha: 0.1, cave: true, eclipse: null, weather: 'spores', rays: 0, plant: '#4fd0c0', ambience: 'cave',
  },
  clearing: {
    sky: [[0, '#0b0a1c'], [0.4, '#2b2348'], [0.75, '#8a4a5c'], [1, '#e0a070']],
    far: '#6d3f58', mid: '#38264a', near: '#1a1630', haze: '224,150,120',
    soil: '#2c2a40', deep: '#06060e', edge: '#54466a', moss: '#5a4a6a', mossLit: '#c89a7c', trunk: '#221c38',
    ambient: 0x9a86a0, fog: 0xf0a888, fogAlpha: 0.12, cave: false, eclipse: { x: 640, y: 330, r: 150 }, weather: 'ash', rays: 0.1, plant: '#a87f8a', ambience: 'forest',
  },
  village: {
    sky: [[0, '#080c17'], [0.42, '#1c2943'], [0.74, '#505c70'], [1, '#d9bd84']],
    far: '#3c4a60', mid: '#222d43', near: '#111927', haze: '217,189,132',
    soil: '#34353e', deep: '#06070c', edge: '#5d5b5c', moss: '#59563f', mossLit: '#b5a26a', trunk: '#1a2132',
    ambient: 0xbcc0d0, fog: 0xd8c8a0, fogAlpha: 0.13, cave: false, eclipse: { x: 880, y: 300, r: 104 }, weather: 'ash', town: true, rays: 0.06, plant: '#c9a95c', ambience: 'wind',
  },
  roofs: {
    sky: [[0, '#070a14'], [0.4, '#1f2440'], [0.75, '#5a4f6e'], [1, '#c08a72']],
    far: '#454460', mid: '#272842', near: '#141627', haze: '200,150,130',
    soil: '#3a3440', deep: '#07060c', edge: '#665766', moss: '#4a4a58', mossLit: '#a08a9c', trunk: '#1d1c30',
    ambient: 0xa6a6c2, fog: 0xc0a8b8, fogAlpha: 0.15, cave: false, eclipse: { x: 660, y: 260, r: 134 }, weather: 'drizzle', town: true, rays: 0.05, plant: '#a893b0', ambience: 'wind',
  },
  cellar: {
    sky: [[0, '#050608'], [0.5, '#141814'], [1, '#2a2c1c']],
    far: '#2a2e22', mid: '#191d18', near: '#0c0f0d', haze: '170,160,90',
    soil: '#33342e', deep: '#040504', edge: '#5a594a', moss: '#3f4a34', mossLit: '#8f9a5c', trunk: '#12140f',
    ambient: 0x747e78, fog: 0xa8a870, fogAlpha: 0.09, cave: true, eclipse: null, weather: 'spores', rays: 0, plant: '#a8b05c', ambience: 'cave',
  },
  chapel: {
    sky: [[0, '#0e070c'], [0.4, '#3a1c28'], [0.75, '#96503a'], [1, '#f4bd68']],
    far: '#6e3c38', mid: '#3a2230', near: '#1a111c', haze: '244,180,110',
    soil: '#38302e', deep: '#08060a', edge: '#6e5a4c', moss: '#5a4636', mossLit: '#d0a468', trunk: '#241822',
    ambient: 0xa08c88, fog: 0xf0c080, fogAlpha: 0.12, cave: false, eclipse: { x: 640, y: 320, r: 160 }, weather: 'ash', town: true, rays: 0.12, plant: '#c89058', ambience: 'wind',
  },
  deep: {
    sky: [[0, '#04050f'], [0.5, '#101a3a'], [1, '#2a2f6e']], far: '#283a78', mid: '#18204c', near: '#0a0e26', haze: '120,150,255',
    soil: '#2a2f4c', deep: '#04040c', edge: '#4f5a8c', moss: '#35508a', mossLit: '#8fb4ff', trunk: '#10142e',
    ambient: 0x68749c, fog: 0x7a90f0, fogAlpha: 0.1, cave: true, style: 'crystal', eclipse: null, weather: 'spores', rays: 0, plant: '#a88cff', ambience: 'cave',
  },
  maw: {
    sky: [[0, '#0a0408'], [0.5, '#2c1024'], [1, '#6a2440']], far: '#5e2444', mid: '#36162e', near: '#180a18', haze: '255,120,150',
    soil: '#3a2434', deep: '#080308', edge: '#7a4860', moss: '#7a3452', mossLit: '#ff9ab0', trunk: '#200e1c',
    ambient: 0x8a6a80, fog: 0xff90a8, fogAlpha: 0.1, cave: true, style: 'crystal', eclipse: null, weather: 'spores', rays: 0, plant: '#ff8ca0', ambience: 'cave',
  },
  ruins: {
    sky: [[0, '#0c1a24'], [0.4, '#1f4a50'], [0.75, '#7a9a78'], [1, '#f0dc9c']], far: '#5c7a70', mid: '#33504e', near: '#182a2e', haze: '236,220,160',
    soil: '#4a4c44', deep: '#0a0c0c', edge: '#8c8c78', moss: '#5c7a4c', mossLit: '#c4d88a', trunk: '#24383a',
    ambient: 0xa6b0a8, fog: 0xf0e4b0, fogAlpha: 0.12, cave: false, style: 'ruin', eclipse: { x: 840, y: 280, r: 96 }, weather: 'motes', rays: 0.16, plant: '#d8c878', ambience: 'wind',
  },
  archive: {
    sky: [[0, '#0a0c12'], [0.5, '#22303a'], [1, '#6a6a50']], far: '#4a564e', mid: '#2a363a', near: '#12191e', haze: '220,200,140',
    soil: '#42423e', deep: '#07080a', edge: '#7e7a66', moss: '#4e5e44', mossLit: '#b0b878', trunk: '#1a2428',
    ambient: 0x848c8c, fog: 0xe0d0a0, fogAlpha: 0.1, cave: false, style: 'ruin', eclipse: null, weather: 'motes', rays: 0.12, plant: '#d0b868', ambience: 'cave',
  },
  sanctum: {
    sky: [[0, '#081018'], [0.4, '#1c3a5a'], [0.75, '#5a9aa8'], [1, '#e8f4d0']], far: '#4a7a8a', mid: '#264858', near: '#102430', haze: '190,235,230',
    soil: '#444e54', deep: '#070a0e', edge: '#86a0a4', moss: '#4a7a78', mossLit: '#b8f0e0', trunk: '#1c323c',
    ambient: 0x9cb0b8, fog: 0xc0f0f0, fogAlpha: 0.12, cave: false, style: 'ruin', eclipse: { x: 640, y: 300, r: 140 }, weather: 'motes', rays: 0.14, plant: '#90e0d8', ambience: 'wind',
  },
  dusk: {
    sky: [[0, '#030308'], [0.45, '#180f30'], [0.8, '#4a1f5e'], [1, '#c0508a']], far: '#4a2a68', mid: '#2a1844', near: '#110a22', haze: '210,110,190',
    soil: '#2c2438', deep: '#040309', edge: '#64508a', moss: '#4a3470', mossLit: '#c890ff', trunk: '#180f2a',
    ambient: 0x8478a8, fog: 0xc080e0, fogAlpha: 0.14, cave: false, style: 'void', eclipse: { x: 760, y: 280, r: 128 }, weather: 'motes', rays: 0.05, plant: '#c878ff', ambience: 'wind',
  },
  eclipse: {
    sky: [[0, '#020206'], [0.45, '#1c0a22'], [0.8, '#7a1c4c'], [1, '#ff8a70']], far: '#6a2450', mid: '#38143a', near: '#160820', haze: '255,120,140',
    soil: '#30202e', deep: '#050207', edge: '#7a4a6a', moss: '#6a2c56', mossLit: '#ff9ac0', trunk: '#200e24',
    ambient: 0xa07c98, fog: 0xff90b0, fogAlpha: 0.12, cave: false, style: 'void', eclipse: { x: 640, y: 320, r: 190 }, weather: 'ash', rays: 0.08, plant: '#ff80b8', ambience: 'wind',
  },
  moonwell: {
    sky: [[0, '#050818'], [0.5, '#15214a'], [1, '#3d5a9a']],
    far: '#31498a', mid: '#1c2a5a', near: '#0e1636', haze: '140,170,255',
    soil: '#28305a', deep: '#04050e', edge: '#55639a', moss: '#4a5fa0', mossLit: '#a8c0ff', trunk: '#141c40',
    ambient: 0x6c78a8, fog: 0xa0b8ff, fogAlpha: 0.13, cave: true, eclipse: null, weather: 'motes', rays: 0.12, plant: '#8fb0ff', ambience: 'cave',
  },
};

const mix = (a: string, b: string, k: number) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
/** Chapters 2 to 5 take their palettes from the environment data. */
for (const e of ENVS) {
  const [s0, s1, s2, s3] = e.sky, [soil, moss, lit, plant] = e.ground;
  RAW[e.id] = { sky: [[0, s0], [0.4, s1], [0.75, s2], [1, s3]], far: mix(s1, s2, 0.55), mid: mix(s0, s1, 0.75), near: mix(s0, s1, 0.28), haze: e.haze, soil, deep: mix(s0, '#000000', 0.55), edge: mix(soil, s3, 0.35), moss, mossLit: lit, trunk: mix(s0, s1, 0.4), ambient: e.ambient, fog: parseInt(mix(s2, s3, 0.6).slice(1), 16), fogAlpha: e.style === 'swamp' ? 0.18 : 0.12, cave: !!e.cave, eclipse: e.eclipse ? { x: e.eclipse[0], y: e.eclipse[1], r: e.eclipse[2] } : null, weather: e.weather as Theme['weather'], town: e.style === 'town', style: e.style, hazard: e.hazard, rays: e.eclipse ? 0.08 : 0, plant, ambience: e.cave ? 'cave' : e.weather === 'storm' ? 'rain' : 'wind' };
}
export const THEMES = Object.fromEntries(Object.entries(RAW).map(([id, t]) => [id, { ...t, id, look: LOOKS[id] ?? LOOKS.woods }])) as Record<string, Theme>;
