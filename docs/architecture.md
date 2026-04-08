# Arquitectura — Programa Diario de Operacion

**Fecha:** 2026-04-07
**Tipo:** Web SPA client-side, single-file
**Patron:** IIFE Module con estado encapsulado

---

## 1. Vision General

```
┌─────────────────────────────────────────────────────┐
│                   NAVEGADOR                         │
│                                                     │
│  ┌──────────┐   ┌──────────┐   ┌────────────────┐  │
│  │ Drop Zone│──>│  Parser  │──>│  State Manager │  │
│  │ (D&D/EML)│   │ (SheetJS)│   │  (parsedFiles) │  │
│  └──────────┘   └──────────┘   └───────┬────────┘  │
│                                        │            │
│                    ┌───────────────────┤            │
│                    v                   v            │
│  ┌─────────────────────┐  ┌────────────────────┐   │
│  │  Stats Calculator   │  │   View Router      │   │
│  │  (computeStats)     │  │  (switchView)      │   │
│  └─────────┬───────────┘  └────────────────────┘   │
│            │                                        │
│            v                                        │
│  ┌─────────────────────────────────────────────┐   │
│  │              Chart.js Renderer              │   │
│  │  Stacked · Type · PU Bubble · Overlay ·     │   │
│  │  CMg · VsSystem · Diverging                 │   │
│  └─────────────────────────────────────────────┘   │
│                                                     │
│  ┌─────────────────────────────────────────────┐   │
│  │              DOM Renderer                   │   │
│  │  KPIs · Embalses · PlantTable · Raw         │   │
│  └─────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────┘
         │                           │
         v                           v
    ┌─────────┐                ┌──────────┐
    │ CDN     │                │ Archivos │
    │Chart.js │                │ Excel    │
    │SheetJS  │                │ PRG/PO   │
    └─────────┘                └──────────┘
```

## 2. Modulos Funcionales

### 2.1 Datos y Constantes (lineas 362-527)

| Constante | Proposito |
|-----------|-----------|
| `HOURS` | Array 00:00-23:00 para eje X |
| `TYPE_ORDER` | Orden de tipos de generacion |
| `TYPE_COLORS` | Paleta por tipo (RGBA/hex) |
| `PLANT_COLORS` | 16 colores para centrales individuales |
| `PMAX` | Potencias maximas nominales por central (MW) — 50+ entradas verificadas contra colbun.cl |
| `COLBUN_EXACT` | Set de nombres exactos de centrales Colbun |
| `COLBUN_KEYWORDS` | Keywords para match por contenido |
| `COLBUN_AMBIGUOUS` | Reglas de desambiguacion (Hornitos, Blanco, etc.) |
| `RESERVOIR_CAPS` | Cotas min/max de embalses (msnm) |

### 2.2 Filtro Colbun (lineas 455-632)

Sistema de clasificacion y filtrado de centrales:

- **`classifyPlant(name)`** — Clasifica una central en tipo (Termica, Hidro Embalse, etc.)
  - Orden de evaluacion: BESS → Solar → Eolica → Hidro Embalse → Hidro Pasada → Termica
  - Manejo especial para evitar colisiones (ej: Machicura Solar vs Machicura Hidro)

- **`isColbunPlant(name)`** — Determina si una central pertenece a Colbun
  - 4 niveles de match: exacto → keyword → ambiguo con contexto → prefijo PFV/PE
  - Debug: `window._logFilterRejects = true` para log de rechazos

### 2.3 Excel Parser (lineas 634-921)

- **`parseExcelPRG(workbook)`** — Parser principal del programa de generacion
  - Detecta automaticamente la fila header con horas (1-24 o HH:00)
  - Busca hojas por nombre: generacion, sistema, embalses
  - Filtra solo centrales Colbun via `isColbunPlant()`
  - Extrae fecha del contenido o nombre de archivo

- **`parseExcelPO(workbook)`** — Parser de politica de operacion (tabular directo)

- **`parseEML(text)`** — Extrae adjuntos .xlsx desde archivos de correo EML
  - Detecta boundaries MIME, decodifica base64

### 2.4 Manejo de Archivos (lineas 923-1118)

- Drag & Drop con feedback visual
- `handleFiles()` — Routing: EML → parseEML → processExcelData, XLSX → processExcelData directo
- `activateDashboard()` — Orquesta la activacion del dashboard tras cargar archivos
- Auto-deteccion PRG vs PO por nombre de archivo

### 2.5 Motor de Visualizacion (lineas 1140-1424)

**Graficos Chart.js (8 tipos):**

| Chart ID | Tipo | Datos |
|----------|------|-------|
| `chartStacked` | Line (stacked) | Perfil 24h apilado por tipo de generacion |
| `chartHE/HP/Wind/Solar/Thermal/BESS` | Line (stacked) | Desglose por central dentro de cada tipo |
| `chartPU` | Bubble | Factor de planta — grilla horaria por central |
| `chartVsSys` | Line | Generacion Colbun vs Demanda SEN |
| `chartCMg` | Line | Costo Marginal Quillota 220kV |
| `chartOverlay` | Line | Comparativo 24h entre 2 archivos |
| `chartDiverging` | Bar (horizontal) | Variacion % por central entre archivos |

**Renderizadores DOM:**
- `renderGeneration()` — KPIs + todos los charts + embalses + tabla
- `renderPolicy()` — Tablas por hoja del PO
- `renderCompare()` — Delta KPIs + overlay + diverging
- `renderRawView()` — Vista cruda de todas las hojas

### 2.6 Estado de la Aplicacion (lineas 509-515)

```javascript
let parsedFiles = {};   // { filename: { type, raw, parsed } }
let currentData = null; // Datos PRG activo
let compareData = null; // Segundo PRG para comparativo
let isPU = false;       // Toggle MW/% Factor de Planta
let charts = {};        // Instancias Chart.js por ID de canvas
```

## 3. Flujo de Datos

```
Archivo Excel (.xlsx/.eml)
    │
    ├── FileReader.readAsArrayBuffer() / readAsText()
    │
    ├── XLSX.read(data) → Workbook
    │
    ├── parseExcelPRG() / parseExcelPO()
    │   ├── Detectar header row (horas 1-24)
    │   ├── Filtrar por isColbunPlant()
    │   ├── Clasificar por classifyPlant()
    │   └── Extraer reservoirs + system data
    │
    ├── parsedFiles[filename] = { type, raw, parsed }
    │
    ├── activateDashboard()
    │   ├── currentData = primer PRG
    │   ├── compareData = segundo PRG (si existe)
    │   └── renderGeneration()
    │
    └── computeStats(data)
        ├── typeSummed → arrays 24h por tipo
        ├── plantRows → tabla por central
        └── totalMWh, totalPmax → KPIs
```

## 4. Patron de Diseno

- **IIFE (Immediately Invoked Function Expression)** — Todo el codigo esta envuelto en un closure anonimo para evitar contaminacion del scope global
- **Funciones expuestas al DOM** — Solo `switchView`, `togglePU`, `resetAll`, `removeFile` via `window.*`
- **Chart lifecycle** — `destroyAndCreate()` destruye la instancia previa antes de crear una nueva (evita memory leaks de Chart.js)
- **Normalizacion agresiva** — Todos los nombres de centrales se normalizan (mayusculas, sin tildes, sin espacios) antes de comparar

## 5. Seguridad y Privacidad

- **100% offline** — Los datos Excel nunca salen del navegador
- **Sin backend** — No hay servidor, API, ni almacenamiento remoto
- **Sin cookies ni localStorage** — Estado puramente en memoria
- **CDN como unico punto externo** — Solo Chart.js y SheetJS se descargan

## 6. Limitaciones Conocidas

1. **Single-file monolito** — 1549 lineas en un archivo dificulta mantenimiento
2. **Sin tests** — No hay test suite
3. **Sin bundler** — No hay minificacion ni tree-shaking
4. **CDN dependency** — Requiere internet para cargar Chart.js y SheetJS
5. **Sin soporte .msg** — Solo .eml y .xlsx directamente
6. **Sin persistencia** — Al recargar la pagina se pierden los datos
7. **Portfolio hardcodeado** — Las centrales de Colbun estan en constantes; cambios en el portfolio requieren editar el codigo
8. **Sin responsive completo** — Media query basica solo para < 900px
