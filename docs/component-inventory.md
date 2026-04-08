# Inventario de Componentes UI — Programa Diario

**Fecha:** 2026-04-07

---

## Componentes de Layout

| Componente | Selector CSS | Proposito |
|-----------|-------------|-----------|
| Nav Bar | `.nav` | Barra superior sticky con titulo, meta y acciones |
| Wrap | `.wrap` | Contenedor principal max-width 1400px |
| Tab Bar | `.tabs` | Sistema de pestanas (4 vistas) |
| Chart Grid | `.chart-grid` | Grid responsive 2 columnas para graficos |
| KPI Row | `.kpi-row` | Grid auto-fit para tarjetas KPI |
| Reservoir Grid | `.reservoir-grid` | Grid auto-fit para cards de embalses |

## Componentes Interactivos

| Componente | Selector/ID | Proposito |
|-----------|------------|-----------|
| Drop Zone | `#dropZone` | Zona drag & drop con input file oculto |
| File Chips | `.file-chip` | Badges con nombre de archivo y boton eliminar |
| Toggle MW/PU | `#toggleUnit` | Switch animado entre unidades MW y %PU |
| Tab Button | `.tab` | Pestana clickable con estado activo |
| Button | `.btn` | Boton generico (reset, acciones) |

## Componentes de Datos

| Componente | Selector/ID | Proposito |
|-----------|------------|-----------|
| KPI Card | `.kpi` | Tarjeta con valor, label y subtexto |
| Chart Box | `.chart-box` | Contenedor de grafico con titulo y unit-tag |
| Reservoir Card | `.res-card` | Card de embalse con barra de progreso |
| Plant Table | `#plantTable` | Tabla de centrales con sparklines SVG |
| Type Badge | `.type-badge` | Badge coloreado por tipo de generacion |
| Delta KPI | `.delta-kpi` | KPI comparativo con porcentaje y flechas |
| Raw Table | `.raw-table-wrap` | Tabla scrollable para datos brutos |

## Vistas (Tabs)

| Vista | ID | Contenido |
|-------|-----|-----------|
| Programa de Generacion | `#viewGeneration` | KPIs + charts + embalses + tabla |
| Politica de Operacion | `#viewPolicy` | Tablas por hoja del archivo PO |
| Comparativo | `#viewCompare` | Delta KPIs + overlay + diverging chart |
| Datos Brutos | `#viewRaw` | Todas las hojas Excel en tablas |

## Graficos Chart.js

| Canvas ID | Tipo | Tamano | Contenido |
|-----------|------|--------|-----------|
| `chartStacked` | Line (stacked, fill) | 400px hero | Perfil 24h apilado por tipo |
| `chartHE` | Line (stacked, fill) | 320px | Hidro Embalse por central |
| `chartHP` | Line (stacked, fill) | 320px | Hidro Pasada por central |
| `chartWind` | Line (stacked, fill) | 320px | Eolicas por central |
| `chartSolar` | Line (stacked, fill) | 320px | Solares por central |
| `chartThermal` | Line (stacked, fill) | 320px | Termicas por central |
| `chartBESS` | Line (stacked, fill) | 320px | BESS (condicional) |
| `chartPU` | Bubble | Dinamico | Factor de planta grilla horaria |
| `chartVsSys` | Line | 320px | Colbun vs Demanda SEN |
| `chartCMg` | Line | 320px | Costo Marginal Quillota |
| `chartOverlay` | Line | 400px | Comparativo 24h overlay |
| `chartDiverging` | Bar (horizontal) | 500px | Variacion % por central |

## Sistema de Diseno

### Paleta de Colores (CSS Custom Properties)

```css
--bg:      #0a0e1a   /* Fondo principal */
--surface: #0d1b2a   /* Superficie elevada */
--card:    #112240   /* Fondo de tarjetas */
--border:  #1e3a5f   /* Bordes */
--accent:  #4fc3f7   /* Acento principal (azul claro) */
--text:    #e6edf3   /* Texto principal */
--text2:   #78909c   /* Texto secundario */
--red:     #ef5350   /* Alerta/negativo */
--orange:  #ff9800   /* Advertencia */
--yellow:  #ffd54f   /* Solar/PU */
--green:   #66bb6a   /* Positivo */
```

### Colores por Tipo de Generacion

| Tipo | Background | Border | Clase CSS |
|------|-----------|--------|-----------|
| Termica | rgba(239,154,154,0.55) | #ef9a9a | `.thermal` |
| Hidro Embalse | rgba(206,147,216,0.55) | #ce93d8 | `.hydro-e` |
| Hidro Pasada | rgba(79,195,247,0.55) | #4fc3f7 | `.hydro-p` |
| Eolica | rgba(129,199,132,0.55) | #81c784 | `.wind` |
| Solar | rgba(255,213,79,0.55) | #ffd54f | `.solar` |
| BESS | rgba(128,203,196,0.55) | #80cbc4 | `.bess` |

### Responsive

- Breakpoint unico: `900px`
- Charts pasan a 1 columna
- KPIs pasan a 2 columnas
- Charts reducen altura (hero: 300px, secondary: 260px)
