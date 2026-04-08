# Programa Diario de Operacion — Resumen del Proyecto

**Fecha de generacion:** 2026-04-07
**Tipo:** Aplicacion web client-side (Single-Page Application)
**Repositorio:** Monolito — 1 archivo fuente principal

---

## Proposito

Visualizador standalone para los archivos del **Programa Diario de Generacion** de **Colbun S.A.**, la segunda mayor generadora electrica de Chile. Permite a los operadores analizar los despachos programados del Sistema Electrico Nacional (SEN) arrastrando archivos Excel (PRG/PO) directamente al navegador.

## Contexto de Negocio

- **Empresa:** Colbun S.A. — portfolio diversificado: hidro, eolica, solar, termica, BESS
- **Usuarios:** Equipo de operaciones de Colbun
- **Fuente de datos:** Archivos Excel enviados por el Operador del Coordinador Electrico (CO)
- **Tipos de archivo:** PRG*.xlsx (Programa de Generacion), PO*.xlsx (Politica de Operacion)

## Stack Tecnologico

| Categoria | Tecnologia | Version | Justificacion |
|-----------|-----------|---------|---------------|
| Lenguaje | JavaScript (Vanilla) | ES6+ | Zero dependencias locales, maximo portabilidad |
| Graficos | Chart.js | 4.4.7 | Graficos interactivos responsive (CDN) |
| Excel Parser | SheetJS (XLSX) | 0.18.5 | Lectura client-side de archivos Excel (CDN) |
| Estilos | CSS Custom Properties | CSS3 | Tema oscuro profesional, responsive |
| Patron | IIFE Module | - | Encapsulacion sin bundler |

## Arquitectura

- **100% client-side** — ningun dato sale del navegador
- **Zero build step** — abrir index.html directamente
- **Single-file architecture** — todo en `index.html` (1549 lineas)
- **Patron IIFE** — estado y logica encapsulados en closure
- **CDN dependencies** — Chart.js y SheetJS cargados desde jsdelivr

## Funcionalidades Principales

1. **Drag & Drop** — Arrastra PRG/PO .xlsx o correos .eml
2. **Dashboard completo** — KPIs, graficos 24h, embalses, tabla detalle
3. **Perfil apilado por tipo** — Termica, Hidro Embalse, Pasada, Eolica, Solar, BESS
4. **Vista MW / %PU** — Toggle entre potencia absoluta y factor de planta
5. **Comparativo** — Carga 2 archivos PRG de dias distintos para comparar deltas
6. **Datos brutos** — Vista raw de todas las hojas Excel
7. **Embalses** — Estado de Colbun, Machicura, Angostura, Canutillar
8. **Filtro Colbun** — Solo muestra centrales de Colbun (filtro inteligente con manejo de ambiguedades)
9. **Parser EML** — Extrae adjuntos .xlsx directamente de archivos de correo

## Metricas del Codigo

- **Lineas totales:** 1549
- **CSS:** ~207 lineas (inline en `<style>`)
- **HTML:** ~148 lineas (estructura del dashboard)
- **JavaScript:** ~1194 lineas (logica en `<script>`)
- **Archivos fuente:** 1 (index.html)
- **Dependencias externas:** 2 (CDN)
- **Dependencias locales:** 0

## Links a Documentacion Detallada

- [Arquitectura](./architecture.md)
- [Arbol de Fuentes](./source-tree-analysis.md)
- [Inventario de Componentes UI](./component-inventory.md)
- [Guia de Desarrollo](./development-guide.md)
