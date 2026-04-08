import './styles.css';
import * as XLSX from 'xlsx';
import { parseExcelPRG, parseExcelPO, parseEML } from './parsers.js';
import { setLogFilterRejects } from './filter.js';
import { renderGeneration, renderCompare, renderPolicy, renderRawView, destroyAllCharts } from './charts.js';

// ─── State ───
let parsedFiles = {};
let currentData = null;
let compareData = null;
let isPU = false;

// ─── DOM refs ───
const dropZone = document.getElementById('dropZone');
const fileInput = document.getElementById('fileInput');

// ─── Drag & Drop ───
['dragenter','dragover'].forEach(e => {
  dropZone.addEventListener(e, ev => { ev.preventDefault(); dropZone.classList.add('dragover'); });
});
['dragleave','drop'].forEach(e => {
  dropZone.addEventListener(e, ev => { ev.preventDefault(); dropZone.classList.remove('dragover'); });
});
dropZone.addEventListener('drop', ev => handleFiles(ev.dataTransfer.files));
fileInput.addEventListener('change', ev => handleFiles(ev.target.files));

// ─── File Processing ───
function processExcelData(data, fname) {
  try {
    const wb = XLSX.read(data, { type: 'array' });
    const isPRG = /^PRG/i.test(fname) || /programa.*generaci/i.test(fname);
    const isPO = /^PO\d/i.test(fname) || /pol[ií]tica/i.test(fname);

    if (isPRG || (!isPO && wb.SheetNames.length > 0)) {
      const parsed = parseExcelPRG(wb);
      parsed.meta.fileName = fname;
      if (!parsed.meta.date) {
        const dm = fname.match(/(\d{6})/);
        if (dm) {
          const yy = dm[1].slice(0,2), mm = dm[1].slice(2,4), dd = dm[1].slice(4,6);
          parsed.meta.date = `${dd}/${mm}/20${yy}`;
        }
      }
      parsedFiles[fname] = { type: 'PRG', raw: wb, parsed };
    }
    if (isPO) {
      parsedFiles[fname] = { type: 'PO', raw: wb, parsed: parseExcelPO(wb) };
    }
  } catch (err) {
    console.error('Error parsing Excel:', fname, err);
  }
}

function handleFiles(fileList) {
  Array.from(fileList).forEach(file => {
    const fname = file.name.toLowerCase();
    const isEML = fname.endsWith('.eml');
    const isMSG = fname.endsWith('.msg');

    if (isEML) {
      const reader = new FileReader();
      reader.onload = function(e) {
        try {
          const text = e.target.result;
          const attachments = parseEML(text);
          if (attachments.length === 0) {
            alert('No se encontraron adjuntos .xlsx en el archivo EML.\nIntenta extraer los archivos PRG/PO manualmente.');
            return;
          }
          attachments.forEach(att => processExcelData(att.data, att.name));
          updateFileChips();
          activateDashboard();
        } catch (err) {
          console.error('Error parsing EML:', err);
          alert('Error al leer EML: ' + err.message);
        }
      };
      reader.readAsText(file);
    } else if (isMSG) {
      alert('Archivos .msg no son soportados directamente.\nGuarda el correo como .eml desde Outlook, o extrae los adjuntos PRG/PO .xlsx manualmente.');
    } else {
      const reader = new FileReader();
      reader.onload = function(e) {
        try {
          const data = new Uint8Array(e.target.result);
          processExcelData(data, file.name);
          updateFileChips();
          activateDashboard();
        } catch (err) {
          console.error('Error parsing file:', err);
          alert('Error al leer ' + file.name + ': ' + err.message);
        }
      };
      reader.readAsArrayBuffer(file);
    }
  });
}

// ─── UI Updates ───
function updateFileChips() {
  const chips = document.getElementById('fileChips');
  chips.innerHTML = Object.keys(parsedFiles).map(name => {
    const f = parsedFiles[name];
    return `<span class="file-chip">${f.type === 'PRG' ? '&#128200;' : '&#128203;'} ${name} <span class="remove" data-name="${name}">&times;</span></span>`;
  }).join('');

  chips.querySelectorAll('.remove').forEach(btn => {
    btn.addEventListener('click', () => removeFile(btn.dataset.name));
  });
}

function removeFile(name) {
  delete parsedFiles[name];
  updateFileChips();
  if (Object.keys(parsedFiles).length === 0) {
    document.getElementById('dashboard').classList.add('hidden');
    dropZone.classList.remove('hidden');
    document.getElementById('btnReset').style.display = 'none';
  } else {
    activateDashboard();
  }
}

function resetAll() {
  parsedFiles = {};
  currentData = null;
  compareData = null;
  destroyAllCharts();
  document.getElementById('dashboard').classList.add('hidden');
  dropZone.classList.remove('hidden');
  document.getElementById('fileChips').innerHTML = '';
  document.getElementById('btnReset').style.display = 'none';
  document.getElementById('navMeta').textContent = 'Arrastra archivos PRG / PO (.xlsx) para visualizar';
}

function activateDashboard() {
  const prgs = Object.entries(parsedFiles).filter(([,v]) => v.type === 'PRG');
  const pos = Object.entries(parsedFiles).filter(([,v]) => v.type === 'PO');

  if (prgs.length === 0 && pos.length === 0) return;

  dropZone.classList.add('hidden');
  document.getElementById('dashboard').classList.remove('hidden');
  document.getElementById('btnReset').style.display = '';

  if (prgs.length > 0) {
    currentData = prgs[0][1].parsed;
    const dateStr = currentData.meta.date || 'fecha no detectada';
    const fname = currentData.meta.fileName || prgs[0][0];
    document.getElementById('navMeta').textContent = `${fname} | ${dateStr} | Fuente: Operador CO`;

    if (prgs.length >= 2) {
      compareData = prgs[1][1].parsed;
      document.querySelector('.tab[data-view="compare"]').style.display = '';
    } else {
      compareData = null;
      document.querySelector('.tab[data-view="compare"]').style.display = 'none';
    }

    renderGeneration(currentData, isPU);
  }

  document.querySelector('.tab[data-view="policy"]').style.display = pos.length > 0 ? '' : 'none';
  if (pos.length > 0) renderPolicy(pos[0][1].parsed);

  renderRawView(parsedFiles);
}

// ─── View Switching ───
function switchView(view) {
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
  document.querySelector(`.tab[data-view="${view}"]`).classList.add('active');
  document.getElementById('viewGeneration').classList.toggle('hidden', view !== 'generation');
  document.getElementById('viewPolicy').classList.toggle('hidden', view !== 'policy');
  document.getElementById('viewCompare').classList.toggle('hidden', view !== 'compare');
  document.getElementById('viewRaw').classList.toggle('hidden', view !== 'raw');

  if (view === 'compare' && compareData) renderCompare(currentData, compareData);
}

function togglePU() {
  isPU = !isPU;
  document.getElementById('toggleUnit').classList.toggle('pu', isPU);
  document.getElementById('mwSection').classList.toggle('hidden', isPU);
  document.getElementById('puSection').classList.toggle('hidden', !isPU);
  renderGeneration(currentData, isPU);
}

// ─── Event Listeners (replacing inline onclick) ───
document.getElementById('btnReset').addEventListener('click', resetAll);
document.getElementById('toggleUnit').addEventListener('click', togglePU);

document.querySelectorAll('.tab').forEach(tab => {
  tab.addEventListener('click', () => switchView(tab.dataset.view));
});

// ─── Debug API ───
window._logFilterRejects = false;
Object.defineProperty(window, '_logFilterRejects', {
  set(v) { setLogFilterRejects(v); },
  get() { return false; }
});

// ─── Dev autoload (para testing) ───
if (new URLSearchParams(location.search).has('autoload')) {
  Promise.all([
    fetch('/test/PRG260408.xlsx').then(r => r.arrayBuffer()),
    fetch('/test/PO260408.xlsx').then(r => r.arrayBuffer()),
  ]).then(([prg, po]) => {
    processExcelData(new Uint8Array(prg), 'PRG260408.xlsx');
    processExcelData(new Uint8Array(po), 'PO260408.xlsx');
    updateFileChips();
    activateDashboard();
  });
}
