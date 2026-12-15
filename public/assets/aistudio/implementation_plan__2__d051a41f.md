# Suite Profesional Completa — Menahem Pro DJ Programs

Integración modular completa del paquete profesional de cabina para **Menahem Pro DJ Programs**, unificando los tres niveles de diseño (**Starter**, **Essentials** y **Pro**), visualización avanzada de ritmo (**Frase 16-beat**, **Beat Keeper**, **CBG** y **letras sobre onda**), motores de mezcla DSP (**EZRemix**, **ModernEQ**, **Stems 5-Knob** y **ColorFX**), **Mixer de Video y Shaders locales**, y un **Navegador Inteligente** con **Preescucha en File Info**, **Instant Filters**, **Color Rules** y **SideView completo** funcionando 100% en local y sincronizado en la nube.

---

## Revisión de Decisiones Críticas

> [!IMPORTANT]
> Tus preferencias confirmadas en la etapa de aclaración definen la base de esta entrega, junto con decisiones técnicas recomendadas para mantener rendimiento de 60 FPS y cero consumo de APIs externas:

- **Alcance Integral por Módulos Claros**: Se implementará todo el paquete Pro de forma ordenada por módulos interoperables (Rhythm Wave, Decks/Layouts, FX/Loops/Pads, Mixer Audio/Video/Scratch/Master, Browser/SideView y Persistencia).
- **Selector de Diseño (`Pro | Essentials | Starter`)**: `Pro` activo por defecto con densidad completa de cabina, permitiendo cambiar en vivo a `Essentials` (controles esenciales) o `Starter` (cabina simplificada de aprendizaje) sin interrumpir el audio.
- **Prioridades Integradas al 100%**:
  1. **EQ Avanzado (`Classic`, `EZRemix`, `ModernEQ`, `Stems 5-Knob`) y Sound Color FX** con conmutación en caliente por canal.
  2. **Preescucha en Navegador (File Info Prelisten)** enrutada al bus de audífonos + **Instant Filters** y **Color Rules** configurables.
  3. **Mixer de Video y Visuals** con **Shaders locales** reactivos al audio, **Cámara**, **Portadas/Slideshow**, **Fade-to-Black** y **Video Crossfader** sin APIs de pago.
  4. **Indicador de Frase 16-beat, Beat Keeper de 4 tiempos, CBG inferior y Letras sobre la Onda**.
- **Seguridad en Botones Personalizados (`Custom Script Buttons`)**: En lugar de ejecutar código arbitrario libre, los botones personalizables usarán un **motor de macros declarativos seguros** (secuencias combinables de Play/Pause, Loop, Cue, BeatJump, Stem Mute, FX Burst y Clone Deck), garantizando estabilidad y seguridad total.

---

## 1. Visión General y Concepto Principal

- **Qué resuelve**: Unifica en una sola aplicación web/PWA instalable toda la profundidad operativa de una cabina profesional —desde principiantes en modo Starter hasta turntablists, VJs y DJs de club en modo Pro— evitando bloqueos por latencia, pérdidas de configuración entre dispositivos y dependencias de créditos externos.
- **Para quién**: DJs en vivo, administradores de múltiples cabinas (`djmenabenzaquen@gmail.com`) y usuarios en escritorio, tablet o móvil que requieren preescucha real, mezcla armónica precisa y visuales sincronizados al ritmo.
- **Valor Principal**: Control total de audio, video, biblioteca y automatización en una arquitectura de **60 FPS constantes**, con almacenamiento híbrido local (IndexedDB) + nube (Cloud Firestore).

---

## 2. Experiencia de Usuario y Diseño Visual

### Flujo Completo por Módulos Interactivos

#### Módulo A — Rhythm Wave Pro, Fraseo y CBG
1. **Barra Superior de Control de Onda**: Zoom deslizante continuo, orientación **Horizontal / Vertical**, modo **Beats / Colors / Shapes**, cuadrícula **Grid** y alternador **Letras sobre Onda (`Lyrics Overlay`)**.
2. **Indicador de Frase de 16 Beats y Beat Keeper**: Franja superior sincronizada al playhead que muestra el bloque actual dentro de la frase musical de 16 tiempos junto con el **Beat Keeper de 4 pulsos (`1 · 2 · 3 · 4`)** y medidor de fase de alineación entre decks.
3. **CBG (Computerized Beat Grid) y Letras**: Marcadores inferiores numerados por compás y desplazamiento sincronizado de la letra activa justo sobre la onda del deck, respetando visibilidad y contraste escénico.
4. **Modos Scratch para Onda Vertical**: Opciones `Monochrome`, `Neutral`, `Ultra-Blue`, `Infrared` y `Per Deck` aplicables directamente en el carril de scratch.

#### Módulo B — Selector de Diseño (`Starter | Essentials | Pro`) y Controles de Deck
1. **Cambio de Skin en Vivo en Barra Superior**:
   - **Starter**: Vista limpia centrada en Play/Cue/Sync, Pitch básico, EQ de 3 bandas y 4 Hot Cues.
   - **Essentials**: Añade Loop manual/auto, Pads esenciales, Selector de ColorFX y Dual Waveform.
   - **Pro (Por Defecto)**: Despliega las 4 vistas expandidas de FX, Loops, 16 Pads, Deck User Panel, menús contextuales de Tempo/Key y paneles completos de Mixer.
2. **Controles Avanzados de Deck**:
   - **Basic Controls**: `Vinyl / CD`, `Slip`, `Match`, `Mix Assist`, selector de comportamiento para **`Cue`** (`Standard`, `Hold-to-play`, `Inverted`) y **`Play`** (`Play-Pause`, `Play-Stutter`), además de **`Stop / Clone Deck`**.
   - **Time Display Interactivo**: Al hacer clic en el reloj del deck alterna entre **`Remaining`**, **`Elapsed`** y **`Total`**.
   - **Tempo Menu & Stabilizer**: Menú rápido con `Edit BPM`, `Tap BPM`, ajuste fino **`CBG ±1%`** y desplazamiento **`CBG ±1 beat`**, más interruptor **BPM Stabilizer Lock** y rango de pitch (`±8%`, `±16%`, `±50%`).
   - **Key Menu & Armonía**: Alternador **Master Tempo (`MT`)**, **Smart Key Match**, cambio global entre notación **Musical** (`Am`, `Cm`) y **Harmonic Camelot** (`8A`, `5A`), y ajuste manual por semitonos.
   - **Opciones de Auto-Sync**: Configuración activable de `Auto Match BPM`, `Auto Key Match`, `Auto Sync on Play` y `Auto Pitch Lock`.

#### Módulo C — FX, Loops y Pads Avanzados
1. **Vistas de FX**: Conmutador rápido entre **`FX x1`**, **`FX x3`**, **`FX x6`**, vista **`Pads 16`**, selector de objetivo **Stem FX** (`All / Vocal / Melody / Rhythm`) y modal **FX List Manager** para fijar efectos favoritos.
2. **Vistas de Loops**: Sub-pestañas **`Main`** (Smart Loop, Loop Back, Quantize, Loop Roll), **`Loops Adjust`** (IN / MOVE / OUT finos), **`Saved Loops`**, **`Loop Record`** y **`Loop Direct`**.
3. **Modos de Pads (8 u 16 Pads + Split Pages + Deck User)**:
   - Soporte completo para `Hot Cues`, `Stems`, `Loop Roll`, `Slicer`, `Sampler`, `Stems+FX`, `Scratch`, `KeyCue`, `CueLoop`, `BeatJump`, `Manual Loop`, `Remix Points`, `ScratchBank` y **`Custom Script Buttons`** (macros editables).
   - Interruptor **Split Pages (8+8)** y panel **Deck User** para fijar combinaciones propias de botones y deslizadores.

#### Módulo D — Mixer Pro (`Audio | ColorFX | Video | Scratch | Master`)
1. **Audio & Modos de EQ**:
   - Selector de modo EQ en caliente: **`Normal (High / Mid / Low)`**, **`EZRemix (Vocal / Inst / Beat)`**, **`ModernEQ (HiHat / MelVox / Kick)`** y **`Stems 5-Knob (Vocal / Instru / Bass / Kick / HiHat)`**.
   - Selector **Sound Color FX** (`Filter`, `Noise`, `Crush`, `Space`, `Dub Echo`, `Sweep`, `Jet`, `Phaser`) con perilla bipolar por canal, **AutoGain** a 0 dB, PFL, vúmetros por canal y asignación **`L / R`** de crossfader con 5 curvas (`Smooth`, `Full`, `Cut`, `Scratch`, `Hamster`).
2. **Video Mixer & Visuals (100% Local)**:
   - Previsualización dual de fuentes (Deck Izquierdo / Deck Derecho) y lienzo **Master Video Output** (con opción de ventana desacoplada/fullscreen).
   - Fuentes seleccionables por deck: **`Cover`** (arte animado al beat), **`Camera`** (`getUserMedia` en vivo), **`Shader`** (generadores Canvas/WebGL locales reactivos a graves/agudos), **`Slideshow`** (carrusel de imágenes) y **video local**.
   - **Transitions**, **Video FX**, botón **Fade-to-Black** acoplado a los faders de volumen y selector **Video Crossfader** (`Manual / Linked to Audio / Smart`).
3. **Scratch & Master Panel**:
   - **Scratch**: Formas de onda verticales dedicadas, `Beat Lock`, `Clone Deck`, `Mute Reverse` y curvas de corte inmediato.
   - **Master**: Volumen Master con indicador visual y DSP de **Limiter**, grabación Master, sección de **Audífonos (`Vol` + `Mix` `PFL ⇄ Master`)**, **Micrófono (`Vol / ON / Rec` + VU)**, Master FX y controles de **Broadcast / Record**.

#### Módulo E — Browser Pro, SideView, File Info Prelisten y Base de Datos
1. **Barra Lateral & Carpetas**: Buscador rápido de carpetas, botón **Carpeta Anterior**, accesos rápidos configurables y menú de **Opciones de Browser** (`List / Grid` view, densidad de filas/tamaño de fuente, **Export CSV / HTML**, **Backup / Restore JSON** y limpieza de archivos ausentes).
2. **Base de Datos, Filtros y Color Rules**:
   - **Filter Folders**: Constructor visual de reglas dinámicas (`bpm >`, `isscanned`, `lastplay`, `hascover`, `key`, `rating`).
   - **Instant Filters**: Botones de filtro rápido en un clic sobre la tabla activa.
   - **Color Rules**: Reglas de resaltado automático por estado o metadatos (por ejemplo, marcar en rojo canciones ya reproducidas o resaltar compatibilidad de BPM/Tonalidad).
   - Árbol organizado con `Local Music`, `My Lists`, `Favorite Folders`, `History` (agrupado por año/mes/fecha) y disparador **`Analyze Tracks`**.
3. **Tabla de Archivos & Menú Contextual**:
   - Columnas configurables incluyendo **`BPM Diff`** y **`Key Diff`** con indicador armónico (**`✓` sólido** para coincidencia exacta y **`✓` atenuado** para tonalidad compatible).
   - Menú clic derecho completo: `Load Deck`, `Tag Editor`, `BPM Editor`, `POI Editor`, `Track Cleaner` (recorte de silencios/censura), `Analyze`, `Save Stems` y acciones de Automix (`Add`, `Play Next`, `Mix Now`).
4. **File Info Prelisten & SideView Completo**:
   - **Reproductor de Preescucha en File Info**: Permite reproducir, hacer scrub o saltar al **50% / primer Cue** de cualquier canción del navegador directamente hacia los audífonos sin detener ni cargar ningún deck.
   - **SideView (`Sidelist | Linked | Sampler | Automix | Karaoke`)**:
     - **Sidelist**: Lista temporal de sesión con guardado automático de pistas pendientes y limpieza de reproducidas.
     - **Remixes / Linked Tracks**: Vinculación manual entre pistas y sugerencias por historial de mezclas previas.
     - **Sampler**: Alternancia **`Pad View / List View`**, modos de disparo **`On/Off / Hold / Stutter / Unmute`**, **StemSwap** por banco y grabación rápida.
     - **Automix**: Modos 1-deck o 2-decks con transiciones (`Smart`, `Fade`, `Fade Out Cut In`, `None`).
     - **Karaoke**: Gestor de cola por cantante, canción e historial de local/sesión.

### Identidad Visual, Tipografía y Disciplina de Cabina

- **Dirección Estética**: Consola profesional de hardware de alto contraste y baja fatiga visual en cabina oscura, con alternativa diurna de alto contraste para eventos al aire libre.
- **Paleta y Tema Dual (`@custom-variant dark`)**:
  - *Modo Oscuro*: Lienzo dominante negro carbón (`#07080B` / `#0D1017`), paneles estructurales metálicos (`#141720`) con bordes finos de `1px`, acentos diferenciados por plato (`#00D4FF` / `#10B981` en izquierda y `#FF3B6B` / `#F43F5E` en derecha) y blanco óptico para lectura instantánea.
  - *Modo Día Crema*: Fondo marfil/crema (`#FAF8F4` / `#F2EFE9`) con texto oscuro (`#0F172A`) mediante pares semánticos completos y lienzo de formas de onda oscuro preservado para legibilidad cromática RGB.
- **Tipografía y Alineación Numérica**: `Plus Jakarta Sans` en encabezados y etiquetas de control (`whitespace-nowrap shrink-0`), junto con `JetBrains Mono` (`font-variant-numeric: tabular-nums`) obligatorio para relojes, BPM, diferencias de pitch, compases (`16-beat`) y tablas de biblioteca.
- **Contención Espacial**: Profundidad plana de un solo nivel sin tarjetas anidadas ni barras laterales gruesas de acento; metadatos limpios con separadores tipográficos (`·`) en lugar de píldoras decorativas; filas de biblioteca compactas (`36px`–`44px` configurables).

### Retroalimentación Interactiva y Movimiento

- Transiciones de menús, pestañas y popovers (`Tempo`, `Key`, `FX List`, `Browser Options`) limitadas a `≤ 200ms` usando propiedades de compositor (`transform`, `opacity`).
- Estados completos en cada panel nuevo: estado vacío guiado con botón de acción en `Sidelist`, `Linked`, `Karaoke` y `Video`, skeleton durante análisis de carpeta, y notificaciones claras ante fallos de permisos de cámara o archivos faltantes.

---

## 3. Decisiones Clave de Producto y Compromisos (Trade-Offs)

### Decisión 1: Procesamiento Multi-Modo de EQ (`EZRemix`, `ModernEQ`, `Stems 5-Knob`) en Web Audio Local
- **Enfoque elegido**: Reutilizar y ampliar el grafo Web Audio existente por deck con matrices de ganancia cruzada sobre los filtros de banda/stems (`Kick`, `Bass`, `Mel/Voc`, `Instru`, `HiHat`) para que cambiar entre `Classic`, `EZRemix`, `ModernEQ` y `Stems 5-Knob` remappee las perillas físicas en tiempo real sin clics ni cortes de audio.
- **Por qué**: Garantiza latencia cercana a cero y respuesta inmediata incluso cuando se alterna el modo EQ con el tema sonando en vivo.
- **Alternativa descartada**: Procesamiento destructivo previo en servidor externo, que añadiría esperas de carga y rompería el funcionamiento offline.

### Decisión 2: Motor de Video Mixer y Shaders 100% Local (Cero Créditos Externos)
- **Enfoque elegido**: Construir el motor visual sobre **Canvas 2D / WebGL shaders procedurales locales** alimentados por el `AnalyserNode` maestro (bajos, medios, agudos y fase de beat), combinados con `getUserMedia` para cámara web, portadas locales y videos cargados por el DJ.
- **Por qué**: Cumple la política de cero consumo de APIs/créditos externos, funciona sin internet en clubes y mantiene sincronización exacta al BPM sin retrasos de red.
- **Alternativa descartada**: Generación de video remoto por API externa, descartada por latencia y consumo de cuota.

### Decisión 3: Bus de Preescucha en File Info Separado del Mixer Principal
- **Enfoque elegido**: Crear un reproductor ligero dedicado dentro del motor de audio que decodifica fragmentos locales/IndexedDB bajo demanda y los enruta únicamente al bus de audífonos (`cueOut`), respetando el volumen de preescucha y sin ocupar ninguno de los decks activos.
- **Por qué**: Permite audicionar decenas de canciones rápidamente en medio de una mezcla en vivo sin arriesgar cortes accidentales al Master.
- **Alternativa descartada**: Cargar temporalmente la canción en un deck oculto, lo que consumiría ranuras de mezcla o interferiría con la vista de 4 platos.

### Decisión 4: Persistencia en IndexedDB + Sincronización Segura en Cloud Firestore
- **Enfoque elegido**: Almacenar en IndexedDB los índices grandes, reglas de color, backups locales y metadatos analizados; sincronizar en Firestore (`users/{uid}` y subcolecciones) el perfil extendido (`skinLayout`, `eqMode`, `keyDisplayMode`, `instantFilters`, `colorRules`, `customPadMacros`) actualizando `firebase-blueprint.json` y `firestore.rules` con validación estricta.
- **Por qué**: Mantiene la cabina funcional sin conexión y traslada automáticamente la configuración Pro del DJ entre computadora, tablet y teléfono.

---

## 4. Arquitectura Técnica y Estrategia de Datos

### Diagrama de Arquitectura del Sistema

```
┌──────────────────────────────────────────────────────────────────────────────┐
│  Barra Superior & Selector de Diseño (Starter | Essentials | Pro)            │
│  · Cambio de Skin en vivo · 2/4 Decks · Reloj/Notificaciones · Cuenta/Admin  │
└───────────────────────────────────────┬──────────────────────────────────────┘
                                        ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│  Visor Central Rhythm Wave Pro (60 FPS Caché Offscreen + Worker RGB)         │
│  · Zoom · Phrase 16-beat · Beat Keeper 4/4 · CBG Inferior · Lyrics Overlay   │
│  · Modos: Beats | Colors | Shapes + Scratch Vertical Monochrome/Ultra/Infra  │
└──────────────┬───────────────────────────────────────────┬───────────────────┘
               ▼                                           ▼
┌──────────────────────────────────┐   ┌───────────────────────────────────────┐
│  Decks A/B/C/D (Según Skin)      │   │  Mixer Pro Central                    │
│  · Tiempo Rem/Elap/Total         │   │  · Audio EQ: Classic/EZRemix/Modern/  │
│  · Tempo (Tap/CBG±1%/Stabilizer) │   │    Stems 5-Knob + Sound Color FX      │
│  · Key (MT/Musical⇄Camelot)      │   │  · Video: Dual Preview + Master Out   │
│  · FX x1/x3/x6 + StemFX + Loops  │   │    (Shaders Locales/Cámara/Cover)     │
│  · 16 Pads + Split + Custom Macro│   │  · Scratch (BeatLock/Clone/Hamster)   │
│  · Vinyl/CD/Slip/Cue/Play Modes  │   │  · Master (Limiter/Mic/Headphones)    │
└──────────────┬───────────────────┘   └───────────────────┬───────────────────┘
               └─────────────────────┬─────────────────────┘
                                     ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│  Browser Pro, Prelisten & SideView                                           │
│  ┌──────────────────────┐ ┌───────────────────────────┐ ┌──────────────────┐ │
│  │ Árbol & Filter Folder│ │ Tabla & File Info Player  │ │ SideView Pro     │ │
│  │ · Shortcuts · History│ │ · BPM/Key Diff (✓/✓)      │ │ · Sidelist       │ │
│  │ · Instant Filters    │ │ · Preescucha Audífonos    │ │ · Linked Tracks  │ │
│  │ · Color Rules        │ │ · Tag/BPM/POI/TrackClean  │ │ · Sampler/Automix│ │
│  │ · Backup JSON/CSV    │ │ · Menú Contextual Completo│ │ · Karaoke Queue  │ │
│  └──────────┬───────────┘ └─────────────┬─────────────┘ └────────┬─────────┘ │
└─────────────┼───────────────────────────┼────────────────────────┼───────────┘
              └───────────────────────────┼────────────────────────┘
                                          ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│  Persistencia Híbrida (IndexedDB Local + Cloud Firestore + Web Audio DSP)    │
│  · Reglas Firestore actualizadas · Caché sin internet · 0 Créditos Externos  │
└──────────────────────────────────────────────────────────────────────────────┘
```

### Modelo de Datos y Estado

- **Configuración de Cabina Pro (Perfil de Usuario)**: `skinLayout` (`'starter' | 'essentials' | 'pro'`), `eqMode` (`'classic' | 'ezremix' | 'moderneq' | 'stems5'`), `keyDisplayMode` (`'musical' | 'harmonic'`), `scratchWaveformMode`, `lyricsOverlayEnabled`, `autoSyncOptions` y `bpmStabilizer`.
- **Estado Extendido de Deck**: `cueMode` (`'standard' | 'hold' | 'inverted'`), `playMode` (`'pause' | 'stutter'`), `timeDisplayMode` (`'remaining' | 'elapsed' | 'total'`), `fxViewMode` (`'x1' | 'x3' | 'x6' | 'pads16'`), `loopViewMode` (`'main' | 'adjust' | 'saved' | 'record' | 'direct'`), `padSplitPage`, `userPanelSlot`, `stemFxTarget` y `savedLoops[]`.
- **Estado de Video Mixer**: `videoSourceLeft`, `videoSourceRight`, `videoCrossfader`, `videoCrossfaderMode` (`'manual' | 'linked' | 'smart'`), `fadeToBlack`, `activeShaderLeft/Right`, `videoFxPreset`, `videoTransitionType` y estado de stream de cámara.
- **Biblioteca, Filtros y SideView**: `instantFilters[]`, `colorRules[]`, `filterFolders[]` (árbol lógico de reglas), `linkedTracksMap` (`trackId -> linkedIds[]`), `sidelistIds[]`, `karaokeQueue[]` (cantante, pista, tonalidad, venue) y `samplerTriggerMode` (`'onoff' | 'hold' | 'stutter' | 'unmute'`).

### Mapeo de Componentes Interactivos y Transiciones

- **Selector de Skin (`Starter / Essentials / Pro`)**: Cambia inmediatamente la densidad visible de FX, Loops, Pads y perillas del Mixer conservando intactos el motor de audio, las posiciones de playhead y las colas activas.
- **Cambio de Modo EQ y ColorFX**: Reasigna las curvas DSP de las 3 a 5 perillas del canal y actualiza etiquetas numéricas y atenuación por banda sin reiniciar el `AudioBufferSourceNode`.
- **Preescucha en File Info + Tabla con `Key Diff` y `Color Rules`**: Al seleccionar una fila, evalúa compatibilidad armónica contra el deck maestro (`✓` exacto / atenuado), aplica reglas de color por estado de reproducción y habilita la reproducción directa en audífonos con barra de avance propia.
- **Video Mixer & Salida Master**: Mezcla en un bucle `requestAnimationFrame` separado del texto UI las dos capas visuales activas (Shader local, Cámara o Cover) según la posición del crossfader de video y la energía de frecuencias del audio maestro.
- **Operaciones de Base de Datos y Modales (`Tag`, `BPM`, `POI`, `Track Cleaner`, `FX List Manager`)**: Validan entradas al instante, actualizan IndexedDB de inmediato y encolan sincronización segura en Firestore sin bloquear la reproducción.
