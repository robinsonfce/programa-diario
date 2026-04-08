import { PMAX } from './constants.js';

// ─── Nombres exactos verificados contra colbun.cl y Wikipedia ───
const COLBUN_EXACT = new Set([
  // Hidro Embalse
  'COLBUN','COLBUN1','COLBUN2',
  'MACHICURA','MACHICURA1','MACHICURA2',
  'ANGOSTURA','ANGOSTURA1','ANGOSTURA2','ANGOSTURA3',
  'CANUTILLAR','CANUTILLAR1','CANUTILLAR2',
  // Hidro Pasada
  'RUCUE','QUILLECO','HORNITOS','CHHORNITOS','BLANCO',
  'LOSQUILOS','LAMINA','SANIGNACIO','JUNCAL','JUNCALITO',
  'CHACABUQUITO','CHIBURGO','SANCLEMENTE',
  // Eolica
  'PESANJUAN','PETOTORAL','PEHORIZONTE','PEHORIZONTESUR','PEHORIZONTENORTE',
  // Solar
  'PFVDIEGOALMAGROSUR','DIEGOALMAGROSUR','PFVOVEJERIA','OVEJERIA','PFVMACHICURA',
  // Termica
  'NEHUENCO','NEHUENCO1','NEHUENCO2','NEHUENCO9B','NEHUENCOIII','NEHUENCO3',
  'CANDELARIA','CANDELARIA1','CANDELARIA2',
  'ANTILHUE','ANTILHUE1','ANTILHUE2',
  'SANTAMARIA','LOSPINOS',
  // BESS
  'BESSDAS','BESSDIEGOALMAGRO','BESS',
]);

// Keywords para match por contenido
const COLBUN_KEYWORDS = [
  'COLBUN','MACHICURA','ANGOSTURA','CANUTILLAR',
  'RUCUE','QUILLECO','CHACABUQUITO','CHIBURGO','JUNCAL',
  'LOSQUILOS','LAMINA','SANIGNACIO','SANCLEMENTE',
  'DIEGOALMAGRO','OVEJERIA',
  'NEHUENCO','CANDELARIA','ANTILHUE','SANTAMARIA','LOSPINOS',
  'BESS',
];

// Keywords ambiguas — solo matchear con contexto adicional
// CTH = Central Termica Hornitos (carbon, no es Colbun)
// CAR = carbon, DIESEL = diesel — descartar si tiene sufijo de combustible
const COLBUN_AMBIGUOUS = {
  'HORNITOS': name => /^(CH|PE|PFV)/.test(name) || (!/TERM|GAS|DIESEL|CTH|CAR/.test(name) && !/LLANOS/.test(name)),
  'BLANCO':   name => !/PUNTA|CABO|CERRO|LLANOS/.test(name) && !/DIESEL|GAS|CAR/.test(name),
  'HORIZONTE': name => /^PE/.test(name),
  'TOTORAL':  name => /^PE/.test(name),
  'SANJUAN':  name => /^PE/.test(name),
};

function normalizeName(name) {
  return name.trim()
    .replace(/[\s\-_.()]+/g, '')
    .replace(/^C\./i, '')
    .replace(/^Central/i, '')
    .toUpperCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

export function classifyPlant(name) {
  const ns = normalizeName(name);

  if (/BESS/.test(ns)) return 'BESS';

  // Solar — 3 plantas confirmadas
  if (/^PFV/.test(ns)) return 'Solar';
  if (/MACHICURA/.test(ns) && /SOLAR/.test(ns)) return 'Solar';
  if (/DIEGOALMAGRO/.test(ns)) return 'Solar';
  if (/^DAS$/.test(ns)) return 'Solar';
  if (/OVEJERIA/.test(ns)) return 'Solar';

  // Eolica — 3 parques
  if (/^PE/.test(ns) && /SANJUAN|TOTORAL|HORIZONTE/.test(ns)) return 'Eolica';
  if (/^PE[^A-Z]/.test(name.trim().toUpperCase())) return 'Eolica';

  // Hidro Embalse — 4 centrales
  if (/COLBUN/.test(ns)) return 'Hidro Embalse';
  if (/MACHICURA/.test(ns)) return 'Hidro Embalse';
  if (/ANGOSTURA/.test(ns)) return 'Hidro Embalse';
  if (/CANUTILLAR/.test(ns)) return 'Hidro Embalse';

  // Hidro Pasada — 12 centrales
  if (/RUCUE/.test(ns)) return 'Hidro Pasada';
  if (/QUILLECO/.test(ns)) return 'Hidro Pasada';
  if (/HORNITOS/.test(ns)) return 'Hidro Pasada';
  if (/BLANCO/.test(ns)) return 'Hidro Pasada';
  if (/LOSQUILOS|QUILOS/.test(ns)) return 'Hidro Pasada';
  if (/LAMINA/.test(ns)) return 'Hidro Pasada';
  if (/SANIGNACIO/.test(ns)) return 'Hidro Pasada';
  if (/JUNCAL/.test(ns)) return 'Hidro Pasada';
  if (/CHACABUQUITO/.test(ns)) return 'Hidro Pasada';
  if (/CHIBURGO/.test(ns)) return 'Hidro Pasada';
  if (/SANCLEMENTE/.test(ns)) return 'Hidro Pasada';

  // Termica — 6 centrales
  if (/NEHUENCO/.test(ns)) return 'Termica';
  if (/CANDELARIA/.test(ns)) return 'Termica';
  if (/ANTILHUE/.test(ns)) return 'Termica';
  if (/SANTAMARIA/.test(ns)) return 'Termica';
  if (/LOSPINOS/.test(ns)) return 'Termica';

  return 'Termica';
}

let logFilterRejects = false;
export function setLogFilterRejects(v) { logFilterRejects = v; }

export function isColbunPlant(name) {
  const norm = normalizeName(name);

  // PFV/PE deben evaluarse ANTES que keywords, porque
  // PFV-CANDELARIA no es de Colbun aunque "CANDELARIA" sea keyword
  if (/^PFV/.test(norm)) {
    return /DIEGOALMAGRO|OVEJERIA|MACHICURA/.test(norm);
  }

  if (/^PE/.test(norm)) {
    return /SANJUAN|TOTORAL|HORIZONTE/.test(norm);
  }

  if (COLBUN_EXACT.has(norm)) return true;

  for (const kw of COLBUN_KEYWORDS) {
    if (norm.includes(kw)) return true;
  }

  for (const [kw, check] of Object.entries(COLBUN_AMBIGUOUS)) {
    if (norm.includes(kw) && check(norm)) return true;
  }

  if (logFilterRejects) console.log('[FILTRO] Descartada:', name, '→', norm);
  return false;
}

export function normalizePlantName(raw) {
  return raw.trim()
    .replace(/\s+/g, '')
    .replace(/^C\.\s*/i, '')
    .replace(/^Central\s*/i, '')
    .toUpperCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

export function getPmax(name) {
  const norm = normalizeName(name);

  if (PMAX[norm]) return PMAX[norm];

  for (const [k,v] of Object.entries(PMAX)) {
    const kn = k.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    if (norm === kn) return v;
  }

  const sorted = Object.entries(PMAX).sort((a,b) => b[0].length - a[0].length);
  for (const [k,v] of sorted) {
    const kn = k.replace(/[\s\-_.()]+/g, '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    if (norm.includes(kn) || kn.includes(norm)) return v;
  }

  console.warn('[PMAX] No encontrado para:', name, '→', norm);
  return 0;
}
