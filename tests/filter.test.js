import { describe, it, expect } from 'vitest';
import { classifyPlant, isColbunPlant, normalizePlantName, getPmax } from '../src/filter.js';

describe('classifyPlant', () => {
  // Hidro Embalse
  it.each([
    ['Colbún', 'Hidro Embalse'],
    ['COLBUN1', 'Hidro Embalse'],
    ['Machicura', 'Hidro Embalse'],
    ['Angostura', 'Hidro Embalse'],
    ['ANGOSTURA3', 'Hidro Embalse'],
    ['Canutillar', 'Hidro Embalse'],
  ])('clasifica %s como %s', (name, expected) => {
    expect(classifyPlant(name)).toBe(expected);
  });

  // Hidro Pasada
  it.each([
    ['Rucue', 'Hidro Pasada'],
    ['Quilleco', 'Hidro Pasada'],
    ['CH-Hornitos', 'Hidro Pasada'],
    ['Blanco', 'Hidro Pasada'],
    ['Los Quilos', 'Hidro Pasada'],
    ['Lámina', 'Hidro Pasada'],
    ['San Ignacio', 'Hidro Pasada'],
    ['Juncal', 'Hidro Pasada'],
    ['Chacabuquito', 'Hidro Pasada'],
    ['Chiburgo', 'Hidro Pasada'],
    ['San Clemente', 'Hidro Pasada'],
  ])('clasifica %s como %s', (name, expected) => {
    expect(classifyPlant(name)).toBe(expected);
  });

  // Eolica
  it.each([
    ['PE San Juan', 'Eolica'],
    ['PE Totoral', 'Eolica'],
    ['PE Horizonte Sur', 'Eolica'],
    ['PE Horizonte Norte', 'Eolica'],
  ])('clasifica %s como %s', (name, expected) => {
    expect(classifyPlant(name)).toBe(expected);
  });

  // Solar
  it.each([
    ['PFV Diego Almagro Sur', 'Solar'],
    ['PFV Ovejería', 'Solar'],
    ['PFV Machicura', 'Solar'],
    ['Diego Almagro Sur', 'Solar'],
  ])('clasifica %s como %s', (name, expected) => {
    expect(classifyPlant(name)).toBe(expected);
  });

  // Termica
  it.each([
    ['Nehuenco 1', 'Termica'],
    ['Nehuenco 2', 'Termica'],
    ['Nehuenco 9B', 'Termica'],
    ['Candelaria', 'Termica'],
    ['Antilhue', 'Termica'],
    ['Santa María', 'Termica'],
    ['Los Pinos', 'Termica'],
  ])('clasifica %s como %s', (name, expected) => {
    expect(classifyPlant(name)).toBe(expected);
  });

  // BESS
  it('clasifica BESS DAS como BESS', () => {
    expect(classifyPlant('BESS DAS')).toBe('BESS');
  });

  // Conflicto Machicura Solar vs Machicura Hidro
  it('distingue Machicura Solar de Machicura Hidro', () => {
    expect(classifyPlant('Machicura Solar')).toBe('Solar');
    expect(classifyPlant('Machicura')).toBe('Hidro Embalse');
  });
});

describe('isColbunPlant', () => {
  // Centrales de Colbun — deben pasar
  it.each([
    'COLBUN', 'Colbún 1', 'Machicura', 'Angostura', 'Canutillar',
    'Rucue', 'Quilleco', 'CH-Hornitos', 'Blanco',
    'Nehuenco 1', 'Candelaria', 'Santa María', 'Los Pinos',
    'PE San Juan', 'PFV Diego Almagro Sur', 'BESS DAS',
  ])('acepta %s como central Colbun', (name) => {
    expect(isColbunPlant(name)).toBe(true);
  });

  // Centrales que NO son de Colbun — deben rechazarse
  it.each([
    'Ralco', 'Pangue', 'El Toro', 'Rapel',
    'Guacolda', 'Bocamina', 'Ventanas',
    'Parque Eolico Valle de los Vientos',
    'PFV El Romero',
  ])('rechaza %s como central Colbun', (name) => {
    expect(isColbunPlant(name)).toBe(false);
  });

  // Casos ambiguos con contexto
  it('acepta Hornitos con prefijo CH (Colbun)', () => {
    expect(isColbunPlant('CH-Hornitos')).toBe(true);
  });

  it('acepta PFV Machicura (solar Colbun)', () => {
    expect(isColbunPlant('PFV Machicura')).toBe(true);
  });

  it('rechaza PFV que no es de Colbun', () => {
    expect(isColbunPlant('PFV El Romero')).toBe(false);
  });

  it('rechaza PE que no es de Colbun', () => {
    expect(isColbunPlant('PE Los Cururos')).toBe(false);
  });
});

describe('normalizePlantName', () => {
  it('normaliza nombres con espacios y prefijos', () => {
    expect(normalizePlantName('  Nehuenco 1  ')).toBe('NEHUENCO1');
    expect(normalizePlantName('C. Colbún')).toBe('COLBUN');
    expect(normalizePlantName('Central Machicura')).toBe('MACHICURA');
  });
});

describe('getPmax', () => {
  it('retorna Pmax correcto para centrales conocidas', () => {
    expect(getPmax('COLBUN')).toBe(474);
    expect(getPmax('Machicura')).toBe(95);
    expect(getPmax('Angostura')).toBe(323.8);
    expect(getPmax('Nehuenco 1')).toBe(368);
    expect(getPmax('Santa María')).toBe(342);
    expect(getPmax('Rucue')).toBe(178.4);
  });

  it('retorna Pmax para variantes de nombre', () => {
    expect(getPmax('COLBUN1')).toBe(237);
    expect(getPmax('COLBUN2')).toBe(237);
    expect(getPmax('CANDELARIA1')).toBe(137.1);
  });

  it('retorna 0 para centrales desconocidas', () => {
    expect(getPmax('Central Inexistente XYZ')).toBe(0);
  });
});
