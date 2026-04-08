# Programa Diario de Operacion — Documentacion del Proyecto

## Informacion del Proyecto

- **Tipo:** Monolito — Web SPA client-side
- **Lenguaje principal:** JavaScript (Vanilla ES6+)
- **Arquitectura:** IIFE Module, single-file, 100% client-side
- **Entry point:** `index.html` (abrir en navegador)

## Referencia Rapida

- **Stack:** Vanilla JS + Chart.js 4.4.7 + SheetJS 0.18.5 (CDN)
- **Lineas de codigo:** 1549 (CSS + HTML + JS en un archivo)
- **Dependencias locales:** 0
- **Build step:** Ninguno — abrir directamente
- **Proposito:** Visualizar programas de generacion electrica de Colbun S.A. desde archivos Excel del Operador CO

## Documentacion Generada

- [Resumen del Proyecto](./project-overview.md) — Proposito, stack, funcionalidades, metricas
- [Arquitectura](./architecture.md) — Diagrama, modulos, flujo de datos, patrones, limitaciones
- [Arbol de Fuentes](./source-tree-analysis.md) — Estructura del archivo unico con anotaciones por seccion
- [Inventario de Componentes UI](./component-inventory.md) — Todos los componentes, graficos, sistema de diseno
- [Guia de Desarrollo](./development-guide.md) — Setup, convenciones, tareas comunes, testing, deploy

## Documentacion Existente

- [README.md](../README.md) — Instrucciones de uso basicas

## Para Empezar

1. Abrir `index.html` en cualquier navegador moderno
2. Arrastrar archivos `PRG*.xlsx` (Programa de Generacion) del Operador CO
3. Opcionalmente arrastrar `PO*.xlsx` (Politica de Operacion)
4. El dashboard se genera automaticamente

## Roadmap hacia Produccion

### Critico (P0)
- [ ] Separar CSS, HTML y JS en archivos independientes
- [ ] Agregar test suite (al menos unit tests para parsers y filtro Colbun)
- [ ] Bundler (Vite) para minificacion y carga offline de dependencias
- [ ] Validacion de datos de entrada (archivos corruptos, formatos inesperados)

### Importante (P1)
- [ ] Persistencia local (localStorage/IndexedDB) para no perder datos al recargar
- [ ] Soporte .msg nativo (ademas de .eml)
- [ ] Exportar dashboard como PDF/PNG
- [ ] Portfolio Colbun configurable (JSON externo en vez de hardcodeado)
- [ ] Mejorar responsive (tablets, movil completo)

### Deseable (P2)
- [ ] PWA (Service Worker para uso 100% offline)
- [ ] Historico — comparar multiples dias en timeline
- [ ] Alertas automaticas (generacion fuera de rango, embalses criticos)
- [ ] Integracion con SmartMail para carga automatica de archivos
- [ ] i18n (ingles/espanol)

---

*Documentacion generada el 2026-04-07 con BMAD Document Project (Deep Scan)*
