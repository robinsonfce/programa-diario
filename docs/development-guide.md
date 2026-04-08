# Guia de Desarrollo — Programa Diario

**Fecha:** 2026-04-07

---

## Prerequisitos

- Navegador moderno (Chrome, Edge, Safari, Firefox)
- Conexion a internet (para CDN de Chart.js y SheetJS)
- Editor de texto (VS Code recomendado)

## Inicio Rapido

```bash
# No hay instalacion — solo abrir el archivo
open index.html
# o doble clic en index.html desde Finder
```

## Desarrollo Local

### Sin servidor
Simplemente abrir `index.html` en el navegador. Los cambios se reflejan al recargar (F5/Cmd+R).

### Con servidor local (recomendado para desarrollo)
```bash
# Opcion 1: Python
python3 -m http.server 8080

# Opcion 2: Node.js
npx serve .

# Opcion 3: VS Code Live Server extension
# Click derecho → Open with Live Server
```

## Estructura del Codigo

El proyecto es un unico archivo `index.html` con 3 secciones:

1. **CSS** (lineas 9-207) — Estilos inline en `<style>`
2. **HTML** (lineas 209-355) — Estructura del dashboard
3. **JavaScript** (lineas 356-1549) — Logica en `<script>` dentro de IIFE

## Convenciones de Codigo

- **Nombres de funciones:** camelCase (`parseExcelPRG`, `buildStackedChart`)
- **Constantes:** UPPER_SNAKE_CASE (`TYPE_ORDER`, `PLANT_COLORS`, `PMAX`)
- **IDs de elementos:** camelCase (`dropZone`, `chartStacked`)
- **Clases CSS:** kebab-case (`chart-box`, `kpi-row`)
- **Comentarios:** Secciones marcadas con `// ─── Titulo ───`

## Tareas Comunes de Desarrollo

### Agregar una nueva central al portfolio

1. Agregar entrada en `PMAX` (linea ~386) con la potencia maxima en MW
2. Agregar nombre normalizado en `COLBUN_EXACT` (linea ~533)
3. Si el nombre es ambiguo, agregar regla en `COLBUN_AMBIGUOUS` (linea ~590)
4. Verificar que `classifyPlant()` la clasifica correctamente

### Agregar un nuevo tipo de generacion

1. Agregar a `TYPE_ORDER` (linea 366)
2. Agregar colores en `TYPE_COLORS` (linea 367)
3. Agregar clase CSS en `TYPE_CLASSES` (linea 376)
4. Agregar estilos `.type-badge.{nuevo}` y `.kpi.{nuevo}` en CSS
5. Agregar canvas en HTML si se quiere un chart dedicado
6. Agregar regex en `classifyPlant()` y en el parser `parseExcelPRG()`

### Modificar un grafico

Los graficos se crean en funciones `build*()`. Cada una usa `destroyAndCreate(canvasId, config)` donde `config` es una configuracion estandar de Chart.js.

### Debug del filtro Colbun

```javascript
// En la consola del navegador:
window._logFilterRejects = true;
// Luego cargar un archivo — las centrales rechazadas se muestran en consola
```

## Testing

No hay test suite implementada actualmente. Para testing manual:

1. Arrastrar un archivo `PRG*.xlsx` del Operador CO
2. Verificar que solo aparecen centrales de Colbun
3. Verificar KPIs (total MWh, Pmax)
4. Verificar graficos por tipo
5. Cargar segundo PRG para vista comparativa
6. Probar vista PO con archivo `PO*.xlsx`
7. Probar carga desde archivo `.eml`

## Dependencias Externas (CDN)

| Libreria | Version | CDN URL | Proposito |
|----------|---------|---------|-----------|
| SheetJS | 0.18.5 | `cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js` | Parser Excel |
| Chart.js | 4.4.7 | `cdn.jsdelivr.net/npm/chart.js@4.4.7/dist/chart.umd.min.js` | Graficos |

### Uso offline

Para uso sin internet, descargar las librerias localmente:
```bash
curl -o xlsx.min.js https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js
curl -o chart.min.js https://cdn.jsdelivr.net/npm/chart.js@4.4.7/dist/chart.umd.min.js
```
Luego cambiar los `<script src="...">` en index.html para apuntar a los archivos locales.

## Build y Deploy

No hay proceso de build. Para deploy:

1. Copiar `index.html` al destino
2. Asegurar acceso a CDN (o incluir librerias locales)
3. Listo — no hay backend, base de datos, ni configuracion

### Deploy como parte de SmartMail

El servidor SmartMail (proyecto padre) sirve esta carpeta como ruta estatica:
```
GET /programa-diario/ → sirve index.html
```
