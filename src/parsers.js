import * as XLSX from 'xlsx';
import { classifyPlant, isColbunPlant, normalizePlantName } from './filter.js';

export function parseExcelPRG(workbook) {
  const sheetNames = workbook.SheetNames;
  let genSheet = null;
  let sysSheet = null;
  let resSheet = null;

  for (const name of sheetNames) {
    if (/colb[uú]n|generaci|prg|programa|despacho/i.test(name)) genSheet = genSheet || name;
    if (/sistema|sen|demanda/i.test(name)) sysSheet = sysSheet || name;
    if (/embalse|cotas?|reserv/i.test(name)) resSheet = resSheet || name;
  }

  if (!genSheet) genSheet = sheetNames[0];

  const result = {
    generation: {},
    system: { demanda: [], generacion_total: [], costo_marginal: [] },
    reservoirs: {},
    meta: { sheets: sheetNames, fileName: '', date: '' }
  };

  const ws = workbook.Sheets[genSheet];
  const data = XLSX.utils.sheet_to_json(ws, { header: 1, defval: 0 });

  if (!data || data.length < 2) return result;

  // Find the header row with hours (1-24 or 00:00-23:00)
  let headerRow = -1;
  let nameCol = -1;
  let hourCols = [];

  for (let r = 0; r < Math.min(data.length, 20); r++) {
    const row = data[r];
    if (!row) continue;

    let numericCols = [];
    for (let c = 0; c < row.length; c++) {
      const v = row[c];
      if (v === null || v === undefined) continue;
      const s = String(v).trim();
      const n = parseInt(s);
      if (n >= 1 && n <= 24 && String(n) === s) {
        numericCols.push({ col: c, hour: n });
      }
      const hm = s.match(/^(\d{1,2}):00$/);
      if (hm) numericCols.push({ col: c, hour: parseInt(hm[1]) + 1 });
    }

    if (numericCols.length >= 20) {
      headerRow = r;
      numericCols.sort((a,b) => a.hour - b.hour);
      hourCols = numericCols.map(x => x.col);

      const minHourCol = Math.min(...hourCols);
      for (let c = 0; c < minHourCol; c++) {
        if (row[c] !== null && row[c] !== undefined) {
          const s = String(row[c]).toLowerCase();
          if (/central|nombre|barra|unidad|planta/i.test(s) || c === 0) {
            nameCol = c;
          }
        }
      }
      if (nameCol === -1) nameCol = Math.max(0, minHourCol - 1);
      break;
    }
  }

  if (headerRow === -1) {
    headerRow = 0;
    nameCol = 0;
    hourCols = Array.from({length:24}, (_,i) => i+1);
  }

  // Parse plant rows
  let currentType = null;
  for (let r = headerRow + 1; r < data.length; r++) {
    const row = data[r];
    if (!row || !row[nameCol]) continue;

    const rawName = String(row[nameCol]).trim();
    if (!rawName || rawName.length < 2) continue;

    if (/^t[eé]rmica/i.test(rawName)) { currentType = 'Termica'; continue; }
    if (/^hidro.*embalse/i.test(rawName)) { currentType = 'Hidro Embalse'; continue; }
    if (/^hidro.*pasada/i.test(rawName)) { currentType = 'Hidro Pasada'; continue; }
    if (/^e[oó]lica/i.test(rawName)) { currentType = 'Eolica'; continue; }
    if (/^solar|^fotovolt/i.test(rawName)) { currentType = 'Solar'; continue; }
    if (/^bess|^almacenamiento|^bater[ií]a/i.test(rawName)) { currentType = 'BESS'; continue; }
    if (/^total|^subtotal|^suma/i.test(rawName)) continue;
    if (/^demanda/i.test(rawName)) {
      result.system.demanda = hourCols.map(c => parseFloat(row[c]) || 0);
      continue;
    }
    if (/^generaci[oó]n\s*total/i.test(rawName)) {
      result.system.generacion_total = hourCols.map(c => parseFloat(row[c]) || 0);
      continue;
    }
    if (/^costo\s*marginal|^cmg/i.test(rawName)) {
      result.system.costo_marginal = hourCols.map(c => parseFloat(row[c]) || 0);
      continue;
    }

    if (!isColbunPlant(rawName)) continue;

    const values = hourCols.map(c => {
      const v = parseFloat(row[c]);
      return isNaN(v) ? 0 : v;
    });

    if (values.every(v => v === 0)) continue;

    // Siempre usar classifyPlant para centrales de Colbun —
    // el PRG del CEN tiene headers por tipo para TODO el SEN,
    // no solo para Colbun, y las secciones no corresponden
    // con la clasificacion interna del portfolio de Colbun.
    const type = classifyPlant(rawName);
    const plantKey = normalizePlantName(rawName);

    if (!result.generation[type]) result.generation[type] = {};
    result.generation[type][plantKey] = values;
  }

  // Parse reservoirs
  if (resSheet) {
    const rws = workbook.Sheets[resSheet];
    const rdata = XLSX.utils.sheet_to_json(rws, { header: 1, defval: 0 });
    parseReservoirData(rdata, result);
  }

  if (Object.keys(result.reservoirs).length === 0) {
    parseReservoirFromMain(data, headerRow, result);
  }

  // Parse system sheet
  if (sysSheet && sysSheet !== genSheet) {
    const sws = workbook.Sheets[sysSheet];
    const sdata = XLSX.utils.sheet_to_json(sws, { header: 1, defval: 0 });
    parseSystemData(sdata, result);
  }

  // Extract date
  for (let r = 0; r < Math.min(data.length, 10); r++) {
    const row = data[r];
    if (!row) continue;
    for (let c = 0; c < row.length; c++) {
      const val = row[c];
      if (val === null || val === undefined) continue;

      // Excel serial date number (e.g. 46120 = 2026-04-08)
      // Epoch Excel: 1900-01-01 = 1 (con bug de leap year 1900)
      if (typeof val === 'number' && val > 40000 && val < 60000) {
        const epoch = new Date(1899, 11, 30); // Excel epoch
        const d = new Date(epoch.getTime() + val * 86400000);
        const dd = String(d.getDate()).padStart(2, '0');
        const mm = String(d.getMonth() + 1).padStart(2, '0');
        result.meta.date = `${dd}/${mm}/${d.getFullYear()}`;
        break;
      }

      const s = String(val);
      // Formato DD/MM/YYYY o DD-MM-YYYY
      const dm = s.match(/(\d{2})[\/\-](\d{2})[\/\-](\d{4})/);
      if (dm) { result.meta.date = `${dm[1]}/${dm[2]}/${dm[3]}`; break; }
      // Formato YYMMDD (6 digitos exactos, solo si el string completo es 6 digitos)
      if (/^\d{6}$/.test(s)) {
        const yy = s.slice(0,2), mm = s.slice(2,4), dd = s.slice(4,6);
        if (parseInt(mm) >= 1 && parseInt(mm) <= 12 && parseInt(dd) >= 1 && parseInt(dd) <= 31) {
          result.meta.date = `${dd}/${mm}/20${yy}`;
          break;
        }
      }
    }
    if (result.meta.date) break;
  }

  return result;
}

function parseReservoirData(data, result) {
  const resNames = { COLBUN:/colb[uú]n/i, MACHICURA:/machicura/i, ANGOSTURA:/angostura/i, CANUTILLAR:/canutillar/i };
  for (let r = 0; r < data.length; r++) {
    const row = data[r];
    if (!row) continue;
    const name = String(row[0] || '').trim();
    for (const [key, re] of Object.entries(resNames)) {
      if (re.test(name)) {
        result.reservoirs[key] = {
          nombre: name,
          cota_ini: parseFloat(row[1]) || 0,
          cota_fin: parseFloat(row[2]) || 0,
          gen_gwh: parseFloat(row[3]) || 0,
          afluente_m3s: parseFloat(row[4]) || 0,
        };
      }
    }
  }
}

function parseReservoirFromMain(data, startRow, result) {
  const resNames = { COLBUN:/colb[uú]n/i, MACHICURA:/machicura/i, ANGOSTURA:/angostura/i, CANUTILLAR:/canutillar/i };
  for (let r = 0; r < data.length; r++) {
    const row = data[r];
    if (!row) continue;
    const s = String(row[0] || '').toLowerCase();
    if (/embalse|cota/i.test(s)) {
      for (let rr = r+1; rr < Math.min(data.length, r+20); rr++) {
        const rrow = data[rr];
        if (!rrow) continue;
        const rname = String(rrow[0] || '').trim();
        for (const [key, re] of Object.entries(resNames)) {
          if (re.test(rname) && !result.reservoirs[key]) {
            result.reservoirs[key] = {
              nombre: rname,
              cota_ini: parseFloat(rrow[1]) || 0,
              cota_fin: parseFloat(rrow[2]) || 0,
              gen_gwh: parseFloat(rrow[3]) || 0,
              afluente_m3s: parseFloat(rrow[4]) || 0,
            };
          }
        }
      }
      break;
    }
  }
}

function parseSystemData(data, result) {
  for (let r = 0; r < data.length; r++) {
    const row = data[r];
    if (!row) continue;
    const name = String(row[0] || '').trim().toLowerCase();
    if (/demanda/i.test(name) && !result.system.demanda.length) {
      result.system.demanda = row.slice(1, 25).map(v => parseFloat(v) || 0);
    }
    if (/generaci[oó]n\s*total/i.test(name) && !result.system.generacion_total.length) {
      result.system.generacion_total = row.slice(1, 25).map(v => parseFloat(v) || 0);
    }
    if (/costo\s*marginal|cmg/i.test(name) && !result.system.costo_marginal.length) {
      result.system.costo_marginal = row.slice(1, 25).map(v => parseFloat(v) || 0);
    }
  }
}

export function parseExcelPO(workbook) {
  const result = { sheets: {} };
  for (const name of workbook.SheetNames) {
    const ws = workbook.Sheets[name];
    result.sheets[name] = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
  }
  return result;
}

export function parseEML(text) {
  const boundaryMatch = text.match(/boundary="?([^"\r\n;]+)"?/i);
  if (!boundaryMatch) return [];

  const boundary = boundaryMatch[1];
  const parts = text.split('--' + boundary);
  const attachments = [];

  for (const part of parts) {
    const nameMatch = part.match(/name="?([^"\r\n;]+\.xlsx)"?/i);
    if (!nameMatch) continue;

    const name = nameMatch[1].trim();
    const bodyStart = part.search(/\r?\n\r?\n/);
    if (bodyStart === -1) continue;

    let b64 = part.slice(bodyStart).trim();
    const endIdx = b64.indexOf('--' + boundary);
    if (endIdx !== -1) b64 = b64.slice(0, endIdx);
    b64 = b64.replace(/[\r\n\s]/g, '');
    if (b64.length < 100) continue;

    try {
      const binary = atob(b64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
      attachments.push({ name, data: bytes });
    } catch (e) {
      console.warn('Failed to decode attachment:', name, e);
    }
  }
  return attachments;
}
