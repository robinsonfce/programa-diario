import { Chart } from 'chart.js/auto';
import * as XLSX from 'xlsx';
import {
  HOURS, TYPE_ORDER, TYPE_COLORS, PLANT_COLORS, TYPE_CLASSES,
  RESERVOIR_CAPS, RESERVOIR_INFO, TOOLTIP_BASE, LEGEND_BOTTOM, X_SCALE, makeYScale
} from './constants.js';
import { getPmax } from './filter.js';

// ─── Formateo numerico consistente ───
// Separador de miles con punto, decimal con coma (formato chileno)
// Maximo 1 decimal, hasta 3 si el numero es pequeno
function fmt(n, maxDec = 1) {
  if (n === null || n === undefined || isNaN(n)) return '—';
  const abs = Math.abs(n);
  // Determinar decimales: hasta 3 si <1, hasta 1 si <10000, 0 si grande
  let dec = 0;
  if (abs < 1 && abs > 0) dec = Math.min(maxDec, 3);
  else if (abs < 100) dec = Math.min(maxDec, 1);
  else dec = 0;
  return n.toLocaleString('es-CL', { minimumFractionDigits: 0, maximumFractionDigits: dec });
}

// Para tooltips — siempre 1 decimal
function fmt1(n) {
  if (isNaN(n)) return '—';
  return n.toLocaleString('es-CL', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

// ─── Chart.js defaults ───
Chart.defaults.color = '#78909c';
Chart.defaults.borderColor = 'rgba(30,58,95,0.5)';
Chart.defaults.font.family = "'Segoe UI', system-ui, sans-serif";
Chart.defaults.font.size = 11;

const charts = {};

function destroyAndCreate(canvasId, config) {
  if (charts[canvasId]) charts[canvasId].destroy();
  const el = document.getElementById(canvasId);
  if (!el) return;
  charts[canvasId] = new Chart(el.getContext('2d'), config);
}

export function destroyAllCharts() {
  Object.values(charts).forEach(c => c.destroy());
  Object.keys(charts).forEach(k => delete charts[k]);
}

// ─── Utilities ───
function sumArrays(arrays) {
  if (!arrays.length) return [];
  const len = Math.max(...arrays.map(a => a.length));
  const r = new Array(len).fill(0);
  arrays.forEach(arr => arr.forEach((v,i) => r[i] += v));
  return r;
}

function shortName(n) { return n.replace(/^(CH-|PE-|PFV-)/, ''); }

export function computeStats(data) {
  const gen = data.generation;
  const typePmax = {};
  const typeSummed = {};
  const plantRows = [];
  Object.entries(gen).forEach(([type, plants]) => {
    let tpmax = 0;
    Object.keys(plants).forEach(n => { tpmax += getPmax(n); });
    typePmax[type] = tpmax;
    typeSummed[type] = sumArrays(Object.values(plants));
    Object.entries(plants).forEach(([name, vals]) => {
      const pmax = getPmax(name);
      const total = vals.reduce((a,b) => a+b, 0);
      const avg = vals.length > 0 ? total / vals.length : 0;
      plantRows.push({
        name, type, vals, pmax, total, avg,
        min: Math.min(...vals), max: Math.max(...vals),
        fp: pmax > 0 ? Math.round((avg/pmax)*100) : 0,
      });
    });
  });
  const allSummed = sumArrays(Object.values(typeSummed));
  const totalMWh = allSummed.reduce((a,b) => a+b, 0);
  const totalPmax = Object.values(typePmax).reduce((a,b) => a+b, 0);
  return { typePmax, typeSummed, plantRows, allSummed, totalMWh, totalPmax };
}

// ─── Render Generation ───
export function renderGeneration(currentData, isPU) {
  if (!currentData) return;
  const stats = computeStats(currentData);

  // KPIs
  const peakMW = Math.max(...stats.allSummed);
  const avgFP = stats.totalPmax > 0 ? Math.round((stats.totalMWh / (stats.totalPmax * 24)) * 100) : 0;
  const kpis = [
    { label:'Gen Total', value: fmt(stats.totalMWh), sub:`MWh | FP: ${avgFP}%`, cls:'' },
    { label:'Potencia Max / Inst', value: `${fmt(peakMW)} / ${fmt(stats.totalPmax)}`, sub:'MW', cls:'' },
  ];
  TYPE_ORDER.forEach(type => {
    const s = stats.typeSummed[type];
    if (!s) return;
    const total = s.reduce((a,b)=>a+b,0);
    kpis.push({
      label: type, value: fmt(total),
      sub: `MWh | Pmax ${fmt(stats.typePmax[type]||0)} MW`,
      cls: TYPE_CLASSES[type] || ''
    });
  });
  document.getElementById('kpis').innerHTML = kpis.map(k =>
    `<div class="kpi ${k.cls}"><div class="value">${k.value}</div><div class="label">${k.label}</div><div class="sub">${k.sub}</div></div>`
  ).join('');

  if (isPU) {
    buildPUChart(currentData, stats);
  } else {
    buildStackedChart(currentData, stats);
    buildTypeChart('chartHE', currentData, 'Hidro Embalse');
    buildTypeChart('chartHP', currentData, 'Hidro Pasada');
    buildTypeChart('chartWind', currentData, 'Eolica');
    buildTypeChart('chartSolar', currentData, 'Solar');
    buildTypeChart('chartThermal', currentData, 'Termica');
    const hasBESS = !!currentData.generation['BESS'];
    document.getElementById('bessChartWrap').style.display = hasBESS ? '' : 'none';
    if (hasBESS) buildTypeChart('chartBESS', currentData, 'BESS');
  }

  buildVsSystem(currentData, stats);
  buildCMgChart(currentData);
  buildReservoirs(currentData);
  buildPlantTable(stats);
}

function buildStackedChart(data, stats) {
  const datasets = TYPE_ORDER.filter(t => data.generation[t]).map(type => ({
    label: type, data: stats.typeSummed[type].map(v => Math.round(v*10)/10),
    backgroundColor: TYPE_COLORS[type].bg, borderColor: TYPE_COLORS[type].border,
    borderWidth: 1.5, fill: 'stack', pointRadius: 0, tension: 0.3,
  }));
  destroyAndCreate('chartStacked', {
    type: 'line', data: { labels: HOURS, datasets },
    options: {
      responsive:true, maintainAspectRatio:false,
      plugins: {
        legend: LEGEND_BOTTOM,
        tooltip: Object.assign({}, TOOLTIP_BASE, {
          callbacks: {
            label: ctx => `${ctx.dataset.label}: ${fmt1(ctx.parsed.y)} MW`,
            footer: items => `Total: ${fmt1(items.reduce((s,it)=>s+it.parsed.y,0))} MW`
          }
        })
      },
      scales: { x: X_SCALE, y: makeYScale('MW', {stacked:true}) }
    }
  });
}

function buildTypeChart(canvasId, data, typeName) {
  const plants = data.generation[typeName];
  if (!plants) { if (charts[canvasId]) charts[canvasId].destroy(); return; }
  const datasets = Object.entries(plants).map(([name,vals],i) => ({
    label: shortName(name), data: vals.map(v => Math.round(v*10)/10),
    backgroundColor: PLANT_COLORS[i%PLANT_COLORS.length]+'88',
    borderColor: PLANT_COLORS[i%PLANT_COLORS.length],
    borderWidth: 1.5, fill: 'stack', pointRadius: 0, tension: 0.3,
  }));
  destroyAndCreate(canvasId, {
    type:'line', data:{ labels:HOURS, datasets },
    options: {
      responsive:true, maintainAspectRatio:false,
      plugins: { legend:LEGEND_BOTTOM, tooltip: Object.assign({},TOOLTIP_BASE,{
        callbacks: {
          label:ctx=>`${ctx.dataset.label}: ${fmt1(ctx.parsed.y)} MW`,
          footer:items=>`Total: ${fmt1(items.reduce((s,it)=>s+it.parsed.y,0))} MW`
        }
      })},
      scales:{ x:X_SCALE, y:makeYScale('MW',{stacked:true}) }
    }
  });
}

function buildPUChart(data, stats) {
  const gen = data.generation;
  const MAX_R = 10;
  const allRows = [];
  const allPlants = [];

  TYPE_ORDER.forEach(type => {
    if (!gen[type]) return;
    const entries = Object.entries(gen[type]).map(([name, vals]) => {
      const pmax = getPmax(name);
      const total = vals.reduce((a,b)=>a+b,0);
      const fp = pmax > 0 ? total/24/pmax : 0;
      return { name, vals, total, fp, pmax };
    }).sort((a,b) => b.fp - a.fp);

    allRows.push({ label: '> ' + type.toUpperCase(), isHeader: true, type });
    entries.forEach(p => {
      const fpPct = Math.round(p.fp*100);
      const pmaxStr = p.pmax > 0 ? fpPct + '%' : '?';
      const label = shortName(p.name) + ' (' + pmaxStr + ')';
      allRows.push({ label, isHeader: false, type });
      allPlants.push({ label, name: p.name, type, vals: p.vals, pmax: p.pmax });
    });
  });

  const chartHeight = Math.max(500, allRows.length * 28 + 80);
  const puContainer = document.querySelector('#puSection .chart-box');
  if (puContainer) puContainer.style.height = chartHeight + 'px';

  const yLabels = allRows.map(r => r.label);
  const headerLabels = {};
  allRows.forEach(r => { if (r.isHeader) headerLabels[r.label] = r.type; });

  const datasets = TYPE_ORDER.filter(t => gen[t]).map(type => {
    const points = [];
    allPlants.forEach(p => {
      if (p.type !== type) return;
      p.vals.forEach((mw,h) => {
        const pct = Math.round((mw/(p.pmax||1))*1000)/10;
        points.push({ x: HOURS[h], y: p.label, r: pct > 0 ? Math.max(2,(pct/100)*MAX_R) : 0, _pct:pct, _mw:mw, _plant:shortName(p.name), _hour:HOURS[h] });
      });
    });
    return { label:type, data:points, backgroundColor:TYPE_COLORS[type].bg, borderColor:TYPE_COLORS[type].border, borderWidth:1 };
  });

  destroyAndCreate('chartPU', {
    type:'bubble', data:{datasets},
    options: {
      responsive:true, maintainAspectRatio:false,
      plugins: { legend:{position:'top',labels:{boxWidth:14,padding:14,font:{size:11},usePointStyle:true,pointStyle:'circle'}},
        tooltip:Object.assign({},TOOLTIP_BASE,{
          filter:item=>item.raw&&item.raw.r>0,
          callbacks:{ title:items=>items.length?items[0].raw._plant+' - '+items[0].raw._hour:'', label:ctx=>fmt1(ctx.raw._pct)+'% Pmax ('+fmt1(ctx.raw._mw)+' MW)' }
        })
      },
      scales: {
        x:{type:'category',labels:HOURS,position:'top',grid:{color:'rgba(30,58,95,0.18)'},ticks:{font:{size:10},maxRotation:0}},
        y:{type:'category',labels:yLabels,grid:{
          color:ctx=>headerLabels[yLabels[ctx.index]]?'rgba(79,195,247,0.25)':'rgba(30,58,95,0.08)'
        },ticks:{autoSkip:false,padding:4,
          font:ctx=>headerLabels[yLabels[ctx.index]]?{size:11,weight:'bold'}:{size:9},
          color:ctx=>{const l=yLabels[ctx.index];const t=headerLabels[l];return t?(TYPE_COLORS[t]&&TYPE_COLORS[t].border||'#4fc3f7'):'#b0bec5';}
        }}
      }
    }
  });
}

function buildVsSystem(data, stats) {
  const sys = data.system;
  if (!sys.demanda.length && !sys.generacion_total.length) {
    if (charts['chartVsSys']) charts['chartVsSys'].destroy();
    return;
  }
  const datasets = [];
  if (sys.demanda.length) datasets.push({ label:'Demanda SEN', data:sys.demanda, borderColor:'#ef5350', backgroundColor:'rgba(239,83,80,0.08)', borderWidth:2, fill:true, pointRadius:0, tension:0.3 });
  if (sys.generacion_total.length) datasets.push({ label:'Gen Total SEN', data:sys.generacion_total, borderColor:'#78909c', backgroundColor:'transparent', borderWidth:1.5, borderDash:[4,4], pointRadius:0, tension:0.3 });
  datasets.push({ label:'Gen Colbun', data:stats.allSummed.map(v=>Math.round(v)), borderColor:'#4fc3f7', backgroundColor:'rgba(79,195,247,0.15)', borderWidth:2.5, fill:true, pointRadius:0, tension:0.3 });

  destroyAndCreate('chartVsSys', {
    type:'line', data:{labels:HOURS,datasets},
    options:{responsive:true,maintainAspectRatio:false,plugins:{legend:LEGEND_BOTTOM,tooltip:TOOLTIP_BASE},scales:{x:X_SCALE,y:makeYScale('MW')}}
  });
}

function buildCMgChart(data) {
  const cmg = data.system.costo_marginal;
  if (!cmg || !cmg.length || cmg.every(v=>v===0)) {
    if (charts['chartCMg']) charts['chartCMg'].destroy();
    return;
  }
  destroyAndCreate('chartCMg', {
    type:'line', data:{labels:HOURS,datasets:[{
      label:'CMg Quillota 220kV', data:cmg,
      borderColor:'#ffab91', backgroundColor:'rgba(255,171,145,0.15)',
      borderWidth:2, fill:true, pointRadius:2, tension:0.3
    }]},
    options:{responsive:true,maintainAspectRatio:false,plugins:{legend:LEGEND_BOTTOM,tooltip:TOOLTIP_BASE},scales:{x:X_SCALE,y:makeYScale('USD/MWh',{beginAtZero:false})}}
  });
}

function buildReservoirs(data) {
  const res = data.reservoirs;
  const el = document.getElementById('reservoirs');
  if (!res || Object.keys(res).length === 0) { el.innerHTML = '<div class="status-msg">No se detectaron datos de embalses</div>'; return; }

  // Info banner sobre que es una central de embalse
  let html = `<div class="res-info-banner">
    <div class="res-info-title">Centrales de Embalse — Colbun S.A.</div>
    <div class="res-info-text">
      Una <strong>central de embalse</strong> posee una presa que acumula agua para regular la generacion.
      A diferencia de las centrales de pasada, pueden almacenar energia potencial y despachar
      cuando el SEN lo requiere. Colbun opera <strong>4 embalses</strong> con <strong>1,064.8 MW</strong> instalados.
    </div>
  </div>`;

  html += Object.entries(RESERVOIR_INFO).map(([key, info]) => {
    const r = res[key];
    const [min,max] = [info.cota_min, info.cota_max];
    // Si hay datos del PRG, mostrar estado actual
    if (r) {
      const pct = Math.max(0, Math.min(100, Math.round(((r.cota_ini - min) / (max - min)) * 100)));
      const delta = r.cota_fin - r.cota_ini;
      const dc = delta >= 0 ? '#66bb6a' : '#ef5350';
      return `<div class="res-card">
        <h4>${info.nombre}</h4>
        <div class="res-meta">${info.pmax_mw} MW | ${info.unidades}U | Rio ${info.rio} | ${info.comuna} (${info.anno})</div>
        <div class="res-desc">${info.descripcion}</div>
        <div class="bar-wrap"><div class="bar-fill" style="width:${pct}%"></div><div class="bar-label">${pct}%</div></div>
        <div class="res-cota-range"><span>${min} msnm</span><span>${max} msnm</span></div>
        <div class="stats">
          <span><span class="val">${fmt(r.cota_ini, 1)}</span>Cota ini</span>
          <span><span class="val" style="color:${dc}">${delta>=0?'+':''}${fmt(delta, 1)}</span>Delta</span>
          <span><span class="val">${fmt(r.gen_gwh, 1)}</span>Gen GWh</span>
          <span><span class="val">${fmt(r.afluente_m3s, 1)}</span>Afl m3/s</span>
        </div>
        <div class="res-extra">
          <span>Vol: ${info.volumen_hm3} hm3</span>
          <span>Presa: ${info.tipo_presa} (${info.altura_presa_m}m)</span>
        </div>
      </div>`;
    }
    // Si no hay datos del PRG, mostrar ficha tecnica sin estado
    return `<div class="res-card res-card-nodata">
      <h4>${info.nombre}</h4>
      <div class="res-meta">${info.pmax_mw} MW | ${info.unidades}U | Rio ${info.rio} | ${info.comuna} (${info.anno})</div>
      <div class="res-desc">${info.descripcion}</div>
      <div class="bar-wrap"><div class="bar-fill" style="width:0%"></div><div class="bar-label">—</div></div>
      <div class="res-cota-range"><span>${min} msnm</span><span>${max} msnm</span></div>
      <div class="stats">
        <span><span class="val">—</span>Sin datos PRG</span>
      </div>
      <div class="res-extra">
        <span>Vol: ${info.volumen_hm3} hm3</span>
        <span>Presa: ${info.tipo_presa} (${info.altura_presa_m}m)</span>
      </div>
    </div>`;
  }).join('');

  el.innerHTML = html;
}

function buildPlantTable(stats) {
  const rows = stats.plantRows.map(p => {
    const fpColor = p.fp > 70 ? '#66bb6a' : p.fp > 30 ? '#ffd54f' : p.fp > 0 ? '#ffab91' : '#78909c';
    const cls = TYPE_CLASSES[p.type] || 'thermal';
    const color = TYPE_COLORS[p.type] && TYPE_COLORS[p.type].border || '#4fc3f7';
    const maxRef = Math.max(...p.vals, 1);
    const spark = `<svg width="120" height="20" viewBox="0 0 120 20">`
      + p.vals.map((v,i) => { const h = (v/maxRef)*18; return `<rect x="${i*5}" y="${20-h}" width="4" height="${Math.max(h,0)}" fill="${color}" opacity="0.8"/>`; }).join('')
      + '</svg>';
    return { ...p, fpColor, cls, spark, sn: shortName(p.name) };
  }).sort((a,b) => b.total - a.total);

  document.querySelector('#plantTable tbody').innerHTML = rows.map(r => `<tr>
    <td style="font-weight:600;">${r.sn}</td>
    <td><span class="type-badge ${r.cls}">${r.type}</span></td>
    <td>${fmt(r.pmax)}</td>
    <td>${fmt(r.min)}</td><td>${fmt(r.max)}</td><td>${fmt(r.avg)}</td>
    <td style="font-weight:600;">${fmt(r.total)}</td>
    <td style="color:${r.fpColor};font-weight:700;">${r.fp}%</td>
    <td>${r.spark}</td></tr>`).join('');
}

// ─── Compare ───
export function renderCompare(currentData, compareData) {
  if (!currentData || !compareData) return;
  const el = document.getElementById('compareContent');
  const sc = computeStats(currentData);
  const sp = computeStats(compareData);

  function pctChange(c,p) { return p===0 ? (c>0?100:0) : ((c-p)/Math.abs(p))*100; }
  function cls(pct) { return pct > 0.5 ? 'up' : pct < -0.5 ? 'down' : 'neutral'; }
  function arrow(pct) { return pct > 0.5 ? '&#9650;' : pct < -0.5 ? '&#9660;' : '&#9644;'; }

  const items = [{ label:'Total', curr:sc.totalMWh, prev:sp.totalMWh }];
  TYPE_ORDER.forEach(t => {
    const c = sc.typeSummed[t]?.reduce((a,b)=>a+b,0) || 0;
    const p = sp.typeSummed[t]?.reduce((a,b)=>a+b,0) || 0;
    if (c || p) items.push({ label:t, curr:c, prev:p });
  });

  let html = '<div class="delta-kpi-row">';
  html += items.map(k => {
    const pct = pctChange(k.curr, k.prev);
    const diff = k.curr - k.prev;
    const c = cls(pct);
    return `<div class="delta-kpi">
      <div class="delta-pct ${c}">${arrow(pct)} ${pct>=0?'+':''}${fmt1(pct)}%</div>
      <div class="delta-label">${k.label}</div>
      <div class="delta-detail">${fmt(k.curr)} vs ${fmt(k.prev)} MWh</div>
      <div class="delta-detail" style="color:${c==='up'?'#66bb6a':c==='down'?'#ef5350':'#78909c'}">${diff>=0?'+':''}${fmt(diff)} MWh</div>
    </div>`;
  }).join('');
  html += '</div>';

  html += '<div class="chart-grid full"><div class="chart-box hero"><h3>Generacion Total — Overlay 24h</h3><span class="unit-tag">MW</span><canvas id="chartOverlay"></canvas></div></div>';
  html += '<div class="chart-grid full"><div class="chart-box" style="height:500px;"><h3>Variacion por Central (% cambio MW promedio)</h3><canvas id="chartDiverging"></canvas></div></div>';

  el.innerHTML = html;

  // Overlay chart
  destroyAndCreate('chartOverlay', {
    type:'line', data:{labels:HOURS,datasets:[
      { label:'Archivo 1', data:sc.allSummed.map(v=>Math.round(v)), borderColor:'#4fc3f7', borderWidth:2.5, fill:false, pointRadius:3, tension:0.3 },
      { label:'Archivo 2', data:sp.allSummed.map(v=>Math.round(v)), borderColor:'#ffd54f', borderWidth:2, fill:false, pointRadius:2, tension:0.3, borderDash:[6,3] },
    ]},
    options:{responsive:true,maintainAspectRatio:false,plugins:{legend:LEGEND_BOTTOM,tooltip:TOOLTIP_BASE},scales:{x:X_SCALE,y:makeYScale('MW')}}
  });

  // Diverging chart
  const plants = [];
  TYPE_ORDER.forEach(type => {
    const cp = currentData.generation[type] || {};
    const pp = compareData.generation[type] || {};
    const names = new Set([...Object.keys(cp), ...Object.keys(pp)]);
    names.forEach(name => {
      const ca = (cp[name]||[]).reduce((a,b)=>a+b,0)/24;
      const pa = (pp[name]||[]).reduce((a,b)=>a+b,0)/24;
      plants.push({ name:shortName(name), type, pct:pctChange(ca,pa), ca, pa });
    });
  });
  plants.sort((a,b) => b.pct - a.pct);
  destroyAndCreate('chartDiverging', {
    type:'bar', data:{
      labels:plants.map(p=>p.name),
      datasets:[{ data:plants.map(p=>Math.round(p.pct*10)/10), backgroundColor:plants.map(p=>p.pct>=0?'rgba(102,187,106,0.8)':'rgba(239,83,80,0.8)'), borderColor:plants.map(p=>p.pct>=0?'#66bb6a':'#ef5350'), borderWidth:1 }]
    },
    options:{
      indexAxis:'y', responsive:true, maintainAspectRatio:false,
      plugins:{legend:{display:false},tooltip:Object.assign({},TOOLTIP_BASE,{
        callbacks:{title:items=>{const p=plants[items[0].dataIndex];return `${p.name} (${p.type})`;},
          label:ctx=>{const p=plants[ctx.dataIndex];return [`Cambio: ${p.pct>=0?'+':''}${fmt1(p.pct)}%`,`Arch 1: ${fmt1(p.ca)} MW avg`,`Arch 2: ${fmt1(p.pa)} MW avg`];}}
      })},
      scales:{x:{grid:{color:'rgba(30,58,95,0.3)'},title:{display:true,text:'% Cambio'},ticks:{callback:v=>v+'%'}},y:{grid:{display:false},ticks:{font:{size:10},autoSkip:false}}}
    }
  });
}

// ─── Policy View ───
const COLBUN_TCO_KEYWORDS = ['NEHUENCO','CANDELARIA','SANTAMARIA','ANTILHUE','LOSPINOS','COLBUN','MACHICURA','ANGOSTURA','CANUTILLAR','RUCUE','QUILLECO','HORNITOS_CH','CHIBURGO'];

function isColbunTCO(name) {
  const n = String(name).toUpperCase().replace(/[\s\-_.()]+/g,'');
  return COLBUN_TCO_KEYWORDS.some(kw => n.includes(kw));
}

function renderResumenView(rows) {
  if (!rows || rows.length < 10) return '<div class="status-msg">Sin datos de resumen</div>';
  let html = '';

  // 1. Tabla de embalses (filas ~8-16)
  html += '<div class="section-title">1. Centrales de Embalse</div>';
  html += '<div class="po-embalse-grid">';
  for (let r = 8; r < Math.min(rows.length, 20); r++) {
    const row = rows[r];
    if (!row || !row[1]) continue;
    const name = String(row[1]).trim();
    if (!name || /^\s*$/.test(name) || /diferencia|aumento|disminuci|^\s*-/i.test(name)) continue;
    if (!/embalse|lago|colb|rapel|ralco|melado|invernada|laja|chapo/i.test(name)) continue;
    const energia = parseFloat(row[2]) || 0;
    const cotaIni = parseFloat(row[3]) || 0;
    const cotaFin = parseFloat(row[4]) || 0;
    const afluente = parseFloat(row[5]) || 0;
    const eMax = parseFloat(row[6]) || 0;
    const isColbun = /colb|chapo|canutillar/i.test(name);
    const delta = cotaFin - cotaIni;
    const pctUsed = eMax > 0 ? Math.round((energia / eMax) * 100) : 0;
    const barColor = isColbun ? 'var(--accent)' : '#78909c';

    html += `<div class="po-emb-card${isColbun ? ' colbun' : ''}">
      <div class="po-emb-name">${escapeHtml(name)}</div>
      <div class="po-emb-bar-wrap"><div class="po-emb-bar" style="width:${Math.min(pctUsed,100)}%;background:${barColor}"></div><span class="po-emb-bar-lbl">${pctUsed}%</span></div>
      <div class="po-emb-stats">
        <span>${fmt(energia, 1)} <small>GWh gen</small></span>
        <span>${fmt(cotaIni, 1)} <small>cota ini</small></span>
        <span style="color:${delta>=0?'var(--green)':'var(--red)'}">${delta>=0?'+':''}${fmt(delta, 1)} <small>delta</small></span>
        <span>${fmt(afluente, 1)} <small>m3/s afl</small></span>
      </div>
    </div>`;
  }
  html += '</div>';

  // 2. Centrales termicas (filas ~27+)
  html += '<div class="section-title">2. Centrales Termicas</div>';
  html += '<div class="raw-table-wrap"><table><thead><tr><th>Central</th><th>Estado</th><th>Combustible</th><th>Potencia MW</th><th>CMg USD/MWh</th></tr></thead><tbody>';
  let inTermica = false;
  for (let r = 25; r < Math.min(rows.length, 700); r++) {
    const row = rows[r];
    if (!row) continue;
    const c1 = String(row[1] || '').trim();
    if (/CENTRALES TÉRMICAS/i.test(c1)) { inTermica = true; continue; }
    if (/PRIORIDADES/i.test(c1) || /^\d+\.\s/.test(c1)) { inTermica = false; continue; }
    if (!inTermica) continue;
    if (!c1 || c1.length < 3 || /^\s*$/.test(c1) || /nota|central|^\(/i.test(c1)) continue;

    // Parse thermal plant row: name, status info, fuel, power, cmg
    const vals = row.slice(1, 12).map(v => v === '' || v === undefined ? '' : v);
    const plantName = c1;
    const isColbun = isColbunTCO(plantName);
    if (!isColbun) continue;  // Solo Colbun

    // Try to extract meaningful columns
    const numVals = vals.filter(v => typeof v === 'number' && v > 0);
    const status = numVals.length > 0 ? 'Programada' : 'Sin despacho';
    const statusCls = numVals.length > 0 ? 'on' : 'off';

    html += `<tr class="po-colbun-row">
      <td style="font-weight:600;">${escapeHtml(plantName)}</td>
      <td><span class="po-status ${statusCls}">${status}</span></td>
      <td>${typeof vals[1] === 'string' ? escapeHtml(vals[1]) : ''}</td>
      <td class="num">${numVals[0] ? fmt(numVals[0]) : '—'}</td>
      <td class="num">${numVals[1] ? fmt(numVals[1]) : '—'}</td>
    </tr>`;
  }
  html += '</tbody></table></div>';
  return html;
}

function renderTCOView(rows) {
  if (!rows || rows.length < 10) return '<div class="status-msg">Sin datos TCO</div>';

  // Parse blocks: each block has header (Bloque N), time range, and plant list
  const blocks = [];
  let blockCols = [];
  // Find block structure in row 3: "Bloque", N, ...
  const headerRow = rows[3] || [];
  for (let c = 0; c < headerRow.length; c++) {
    if (String(headerRow[c]).trim() === 'Bloque') {
      const blockNum = parseInt(rows[3][c+1]) || (blocks.length + 1);
      const hi = String((rows[4] || [])[c] || '').trim();
      const hf = String((rows[5] || [])[c] || '').trim();
      blocks.push({ num: blockNum, hi, hf, startCol: c });
    }
  }

  let html = '<div class="section-title">Prioridades de Colocacion (TCO)</div>';
  html += '<div class="po-tco-info">Orden de merito economico — centrales ordenadas por costo marginal ascendente. <strong>Centrales Colbun resaltadas.</strong></div>';

  // Render each block
  html += '<div class="po-tco-blocks">';
  blocks.forEach((block, bi) => {
    const c = block.startCol;
    html += `<div class="po-tco-block">`;
    html += `<div class="po-tco-block-header">Bloque ${block.num} <span>${block.hi} → ${block.hf}</span></div>`;
    html += '<div class="raw-table-wrap"><table><thead><tr><th>#</th><th>Central</th><th>CMg USD/MWh</th></tr></thead><tbody>';

    for (let r = 7; r < rows.length; r++) {
      const row = rows[r] || [];
      // Estructura: col c-1 = Nº, col c = Central, col c+1 = CMg
      // "Bloque" está en la misma columna que "CENTRALES"
      const num = row[c-1];
      const name = String(row[c] || '').trim();
      const cmg = row[c+1];
      if (!name || name.length < 2) continue;
      if (typeof num !== 'number') continue;

      const isColbun = isColbunTCO(name);
      const rowCls = isColbun ? ' class="po-colbun-row"' : '';
      const nameFmt = isColbun ? `<strong>${escapeHtml(name)}</strong>` : escapeHtml(name);

      html += `<tr${rowCls}>
        <td class="num">${num}</td>
        <td>${nameFmt}</td>
        <td class="num">${typeof cmg === 'number' ? fmt(cmg, 1) : escapeHtml(String(cmg))}</td>
      </tr>`;
    }
    html += '</tbody></table></div></div>';
  });
  html += '</div>';

  // Summary: Colbun position range
  let colbunPositions = [];
  for (let r = 7; r < rows.length; r++) {
    const row = rows[r] || [];
    // Check block 1
    const sc = (blocks[0]||{}).startCol || 0;
    const name1 = String(row[sc] || '');
    const num1 = row[sc-1];
    if (isColbunTCO(name1) && typeof num1 === 'number') {
      colbunPositions.push({ name: name1, pos: num1, cmg: row[sc+1] });
    }
  }
  if (colbunPositions.length > 0) {
    const minPos = Math.min(...colbunPositions.map(p=>p.pos));
    const maxPos = Math.max(...colbunPositions.map(p=>p.pos));
    const minCmg = Math.min(...colbunPositions.filter(p=>typeof p.cmg==='number').map(p=>p.cmg));
    const maxCmg = Math.max(...colbunPositions.filter(p=>typeof p.cmg==='number').map(p=>p.cmg));
    html += `<div class="po-tco-summary">Colbun en el merito: posiciones <strong>${minPos}</strong> a <strong>${maxPos}</strong> | CMg: <strong>${fmt(minCmg,1)}</strong> a <strong>${fmt(maxCmg,1)}</strong> USD/MWh | ${colbunPositions.length} unidades</div>`;
  }

  return html;
}

function renderFPView(rows) {
  if (!rows || rows.length < 5) return '<div class="status-msg">Sin datos FP</div>';

  // FP diario: factor de penalizacion por barra y hora
  // Row 0: header with "HoraH"
  // Row 1: "BarNum | BarNom | 1 | 2 | ... | 24"
  // Row 2+: data
  const headerRow = rows[1] || [];
  const hours = [];
  for (let c = 2; c < headerRow.length; c++) {
    const v = headerRow[c];
    if (typeof v === 'number' && v >= 1 && v <= 24) hours.push({ col: c, hour: v });
  }

  // Barras relevantes para Colbun
  const colbunBarras = /colbun|quillota|charrua|rapel|machicura|angostura|nehuenco|ancoa|itahue/i;

  let html = '<div class="section-title">Factor de Penalizacion por Barra (FP diario)</div>';
  html += '<div class="po-fp-info">Valores > 1 indican penalizacion por perdidas. <strong>Barras Colbun resaltadas.</strong> Quillota 220 = barra de referencia (FP = 1,000).</div>';

  // Heatmap table
  html += '<div class="raw-table-wrap po-fp-table"><table><thead><tr><th>#</th><th>Barra</th>';
  hours.forEach(h => { html += `<th class="num">${h.hour}</th>`; });
  html += '<th class="num">Prom</th></tr></thead><tbody>';

  for (let r = 2; r < rows.length; r++) {
    const row = rows[r] || [];
    const barNum = row[0];
    const barName = String(row[1] || '').trim();
    if (!barName) continue;

    const isColbun = colbunBarras.test(barName);
    const vals = hours.map(h => {
      const v = parseFloat(row[h.col]);
      return isNaN(v) ? null : v;
    });
    const validVals = vals.filter(v => v !== null);
    const avg = validVals.length > 0 ? validVals.reduce((a,b)=>a+b,0) / validVals.length : 0;

    // Only show Colbun barras in compact view, or all if few
    if (!isColbun && rows.length > 30) continue;

    const rowCls = isColbun ? ' class="po-colbun-row"' : '';
    html += `<tr${rowCls}><td class="num">${barNum}</td><td${isColbun ? ' style="font-weight:600"' : ''}>${escapeHtml(barName)}</td>`;
    vals.forEach(v => {
      if (v === null) { html += '<td>—</td>'; return; }
      // Color code: green if < 1 (benefit), red if > 1.05 (penalty), neutral otherwise
      const diff = v - 1;
      let bg = 'transparent';
      if (diff < -0.01) bg = 'rgba(102,187,106,0.15)';
      else if (diff > 0.05) bg = 'rgba(239,83,80,0.2)';
      else if (diff > 0.02) bg = 'rgba(255,152,0,0.12)';
      html += `<td class="num" style="background:${bg}">${v.toFixed(3)}</td>`;
    });
    // Average
    const avgDiff = avg - 1;
    let avgBg = 'transparent';
    if (avgDiff < -0.01) avgBg = 'rgba(102,187,106,0.2)';
    else if (avgDiff > 0.02) avgBg = 'rgba(239,83,80,0.25)';
    html += `<td class="num" style="background:${avgBg};font-weight:700">${avg.toFixed(3)}</td>`;
    html += '</tr>';
  }
  html += '</tbody></table></div>';

  return html;
}

export function renderPolicy(po) {
  const el = document.getElementById('policyContent');

  // Sheet tabs
  const tabDefs = [
    { id: 'RESUMEN', label: 'Resumen', renderer: renderResumenView },
    { id: 'TCO', label: 'TCO — Orden de Merito', renderer: renderTCOView },
    { id: 'FP diario', label: 'FP Diario', renderer: renderFPView },
  ];

  let tabsHtml = '<div class="po-sheet-tabs">';
  tabDefs.forEach((tab, i) => {
    if (!po.sheets[tab.id]) return;
    tabsHtml += `<button class="po-sheet-tab${i === 0 ? ' active' : ''}" data-sheet="${tab.id}">${tab.label}</button>`;
  });
  tabsHtml += '</div>';

  let contentHtml = '';
  tabDefs.forEach((tab, i) => {
    const rows = po.sheets[tab.id];
    if (!rows) return;
    contentHtml += `<div class="po-sheet-content${i === 0 ? '' : ' hidden'}" data-sheet="${tab.id}">`;
    contentHtml += tab.renderer(rows);
    contentHtml += '</div>';
  });

  el.innerHTML = tabsHtml + contentHtml;

  // Tab switching
  el.querySelectorAll('.po-sheet-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      el.querySelectorAll('.po-sheet-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      el.querySelectorAll('.po-sheet-content').forEach(c => c.classList.add('hidden'));
      el.querySelector(`.po-sheet-content[data-sheet="${tab.dataset.sheet}"]`).classList.remove('hidden');
    });
  });
}

// ─── Raw/Insights View ───
const COLBUN_RESERVE_KW = ['NEHUENCO','CANDELARIA','SANTAMARIA','ANTILHUE','LOSPINOS','COLBUN','MACHICURA','ANGOSTURA','CANUTILLAR','HORNITOS_CH','RUCUE','QUILLECO'];

function isColbunReserve(name) {
  const n = String(name).toUpperCase().replace(/[\s\-_.()]+/g,'');
  return COLBUN_RESERVE_KW.some(kw => n.includes(kw));
}

function renderReservesHeatmap(parsedFiles) {
  // Find PRG workbook
  const prg = Object.values(parsedFiles).find(f => f.type === 'PRG');
  if (!prg) return '';
  const wb = prg.raw;

  const reserveSheets = [
    { key: 'Reservas CPF', label: 'CPF — Control Primario de Frecuencia', nameCol: 1, dataStart: 4 },
    { key: 'Reservas CSF', label: 'CSF — Control Secundario de Frecuencia', nameCol: 1, dataStart: 4 },
    { key: 'Reservas CTF', label: 'CTF — Control Terciario de Frecuencia', nameCol: 0, dataStart: 4 },
  ];

  let html = '<div class="section-title">Reservas Programadas — Centrales Colbun</div>';
  html += '<div class="rv-info">Heatmap de reservas de subida (MW) por hora. Celdas con color indican reserva asignada.</div>';

  for (const sheet of reserveSheets) {
    if (!wb.Sheets[sheet.key]) continue;
    const rows = XLSX.utils.sheet_to_json(wb.Sheets[sheet.key], { header: 1, defval: '' });
    if (rows.length < 5) continue;

    // Find SUBIDA section (usually starts at row 2-3)
    let dataStartRow = sheet.dataStart;
    let bajadaRow = rows.length;
    for (let r = 0; r < rows.length; r++) {
      const text = (rows[r] || []).join('');
      if (/BAJADA/i.test(text)) { bajadaRow = r; break; }
    }

    // Collect Colbun plants with data
    const plants = [];
    for (let r = dataStartRow; r < bajadaRow; r++) {
      const row = rows[r] || [];
      const name = String(row[sheet.nameCol] || '').trim();
      if (!name || !isColbunReserve(name)) continue;
      const vals = [];
      for (let h = 0; h < 24; h++) {
        const v = parseFloat(row[sheet.nameCol + 1 + h]);
        vals.push(isNaN(v) ? 0 : v);
      }
      if (vals.some(v => v > 0)) {
        plants.push({ name, vals, total: vals.reduce((a, b) => a + b, 0) });
      }
    }

    html += `<div class="rv-sheet">`;
    html += `<div class="rv-sheet-label">${sheet.label}</div>`;

    if (plants.length === 0) {
      html += '<div class="rv-empty">Sin reservas asignadas a Colbun en este servicio</div>';
    } else {
      html += '<div class="raw-table-wrap rv-heatmap"><table><thead><tr><th>Central</th>';
      for (let h = 1; h <= 24; h++) html += `<th class="num">${h}</th>`;
      html += '<th class="num">Total</th></tr></thead><tbody>';

      const maxVal = Math.max(...plants.flatMap(p => p.vals), 1);
      for (const p of plants) {
        html += `<tr class="po-colbun-row"><td style="font-weight:700">${escapeHtml(p.name)}</td>`;
        p.vals.forEach(v => {
          const intensity = v > 0 ? Math.max(0.15, v / maxVal) : 0;
          const bg = v > 0 ? `rgba(79,195,247,${intensity.toFixed(2)})` : 'transparent';
          html += `<td class="num" style="background:${bg}">${v > 0 ? fmt(v, 1) : ''}</td>`;
        });
        html += `<td class="num" style="font-weight:700;color:var(--accent)">${fmt(p.total, 1)}</td></tr>`;
      }
      html += '</tbody></table></div>';
    }
    html += '</div>';
  }

  return html;
}

function renderLineasSSEE(parsedFiles) {
  const prg = Object.values(parsedFiles).find(f => f.type === 'PRG');
  if (!prg || !prg.raw.Sheets['Líneas y SSEE']) return '';
  const rows = XLSX.utils.sheet_to_json(prg.raw.Sheets['Líneas y SSEE'], { header: 1, defval: '' });
  if (rows.length < 3) return '';

  let html = '<div class="section-title">Desconexiones Programadas — Lineas y Subestaciones</div>';

  // Parse all disconnections
  const desconexiones = [];
  const empresas = {};
  const tipos = {};
  for (let r = 2; r < rows.length; r++) {
    const row = rows[r] || [];
    const id = String(row[0] || '').trim();
    if (!id) continue;
    const d = {
      id, tipo: String(row[1] || ''), estado: String(row[2] || ''),
      empresa: String(row[3] || ''), tipoSol: String(row[4] || ''),
      tipoProg: String(row[5] || ''), linea: String(row[6] || ''),
      tramo: String(row[7] || ''), fechaIni: String(row[8] || ''),
      fechaFin: String(row[9] || ''), motivo: String(row[10] || ''),
      isColbun: /COLB[UÚ]N/i.test(String(row[3] || '')) || /COLB[UÚ]N/i.test(String(row[6] || '')),
    };
    desconexiones.push(d);
    empresas[d.empresa] = (empresas[d.empresa] || 0) + 1;
    tipos[d.tipo] = (tipos[d.tipo] || 0) + 1;
  }

  // KPI summary
  const colbunCount = desconexiones.filter(d => d.isColbun).length;
  html += '<div class="kpi-row" style="margin-bottom:20px">';
  html += `<div class="kpi"><div class="value">${desconexiones.length}</div><div class="label">Total desconexiones</div></div>`;
  html += `<div class="kpi"><div class="value" style="color:var(--accent)">${colbunCount}</div><div class="label">Colbun</div></div>`;
  html += `<div class="kpi"><div class="value">${tipos['Subestacion'] || 0}</div><div class="label">Subestaciones</div></div>`;
  html += `<div class="kpi"><div class="value">${tipos['Linea'] || 0}</div><div class="label">Lineas</div></div>`;
  html += `<div class="kpi"><div class="value">${Object.keys(empresas).length}</div><div class="label">Empresas</div></div>`;
  html += '</div>';

  // Colbun disconnections as cards
  const colbunDescs = desconexiones.filter(d => d.isColbun);
  if (colbunDescs.length > 0) {
    html += '<div class="rv-info" style="margin-bottom:12px"><strong>Desconexiones Colbun:</strong></div>';
    html += '<div class="lss-cards">';
    colbunDescs.forEach(d => {
      const tipoCls = d.tipo === 'Linea' ? 'linea' : 'ssee';
      html += `<div class="lss-card ${tipoCls}">
        <div class="lss-card-header"><span class="lss-tipo-badge ${tipoCls}">${escapeHtml(d.tipo)}</span> ${escapeHtml(d.linea)}</div>
        <div class="lss-card-detail">${escapeHtml(d.tramo)}</div>
        <div class="lss-card-meta">${escapeHtml(d.empresa)} | ${escapeHtml(d.estado)} | ${escapeHtml(d.tipoProg)}</div>
      </div>`;
    });
    html += '</div>';
  }

  // Summary by empresa (bar-like)
  html += '<div class="rv-info" style="margin:20px 0 12px"><strong>Desconexiones por empresa:</strong></div>';
  const sortedEmpresas = Object.entries(empresas).sort((a, b) => b[1] - a[1]);
  const maxEmp = sortedEmpresas[0]?.[1] || 1;
  html += '<div class="lss-empresa-list">';
  sortedEmpresas.forEach(([emp, count]) => {
    const pct = Math.round((count / maxEmp) * 100);
    const isColb = /COLB[UÚ]N/i.test(emp);
    html += `<div class="lss-empresa-row${isColb ? ' colbun' : ''}">
      <div class="lss-empresa-name">${escapeHtml(emp.substring(0, 40))}</div>
      <div class="lss-empresa-bar-wrap"><div class="lss-empresa-bar" style="width:${pct}%"></div></div>
      <div class="lss-empresa-count">${count}</div>
    </div>`;
  });
  html += '</div>';

  return html;
}

export function renderRawView(parsedFiles) {
  const el = document.getElementById('rawContent');
  if (!Object.keys(parsedFiles).length) {
    el.innerHTML = '<div class="status-msg">No hay archivos cargados</div>';
    return;
  }

  // Sub-tabs for insights vs raw
  let html = '<div class="po-sheet-tabs" id="rawTabs">';
  html += '<button class="po-sheet-tab active" data-rtab="insights">Insights</button>';
  html += '<button class="po-sheet-tab" data-rtab="raw">Datos Brutos</button>';
  html += '</div>';

  // Insights tab
  html += '<div class="raw-tab-content" data-rtab="insights">';
  html += renderReservesHeatmap(parsedFiles);
  html += renderLineasSSEE(parsedFiles);
  html += '</div>';

  // Raw tab (collapsible sheets)
  html += '<div class="raw-tab-content hidden" data-rtab="raw">';
  html += '<div class="raw-search-bar"><input type="text" id="rawSearchInput" placeholder="Buscar en datos brutos..." class="raw-search-input"/><span class="raw-search-count" id="rawSearchCount"></span></div>';

  for (const [fname, f] of Object.entries(parsedFiles)) {
    html += `<div class="raw-file-group">`;
    html += `<div class="raw-file-header">${fname} <span class="raw-file-type">${f.type}</span></div>`;
    const wb = f.raw;
    for (const sn of wb.SheetNames) {
      const data = XLSX.utils.sheet_to_json(wb.Sheets[sn], { header: 1, defval: '' });
      if (!data.length) continue;
      const sheetId = `raw-${fname}-${sn}`.replace(/[^a-zA-Z0-9]/g, '_');
      html += `<div class="raw-sheet-group">`;
      html += `<div class="raw-sheet-header" data-target="${sheetId}"><span class="raw-sheet-arrow">&#9654;</span> ${sn} <span class="raw-sheet-meta">${data.length} filas | ${(data[0] || []).length} cols</span></div>`;
      html += `<div class="raw-sheet-body hidden" id="${sheetId}"><div class="raw-table-wrap"><table>`;
      const maxRows = Math.min(data.length, 300);
      for (let r = 0; r < maxRows; r++) {
        const tag = r === 0 ? 'th' : 'td';
        const row = data[r] || [];
        html += `<tr class="raw-row"><${tag} class="row-num">${r}</${tag}>`;
        html += row.map(c => {
          const s = String(c); const num = parseFloat(s);
          const isNum = !isNaN(num) && s !== '' && s.trim() !== '' && s.length < 15;
          return `<${tag} class="${isNum ? ' num' : ''}">${isNum ? fmt(num) : escapeHtml(s.substring(0, 60))}</${tag}>`;
        }).join('') + '</tr>';
      }
      if (data.length > maxRows) html += `<tr><td colspan="99" class="truncated-msg">... ${data.length - maxRows} filas mas ...</td></tr>`;
      html += '</table></div></div></div>';
    }
    html += '</div>';
  }
  html += '</div>';

  el.innerHTML = html;

  // Tab switching
  el.querySelectorAll('#rawTabs .po-sheet-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      el.querySelectorAll('#rawTabs .po-sheet-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      el.querySelectorAll('.raw-tab-content').forEach(c => c.classList.add('hidden'));
      el.querySelector(`.raw-tab-content[data-rtab="${tab.dataset.rtab}"]`).classList.remove('hidden');
    });
  });

  // Collapsible sheets
  el.querySelectorAll('.raw-sheet-header').forEach(header => {
    header.addEventListener('click', () => {
      const target = document.getElementById(header.dataset.target);
      const arrow = header.querySelector('.raw-sheet-arrow');
      target.classList.toggle('hidden');
      arrow.innerHTML = target.classList.contains('hidden') ? '&#9654;' : '&#9660;';
    });
  });

  // Search
  const input = document.getElementById('rawSearchInput');
  const countEl = document.getElementById('rawSearchCount');
  if (input) {
    input.addEventListener('input', () => {
      const q = input.value.trim().toLowerCase();
      let found = 0;
      el.querySelectorAll('.raw-row').forEach(row => {
        if (!q) { row.style.display = ''; return; }
        const match = row.textContent.toLowerCase().includes(q);
        row.style.display = match ? '' : 'none';
        if (match) found++;
      });
      countEl.textContent = q ? `${found} resultados` : '';
      if (q) {
        el.querySelectorAll('.raw-sheet-group').forEach(group => {
          const body = group.querySelector('.raw-sheet-body');
          if (body.querySelectorAll('.raw-row:not([style*="display: none"])').length > 0 && body.classList.contains('hidden')) {
            body.classList.remove('hidden');
            group.querySelector('.raw-sheet-arrow').innerHTML = '&#9660;';
          }
        });
      }
    });
  }
}

function escapeHtml(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
