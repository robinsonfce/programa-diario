# Arbol de Fuentes — Programa Diario

**Fecha:** 2026-04-07

---

```
programa-diario/
├── index.html          ← Unico archivo fuente (1549 lineas)
│                         Contiene CSS + HTML + JavaScript
│                         Entry point: abrir en navegador
│
├── README.md           ← Documentacion de uso (43 lineas)
│
├── docs/               ← Documentacion generada (BMAD)
│   ├── index.md
│   ├── project-overview.md
│   ├── architecture.md
│   ├── source-tree-analysis.md
│   ├── component-inventory.md
│   ├── development-guide.md
│   └── project-scan-report.json
│
├── _bmad/              ← Configuracion BMAD (tooling)
│   ├── core/config.yaml
│   └── bmm/config.yaml
│
├── _bmad-output/       ← Artefactos BMAD generados
│
├── design-artifacts/   ← Artefactos de diseno (vacio)
│
└── .claude/            ← Configuracion Claude Code
    └── skills/         ← Skills BMAD instalados
```

## Estructura Interna de index.html

```
index.html (1549 lineas)
│
├── <head> (lineas 1-8)
│   ├── Meta viewport + charset
│   ├── <script> SheetJS CDN
│   └── <script> Chart.js CDN
│
├── <style> (lineas 9-207) — 198 lineas CSS
│   ├── CSS Custom Properties (tema oscuro)
│   ├── .nav — Barra de navegacion sticky
│   ├── .drop-zone — Zona de arrastre con feedback
│   ├── .tabs — Pestanas de vista
│   ├── .kpi / .kpi-row — Cards de indicadores
│   ├── .toggle-btn — Switch MW/PU
│   ├── .chart-grid / .chart-box — Grid de graficos
│   ├── .reservoir-grid / .res-card — Cards de embalses
│   ├── .plant-table-wrap — Tabla de centrales
│   ├── .delta-kpi — KPIs comparativos
│   ├── .raw-table-wrap — Vista datos crudos
│   └── @media (max-width: 900px) — Responsive basico
│
├── <body> (lineas 209-355) — 146 lineas HTML
│   ├── <nav> — Titulo + meta + boton reset
│   ├── #dropZone — Zona drag & drop con input file
│   ├── #dashboard — Contenedor principal (hidden)
│   │   ├── #tabBar — 4 pestanas
│   │   ├── #viewGeneration — Vista principal
│   │   │   ├── #kpis — Fila de KPIs
│   │   │   ├── #toggleUnit — Switch MW/PU
│   │   │   ├── #mwSection — 7 canvas Chart.js
│   │   │   ├── #puSection — 1 canvas (bubble chart)
│   │   │   ├── #reservoirs — Grid de embalses
│   │   │   ├── #chartVsSys + #chartCMg — 2 canvas
│   │   │   └── #plantTable — Tabla detalle
│   │   ├── #viewPolicy — Vista PO
│   │   ├── #viewCompare — Vista comparativo
│   │   └── #viewRaw — Vista datos brutos
│
└── <script> (lineas 356-1549) — 1193 lineas JavaScript
    ├── Constantes y datos (362-527)
    │   ├── HOURS, TYPE_ORDER, TYPE_COLORS
    │   ├── PMAX — Potencias maximas nominales
    │   ├── COLBUN_EXACT — Set de nombres
    │   └── RESERVOIR_CAPS — Cotas de embalses
    │
    ├── Clasificador de centrales (455-501)
    │   └── classifyPlant(name)
    │
    ├── Filtro Colbun (533-632)
    │   ├── COLBUN_EXACT, COLBUN_KEYWORDS
    │   ├── COLBUN_AMBIGUOUS (reglas de contexto)
    │   └── isColbunPlant(name)
    │
    ├── Excel Parser (634-921)
    │   ├── normalizePlantName(), getPmax()
    │   ├── parseExcelPRG() — Parser principal
    │   ├── parseReservoirData/FromMain()
    │   ├── parseSystemData()
    │   └── parseExcelPO()
    │
    ├── File Handling (923-1118)
    │   ├── Drag & Drop events
    │   ├── parseEML() — Extractor MIME/base64
    │   ├── handleFiles(), processExcelData()
    │   ├── updateFileChips()
    │   ├── resetAll(), removeFile()
    │   └── activateDashboard()
    │
    ├── View Router (1120-1139)
    │   ├── switchView()
    │   └── togglePU()
    │
    ├── Stats Calculator (1141-1183)
    │   ├── sumArrays(), shortName()
    │   ├── computeStats()
    │   └── destroyAndCreate()
    │
    └── Renderizadores (1186-1549)
        ├── renderGeneration() — Dashboard principal
        ├── buildStackedChart() — Perfil 24h
        ├── buildTypeChart() — Charts por tipo
        ├── buildPUChart() — Factor de planta (bubble)
        ├── buildVsSystem() — Colbun vs SEN
        ├── buildCMgChart() — Costo marginal
        ├── buildReservoirs() — Cards embalses
        ├── buildPlantTable() — Tabla con sparklines
        ├── renderPolicy() — Vista PO
        ├── renderCompare() — Comparativo + diverging
        └── renderRawView() — Datos crudos
```

## Carpetas Criticas

| Directorio | Proposito | Criticidad |
|-----------|-----------|-----------|
| `/` (raiz) | Contiene el unico archivo fuente | Alta |
| `/docs` | Documentacion del proyecto | Media |
