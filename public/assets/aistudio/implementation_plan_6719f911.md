# Plan Maestro de Auditoría, Modales Pro y Despliegue en Nube — Menahem Pro DJ Programs

Auditoría integral sobre la cabina existente para cerrar brechas de los cinco planes adjuntos, unificar la marca oficial **Menahem Pro DJ Programs** en toda la experiencia, incorporar modales completos de edición profesional en Explorador, Decks y Macros, garantizar cumplimiento estricto de Luz de Día y Luz Nocturna en cada superficie, y validar más desplegar en producción las reglas de seguridad de Cloud Firestore.

---

## Decisiones Críticas Confirmadas

> [!IMPORTANT]
> Estas decisiones provienen directamente de tus respuestas de aclaración y rigen toda la implementación y el despliegue:

- **Alcance Integral (Auditoría + Suite Pro + Despliegue)**: Se revisarán uno a uno los componentes existentes contra los cinco planes, se completarán los editores faltantes, se verificará el comportamiento en vivo de la cabina y se desplegarán las reglas actualizadas en Cloud Firestore (`djmenabenzaquen@gmail.com` como administrador maestro de `2 TB` y usuarios regulares de `500 GB`).
- **Marca Oficial Unificada (`Menahem Pro DJ Programs`)**: Se reemplazará cualquier rastro heredado de `MENA´S DJ´S PRO` en escenario AiLoops, vista de invitados QR, instalador PWA, encabezados y metadatos, consolidando YouTube + archivos locales/nube sin rastro de Spotify.
- **Modales Completos para Herramientas Pro**: En lugar de controles recortados o solo acciones inline, se construirán modales dedicados e integrados al tema dual estricto para editar metadatos y BPM (`Tag / BPM Editor`), limpiar silencios e inicios/finales (`Track Cleaner` y `Save Stems`), personalizar bancos de efectos (`FX List Manager`), componer macros seguros (`Custom Pad Macro Editor`) y administrar reglas de color, carpetas dinámicas y respaldos JSON (`Color Rules & Filter Folders`).
- **Cero Créditos Externos & Tema Estricto**: Toda la síntesis visual, análisis armónico, audio DSP, DJ Monkey AI y proyector de 2da Pantalla operará 100% en local sin llamadas a APIs pagas, respetando `#fffdf7` / `#ffffff` con tinta `#000000` en Luz de Día y `#050505` / `#0c0f14` con tinta `#ffffff` en Luz Nocturna.

---

## 1. Visión General y Concepto Principal

- **Qué resuelve esta iteración**: Aunque la cabina ya integra el núcleo dual/quad de formas de onda, 2da Pantalla emergente, DMX512, Ask The DJ QR, Safety Lock, DJ Monkey AI y el selector de skins (`Starter | Essentials | Pro`), la auditoría detectó tres brechas clave: restos visuales de la marca anterior, ausencia de modales interactivos profundos para personalizar tags, BPM, limpieza de pistas, Stems, efectos favoritos, macros de pads y reglas del navegador, y necesidad de auditar y desplegar en vivo las reglas de Firestore.
- **Para quién está diseñado**: DJs residentes, móviles, VJs y operadores multi-sucursal que necesitan ajustar su biblioteca en segundos antes o durante un evento, manteniendo coherencia visual tanto bajo luz solar directa como en cabinas nocturnas.
- **Propuesta de valor**: Convertir cada botón y menú contextual de la Suite Pro en una herramienta real de producción sin salidas de la aplicación ni consumo de créditos externos, respaldado por sincronización híbrida IndexedDB + Cloud Firestore segura.

---

## 2. Experiencia de Usuario y Diseño Visual

### Flujos Principales a Completar y Auditar

1. **Unificación de Identidad y Limpieza Visual en Toda la Cabina**:
   - Estandarización del nombre **Menahem Pro DJ Programs** en el proyector AiLoops, página móvil de invitados Ask The DJ QR, diálogo de instalación iOS/Android/Desktop y textos secundarios de la consola.
   - Verificación de ausencia total de integraciones o etiquetas activas de Spotify, dejando archivos locales/USB y YouTube como fuentes únicas.
2. **Modales Profesionales en Explorador Pro (`Tag / BPM`, `Track Cleaner`, `Save Stems` y `Reglas`)**:
   - **Editor de Tags y BPM**: Accesible desde el menú de cada pista (clic derecho o botón de acción en fila) y desde el encabezado del Deck; permite editar título, artista, género, tonalidad musical o Camelot, calificación por estrellas, bloqueo anti-borrado, color de etiqueta, ajuste manual de BPM, duplicado/división (`×0.5 / ×2`), `Tap BPM` y salto directo al editor de rejilla POI/Beatgrid.
   - **Limpiador de Pistas (`Track Cleaner`) y Guardado de Stems (`Save Stems`)**: Permite recortar de forma no destructiva silencios iniciales y finales (`Cue In / Cue Out`), ajustar ganancia normalizada en dB y fijar marcadores rápidos de censura o corte; además de guardar perfiles locales de balance de Stems (`Vocal`, `Instrumental`, `Bajo`, `Kick`, `Hi-Hat`) listos para carga instantánea en cabina.
   - **Gestor de `Color Rules`, `Filter Folders` y Respaldo JSON**: Modal accesible desde la barra lateral y menú del Explorador para crear, activar o eliminar reglas automáticas de color por estado/metadatos, configurar carpetas de filtro dinámico (`BPM mínimo/máximo`, `Ya analizadas`, `Con carátula`, `Estrellas mínimas`) y exportar o restaurar copias JSON completas del espacio de trabajo sin alterar la reproducción.
3. **Modales Profesionales en Decks y Pads (`FX List Manager` y `Custom Pad Macro Editor`)**:
   - **FX List Manager**: Modal conectado a la sección de efectos de cada Deck para buscar, activar y reordenar los efectos favoritos del catálogo de 40+ procesadores de estudio, reflejándose al instante en los modos `FX x1`, `FX x3` y `FX x6`.
   - **Custom Pad Macro Editor**: Modal dedicado en la vista de `Custom Script Pads` para crear, editar, asignar color y probar secuencias declarativas seguras (combinando `Echo Burst`, aislamiento `Acapella / Instrumental`, `Loop 4 Drop`, `Clone Deck`, salto a `Hot Cue 1` y `BeatJump`) sin ejecución de código arbitrario.
4. **Auditoría Visual de Tema Dual Estricto, Telemetría y Hardware**:
   - Revisión exhaustiva de cada modal y cajón existente (Configuración, Ajustes de Color, Atajos, POI/Beatgrid, YouTube Batch, MIDI, Descarga Escritorio, Smart Playlists, Letras, Administrador y Negocio 2026) para confirmar cumplimiento estricto de paleta Día (`#fffdf7` / `#ffffff` y tinta `#000000`) y Noche (`#050505` / `#0c0f14` y tinta `#ffffff`), además de comprobar continuidad entre `Starter`, `Essentials` y `Pro`, 2da Pantalla emergente/respaldo, Safety Lock y enlace móvil BT → Wi-Fi.

### Identidad Visual, Tipografía y Disciplina de Cabina

- **Dirección Estética**: Consola instrumental de precisión con superficies planas de un solo nivel y divisores finos de `1px`, evitando tarjetas anidadas, franjas laterales gruesas de acento y cápsulas decorativas sobre metadatos estáticos.
- **Sistema Dual Estricto**:
  - *Luz de Día*: Fondo `#fffdf7`, tarjetas y modales `#ffffff`, subpaneles `#f4f6f8`, bordes `#d6d3cd` y tipografía primaria `#000000` de alto contraste sin fondos oscuros residuales.
  - *Luz Nocturna*: Fondo `#050505`, superficies `#0c0f14` y `#131720`, bordes `#1f2937` y tipografía `#ffffff` sin tarjetas blancas cegadoras.
- **Tipografía y Métricas**: `Outfit` para encabezados de consola y títulos de modales (`text-wrap: balance`), `Plus Jakarta Sans` para controles e ítems de biblioteca (`whitespace-nowrap shrink-0` en botones y pestañas), y `JetBrains Mono` con `tabular-nums` en BPM, tiempos `Cue In/Out`, ganancias dB, latencia `< 10 ms` y cuotas de almacenamiento.
- **Restricción de Movimiento y Estados**: Transiciones de apertura/cierre de modales en `≤ 200 ms` solo mediante `transform` y `opacity`, puntos indicadores reservados únicamente para conexiones activas reales (como enlace en vivo o nube), y estados vacíos claros con botón de acción directa en listas de reglas y macros.

---

## 3. Decisiones Clave de Producto y Compromisos

- **Edición No Destructiva en `Track Cleaner` y `Save Stems`**:
  - *Enfoque elegido*: Guardar puntos de recorte (`cueInSec`, `cueOutSec`), ganancia normalizada y balances de 4/5 Stems como metadatos en IndexedDB y cola de sincronización en nube, aplicándolos al vuelo en el grafo Web Audio.
  - *Por qué*: Evita re-codificar archivos locales de audio grandes en el navegador, mantiene latencia `< 10 ms` y permite revertir cualquier ajuste en vivo sin perder el archivo original.
  - *Alternativa descartada*: Sobrescribir o re-renderizar archivos WAV en memoria por cada cambio, lo que congelaría la interfaz durante un evento.
- **Motor Declarativo Seguro para `Custom Pad Macro Editor`**:
  - *Enfoque elegido*: Composición visual basada en catálogo cerrado de acciones tipadas (`CustomPadMacro['action']`) validadas antes de guardarse en el espacio de trabajo del DJ.
  - *Por qué*: Permite personalizar los 8 botones programables de cada Deck con total flexibilidad manteniendo seguridad frente a inyecciones o bloqueos en vivo.
  - *Alternativa descartada*: Evaluación de cadenas JavaScript mediante `eval` o funciones dinámicas.
- **Despliegue Verificado de Reglas Firestore con Auditoría Zero-Trust**:
  - *Enfoque elegido*: Alinear cualquier preferencia o campo de pista nuevo dentro de los esquemas ya autorizados en el modelo de datos, validar manejo estructurado de errores en todas las operaciones de lectura/escritura y ejecutar validación estática ESLint previa al despliegue directo de reglas en Cloud Firestore.
  - *Por qué*: Garantiza cero brechas de permisos (`update-gaps`, escrituras huérfanas o fugas PII) antes de publicar las reglas en producción.
  - *Alternativa descartada*: Dejar las reglas únicamente en archivos locales sin desplegarlas al proyecto de Firebase activo.

---

## 4. Arquitectura Técnica y Estrategia de Datos

### Diagrama de Flujo Unificado (Auditoría, Modales Pro y Nube)

```text
┌──────────────────────────────────────────────────────────────────────────────┐
│                 MENAHEM PRO DJ PROGRAMS · SUITE PRO AUDITADA                 │
└──────────────────────────────────────────────────────────────────────────────┘
          │                                       │
          ▼                                       ▼
┌──────────────────────────────────┐   ┌──────────────────────────────────────┐
│ MODALES PRO DE BIBLIOTECA Y DECK │   │ AUDITORÍA DE CABINA Y MARCA OFICIAL  │
│ • Tag & BPM Editor (Tap / ×2 / K)│   │ • Marca única en AiLoops, QR y PWA   │
│ • Track Cleaner (Trim In/Out/dB) │   │ • Guardián Tema Estricto Día / Noche │
│ • Save Stems (Perfil 4/5 Bandas) │   │ • Skins Starter / Essentials / Pro   │
│ • FX List Manager (Rack 40+ FX)  │   │ • 2da Pantalla Popup/Modal + DMX512  │
│ • Custom Pad Macro Editor Seguro │   │ • Preescucha PFL + Safety Lock       │
│ • Color Rules & Filter Folders   │   └──────────────────────────────────────┘
└─────────────────┬────────────────┘                      │
                  └───────────────────┬───────────────────┘
                                      ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│                     PERSISTENCIA HÍBRIDA Y DESPLIEGUE FIRESTORE              │
│  ┌──────────────────────┐   ┌───────────────────────┐   ┌─────────────────┐  │
│  │ Workspace Pro Local  │◄─►│ Cola Cloud Sync       │◄─►│ Cloud Firestore │  │
│  │ + IndexedDB Pistas   │   │ + Manejo Estructurado │   │ Reglas ESLint   │  │
│  │ (Cues, Trim, Stems)  │   │   de Errores Firestore│   │ + DeployRules   │  │
│  └──────────────────────┘   └───────────────────────┘   └─────────────────┘  │
└──────────────────────────────────────────────────────────────────────────────┘
```

### Estrategia de Datos, Sincronización y Seguridad en Firestore

- **Metadatos Extendidos de Pista y Workspace Pro**:
  - Las ediciones de **Tag & BPM Editor**, recortes no destructivos de **Track Cleaner** (`trimStartSec`, `trimEndSec`, `gainDb`), instantáneas de **Save Stems** y configuración de **FX List / Macros / Color Rules / Filter Folders** se guardan instantáneamente en IndexedDB local y `proWorkspaceStorage`, encolando las actualizaciones de biblioteca y perfil en la cola de sincronización en nube para mantener coherencia entre dispositivos sin bloquear el hilo de audio.
  - Respaldo completo importable/exportable en JSON validado junto con la exportación saneada CSV/HTML ya disponible en el Explorador.
- **Verificación de Seguridad y Despliegue en Nube**:
  - Auditoría integral de las operaciones de sincronización en nube para garantizar reportes estructurados de errores de permisos y validación de conexión inicial al servidor.
  - Revisión de todas las colecciones definidas (`users`, perfiles privados, biblioteca de pistas, crates, chats de DJ Monkey, administradores, invitaciones, sucursales, ingresos y avisos del sistema) frente a las ocho reglas de seguridad Zero-Trust (validación estricta de llaves, límites de tamaño en cadenas/arreglos, integridad de identidad, marcas temporales de servidor e imposibilidad de auto-promoción de rol).
  - Ejecución obligatoria de verificación estática con el plugin de seguridad de reglas Firestore seguida del despliegue efectivo de reglas sobre la base activa de Cloud Firestore.
- **Mapeo Interactivo entre Modales y Motor en Vivo**:
  - Guardar cambios en **Tag / BPM Editor** o **Track Cleaner** refresca al instante las tablas del Explorador, las reglas de color activas, los marcadores de la onda y los decks que tengan cargada la pista sin interrumpir la reproducción en curso.
  - Reordenar efectos en **FX List Manager** o editar secuencias en **Custom Pad Macro Editor** actualiza inmediatamente los botones y pads de todos los decks activos y persiste la preferencia en el perfil del DJ.
