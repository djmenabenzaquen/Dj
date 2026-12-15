# Plan Maestro Unificado: Menahem Pro DJ Programs (Suite Pro + Puntos 39–43 del PDF)

Unifica en una sola cabina profesional sin latencia ni trabas toda la suite avanzada Pro (Starter / Essentials / Pro, EQ de 5 bandas, Video Mixer 100% local, Preescucha en navegador y Karaoke) junto con todas las capacidades operativas, visuales, de seguridad en vivo y administrativas especificadas en los Puntos 39 a 43 del documento adjunto.

---

## User Review & Critical Decisions

> [!IMPORTANT] Todas las decisiones clave de diseño, visibilidad en cabina y alcance funcional han sido confirmadas por el usuario y se aplicarán íntegramente.

- **Tema estricto Día / Noche en toda la cabina (Confirmado)**: En **Luz de día**, absolutamente toda la consola, decks, mixer, ondas, explorador y modales usarán superficies blancas/crema (`#fffdf7`, `#ffffff`, `#f4f6f8`) sin ningún fondo negro ni oscuro, y tipografía exclusivamente negra (`#000000`). En **Luz nocturna**, se usarán superficies profundas (`#050505`, `#0c0f14`, `#131720`) sin fondos blancos y tipografía exclusivamente blanca (`#ffffff`).
- **Controles de cabina, show y proyector (Confirmado)**:
  1. Barra de estado superior compacta con **Telemetría de Latencia (<10 ms OK)**, interruptor de **Safety Lock / Pista de Respaldo**, **Cola de Sincronización Nube** y enlace móvil **Bluetooth → Wi-Fi**.
  2. Botonera directa en cada Deck para **AiLoops**, **Fondo IA**, **Karaoke** y **2da Pantalla** (con ventana emergente independiente de proyección en vivo).
  3. Paneles operativos en vivo para **Controlador DMX512 Beat-Reactive** y **Cola Ask The DJ QR** con envío directo a Browser / Deck A / Deck B o descarte.
- **Recuperación, Nube y Ciclo Semestral Admin (Confirmado)**: Se activan la detección y restauración de sesión previa tras recarga, el contador de cambios pendientes con botón de sincronización manual y el botón exclusivo de administrador (`Probar aviso 6 meses` / reiniciar ciclo) dentro del panel administrativo.
- **Integración Completa Unificada (Confirmado)**: Se terminan de conectar los controles de la suite Pro pendientes (skins `Starter / Essentials / Pro`, `Classic / EZRemix / ModernEQ / Stems5`, Video Mixer local con shaders/cámara, Preescucha en audífonos, Carpetas de filtros/Color Rules y SideView Pro) dentro de la misma arquitectura unificada, funcionando 100% de manera local con cero créditos externos y desplegando las reglas actualizadas de Firestore.

---

## 1. Overview & Core Concept

- **Qué ofrece**: Una cabina de mezcla de audio y video de nivel profesional con hasta 4 Decks simultáneos, formas de onda DPR multicolor (`Beats`, `Colors`, `Shapes`, indicador de frase de 16 beats, Beat Keeper 1·2·3·4 y letras Karaoke sobre onda), mezclador central modular, iluminación DMX512 reactiva al beat, asistente musical local DJ Monkey AI, cola de pedidos por QR, puente móvil Bluetooth → Wi-Fi y control administrativo multi-dispositivo.
- **Público y contexto de uso**: DJs móviles, residentes de club, animadores de eventos y administradores de múltiples sucursales operando tanto en exteriores a plena luz del sol (**Luz de día**) como en cabinas nocturnas con proyectores y luces DMX (**Luz nocturna**), en PC/Mac (instalable como app de escritorio), tablet o móvil.
- **Propuesta de valor clave**: Cero bloqueos de audio (<10 ms totales entre búfer de audio y sondeo MIDI), protección ante fallos con bloqueo de deck al aire y pista de respaldo instantánea, cero consumo de APIs o créditos externos para IA/visuales y sincronización inteligente en la nube con cuotas diferenciadas (`2 TB` para `djmenabenzaquen@gmail.com` y administradores; `500 GB` para usuarios normales).

---

## 2. User Experience & Visual Design

### Flujos Principales de Usuario

1. **Acceso directo y recuperación inmediata**:
   - En la pantalla de acceso, cualquier cuenta existente inicia sesión directo sin re-registro, con botón explícito **Mostrar / Ocultar** contraseña e ingreso rápido por PIN o Google.
   - Al entrar a la cabina, si existe una instantánea reciente guardada antes de un cierre inesperado, aparece un banner no intrusivo para elegir **Restaurar sesión** (BPM, posición de crossfader, pistas cargadas, estado Automix) o **Descartar**.
2. **Operación en vivo sin trabas (Cabina Adaptativa)**:
   - **Zona Superior (Barra de Cabina y Estado en Tiempo Real)**: Reloj exacto, temporizador personalizable, selector de nivel visual (`Starter | Essentials | Pro`) sin cortar el audio, conmutador de latencia en vivo (`Audio ms + MIDI ms < 10ms OK`), botón rápido **Safety Lock** + **Activar Respaldo**, indicador de enlace **Móvil BT ↔ Wi-Fi**, cola de **Nube (pendientes / Sincronizar)**, alternador **Bocina + PFL / Solo Audífonos**, botón **Luz de día / Luz nocturna** y acceso a Perfil y Configuración.
   - **Escenario Dual/Quad de Ondas**: Canvas compensado por `devicePixelRatio` (1080p hasta 4K+) mostrando bandas Graves/Medios/Agudos, marcadores CUE, rejilla rítmica, indicador de frase de 16 beats, Beat Keeper y letras Karaoke sincronizadas (`línea actual + línea siguiente`) cuando están activas.
   - **Decks y Mezclador Central**: Cada Deck ofrece carga rápida, Hot Cues, Loops avanzados, Beatgrid/POI Editor, Modo Stems/FX y los 4 interruptores rápidos del PDF (`AiLoops`, `Fondo IA`, `Karaoke`, `2da Pantalla`). El mezclador central alterna 5 vistas limpias (`Audio | Video | Color FX | Scratch | Maestro`) en su columna dedicada sin desbordarse ni encimar controles, con botón para abrir la **2da Pantalla** de proyección independiente.
   - **Explorador y Módulos Operativos Inferiores**: Búsqueda instantánea, Preescucha por audífonos sin salir al Master, filtros dinámicos, Color Rules, SideView Pro (`Sidelist | Linked | Sampler | Automix | Pattern | Karaoke`) y pestañas/paneles rápidos para **DMX512 (Escenas + Dimmer dinámico al beat)**, **Ask The DJ QR (Enviar a Browser / Deck A / B)** y **Enlace Móvil BT → Wi-Fi**.
3. **Asistente DJ Monkey AI y Administración Maestro**:
   - Botón flotante verde circular en esquina inferior derecha (`#86efac` / `#15803d`) que abre el Hub de chats (crear `+ Nuevo Chat`, ordenar recientes, renombrar, eliminar con respaldo automático, 6 voces locales por audífonos, sugerencias de YouTube condicionadas al permiso `allowAiRecommendations`) y pestaña flotante arrastrable de transcripción.
   - Panel Administrador (`djmenabenzaquen@gmail.com`, 2 TB): Gestión de permisos `allowAiAppChanges` y `allowAiRecommendations` por usuario, publicación de avisos de actualización opt-in para no interrumpir sets ajenos, banner semestral de **"Actualización mayor"** con botón **Probar aviso 6 meses** y reinicio de ciclo.

### Identidad Visual, Tema Estricto y Tipografía

- **Sistema de Tema Dual Estricto (`resolveStrictThemeColors`)**:
  - **Modo Luz de Día (`light`)**: Fondo global crema cálido (`#fffdf7`), superficies elevadas blanco puro (`#ffffff`), paneles secundarios gris porcelana (`#f4f6f8`), bordes sutiles (`#d6d3cd`), texto primario **exclusivamente negro (`#000000`)**, sin fondos negros o grises oscuros en decks, waveforms, mixer o browser. Los botones activos usan alto contraste legible manteniendo el cumplimiento de tinta negra/contraste AA.
  - **Modo Luz Nocturna (`dark`)**: Fondo base obsidiana (`#050505`), superficies estructurales (`#0c0f14`, `#131720`), bordes finos (`#1f2937`), texto primario **exclusivamente blanco (`#ffffff`)**, cero tarjetas o paneles blancos.
  - Implementado mediante variables CSS semánticas en raíz (`--cabin-bg`, `--cabin-surface`, `--cabin-panel`, `--cabin-text`, `--cabin-border`) más un resolvedor único para los canvas de ondas y proyector, evitando hacks `!important` y garantizando 100% de coherencia visual en toda la cabina.
- **Tipografía y Jerarquía**:
  - *Display y Títulos*: `Outfit` (pesos 600 y 700, `whitespace-nowrap` en controles de una línea).
  - *Cuerpo y Controles*: `Plus Jakarta Sans` (12px–14px de alta legibilidad en listas y modales).
  - *Telemetría, BPM, Relojes y DMX*: `JetBrains Mono` con `tabular-nums` obligatorio para evitar saltos horizontales al variar BPM o latencia.
- **Composición y Presencia**:
  - Layout de escritorio amplio a pantalla completa (`1440px+`) con profundidad de un solo nivel (bordes finos `1px`, sin tarjetas anidadas ni badges decorativos con puntos pulsantes), manteniendo responsive táctil en tablet y teléfono (objetivos táctiles $\ge 44\text{px}$).

---

## 3. Key Product Decisions & Trade-Offs

- **Resolución de Tema Estricto mediante Tokens Semánticos + Canvas Tokens**:
  - *Decisión*: Reemplazar los colores oscuros fijos en todos los componentes de cabina y pasar la paleta estricta de `resolveStrictThemeColors(theme)` directamente a los canvas de forma de onda y listas.
  - *Por qué*: Cumple al 100% con la regla del PDF (cero negro en Día con texto `#000000`; cero blanco en Noche con texto `#ffffff`) sin romper botones ni ocultar texto por inversiones CSS globales.
  - *Alternativa descartada*: Filtros CSS `invert()` o sobrescrituras `!important` que deforman portadas de álbum, video y colores de stems/EQ.
- **Motor 100% Local (Cero Créditos) para IA, Shaders, Video Mixer, DMX y Audio**:
  - *Decisión*: Mantener síntesis Web Audio, análisis armónico Camelot local, WebGL/Canvas shaders reactivos, Web Serial/MIDI y Web Speech API en local sin llamadas a APIs pagas.
  - *Por qué*: Garantiza latencia `< 10 ms`, operación confiable sin internet en salones/eventos y cero consumo de créditos externos.
- **Proyector 2da Pantalla Híbrido (Popup + Vista Modal Integrada)**:
  - *Decisión*: Abrir ventana independiente (`window.open` / espejo sincronizado por `BroadcastChannel` y respaldo en modal pantalla completa dentro del mismo viewport si el navegador bloquea popups en iframe).
  - *Por qué*: Permite enviar video, AiLoops, visuales de Fondo IA y Karaoke en tiempo real hacia un proyector HDMI/TV secundario sin perder el control en la cabina ni fallar dentro de entornos embebidos.
- **Protección en Vivo con Safety Lock + Pista de Respaldo**:
  - *Decisión*: Si un deck está marcado como protegido al aire (`Safety Lock`), las acciones destructivas (descarga/expulsión o reemplazo accidental de pista mientras reproduce) se bloquean con opción inmediata de un clic para activar la pista continua segura `"00 - Respaldo Seguro Cabina (Loop Continuo)"`.
  - *Por qué*: Evita silencios accidentales en medio de un evento en vivo.

---

## 4. Technical Architecture & Data Strategy

### Diagrama de Arquitectura del Sistema

```text
┌──────────────────────────────────────────────────────────────────────────────┐
│                 MENAHEM PRO DJ PROGRAMS · ARQUITECTURA UNIFICADA             │
└──────────────────────────────────────────────────────────────────────────────┘
          │                                       │
          ▼                                       ▼
┌──────────────────────────────────┐   ┌──────────────────────────────────────┐
│ GESTORES MODULARES (PUNTOS 39-43)│   │ MOTOR DE AUDIO/VIDEO Y SINCRONÍA     │
│ • Admin, Permisos, Cuotas 500/2T │   │ • WebAudio Engine (<10ms buffer)     │
│ • Aviso 6 Meses + Test Admin     │   │ • EQ 5 Bandas (EZRemix/Modern/Stems) │
│ • Tema Estricto Día/Noche Guard  │   │ • Video Mixer Local + Shaders + Cam  │
│ • Recuperación Sesión + Cola Nube│   │ • Preescucha Audífonos + Cue Hold    │
│ • Safety Lock + Respaldo + BT-WiFi   │ • BroadcastChannel -> 2da Pantalla   │
│ • DMX512 Beat-Sync + Telemetría  │   │ • Worker Offscreen Ondas DPR 60 FPS  │
└──────────────────────────────────┘   └──────────────────────────────────────┘
          │                                       │
          └───────────────────┬───────────────────┘
                              ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│                       ESTADO UNIFICADO & PERSISTENCIA                        │
│  ┌──────────────────────┐   ┌───────────────────────┐   ┌─────────────────┐  │
│  │ Workspace Pro Local  │   │ Cola Nube + Firestore │   │ IndexedDB Audio │  │
│  │ (Macros, ColorRules, │◄─►│ (Cues, Beatgrids,     │   │ (Archivos WAV/  │  │
│  │  FilterFolders,Prefs)│   │  Chats, Licencias,    │   │  MP3/MP4 local) │  │
│  └──────────────────────┘   │  Reglas Verificadas)  │   └─────────────────┘  │
│                             └───────────────────────┘                        │
└──────────────────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│                         CAPA DE INTERFAZ DE CABINA                           │
│  ┌────────────────────────────────────────────────────────────────────────┐  │
│  │ Barra Superior: Marca · Reloj · Timer · Skin(Starter/Ess/Pro) · Estado │  │
│  │ (Latencia <10ms · Safety Lock · Respaldo · Cola Nube · BT->WiFi · Tema)│  │
│  └────────────────────────────────────────────────────────────────────────┘  │
│  ┌────────────────────────────────────────────────────────────────────────┐  │
│  │ Ondas Dual/Quad DPR + 16-Beat Phrase + Beat Keeper + Karaoke + Cues    │  │
│  └────────────────────────────────────────────────────────────────────────┘  │
│  ┌──────────────────────┐ ┌────────────────────┐ ┌────────────────────────┐  │
│  │ Deck A/C (+ Popovers │ │ Mezclador Central  │ │ Deck B/D (+ Popovers   │  │
│  │ EQ/FX/Loop/AiLoops/  │ │ Audio|Video|ColorFX│ │ EQ/FX/Loop/AiLoops/    │  │
│  │ FondoIA/Karaoke/2da) │ │ Scratch|Maestro    │ │ FondoIA/Karaoke/2da)   │  │
│  └──────────────────────┘ └────────────────────┘ └────────────────────────┘  │
│  ┌─────────────────────────────────────────────┐ ┌────────────────────────┐  │
│  │ Explorador Pro + Preescucha + Color Rules + │ │ SideView + DMX512 +    │  │
│  │ Cola Ask The DJ QR (Enviar a Browser/Deck)  │ │ Automix + Monkey Hub   │  │
│  └─────────────────────────────────────────────┘ └────────────────────────┘  │
└──────────────────────────────────────────────────────────────────────────────┘
```

### Modelo de Datos, Estado y Flujos Interactivos

- **Identidad, Cuotas y Ciclo Semestral (Punto 39)**:
  - Perfil diferenciado entre Administrador (`djmenabenzaquen@gmail.com` y administradores autorizados, cuota `2 TB / 2048 GB`) y Usuario normal (`500 GB`).
  - Flujo de inicio de sesión directo para cuentas existentes, alternador `Mostrar/Ocultar` contraseña, permisos granulares (`allowAiAppChanges`, `allowAiRecommendations`), selector de salida de audífonos (`setCueOutputDevice`) y re-escaneo MIDI.
  - Sincronización con cola pendiente (`cloudSyncQueue`): cada cambio en pistas, cues, beatgrids, tonalidades o chats se refleja en contador de pendientes con ejecución manual (`Sincronizar Nube`) y automática al recuperar red, respaldado por reglas de seguridad Firestore auditadas con ESLint y desplegadas.
  - Instantánea de recuperación de sesión guardada periódicamente y restaurable al recargar (`Restaurar sesión` / `Descartar`).
- **Escenario Visual, Ondas DPR y Guardián Estricto de Tema (Puntos 40 y 43)**:
  - Canvas de ondas escalado por DPR (`lowBandColor`, `midBandColor`, `highBandColor`), marcadores CUE, cabezal de reproducción y medidor dinámico de energía de beat.
  - Cada deck controla sus interruptores independientes (`AiLoops`, `Fondo IA`, `Karaoke` con lectura de tiempo real `{ startSec, endSec, text }` línea actual + siguiente, y `2da Pantalla`).
  - La ventana/modal de **2da Pantalla** recibe en tiempo real la señal del Video Mixer local (video MP4/MOV, cámara en vivo, presentación de imágenes o shaders reactivos), letras Karaoke, fondo IA y overlays con transición Fade-to-Black.
- **DJ Monkey AI, Ask The DJ QR y DMX512 (Punto 41)**:
  - Hub de chats ordenados por actividad reciente con creación (`+ Nuevo Chat`), renombrado, borrado seguro (conserva una sesión base si se elimina la última), selección de 6 voces, recomendaciones YouTube condicionadas a `allowAiRecommendations` y pestaña flotante arrastrable de transcripción.
  - Cola de pedidos QR con estado (`pending | loaded | dismissed`), etiqueta de origen (`QR-PISTA` o manual) y botones rápidos para enviar a Browser o cargar directo en Deck A / B.
  - Consola DMX512 con 4 escenas calibradas (`Warmup Lounge`, `Peak Time Drop`, `Karaoke Stage`, `Cabina Standby`), dimmer maestro modulado por energía del beat (`masterDimmer * (0.5 + beatEnergy * 0.5)`), salida Web Serial USB-DMX512 y control de estrobo/RGB.
- **Safety Lock, Automix y Puente Móvil BT → Wi-Fi (Punto 42)**:
  - Bloqueo de deck activo para impedir expulsiones o reemplazos accidentales y botón `Activar Respaldo` que inyecta `"00 - Respaldo Seguro Cabina (Loop Continuo)"`.
  - Cola Automix (`ON/OFF`, `+ Encolar pista actual`, `Siguiente Automix` con `fadeSeconds`) sincronizada con el reproductor continuo de transiciones.
  - Vinculación móvil: emparejamiento inicial por Bluetooth para Android e iPhone (`ios`) registrando subred Wi-Fi; al pulsar `Apagar BT (Mantener Wi-Fi)`, la sesión pasa a estado `wifi_persisted` si el dispositivo permanece en la misma subred Wi-Fi.
- **Telemetría de Latencia y Estado de Proyección (Punto 43)**:
  - Medidor en tiempo real de latencia combinada (`Audio buffer ms + MIDI poll ms`), resaltando estado nominal `<10ms OK` o alerta si supera el umbral.
  - Indicador en vivo de disponibilidad de proyección de video (detecta pistas `.mp4`/`.mov` o shaders activos en Deck A/B y el enlace con la `2da Pantalla`).
- **Suite Pro Unificada y Despliegue Seguro en Nube**:
  - Conexión completa de los popovers de Deck (`FX x1/x3/x6/Pads16`, Loops guardados, Split 8+8 Pads, Macros declarativos sin `eval`), las 5 pestañas del Mixer Central (`Audio/EQ 5 bandas`, `Video Mixer`, `Color FX`, `Scratch`, `Maestro/Micrófono`), el Explorador Pro con Preescucha, Color Rules, Filter Folders, exportación CSV/HTML saneada y herramientas de pista, culminando con la validación ESLint y despliegue de reglas de seguridad Firestore.
