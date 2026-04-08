import { describe, it, expect } from 'vitest';
import { RESERVOIR_INFO, RESERVOIR_CAPS, PMAX } from '../src/constants.js';

describe('RESERVOIR_INFO', () => {
  const EMBALSES = ['COLBUN', 'MACHICURA', 'ANGOSTURA', 'CANUTILLAR'];

  it('define las 4 centrales de embalse de Colbun', () => {
    expect(Object.keys(RESERVOIR_INFO)).toEqual(EMBALSES);
  });

  it.each(EMBALSES)('%s tiene todos los campos requeridos', (key) => {
    const info = RESERVOIR_INFO[key];
    expect(info.nombre).toBeTruthy();
    expect(info.pmax_mw).toBeGreaterThan(0);
    expect(info.unidades).toBeGreaterThan(0);
    expect(info.rio).toBeTruthy();
    expect(info.comuna).toBeTruthy();
    expect(info.anno).toBeGreaterThan(1980);
    expect(info.cota_min).toBeGreaterThan(0);
    expect(info.cota_max).toBeGreaterThan(info.cota_min);
    expect(info.volumen_hm3).toBeGreaterThan(0);
    expect(info.tipo_presa).toBeTruthy();
    expect(info.altura_presa_m).toBeGreaterThan(0);
    expect(info.descripcion).toBeTruthy();
  });

  it('la potencia total de embalses es 1064.8 MW', () => {
    const total = Object.values(RESERVOIR_INFO).reduce((s, v) => s + v.pmax_mw, 0);
    expect(total).toBeCloseTo(1064.8, 1);
  });

  it.each(EMBALSES)('%s tiene Pmax consistente con PMAX', (key) => {
    const info = RESERVOIR_INFO[key];
    expect(PMAX[key]).toBe(info.pmax_mw);
  });
});

describe('RESERVOIR_CAPS', () => {
  it('se genera correctamente desde RESERVOIR_INFO', () => {
    expect(RESERVOIR_CAPS.COLBUN).toEqual([390, 435]);
    expect(RESERVOIR_CAPS.MACHICURA).toEqual([250, 260]);
    expect(RESERVOIR_CAPS.ANGOSTURA).toEqual([300, 342]);
    expect(RESERVOIR_CAPS.CANUTILLAR).toEqual([218, 242]);
  });

  it('tiene las mismas claves que RESERVOIR_INFO', () => {
    expect(Object.keys(RESERVOIR_CAPS).sort()).toEqual(Object.keys(RESERVOIR_INFO).sort());
  });
});
