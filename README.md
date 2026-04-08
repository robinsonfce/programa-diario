# Programa Diario de Operacion — Visor Standalone

Visualizador independiente para los archivos del Programa Diario de Generacion de Colbun.

## Uso

1. Abrir `index.html` en cualquier navegador (doble clic)
2. Arrastrar los archivos Excel del correo del Operador CO:
   - **PRG*.xlsx** — Programa de Generacion (obligatorio)
   - **PO*.xlsx** — Politica de Operacion (opcional)
3. El dashboard se genera automaticamente

## Caracteristicas

- **Zero dependencias locales** — solo CDN de Chart.js y SheetJS
- **100% client-side** — ningun dato sale del navegador
- **Drag & drop** — arrastra los archivos directamente
- **Comparativo** — carga 2 archivos PRG de dias distintos para comparar
- **Vista MW / %PU** — toggle entre potencia absoluta y factor de planta
- **Dashboard completo**:
  - KPIs por tipo de central
  - Perfil 24h apilado por tipo
  - Graficos por tipo (Hidro Embalse, Pasada, Eolica, Solar, Termica)
  - Estado de embalses (Colbun, Machicura, Angostura, Canutillar)
  - Generacion vs Demanda SEN
  - Costo Marginal
  - Tabla detalle por central con sparklines
  - Vista de datos brutos

## Archivos

```
programa-diario/
  index.html    ← unico archivo necesario
  README.md     ← este archivo
```

## Requisitos

- Navegador moderno (Chrome, Edge, Safari, Firefox)
- Conexion a internet (para cargar Chart.js y SheetJS desde CDN)
  - O descargar las librerias localmente si se necesita uso offline
