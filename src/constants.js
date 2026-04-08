// ─── Constantes de visualizacion ───
export const HOURS = Array.from({length:24}, (_,i) => String(i).padStart(2,'0') + ':00');
export const TYPE_ORDER = ['Termica', 'Hidro Embalse', 'Hidro Pasada', 'Eolica', 'Solar', 'BESS'];
export const TYPE_COLORS = {
  'Termica':       {bg:'rgba(239,154,154,0.55)', border:'#ef9a9a'},
  'Hidro Embalse': {bg:'rgba(206,147,216,0.55)', border:'#ce93d8'},
  'Hidro Pasada':  {bg:'rgba(79,195,247,0.55)',  border:'#4fc3f7'},
  'Eolica':        {bg:'rgba(129,199,132,0.55)', border:'#81c784'},
  'Solar':         {bg:'rgba(255,213,79,0.55)',   border:'#ffd54f'},
  'BESS':          {bg:'rgba(128,203,196,0.55)',  border:'#80cbc4'},
};
export const PLANT_COLORS = ['#4fc3f7','#81c784','#ffd54f','#ce93d8','#ef9a9a','#80cbc4','#ffab91','#a5d6a7','#90caf9','#f48fb1','#b39ddb','#fff59d','#80deea','#c5e1a5','#ffcc80','#e6ee9c'];
export const TYPE_CLASSES = { 'Hidro Embalse':'hydro-e', 'Hidro Pasada':'hydro-p', 'Eolica':'wind', 'Solar':'solar', 'Termica':'thermal', 'BESS':'bess' };

// ─── Portfolio Colbun S.A. ───
// Fuentes verificadas: colbun.cl/nuestras-energias (abril 2026), Wikipedia: Colbun (empresa)

// Pmax por unidad (MW nominales verificados)
export const PMAX = {
  // ── Hidro Embalse — 4 centrales, 1064.8 MW ──
  'COLBUN':474, 'COLBUN1':237, 'COLBUN2':237,
  'MACHICURA':95, 'MACHICURA1':47.5, 'MACHICURA2':47.5,
  'ANGOSTURA':323.8, 'ANGOSTURA1':108, 'ANGOSTURA2':108, 'ANGOSTURA3':107.8,
  'CANUTILLAR':172, 'CANUTILLAR1':86, 'CANUTILLAR2':86,

  // ── Hidro Pasada — 12 centrales, 558.9 MW ──
  'RUCUE':178.4,
  'QUILLECO':70.8,
  'HORNITOS':61, 'CHHORNITOS':61,
  'BLANCO':53,
  'LOSQUILOS':39.9,
  'LAMINA':37,
  'SANIGNACIO':37,
  'JUNCAL':29.2,
  'CHACABUQUITO':25.7,
  'CHIBURGO':19.5,
  'SANCLEMENTE':5.9,
  'JUNCALITO':1.5,

  // ── Eolica — 3 parques ──
  'PESANJUAN':185,
  'PETOTORAL':46,
  'PEHORIZONTESUR':204,
  'PEHORIZONTENORTE':204,
  'PEHORIZONTE':408,

  // ── Solar — 3 plantas confirmadas ──
  'PFVDIEGOALMAGROSUR':230, 'DIEGOALMAGROSUR':230,
  'PFVOVEJERIA':9, 'OVEJERIA':9,
  'PFVMACHICURA':9,

  // ── Termica — 6 centrales, 1593.2 MW ──
  'NEHUENCO1':368,
  'NEHUENCO2':398,
  'NEHUENCO9B':108, 'NEHUENCOIII':108, 'NEHUENCO3':108,
  'NEHUENCO':874,
  'CANDELARIA':274.2, 'CANDELARIA1':137.1, 'CANDELARIA2':137.1,
  'ANTILHUE':103, 'ANTILHUE1':51.5, 'ANTILHUE2':51.5,
  'SANTAMARIA':342,
  'LOSPINOS':100,

  // ── BESS ──
  'BESSDAS':0, 'BESSDIEGOALMAGRO':0, 'BESS':0,
};

// ─── Centrales de Embalse — Definicion ───
// Una central de embalse es una hidroelectrica que cuenta con un
// embalse (represa) para almacenar agua y regular su generacion.
// A diferencia de las centrales de pasada (run-of-river), las de
// embalse pueden acumular agua y despachar energia cuando el
// sistema lo requiere, lo que las hace estrategicas para la
// regulacion del SEN.
//
// Colbun opera 4 centrales de embalse con un total de 1064.8 MW:
//   - Colbun (474 MW) — embalse del rio Maule, 1985
//   - Machicura (95 MW) — aguas abajo de Colbun, 1985
//   - Angostura (323.8 MW) — rio Biobio, 2014
//   - Canutillar (172 MW) — rio Chamiza/lago Chapo, 1990
//
// Caracteristicas que definen una central de embalse:
//   1. Posee una presa que forma un embalse con volumen regulable
//   2. Tiene cota de operacion (nivel del agua) con rango min/max
//   3. Puede almacenar energia potencial (agua) para despacho diferido
//   4. Su generacion depende del volumen embalsado y los afluentes

export const RESERVOIR_INFO = {
  COLBUN: {
    nombre: 'Colbun',
    pmax_mw: 474,
    unidades: 2,
    rio: 'Maule',
    comuna: 'Colbun',
    anno: 1985,
    cota_min: 390,
    cota_max: 435,
    volumen_hm3: 1544,
    tipo_presa: 'Tierra',
    altura_presa_m: 116,
    descripcion: 'Principal embalse del complejo Maule — regulacion estacional',
  },
  MACHICURA: {
    nombre: 'Machicura',
    pmax_mw: 95,
    unidades: 2,
    rio: 'Maule',
    comuna: 'Colbun',
    anno: 1985,
    cota_min: 250,
    cota_max: 260,
    volumen_hm3: 55,
    tipo_presa: 'Tierra',
    altura_presa_m: 30,
    descripcion: 'Contraembalse aguas abajo de Colbun — regulacion diaria',
  },
  ANGOSTURA: {
    nombre: 'Angostura',
    pmax_mw: 323.8,
    unidades: 3,
    rio: 'Biobio',
    comuna: 'Santa Barbara / Quilaco',
    anno: 2014,
    cota_min: 300,
    cota_max: 342,
    volumen_hm3: 242,
    tipo_presa: 'Hormigon RCC',
    altura_presa_m: 61,
    descripcion: 'Central mas nueva — 3 unidades Francis en rio Biobio',
  },
  CANUTILLAR: {
    nombre: 'Canutillar',
    pmax_mw: 172,
    unidades: 2,
    rio: 'Chamiza (lago Chapo)',
    comuna: 'Cochamo',
    anno: 1990,
    cota_min: 218,
    cota_max: 242,
    volumen_hm3: 890,
    tipo_presa: 'Tierra',
    altura_presa_m: 58,
    descripcion: 'Aprovecha lago Chapo natural — gran capacidad de regulacion',
  },
};

// Extraer solo cotas para compatibilidad
export const RESERVOIR_CAPS = Object.fromEntries(
  Object.entries(RESERVOIR_INFO).map(([k, v]) => [k, [v.cota_min, v.cota_max]])
);

// ─── Chart.js shared config ───
export const TOOLTIP_BASE = { backgroundColor:'#1a2a44', borderColor:'#1e3a5f', borderWidth:1, titleFont:{size:12}, bodyFont:{size:11}, padding:10 };
export const LEGEND_BOTTOM = { position:'bottom', labels:{boxWidth:14,padding:12,font:{size:11}} };
export const X_SCALE = { grid:{display:false}, ticks:{font:{size:10},maxRotation:0} };

export function makeYScale(unit, opts) {
  return Object.assign({ beginAtZero:true, grid:{color:'rgba(30,58,95,0.3)'}, title:{display:true,text:unit,font:{size:11,weight:'600'}}, ticks:{font:{size:11},padding:6,callback:v=>v.toLocaleString('es-CL')} }, opts||{});
}
