export type Lang = 'bn' | 'en';
export type LabModule = 'solids' | 'liquids' | 'gases';
export type SolidView = 'comparator' | 'bimetallic' | 'railway';
export type SolidGeometry = 'rod' | 'plate' | 'cube';
export type LiquidStage = 0 | 1 | 2;

export interface SolidMaterial {
  id: string;
  name: Record<Lang, string>;
  symbol: string;
  alpha: number; // K^-1
  alphaDisplay: string; // coefficient before 10^-6
  baseColors: [string, string, string]; // gradient stops
  stroke: string;
  textColor: string;
}

export const SOLID_MATERIALS: SolidMaterial[] = [
  {
    id: 'copper',
    name: { bn: 'তামা (Copper)', en: 'Copper' },
    symbol: 'Cu',
    alpha: 16.7e-6,
    alphaDisplay: '16.7',
    baseColors: ['#c26b42', '#e89b6e', '#9a4722'],
    stroke: '#7c2d12',
    textColor: '#9a3412',
  },
  {
    id: 'brass',
    name: { bn: 'পিতল (Brass)', en: 'Brass' },
    symbol: 'CuZn',
    alpha: 19.0e-6,
    alphaDisplay: '19.0',
    baseColors: ['#b58927', '#ecc65f', '#8f6714'],
    stroke: '#713f12',
    textColor: '#854d0e',
  },
  {
    id: 'aluminum',
    name: { bn: 'অ্যালুমিনিয়াম (Aluminum)', en: 'Aluminum' },
    symbol: 'Al',
    alpha: 23.0e-6,
    alphaDisplay: '23.0',
    baseColors: ['#94a3b8', '#e2e8f0', '#64748b'],
    stroke: '#334155',
    textColor: '#334155',
  },
  {
    id: 'steel',
    name: { bn: 'ইস্পাত (Steel)', en: 'Steel' },
    symbol: 'Fe-C',
    alpha: 11.5e-6,
    alphaDisplay: '11.5',
    baseColors: ['#475569', '#94a3b8', '#334155'],
    stroke: '#1e293b',
    textColor: '#1e293b',
  },
  {
    id: 'pyrex',
    name: { bn: 'পাইরেক্স কাচ (Pyrex)', en: 'Pyrex Glass' },
    symbol: 'SiO₂',
    alpha: 3.2e-6,
    alphaDisplay: '3.2',
    baseColors: ['#bae6fd', '#e0f2fe', '#7dd3fc'],
    stroke: '#0369a1',
    textColor: '#0369a1',
  },
];

export interface BimetallicPair {
  id: string;
  label: Record<Lang, string>;
  topName: Record<Lang, string>;
  botName: Record<Lang, string>;
  alphaTop: number;
  alphaBot: number;
  topColors: [string, string];
  botColors: [string, string];
}

export const BIMETALLIC_PAIRS: BimetallicPair[] = [
  {
    id: 'brass-steel',
    label: { bn: 'পিতল + ইস্পাত', en: 'Brass + Steel' },
    topName: { bn: 'পিতল (Brass)', en: 'Brass' },
    botName: { bn: 'ইস্পাত (Steel)', en: 'Steel' },
    alphaTop: 19.0e-6,
    alphaBot: 11.0e-6,
    topColors: ['#e5b94c', '#b58927'],
    botColors: ['#94a3b8', '#475569'],
  },
  {
    id: 'brass-invar',
    label: { bn: 'পিতল + ইনভার', en: 'Brass + Invar' },
    topName: { bn: 'পিতল (Brass)', en: 'Brass' },
    botName: { bn: 'ইনভার (Invar)', en: 'Invar' },
    alphaTop: 19.0e-6,
    alphaBot: 1.2e-6,
    topColors: ['#e5b94c', '#b58927'],
    botColors: ['#64748b', '#334155'],
  },
  {
    id: 'aluminum-steel',
    label: { bn: 'অ্যালুমিনিয়াম + ইস্পাত', en: 'Aluminum + Steel' },
    topName: { bn: 'অ্যালুমিনিয়াম', en: 'Aluminum' },
    botName: { bn: 'ইস্পাত (Steel)', en: 'Steel' },
    alphaTop: 23.0e-6,
    alphaBot: 11.5e-6,
    topColors: ['#e2e8f0', '#94a3b8'],
    botColors: ['#64748b', '#334155'],
  },
];

export interface LiquidSubstance {
  id: string;
  name: Record<Lang, string>;
  formula: string;
  gammaR: number; // Real volume expansion coefficient K^-1
  colorTop: string;
  colorMid: string;
  colorDeep: string;
  meniscusType: 'concave' | 'convex';
}

export const LIQUID_SUBSTANCES: LiquidSubstance[] = [
  {
    id: 'water',
    name: { bn: 'পানি (Water)', en: 'Water' },
    formula: 'H₂O',
    gammaR: 2.1e-4,
    colorTop: '#38bdf8',
    colorMid: '#0284c7',
    colorDeep: '#0369a1',
    meniscusType: 'concave',
  },
  {
    id: 'mercury',
    name: { bn: 'পারদ (Mercury)', en: 'Mercury' },
    formula: 'Hg',
    gammaR: 1.82e-4,
    colorTop: '#e2e8f0',
    colorMid: '#94a3b8',
    colorDeep: '#475569',
    meniscusType: 'convex',
  },
  {
    id: 'ethanol',
    name: { bn: 'ইথানল (Ethanol)', en: 'Ethanol' },
    formula: 'C₂H₅OH',
    gammaR: 1.12e-3,
    colorTop: '#fbbf24',
    colorMid: '#d97706',
    colorDeep: '#b45309',
    meniscusType: 'concave',
  },
  {
    id: 'glycerin',
    name: { bn: 'গ্লিসারিন (Glycerin)', en: 'Glycerin' },
    formula: 'C₃H₈O₃',
    gammaR: 5.0e-4,
    colorTop: '#34d399',
    colorMid: '#059669',
    colorDeep: '#047857',
    meniscusType: 'concave',
  },
];

export interface ContainerMaterial {
  id: string;
  name: Record<Lang, string>;
  gammaG: number; // Container volume expansion coefficient K^-1
  glassTint: string;
  glassStroke: string;
}

export const CONTAINER_MATERIALS: ContainerMaterial[] = [
  {
    id: 'soda-glass',
    name: { bn: 'সাধারণ সোডা কাচ', en: 'Ordinary Soda Glass' },
    gammaG: 2.7e-5,
    glassTint: 'rgba(186, 230, 253, 0.34)',
    glassStroke: '#0284c7',
  },
  {
    id: 'pyrex-glass',
    name: { bn: 'পাইরেক্স কাচ', en: 'Pyrex Glass' },
    gammaG: 9.6e-6,
    glassTint: 'rgba(224, 242, 254, 0.28)',
    glassStroke: '#0369a1',
  },
  {
    id: 'copper-vessel',
    name: { bn: 'তামার পাত্র', en: 'Copper Vessel' },
    gammaG: 5.01e-5,
    glassTint: 'rgba(234, 154, 108, 0.28)',
    glassStroke: '#b45309',
  },
];

export interface GasSubstance {
  id: string;
  name: Record<Lang, string>;
  formula: string;
  molarMass: number; // g/mol (visual speed scaling nuance while ideal gas expansion gamma_p stays identical)
  particleColor: string;
  particleCore: string;
  radius: number;
}

export const GAS_SUBSTANCES: GasSubstance[] = [
  {
    id: 'air',
    name: { bn: 'বায়ু (Air)', en: 'Air (N₂/O₂)' },
    formula: 'N₂ · O₂',
    molarMass: 28.97,
    particleColor: '#0284c7',
    particleCore: '#bae6fd',
    radius: 4.2,
  },
  {
    id: 'oxygen',
    name: { bn: 'অক্সিজেন (O₂)', en: 'Oxygen (O₂)' },
    formula: 'O₂',
    molarMass: 32.0,
    particleColor: '#dc2626',
    particleCore: '#fecaca',
    radius: 4.5,
  },
  {
    id: 'helium',
    name: { bn: 'হিলিয়াম (He)', en: 'Helium (He)' },
    formula: 'He',
    molarMass: 4.0,
    particleColor: '#059669',
    particleCore: '#a7f3d0',
    radius: 3.4,
  },
  {
    id: 'co2',
    name: { bn: 'কার্বন ডাই-অক্সাইড', en: 'Carbon Dioxide (CO₂)' },
    formula: 'CO₂',
    molarMass: 44.01,
    particleColor: '#7c3aed',
    particleCore: '#ddd6fe',
    radius: 5.0,
  },
];

export const ABSOLUTE_ZERO_C = -273.15;
export const GAMMA_P_UNIVERSAL = 1 / 273.15; // ≈ 3.66099e-3 K^-1

export function formatSci(val: number, decimals = 2): string {
  if (val === 0) return '0.00';
  const exp = Math.floor(Math.log10(Math.abs(val)));
  const mantissa = val / Math.pow(10, exp);
  const supMap: Record<string, string> = {
    '-': '⁻',
    '0': '⁰',
    '1': '¹',
    '2': '²',
    '3': '³',
    '4': '⁴',
    '5': '⁵',
    '6': '⁶',
    '7': '⁷',
    '8': '⁸',
    '9': '⁹',
  };
  const expStr = String(exp)
    .split('')
    .map((c) => supMap[c] ?? c)
    .join('');
  return `${mantissa.toFixed(decimals)} × 10${expStr}`;
}

export const UI_TEXT = {
  studioTitle: {
    bn: 'কঠিন, তরল ও গ্যাসের তাপীয় প্রসারণ স্টুডিও',
    en: 'Thermal Expansion of Solids, Liquids & Gases Studio',
  },
  tabs: {
    solids: {
      bn: 'মডিউল ১: কঠিন প্রসারণ ও দ্বিধাতব পাত',
      en: 'Module 1: Solid Expansion & Bimetallic',
    },
    liquids: {
      bn: 'মডিউল ২: তরলের প্রকৃত ও আপাত প্রসারণ',
      en: 'Module 2: Real vs Apparent Liquid',
    },
    gases: {
      bn: 'মডিউল ৩: স্থির চাপে গ্যাসের প্রসারণ',
      en: 'Module 3: Isobaric Gas & Charles’s Law',
    },
  },
  reset: { bn: 'রিসেট', en: 'Reset' },
  langSwitch: { bn: 'English', en: 'বাংলা' },
  controlsTitle: { bn: 'পরীক্ষণ নিয়ন্ত্রণ প্যানেল', en: 'Experiment Controls' },
  telemetryTitle: { bn: 'লাইভ বিশ্লেষণ ও সমীকরণ', en: 'Live Telemetry & Equations' },
};
