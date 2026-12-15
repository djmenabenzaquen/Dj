# MENA´S DJ´S PRO — Arquitectura Integral, Seguridad Multi-Dispositivo, Controlador DJ2GO2 Touch e IA Local Offline

Plan maestro para transformar la cabina en una plataforma DJ completa, segura y 100% funcional sin conexión a Internet, con sincronización en la nube vía Firebase para acceso multi-dispositivo, control total bidireccional del Numark DJ2GO2 Touch, automatización inteligente sin consumo de créditos de Google AI Studio, modo de 2 o 4 decks separados, personalización oscura avanzada, analíticas de uso y apartado inferior de base de datos de ingresos.

---

## Revisión de Decisiones Confirmadas y Notas Clave

> [!IMPORTANT]
> Estas decisiones fueron confirmadas contigo antes de comenzar la construcción e imponen las reglas principales de arquitectura, seguridad y diseño:

- **Persistencia multi-dispositivo y modo sin Wi-Fi (Confirmado)**: Se utilizará **Firebase Auth + Cloud Firestore con persistencia local persistente (`persistentLocalCache`) y respaldo cifrado en IndexedDB**. Todas las cuentas funcionan en cualquier dispositivo sin límite cuando hay conexión y desbloquean instantáneamente sin Wi-Fi mediante el correo recordado + contraseña o código PIN configurado al registrarse.
- **Descarga para Windows y Mac (Confirmado)**: Se combinarán **aplicación instalable de escritorio (PWA)** mediante botón directo en la cabina y **paquetes descargables dedicados para Windows y Mac** (lanzadores de escritorio + configuración Electron lista para compilar instaladores `.exe` / `.dmg`).
- **Carga directa de YouTube con Wi-Fi (Confirmado)**: Se integrará un campo directo para **pegar cualquier URL de YouTube** (`youtube.com` / `youtu.be`) y cargarla en cualquiera de los decks activos mediante el reproductor oficial de YouTube sincronizado con los controles del mixer (requiere Wi-Fi; muestra aviso claro cuando no hay conexión).
- **Asignación inicial de Dueño / Administrador (Confirmado)**: `cesarna77@gmail.com` y la primera cuenta registrada recibirán automáticamente privilegios iniciales de **Dueño / Administrador**, con capacidad para ver todas las cuentas e ingresos, conceder/revocar permisos de administrador/dueño e invitar nuevos administradores por correo.
- **Cero consumo de créditos de Google AI Studio (Requisito Estricto)**: Ningún módulo de la aplicación realizará llamadas a modelos pagados o gratuitos de Gemini ni consumirá cuota de Google AI Studio. Todas las funciones de IA (Auto-Mix IA, canciones recomendadas de carpetas/USB, efectos recomendados, volumen optimizado con IA y fondos animados por IA) se ejecutarán **100% en local en el navegador** mediante análisis DSP/FFT, teoría musical (rueda Camelot/BPM) y shaders WebGL reactivos al audio.
- **Nota de habilitación en Firebase**: En la fase de ejecución se aprovisionará el proyecto Firebase y, para permitir registro directo con cualquier correo y contraseña **sin códigos de verificación por correo ni teléfono**, te indicaré brevemente cómo confirmar que el proveedor **Correo electrónico/Contraseña** esté activo en tu consola de Firebase (manteniendo también acceso rápido con contraseña/PIN local sin verificación).

---

## 1. Visión General y Concepto Central

- **Qué hace**: Convierte **MENA´S DJ´S PRO** en una estación DJ profesional todo-en-uno con puerta de acceso segura previa a la cabina, sincronización real en la nube y trabajo fluido 100% sin Wi-Fi para mezclar en vivo desde archivos locales, USB, Spotify o YouTube, con sincronización física bidireccional con la controladora **Numark DJ2GO2 Touch**.
- **Público objetivo**: DJs en cabina, eventos privados, bares y usuarios móviles que necesitan una herramienta rápida, segura, personalizable en temas oscuros, inmune a caídas de Wi-Fi y administrable por un Dueño con control de accesos e ingresos.
- **Valor principal**: Cero dependencia obligatoria de Internet para tocar en vivo, cero consumo de créditos externos de IA, respuesta idéntica 1:1 entre el controlador hardware DJ2GO2 Touch y la pantalla, y gestión centralizada multi-dispositivo de usuarios, grabaciones, estadísticas e ingresos.

---

## 2. Experiencia de Usuario y Diseño Visual

### Flujos Principales de Usuario

1. **Puerta de Acceso Previa a la Cabina (Login / Crear Cuenta / Recordar Correo)**
   - Al abrir la aplicación aparece primero la pantalla segura de acceso (antes de cargar la cabina):
     - **Crear cuenta nueva**: acepta cualquier correo (sin códigos de validación por correo ni SMS), solicita **Nombre de usuario**, **Foto de perfil** (subida o avatar), **Sexo**, **Edad** (validación estricta **10+ años mínimo**), **Contraseña**, **Código PIN de acceso rápido** (4 o 6 recuadros numéricos configurados por el usuario) y opción **Recordar siempre mi mail**.
     - **Iniciar sesión con correo recordado o PIN**: muestra tarjetas con los correos recordados en el dispositivo; al elegir uno con código configurado, despliega su **nombre de usuario, foto de perfil y los recuadros individuales para introducir el código PIN** o cambiar a ingreso tradicional con contraseña.
2. **Cabina DJ Separada (Modo 2 Decks por defecto y Opción 4 Decks)**
   - **Disposición fija separada**: Deck **A** siempre en el costado izquierdo y Deck **B** siempre en el costado derecho, con el mezclador central (ganancias, EQ/Stems, faders y crossfader) en el medio.
   - **Modo 4 Decks**: activable desde el botón de **Ajustes (ícono derecho)**; mantiene **Decks A y C en la izquierda** y **Decks B y D en la derecha**, asignados a los canales A/B del crossfader para mezclas de hasta 4 pistas simultáneas.
   - **Disco / Platter con Carátula**: cada plato giratorio muestra en su centro la **foto/carátula de la canción cargada** rotando al ritmo del playhead (y el logo del estudio cuando está vacío).
   - **Pausa con Fade-Out Lento**: pausar una pista a mitad de reproducción desciende suavemente el volumen antes de detener el audio para evitar cortes bruscos en vivo.
   - **Reloj Exacto + Temporizador Personalizado + Botón de Ajustes y Editar**: en la cabecera superior derecha se ubican el **reloj exacto en tiempo real**, el **temporizador configurable de set**, el acceso a **Modo Editar** (colores base oscuros, gama amplia de acentos, efectos, fondo, foto de perfil, usuario, correo y contraseña/PIN), **Descarga Windows / Mac** y **Ajustes**.
3. **Barras Inteligentes, Biblioteca Lateral Izquierda y Grabación a Carpeta**
   - **Carpetas en el costado izquierdo debajo de los decks**: panel lateral izquierdo con la carpeta automática **Recientes** (últimas canciones reproducidas), carpetas locales/USB, carpetas personalizadas, listas inteligentes, Spotify y YouTube.
   - **Ordenamiento y barras IA locales**: controles para ordenar por **BPM**, **Duración** y **A - Z**; justo encima/al lado de la biblioteca se muestran la **barra de canciones recomendadas por IA** (exclusiva de carpetas/USB locales) y la **barra de efectos recomendados por IA** con aplicación en un clic, además del interruptor de **Auto-Mix IA (solo carpeta/USB)** y **Volumen Optimizado con IA**.
   - **Grabación personalizada**: permite grabar la mezcla en vivo, elegir el **nombre del archivo**, seleccionar la **carpeta de destino** en el disco (mediante File System Access API con respaldo automático de descarga directa) y conservar el archivo localmente.
4. **Gráficas de Uso, Panel de Administrador / Dueño y Apartado Rojo "Ingresos" Abajo**
   - **Panel de analíticas**: tabla y gráfica de **horas de uso** desglosada por **Volumen promedio**, **BPM promedio** y **Uso de energía / carga DSP**.
   - **Perfil de Administrador / Dueño**: accesible para `cesarna77@gmail.com`, la primera cuenta registrada o cuentas promovidas; muestra todas las cuentas/correos registrados, permite **dar permiso de Administrador o Dueño** e **invitar a otros correos como administradores**.
   - **Apartado Inferior "Ingresos" (Color Rojo)**: ubicado estrictamente **hasta abajo de la aplicación**, destacado en **color rojo**, mostrando la base de datos en vivo y sin conexión de todos los ingresos/inicios de sesión (usuario, correo, edad, sexo, rol, dispositivo, modo offline/online y fecha exacta).

### Identidad Visual y Sistema de Tema Oscuro Configurable

- **Dirección Estética**: Consola profesional de cabina oscura de alta densidad, inspirada en hardware de club con tipografía de alta legibilidad (`Outfit` para títulos de cabina, `Plus Jakarta Sans` para controles y `JetBrains Mono` con `tabular-nums` en relojes, temporizador, BPM, gráficas y tablas).
- **Paleta Oscura Personalizable (60-30-10)**:
  - **60% Lienzo Oscuro Base Configurable**: el usuario puede elegir entre varios colores base **estrictamente oscuros** (Carbón Obsidiana `#0B0D12`, Vino Nocturno Profundo `#140B0F`, Esmeralda Abisal `#091310`, Cobalto Noche `#0A101A`, Violeta Humo `#110D18`, Grafito Ámbar `#14100A`).
  - **30% Superficies Estructurales**: paneles con contraste sutil (`≤ 12%` delta), bordes finos `1px` sin tarjetas anidadas innecesarias ni badges tipo píldora decorativos.
  - **10% Acentos Configurables**: amplia gama de colores de acento oscuro/vibrante para decks, perillas y ondas, reservando rojo carmesí para grabación en vivo y el apartado inferior **Ingresos**.
- **Fondos Animados por IA (100% Locales)**: motor gráfico Canvas/WebGL reactivo en tiempo real al BPM y frecuencias graves/agudas (pulsos espectrales, túnel geométrico, ondas fluidas, matriz de cabina).

---

## 3. Decisiones Clave de Producto y Compromisos

- **Inteligencia Artificial 100% Local vs. API en la Nube**
  - *Enfoque elegido*: Motores determinísticos de análisis de señal (FFT, detección de energía RMS, compatibilidad armónica Camelot, distancia de BPM y generador WebGL reactivo) ejecutados dentro del navegador.
  - *Por qué*: Garantiza **0 créditos consumidos** en Google AI Studio, latencia casi nula en vivo y funcionamiento idéntico sin Wi-Fi.
  - *Alternativa descartada*: Llamadas a modelos remotos Gemini (violaría la restricción de no consumir créditos ni depender de Wi-Fi).

- **Autenticación Multi-Dispositivo Firebase + Desbloqueo Offline con PIN**
  - *Enfoque elegido*: Autenticación y perfiles en Firebase (`Auth` + `Firestore` con caché local persistente) combinada con un verificador criptográfico local (`PBKDF2` / `WebCrypto`) guardado en IndexedDB por correo recordado.
  - *Por qué*: Cumple los 4 requisitos simultáneos: cuentas accesibles desde cualquier dispositivo, sin códigos de verificación por correo o SMS, inicio instantáneo mediante recuadros de código PIN con foto y nombre del usuario, y operación garantizada 100% sin Wi-Fi.
  - *Alternativa descartada*: Almacenamiento exclusivo en `localStorage` (impediría compartir cuentas e ingresos entre dispositivos y expondría contraseñas).

- **Integración Directa de URL de YouTube con Wi-Fi**
  - *Enfoque elegido*: Validación estricta de URLs `youtube.com` / `youtu.be` e incrustación controlada por el reproductor oficial de YouTube conectado al deck seleccionado (play/pause/seek/cue/volumen/crossfader).
  - *Por qué*: Funciona de forma estable, legal y sin errores cuando hay Wi-Fi, respetando el funcionamiento offline del resto de la cabina sin bloqueos.
  - *Alternativa descartada*: Extracción no oficial de flujos de audio en el servidor (propensa a bloqueos IP y fallos frecuentes).

- **Sincronización Hardware DJ2GO2 Touch Bidireccional**
  - *Enfoque elegido*: Detección automática al conectar/desconectar Web MIDI (`onstatechange` + auto-escaneo inicial al entrar) con mapeo completo 1:1 (jog wheel táctil y giro, pitch, faders, crossfader, cue, play, sync, pads, browse y botones Load) y envío continuo de estado LED al controlador.
  - *Por qué*: Todo movimiento físico en la controladora se refleja al instante en pantalla y todo cambio en pantalla actualiza los LEDs del hardware.

---

## 4. Arquitectura Técnica y Estrategia de Datos *(Referencia Técnica)*

### Diagrama de Arquitectura del Sistema

```text
┌────────────────────────────────────────────────────────────────────────────┐
│                     PUERTA DE ACCESO (AuthGate Offline/Cloud)              │
│  [Correo Recordado + Foto + Recuadros PIN]  [Registro: Edad 10+, Sexo, PIN]│
└───────────────────────────────┬──────────────────────────┬─────────────────┘
                                │ (Autenticado)            │ (Sin Wi-Fi: PIN/Hash Local)
                                ▼                          ▼
┌────────────────────────────────────────────────────────────────────────────┐
│                      MENA'S DJ'S PRO — CABINA EN VIVO                      │
│  ┌──────────────────────────────────────────────────────────────────────┐  │
│  │ TopBar: Reloj Exacto · Temporizador · Editar · Windows/Mac · Ajustes │  │
│  └──────────────────────────────────────────────────────────────────────┘  │
│  ┌────────────────────┐   ┌───────────────────┐   ┌────────────────────┐  │
│  │  DECKS IZQUIERDOS  │   │   MEZCLADOR DSP   │   │   DECKS DERECHOS   │  │
│  │  Deck A (+ Deck C) │◄─►│ Gain/EQ/Stems/FX  │◄─►│ Deck B (+ Deck D)  │  │
│  │  Plato c/ Carátula │   │ Fade-Out al Pausar│   │ Plato c/ Carátula  │  │
│  │  YouTube URL (WiFi)│   │ Vol. IA + Grabador│   │ YouTube URL (WiFi) │  │
│  └─────────▲──────────┘   └─────────▲─────────┘   └──────────▲─────────┘  │
│            │                        │                        │            │
│            └──────────────► Web MIDI DJ2GO2 Touch ◄──────────┘            │
│                      (Auto-lectura 100% bidireccional)                    │
│  ┌──────────────────┬───────────────────────────────────────────────────┐  │
│  │ CARPETAS (Izq.)  │ BIBLIOTECA + BARRAS IA LOCALES (0 Créditos AI)    │  │
│  │ • Recientes      │ [Orden: BPM | Duración | A-Z]                     │  │
│  │ • USB / Locales  │ [Barra IA: Canciones (Carpeta/USB) + Efectos IA]  │  │
│  │ • Spotify / YT   │ [Auto-Mix IA (solo Carpeta/USB) + Lista de Pistas]│  │
│  └──────────────────┴───────────────────────────────────────────────────┘  │
│  ┌──────────────────────────────┬───────────────────────────────────────┐  │
│  │ GRÁFICAS DE USO (Horas, Vol, │ PERFIL ADMIN / DUEÑO (cesarna77@gmail │  │
│  │ BPM y Uso de Energía DSP)    │ + 1ra Cuenta · Invitar Admins/Roles)  │  │
│  └──────────────────────────────┴───────────────────────────────────────┘  │
│  ┌──────────────────────────────────────────────────────────────────────┐  │
│  │ [ROJO] APARTADO INFERIOR: BASE DE DATOS DE INGRESOS (Siempre abajo)  │  │
│  └──────────────────────────────────────────────────────────────────────┘  │
└───────────────────────────────────────┬────────────────────────────────────┘
                                        │
        ┌───────────────────────────────┴───────────────────────────────┐
        ▼ (Con Wi-Fi: Sync Tiempo Real)                                 ▼ (Offline First)
┌──────────────────────────────┐                     ┌──────────────────────────────┐
│ Firebase Auth + Firestore    │                     │ IndexedDB + Cache WebCrypto  │
│ • /users /public /private    │                     │ • Pistas Audio, Carátulas    │
│ • /admins & /adminInvites    │                     │ • Carpetas, Recientes, PINs  │
│ • /ingresos & /usageStats    │                     │ • Cola Sync Pendiente        │
└──────────────────────────────┘                     └──────────────────────────────┘
```

### Modelo de Datos, Seguridad y Estado

- **Identidad y Aislamiento PII (`users`, `admins`, `adminInvites`, `ingresos`)**:
  - Se sigue el patrón de colección dividida y validación estricta en `firestore.rules` + `firebase-blueprint.json`:
    - Perfiles públicos mínimos (`username`, `photoUrl`, `role`, preferencias visuales oscuras).
    - Datos personales protegidos por propietario o administrador (`email`, `sex`, `age >= 10`, `pinVerifierHash`, dispositivos).
    - Documentos de rol administrativo en `/admins/{uid}` e invitaciones por correo en `/adminInvites/{inviteId}`: ningún usuario puede auto-asignarse rol de administrador o dueño en su documento de perfil; la promoción inicial de `cesarna77@gmail.com` y del primer usuario registrado ocurre de forma controlada y validada por reglas.
    - Registro **Ingresos** (`/ingresos/{entryId}`) validando campos permitidos, longitudes máximas y sellos temporales de servidor (`request.time`), sincronizando entradas generadas sin Wi-Fi apenas regresa la conexión.
- **Estado de Motor de Audio (2/4 Decks, Fade-Out, AI Volume, Grabación)**:
  - Ampliación de canales de audio independientes (`A`, `B`, `C`, `D`) con asignación izquierda/derecha al crossfader y medidores VU por canal.
  - Pausa suave mediante rampa exponencial/lineal en la ganancia del deck (~650 ms) antes de suspender la fuente, restaurando suavemente si se vuelve a presionar Play.
  - Etapa maestra opcional de **Volumen Optimizado con IA** basada en compresión multibanda/limitador dinámico + ganancia automática normalizada para evitar picos entre múltiples decks.
  - Grabación del bus maestro con diálogo para nombrar el archivo y seleccionar carpeta de guardado en el equipo.
- **Seguridad Aplicada**:
  - Credenciales y códigos PIN rápidos protegidos mediante derivación criptográfica `PBKDF2` + salt aleatoria antes de almacenarse localmente para modo sin conexión; nunca se guardan contraseñas en texto plano.
  - Validación estricta de esquemas y tamaños en `firestore.rules`, bloqueo por defecto `allow read, write: if false;` para rutas no declaradas y verificación de URLs de YouTube limitada exclusivamente a dominios `youtube.com` / `youtu.be` con reproducción segura en iframe sin inyección HTML.
  - Ninguna clave secreta expuesta en cliente ni llamadas externas de IA que consuman créditos de Google AI Studio.
