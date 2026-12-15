# Menahem Pro DJ Programs — Plan Maestro Unificado (Suite Pro + Puntos 39–43)

Unifica y completa en una sola cabina DJ profesional sin latencia ni consumo de créditos externos todas las capacidades pendientes de los cuatro planes del proyecto: tema estricto Día/Noche en toda la consola (incluidas formas de onda), Suite Pro integral (`Starter / Essentials / Pro`, EQ de 5 bandas, Video Mixer local, Preescucha y SideView), protección en vivo (`Safety Lock`, respaldo, recuperación de sesión), proyección híbrida en **2da Pantalla**, consola **DMX512**, cola **Ask The DJ QR**, puente móvil **Bluetooth → Wi-Fi** y sincronización Firestore auditada.

---

## User Review & Critical Decisions

> [!IMPORTANT]
> Todas las decisiones confirmadas en la entrevista inicial quedan fijadas como reglas obligatorias para la implementación:

- **Alcance Integral Unificado (Confirmado)**: Se unificarán y completarán todos los módulos faltantes de los cuatro planes adjuntos sobre la base existente, conectando cada control en vivo sin dejar funciones desconectadas ni marcadores estáticos.
- **Tema Estricto Día y Noche en Toda la Cabina (Confirmado)**:
  - **Modo Luz de Día**: Toda la aplicación —barra superior, formas de onda (`Beats / Colors / Shapes` y resumen), decks, mezclador central, explorador, tablas y modales— usará únicamente superficies blancas y crema (`#fffdf7`, `#ffffff`, `#f4f6f8`) con texto estrictamente negro (`#000000`), sin ningún fondo negro ni gris oscuro.
  - **Modo Luz Nocturna**: Superficies profundas (`#050505`, `#0c0f14`, `#131720`) con texto estrictamente blanco (`#ffffff`) y cero fondos blancos.
- **2da Pantalla Híbrida para Proyección (Confirmado)**: Se implementará apertura de ventana emergente independiente sincronizada en tiempo real mediante `BroadcastChannel` para proyectar Video Mixer, `AiLoops`, `Fondo IA` y `Karaoke`, respaldada por un modal de pantalla completa dentro de la misma pestaña si el navegador o iframe bloquea popups, más botonera directa en cada deck.
- **Cero Créditos Externos y Seguridad Firebase (Confirmado)**: Toda la IA (DJ Monkey AI, shaders reactivos, análisis BPM/Camelot, síntesis Web Audio y voces en audífonos) opera 100% local sin consumir cuota externa; la sincronización en la nube mantiene cuotas de `2 TB` (`djmenabenzaquen@gmail.com` y administradores) y `500 GB` (usuarios), auditando y desplegando las reglas de Firestore.

---

## 1. Overview & Core Concept

- **Qué resuelve**: Cierra las brechas entre el motor de audio/persistencia existente y la cabina visual completa, eliminando contrastes mezclados en modo Día, conectando la segunda pantalla de proyección, protegiendo las pistas al aire frente a errores humanos y llevando la iluminación DMX512, los pedidos QR del público y la preescucha de biblioteca directamente al flujo en vivo.
- **Público y contexto**: DJs móviles, residentes de club, VJs, animadores de karaoke y administradores multi-sucursal que operan tanto de día al aire libre como en cabinas nocturnas sobre PC, Mac, tablet o móvil PWA, con o sin Wi-Fi.
- **Valor principal**: Cabina unificada de baja latencia (`< 10 ms` Audio + MIDI), tema Día/Noche sin fallos de legibilidad, operación continua resistente a desconexiones o recargas accidentales y sincronización segura multi-dispositivo.

---

## 2. User Experience & Visual Design

### Flujos Principales de Cabina

1. **Acceso, Recuperación de Sesión y Cola Nube**:
   - Acceso directo por contraseña (con alternador Mostrar/Ocultar), tarjeta recordada con PIN de 4/6 recuadros o Google sin re-registros forzados.
   - Al cargar la cabina tras un cierre o recarga, un aviso superior no intrusivo permite elegir **Restaurar sesión** (recupera pistas cargadas, BPM, crossfader y estado Automix) o **Descartar**.
   - El contador **Cola Nube** en la barra superior refleja cambios locales pendientes cuando no hay red y permite disparar **Sincronizar Nube** manualmente o en automático al volver la conexión.
2. **Barra Superior Operativa, Telemetría y Protección en Vivo**:
   - Muestra marca, reloj exacto, temporizador configurable, selector de nivel visual en vivo (**Starter | Essentials | Pro**), indicador de latencia combinada (**`< 10 ms OK`**), botón de **Safety Lock** + **Activar Respaldo** (`"00 - Respaldo Seguro Cabina (Loop Continuo)"`), estado **Móvil BT ↔ Wi-Fi** (con botón para apagar Bluetooth manteniendo el enlace Wi-Fi), conmutador **Bocina + PFL / Solo Audífonos**, selector **Luz de Día / Luz Nocturna** y acceso a Perfil/Configuración.
3. **Escenario de Ondas DPR y Controles Directos por Deck**:
   - Formas de onda compensadas por `devicePixelRatio` con barra superior de zoom, orientación horizontal/vertical, modos **Beats / Colors / Shapes**, rejilla **Grid**, paletas **Scratch**, **Indicador de Frase 16-beat**, **Beat Keeper (1·2·3·4)**, **CBG inferior** y **Letras Karaoke** sobre la onda (`línea actual + siguiente`).
   - Cada Deck adapta su densidad según el nivel activo (`Starter`, `Essentials`, `Pro`) y ofrece accesos rápidos a menú de **Tempo** (`Edit BPM`, `Tap`, `CBG ±1%`, `CBG ±1 beat`, `BPM Stabilizer`), menú de **Key** (`Master Tempo`, `Smart Key Match`, `Musical ⇄ Camelot`), selector de reloj (`Remaining / Elapsed / Total`), modos de `Cue / Play`, vistas **FX x1/x3/x6/Pads16**, **Loops** (`Main / Adjust / Saved / Record / Direct`), **Split Pads 8+8** con macros declarativos seguros y la botonera directa de show (**AiLoops**, **Fondo IA**, **Karaoke**, **2da Pantalla**).
4. **Mezclador Central Pro de 5 Pestañas (`Audio | Video | Color FX | Scratch | Maestro`)**:
   - **Audio**: Selector en vivo de modo EQ (**Classic 3-band**, **EZRemix**, **ModernEQ**, **Stems 5-Knob** de 5 perillas), perilla bipolar ColorFX, ganancia, faders verticales, vúmetros en vivo, PFL y asignación de crossfader.
   - **Video**: Previsualización dual de fuentes (`Cover`, `Shader` local reactivo al audio, `Camera` local, `Slideshow`, `Video`), **Video Crossfader** (`Manual / Linked / Smart`), presets de transición/FX, botón **Fade-to-Black** y disparador directo de la **2da Pantalla** (popup + modal de respaldo).
   - **Color FX / Scratch / Maestro**: Selector de 8 Sound Color FX, curvas de corte (`Beat Lock`, `Clone Deck`, `Mute Reverse`, `Hamster`), volumen de audífonos/PFL, limitador anti-clip, controles de **Micrófono** (`Vol / ON / Rec` + VU) y salida Broadcast.
5. **Explorador Pro, Preescucha en Audífonos, SideView y Módulos en Vivo**:
   - Árbol izquierdo con carpetas locales/USB, recientes, **Filter Folders** por reglas (`bpm`, `rating`, `key`, etc.), accesos rápidos y opciones de vista (`List / Grid`, densidad, exportación **CSV / HTML** saneada y backup JSON).
   - Barra de **Instant Filters**, **Color Rules** configurables por estado/compatibilidad, columnas **`BPM Diff`** y **`Key Diff`** con indicador armónico (`✓` sólido / atenuado), menú contextual completo (`Tag`, `BPM`, `POI`, `Track Cleaner`, `Save Stems`) y reproductor **Prelisten en File Info** enrutado exclusivamente a los audífonos sin detener los decks.
   - Panel **SideView** unificado con pestañas activas para **Sidelist**, **Linked Tracks**, **Sampler** (`Pad / List`, modos `OnOff / Hold / Stutter / Unmute`, `StemSwap`), **Automix**, **Pattern**, **Karaoke**, **DMX512 Beat-Reactive** (4 escenas, dimmer al beat y conexión Web Serial USB-DMX512) y cola **Ask The DJ QR** (enviar a Browser, cargar directo en Deck A/B o descartar).
6. **DJ Monkey AI y Administración Maestro**:
   - Botón circular verde (`#86efac`) en la esquina inferior derecha con hub multi-chat, 6 voces por audífonos, generación 100% local de portadas/videos/loops, pestaña flotante arrastrable de transcripción y control por permisos (`allowAiAppChanges`, `allowAiLiveRecommendations`).
   - Panel Administrador (`djmenabenzaquen@gmail.com`, 2 TB): gestión de roles/cuotas, invitaciones, publicación de avisos de actualización opt-in y bloque de ciclo semestral con botón **`Probar aviso 6 meses`** y reinicio de ciclo.

### Identidad Visual, Tema Estricto y Disciplina Tipográfica

- **Resolvedor Estricto de Tema (`resolveStrictThemeColors`)**:
  - *Luz de Día (`light`)*: Lienzo `#fffdf7`, superficies elevadas `#ffffff`, paneles secundarios `#f4f6f8`, bordes `#d6d3cd` y tinta primaria `#000000` en toda la DOM y dentro de los canvas de ondas/resumen; cero superficies negras u oscuras en cabina diurna.
  - *Luz Nocturna (`dark`)*: Lienzo `#050505`, superficies `#0c0f14`, paneles `#131720`, bordes `#1f2937` y tinta primaria `#ffffff` en toda la cabina; cero tarjetas blancas en modo nocturno.
  - Wiring completo mediante `@custom-variant dark` en Tailwind v4 y tokens CSS semánticos en raíz (sin inversiones `!important`).
- **Tipografía y Contención**:
  - *Display*: `Outfit` (`whitespace-nowrap shrink-0` en controles de una línea).
  - *Controles y listas*: `Plus Jakarta Sans` (12px–14px, filas compactas de `36px–44px`).
  - *Telemetría, BPM, relojes, latencia y cuotas*: `JetBrains Mono` con `tabular-nums`.
  - Profundidad plana de un solo nivel con bordes de `1px`, separadores tipográficos (`·`) en metadatos sin píldoras decorativas y transiciones interactivas `≤ 200 ms` solo sobre `transform` / `opacity`.

---

## 3. Key Product Decisions & Trade-Offs

- **Tema Estricto mediante Tokens Semánticos + Canvas Tokens (`resolveStrictThemeColors`)**
  - *Enfoque elegido*: Inyectar tokens de color diurno/nocturno desde un único resolvedor hacia variables CSS raíz y hacia los renderizadores Canvas de ondas (`DualWaveform` y `MiniWaveformCell`), reemplazando clases oscuras fijas en todos los componentes.
  - *Por qué*: Garantiza texto `#000000` sobre `#ffffff`/`#fffdf7` de día y `#ffffff` sobre `#050505`/`#0c0f14` de noche sin deformar imágenes, videos o colores espectrales RGB con filtros CSS `invert()`.
  - *Alternativa descartada*: Sobrescrituras globales `!important` que rompen botones primarios y capas de video.
- **2da Pantalla Híbrida (`Popup + BroadcastChannel` con Respaldo Modal)**
  - *Enfoque elegido*: Abrir una ventana independiente sincronizada en tiempo real vía `BroadcastChannel` (con su propio bucle de renderizado de Video Mixer, Karaoke, AiLoops y Fondo IA) y activar automáticamente un modal pantalla completa en la misma ventana si el entorno embebido bloquea popups.
  - *Por qué*: Funciona tanto conectado a un proyector HDMI externo en escritorio como dentro de previews embebidos restringidos.
  - *Alternativa descartada*: Depender únicamente de `window.open`, que falla silenciosamente en sandboxes o bloqueadores de popups.
- **Macros Declarativos Seguros y Saneamiento de Exportaciones**
  - *Enfoque elegido*: Los `CustomPadMacro` ejecutan acciones tipadas del motor (`executeCustomMacro`) sin `eval` ni scripts arbitrarios, y todas las exportaciones CSV/HTML escapan fórmulas y entidades HTML.
  - *Por qué*: Mantiene seguridad y estabilidad total durante presentaciones en vivo.
- **Sincronización Offline-First con Cola Nube Auditada y Reglas Firestore**
  - *Enfoque elegido*: Encolar mutaciones en almacenamiento local cuando falta conectividad (`cloudSyncQueue`), exponer contador y botón manual en barra superior, y mantener `firebase-blueprint.json` + `firestore.rules` alineados, validados con ESLint y desplegados.
  - *Por qué*: Ningún cue, beatgrid, carpeta o chat se pierde al perder Wi-Fi en un salón de eventos.

---

## 4. Technical Architecture & Data Strategy *(Technical Reference)*

### Diagrama de Arquitectura del Sistema

```text
┌──────────────────────────────────────────────────────────────────────────────┐
│                 MENAHEM PRO DJ PROGRAMS · ARQUITECTURA UNIFICADA             │
└──────────────────────────────────────────────────────────────────────────────┘
          │                                       │
          ▼                                       ▼
┌──────────────────────────────────┐   ┌──────────────────────────────────────┐
│ GESTIÓN, SEGURIDAD Y NUBE        │   │ MOTOR AUDIO/VIDEO, MIDI Y PROYECCIÓN │
│ • Theme Guard (Día #000 / Noche) │   │ • Web Audio (<10ms) + EQ 5 Bandas    │
│ • Recuperación Sesión + Cola Nube│   │ • PFL Audífonos + Prelisten Browser  │
│ • Safety Lock + Pista Respaldo   │   │ • Video Mixer Local (Shaders/Cam)    │
│ • Puente Móvil BT -> Wi-Fi       │   │ • BroadcastChannel -> 2da Pantalla   │
│ • Admin 6-Meses Test + Cuotas    │   │ • DMX512 Beat-Sync + Web MIDI        │
└─────────┬────────────────────────┘   └──────────────────┬───────────────────┘
          │                                               │
          └───────────────────────┬───────────────────────┘
                                  ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│                 INTERFAZ DE CABINA ADAPTATIVA (Starter/Ess/Pro)              │
│  ┌────────────────────────────────────────────────────────────────────────┐  │
│  │ Barra Superior: Reloj · Timer · Skin · Latencia <10ms · Safety Lock ·  │  │
│  │ Respaldo · Cola Nube · BT↔Wi-Fi · Bocina/PFL · Día/Noche · Config      │  │
│  └────────────────────────────────────────────────────────────────────────┘  │
│  ┌────────────────────────────────────────────────────────────────────────┐  │
│  │ Dual/Quad Waveform DPR · Frase 16-Beat · Beat Keeper · CBG · Karaoke   │  │
│  └────────────────────────────────────────────────────────────────────────┘  │
│  ┌──────────────────────┐ ┌────────────────────┐ ┌────────────────────────┐  │
│  │ Decks A/C            │ │ Mezclador Central  │ │ Decks B/D              │  │
│  │ · Tempo/Key/FX/Loops │ │ Audio|Video|ColorFX│ │ · Tempo/Key/FX/Loops   │  │
│  │ · AiLoops·FondoIA    │ │ Scratch|Maestro    │ │ · AiLoops·FondoIA      │  │
│  │ · Karaoke·2daPant.   │ │ (EQ 5-Knob + Mic)  │ │ · Karaoke·2daPant.     │  │
│  └──────────────────────┘ └────────────────────┘ └────────────────────────┘  │
│  ┌─────────────────────────────────────────────┐ ┌────────────────────────┐  │
│  │ Explorador Pro + Preescucha + Instant/Color │ │ SideView Pro: Sidelist │  │
│  │ Rules + Filter Folders + Export CSV/HTML    │ │ Linked·Sampler·Automix │  │
│  │                                             │ │ Pattern·Karaoke·DMX·QR │  │
│  └─────────────────────────────────────────────┘ └────────────────────────┘  │
│  ┌────────────────────────────────────────────────────────────────────────┐  │
│  │ Gráficas de Uso · Botón DJ Monkey AI + Transcripción · Ingresos (Rojo) │  │
│  └────────────────────────────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────────────────────────────┘
```

### Modelo de Datos y Estado

- **Perfil, Cuotas y Ciclo Semestral**: `themeMode` (`light` | `dark`), `skinLayout` (`starter` | `essentials` | `pro`), `eqMode` (`classic` | `ezremix` | `moderneq` | `stems5`), `keyDisplayMode`, `scratchWaveformMode`, `lyricsOverlayEnabled`, `quotaLimitGb` (`500` / `2048`), `sixMonthMajorUpdateAnchor`, `allowAiAppChanges`, `allowAiLiveRecommendations` y `headphoneMode`.
- **Estado de Seguridad, Enlace y Recuperación**: `safetyLockedDecks`, `sessionSnapshot` (pistas activas, posiciones, BPM, crossfader, automix), `cloudSyncQueue` (lista persistente de operaciones pendientes), `mobileBridgeState` (`disconnected` | `bt_paired` | `wifi_persisted`) y `latencyTelemetry` (`audioMs`, `midiMs`, `totalMs`).
- **Estado de Proyección y Show en Vivo**: `secondScreenChannel` (estado en vivo de Video Mixer, `aiLoopsActive`, `aiBgActive`, `karaokeActive`, letras actuales/siguientes y `fadeToBlack`), `dmxScene` y `beatEnergy`, además de `crowdRequests` (`pending | queued | played | rejected`) y `proWorkspace` (`instantFilters`, `colorRules`, `filterFolders`, `customPadMacros`, `linkedTracksMap`, `sidelistIds`, `karaokeQueue`).
- **Esquema y Reglas Firestore**: `firebase-blueprint.json` y `firestore.rules` sincronizados para cualquier campo nuevo o colección de sesión/pedidos, validados con `@firebase/eslint-plugin-security-rules` y desplegados mediante `DeployRules`.

### Mapeo de Componentes Interactivos y Secuencias

- **Conmutador Día/Noche**: Cambia `html.light` / `html.dark`, actualiza variables CSS semánticas y re-renderiza los canvas de ondas y resúmenes con la paleta estricta correspondiente (`#000000` sobre `#fffdf7`/`#ffffff` de día; `#ffffff` sobre `#050505`/`#0c0f14` de noche).
- **Selector `Starter | Essentials | Pro` y Modos de EQ**: Ajusta dinámicamente la densidad de controles por deck y en el mezclador (`Classic`, `EZRemix`, `ModernEQ`, `Stems 5-Knob`) remapeando las ganancias Web Audio sin interrumpir la reproducción.
- **Safety Lock + Pista de Respaldo**: Bloquea acciones de descarga/reemplazo en decks protegidos al aire y carga instantáneamente `"00 - Respaldo Seguro Cabina (Loop Continuo)"` ante cualquier contingencia.
- **2da Pantalla (`Popup` + `BroadcastChannel` + Modal Respaldo)**: Publica el estado de video/visuales/karaoke en tiempo real hacia la ventana secundaria o el visor de respaldo; si el deck emite video local, shader o cámara, sincroniza el crossfader de video y `Fade-to-Black`.
- **Explorador Pro + Preescucha + DMX/QR**: Seleccionar una pista habilita el reproductor de audífonos (`startPrelisten`) aislado del Master; las escenas DMX512 modulan el dimmer maestro según la energía de beat del analizador; los pedidos QR entran en vivo para enviarse al buscador o cargarse directo en Deck A / B.
