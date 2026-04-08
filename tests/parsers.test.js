import { describe, it, expect } from 'vitest';
import * as XLSX from 'xlsx';
import { parseExcelPRG, parseExcelPO, parseEML } from '../src/parsers.js';

// ─── Helper: crear workbook de prueba ───
function makeTestWorkbook(rows, sheetName = 'Colbún') {
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet(rows);
  XLSX.utils.book_append_sheet(wb, ws, sheetName);
  return wb;
}

describe('parseExcelPRG', () => {
  it('parsea un workbook basico con horas 1-24', () => {
    const hours = Array.from({length:24}, (_,i) => i+1);
    const rows = [
      ['Central', ...hours],
      ['Colbún 1', ...Array.from({length:24}, () => 200)],
      ['Colbún 2', ...Array.from({length:24}, () => 150)],
      ['Ralco', ...Array.from({length:24}, () => 300)],  // No es Colbun
    ];

    const wb = makeTestWorkbook(rows);
    const result = parseExcelPRG(wb);

    // Debe tener generacion
    expect(Object.keys(result.generation).length).toBeGreaterThan(0);

    // Debe incluir Colbun (Hidro Embalse)
    const he = result.generation['Hidro Embalse'];
    expect(he).toBeDefined();

    // Debe tener Colbun (normalizePlantName preserva acentos en mayusculas)
    const plantNames = Object.keys(he);
    expect(plantNames.some(n => n.includes('COLB'))).toBe(true);

    // No debe incluir Ralco
    const allPlants = Object.values(result.generation).flatMap(g => Object.keys(g));
    expect(allPlants.some(n => n.includes('RALCO'))).toBe(false);
  });

  it('detecta horas en formato HH:00', () => {
    const hours = Array.from({length:24}, (_,i) => `${String(i).padStart(2,'0')}:00`);
    const rows = [
      ['Central', ...hours],
      ['Nehuenco 1', ...Array.from({length:24}, () => 350)],
    ];

    const wb = makeTestWorkbook(rows);
    const result = parseExcelPRG(wb);

    const termica = result.generation['Termica'];
    expect(termica).toBeDefined();
    expect(Object.keys(termica).some(n => n.includes('NEHUENCO'))).toBe(true);
  });

  it('ignora filas con todos ceros', () => {
    const hours = Array.from({length:24}, (_,i) => i+1);
    const rows = [
      ['Central', ...hours],
      ['Colbún 1', ...Array.from({length:24}, () => 0)],  // todos ceros
      ['Colbún 2', ...Array.from({length:24}, () => 100)],
    ];

    const wb = makeTestWorkbook(rows);
    const result = parseExcelPRG(wb);

    const he = result.generation['Hidro Embalse'] || {};
    const plants = Object.keys(he);
    // Colbun1 con todos ceros NO debe aparecer
    // Colbun1 con todos ceros NO debe aparecer
    expect(plants.filter(n => n.includes('1')).length).toBe(0);
    // Colbun2 SI debe aparecer
    expect(plants.some(n => n.includes('2'))).toBe(true);
  });

  it('extrae demanda del sistema', () => {
    const hours = Array.from({length:24}, (_,i) => i+1);
    const demanda = Array.from({length:24}, () => 10000);
    const rows = [
      ['Central', ...hours],
      ['Colbún 1', ...Array.from({length:24}, () => 200)],
      ['Demanda', ...demanda],
    ];

    const wb = makeTestWorkbook(rows);
    const result = parseExcelPRG(wb);

    expect(result.system.demanda).toEqual(demanda);
  });

  it('extrae fecha del contenido', () => {
    const hours = Array.from({length:24}, (_,i) => i+1);
    const rows = [
      ['Programa de Generación 07/04/2026', '', ''],
      ['Central', ...hours],
      ['Colbún', ...Array.from({length:24}, () => 400)],
    ];

    const wb = makeTestWorkbook(rows);
    const result = parseExcelPRG(wb);

    expect(result.meta.date).toBe('07/04/2026');
  });

  it('detecta headers de tipo como separadores', () => {
    const hours = Array.from({length:24}, (_,i) => i+1);
    const rows = [
      ['Central', ...hours],
      ['Hidro Embalse', ...Array.from({length:24}, () => '')],
      ['Colbún', ...Array.from({length:24}, () => 400)],
      ['Térmica', ...Array.from({length:24}, () => '')],
      ['Nehuenco 1', ...Array.from({length:24}, () => 350)],
    ];

    const wb = makeTestWorkbook(rows);
    const result = parseExcelPRG(wb);

    expect(result.generation['Hidro Embalse']).toBeDefined();
    expect(result.generation['Termica']).toBeDefined();
  });

  it('retorna estructura vacia para workbook sin datos', () => {
    const wb = makeTestWorkbook([['sin datos']]);
    const result = parseExcelPRG(wb);

    expect(Object.keys(result.generation).length).toBe(0);
    expect(result.system.demanda).toEqual([]);
  });
});

describe('parseExcelPO', () => {
  it('parsea politica de operacion como tablas por hoja', () => {
    const wb = XLSX.utils.book_new();
    const ws1 = XLSX.utils.aoa_to_sheet([['Col1', 'Col2'], ['a', 'b']]);
    const ws2 = XLSX.utils.aoa_to_sheet([['X', 'Y'], [1, 2]]);
    XLSX.utils.book_append_sheet(wb, ws1, 'Hoja1');
    XLSX.utils.book_append_sheet(wb, ws2, 'Hoja2');

    const result = parseExcelPO(wb);

    expect(Object.keys(result.sheets)).toEqual(['Hoja1', 'Hoja2']);
    expect(result.sheets['Hoja1'].length).toBe(2);
    expect(result.sheets['Hoja2'][0]).toEqual(['X', 'Y']);
  });
});

describe('parseEML', () => {
  it('retorna array vacio sin boundary', () => {
    expect(parseEML('plain text email')).toEqual([]);
  });

  it('retorna array vacio si no hay adjuntos xlsx', () => {
    const eml = `Content-Type: multipart/mixed; boundary="----=_Part_123"

------=_Part_123
Content-Type: text/plain

Hello world
------=_Part_123--`;
    expect(parseEML(eml)).toEqual([]);
  });
});
