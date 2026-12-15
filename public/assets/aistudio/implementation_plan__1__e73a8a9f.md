# Menahem Pro DJ Programs — Master Implementation Plan

Upgrade and rebrand the platform into **Menahem Pro DJ Programs** as a complete, high-performance DJ workstation across web, Windows/Mac desktop installables, tablet, and mobile PWA—with `djmenabenzaquen@gmail.com` as primary administrator, real-time Firestore cloud sync with 500 GB / 2 TB quotas, fixed headphone pre-cue audio routing, 4 configurable decks, 40+ studio effects, video mixing, YouTube-only streaming (Spotify removed), and a 100% local zero-credit **DJ Monkey AI** assistant.

---

## User Review & Critical Decisions

> [!IMPORTANT]
> All Phase 1 architectural decisions below are locked in from your clarifications and guide the entire build.

- **Confirmed Decision 1 — Brand & Primary Admin**: Rebrand the entire application, manifest, icons, and metadata to **Menahem Pro DJ Programs**, assigning sole primary Administrator privileges (`role: "admin"`) and 2 TB quota to `djmenabenzaquen@gmail.com`.
- **Confirmed Decision 2 — 100% Local Zero-Credit DJ Monkey AI**: DJ Monkey AI operates strictly on local deterministic rules, Web Audio synthesis, Web Speech API (6 distinct voices routed exclusively to headphones), and procedural HTML5 Canvas media generation—incurring zero external API or Google AI Studio credit usage.
- **Confirmed Decision 3 — Real-Time Cloud Sync & Quotas**: Synchronize cues, flexible beatgrids, keys, crate colors, star ratings, appearance settings, and DJ Monkey AI chats in real time via Cloud Firestore, while caching uploaded audio/video blobs in local IndexedDB + cloud storage manifests with strict **500 GB** (user) and **2 TB** (admin) quota tracking.
- **Confirmed Decision 4 — Multi-Platform PWA & Hardware Bridge**: Deliver an installable PWA + Windows (MSIX/Edge app package) / Mac / Android / iOS distribution flow, Web MIDI Plug & Play controller detection, Bluetooth-to-Wi-Fi mobile sync handoff, WebUSB/WebSerial DMX lighting, and WebSocket `Ask The DJ` QR requests—while transparently noting native OS constraints inside the hardware/desktop settings panel.

---

## 1. Overview & Core Concept

- **What It Does**: Menahem Pro DJ Programs is a live, offline-capable DJ mixing studio and commercial booth management suite. It combines low-latency multi-deck audio/video mixing, 4-stem isolation, word-synced karaoke, automated lighting/DMX, crowd QR requests, and an interactive DJ Monkey AI copilot that speaks only through the DJ's headphones.
- **Target Audience & Context**: Professional mobile DJs, club/venue operators managing multi-branch booths, and live performers using Pioneer DJ, AlphaTheta, Numark, or Hercules controllers across Windows, macOS, tablets, and phones—even without Wi-Fi.
- **Key Value**: Resolves headphone pre-cue silence when master speakers are muted, eliminates Spotify lock-in in favor of YouTube + local/cloud files, prevents cross-user setting overwrites via opt-in update notifications, and keeps 100% of AI generation offline and credit-free.

---

## 2. User Experience & Visual Design

### Key User Flows

1. **Sign-In, Personalized Support & Quota Visibility**:
   - Users sign in immediately if an account exists (no forced re-registration), with an optional password show/hide toggle and remembered email cards (`Menahembentaquenh@gmail.com`, `djmenabenzaquen@gmail.com`, or any user email).
   - Account badges clearly distinguish **Usuario Normal (500 GB)** vs **Administrador (2 TB)** (`djmenabenzaquen@gmail.com`), plus a 6-month **Actualización mayor** reminder banner for the admin and non-intrusive opt-in update notifications for users.
2. **Booth Mixing & Headphone Pre-Cue Workflow**:
   - Up to 4 configurable decks (`Track Deck`, `Stem Deck`, `Remix Deck`, `Live Input`) sit cleanly across the upper workstation with customizable per-deck track appearance (multi-color rhythm & lyric highlighting) and horizontal/vertical RGB waveforms.
   - Toggling **Master Mute** silences the room speakers while keeping **PFL / Cue** active in the headphones via isolated `AudioContext` buses and selectable **Bluetooth-only** or **Aux-only** output routing.
   - Switching tabs reveals the **SP-6 Sampler** banks, **Pattern Player** step sequencer, **Remix/Loop Recorder**, **40+ Studio FX** rack, **Flexible Beatgrid** multi-BPM marker editor, and **Video Crossfader** stage.
3. **DJ Monkey AI & Movable Transcript Tab**:
   - Clicking the floating light-green circular button (`#86efac` with `#111111` outline, crowned black monkey with `M` wearing headphones at a mixer) in the bottom-right opens the full DJ Monkey AI music studio chat.
   - DJs can create, rename, switch, and delete recent chats; generate local procedural cover images, beat-synced canvas videos, and Web Audio synth loops/songs; receive guided mixing suggestions (music style, era, genre, language, YouTube links, recommended effects, and exact transition minute upon authorization); and view everything DJ Monkey AI speaks through the headphones inside a draggable/repositionable written transcript tab.
4. **Renewed Library, Settings & Commercial Operations**:
   - The lower workspace hosts colored crates/folders, star ratings, fast search, and accidental-deletion protection alongside YouTube-only streaming search (Spotify completely removed).
   - Inside Settings, users switch smoothly between **Modo Día (blanco/crema)** and **Modo Oscuro (negro)**, customize decks/templates, configure DJ Monkey AI voice (`m1–m3`, `f1–f3`) and permission locks, pair mobile devices via Bluetooth-to-Wi-Fi QR handoff, trigger Plug & Play controller detection, and manage SaaS branch licenses + USB DMX lighting.

### Visual Identity & Theme

- **Aesthetic Direction**: High-precision studio instrument aesthetic—crisp neutral surfaces, tactile hardware rotary controls, tabular telemetry, and zero generic visual clutter.
- **Dual-Theme Color Palette (`@custom-variant dark`)**:
  - *Modo Día (Blanco / Crema)*: `#FAF8F4` warm cream canvas, `#FFFFFF` structural panels, `#E7E2D8` hairline borders, `#111827` primary ink, `#059669` primary accent.
  - *Modo Oscuro (Negro)*: `#08090C` deep obsidian canvas, `#111319` structural panels, `#1F2430` hairline borders, `#F8FAFC` optical-compensated ink, `#10B981` primary accent.
  - *Custom App Icon*: Layered multi-color emblem merging Spotify emerald pulse arcs, Apple Music warm coral/magenta note-disc gradients, and Virtual DJ dual metallic jog-wheel rings.
- **Typography & Hierarchy**: `Outfit` for bold console headings and deck titles, `Plus Jakarta Sans` for dense settings/library readability, and `JetBrains Mono` (`tabular-nums`) for BPM, elapsed/remaining time, beatgrid markers, latency, and storage quotas.

---

## 3. Key Product Decisions & Trade-Offs

- **Decision 1 — Isolated Headphone Cue Routing via `AudioContext` + `MediaStreamAudioDestinationNode`**:
  - *Chosen Approach*: Implement `DjAudioRouter` with independent `masterGain` and `cueGain` buses routed to `ctx.destination` and a dedicated cue `<audio>` element (`setSinkId` when supported + Bluetooth/Aux routing guide).
  - *Why*: Solves the silent-headphone bug when speaker output is muted and isolates DJ Monkey AI's 6 spoken voices exclusively to the headphone bus.
  - *Alternatives Considered*: Routing everything through `masterGain` (breaks silent speaker pre-cueing).
- **Decision 2 — 100% Local Zero-Credit Engine for DJ Monkey AI**:
  - *Chosen Approach*: Build a deterministic music-mixing knowledge engine, Web Speech API 6-voice synthesizer (`m1–m3`, `f1–f3` pitched/filtered through Web Audio into `cueGain`), procedural Canvas artwork/video exporter, and Web Audio step-synth song generator.
  - *Why*: Guarantees zero Google AI Studio credit consumption and full offline operation while fulfilling chat, image, video, song, recommendation, and voice workflows.
  - *Alternatives Considered*: Server-side Gemini API calls (consumes credits and fails offline).
- **Decision 3 — Real-Time Firestore Sync + User-Scoped Update Notifications**:
  - *Chosen Approach*: Persist per-user profiles, quotas (500 GB / 2 TB), cues, flexible beatgrids, keys, crate colors, settings, and DJ Monkey chats under strict owner/admin Firestore security rules (`ai-studio-menasdjspro-da31ee85-dba7-41d1-b8c5-fd476f36245c`), with a versioned release-notice document that prompts users to apply updates voluntarily.
  - *Why*: Prevents one user's edits or admin pushes from disrupting another DJ's active set while keeping devices synchronized in real time.
- **Decision 4 — Complete Removal of Spotify & Unified YouTube Streaming**:
  - *Chosen Approach*: Remove all Spotify OAuth routes, session state, modals, and references on both client and Express server, elevating YouTube search/URL batch loading as the sole online streaming source.
  - *Why*: Aligns directly with the prompt requirement and removes unused OAuth/preview failure surfaces.

---

## 4. Technical Architecture & Data Strategy *(Technical Reference)*

### System Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                   Menahem Pro DJ Programs (React + Vite PWA)                │
├───────────────────────┬───────────────────────────┬─────────────────────────┤
│  UI Workspace & Theme │  DJ Monkey AI Copilot     │  Hardware & Real-Time   │
│  • Day/Dark CSS Vars  │  • Green/Black M Button   │  • Web MIDI Plug & Play │
│  • 4 Configurable     │  • Multi-Chat + Zero-API  │    (Pioneer/AlphaTheta/ │
│    Decks + Video Mix  │    Img/Vid/Song Synth     │     Numark/Hercules)    │
│  • 40+ FX / SP-6 /    │  • 6 Voices -> Cue Bus    │  • WebUSB/Serial DMX    │
│    Pattern Player     │  • Movable Transcript Tab │  • BT -> Wi-Fi Sync QR   │
└───────────┬───────────┴─────────────┬─────────────┴────────────┬────────────┘
            │                         │                          │
            ▼                         ▼                          ▼
┌───────────────────────────────────────────┐       ┌─────────────────────────┐
│     Low-Latency Web Audio & DSP Engine    │       │  Express + WS Server    │
│  • AudioContext (latencyHint:interactive) │       │  • /ws/ask-dj Live QR   │
│  • Isolated Master Gain & CueGain Stream  │       │  • /api/youtube/*       │
│  • Real-Time 4-Stem Filter/Gain Matrix    │       │  • /api/desktop-launcher│
│  • Flexible Multi-BPM Beatgrids & KeyShift│       │    (Win MSIX/CMD & Mac) │
└───────────┬───────────────────────────────┘       └────────────┬────────────┘
            │                                                    │
            ▼                                                    ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│        Dual Persistence: IndexedDB Offline Store + Cloud Firestore          │
│  • Users/Private PII & RBAC (djmenabenzaquen@gmail.com = Admin, 2 TB Quota) │
│  • User Quotas (500 GB / 2 TB), Cues, Beatgrids, Crates, Chats, Releases    │
│  • 6-Month Major Update Anchor + Non-Disruptive User Update Notifications   │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Data Model & Security Rules (`firebase-blueprint.json` & `firestore.rules`)

- **Users & Quotas (`/users/{uid}`, `/users/{uid}/private/profile`)**: Stores theme (`day` | `dark`), headphone mode (`bluetooth_only` | `aux_only`), `quotaLimitGb` (`500` or `2048`), `quotaUsedBytes`, `allowAiAppChanges`, `allowAiLiveRecommendations`, and `sixMonthMajorUpdateAnchor`.
- **Admin RBAC (`/admins/{uid}`, `/system/bootstrap`, `/adminInvites/{id}`)**: Authorizes `djmenabenzaquen@gmail.com` as verified system administrator with full control over quotas, branch SaaS seats, and global update notifications.
- **Synced DJ Library (`/users/{uid}/libraryTracks/{trackId}`, `/users/{uid}/crates/{crateId}`)**: Real-time Firestore sync for 8 Hot Cues, Cue Loops, flexible beatgrid BPM markers, detected musical key, star rating, crate color, accidental-delete lock, and deck appearance theme; local IndexedDB stores full audio/video binary blobs for offline playback.
- **DJ Monkey AI Chats (`/users/{uid}/monkeyChats/{chatId}`)**: Syncs chat titles, messages, generated media descriptors, and voice preferences across devices.
- **Non-Disruptive Releases (`/system/updates` & `/system/releaseNotes/{id}`)**: Admin publishes version notices; connected clients receive a dismissible banner to apply updates on demand without interrupting live playback.

### Interactive Component & State Mapping

- **Audio & Headphone Cue Engine**: `DjAudioRouter` separates `masterGain` (speaker mute control) and `cueGain` (PFL + DJ Monkey AI voice bus + `bluetooth_only` / `aux_only` output routing), paired with Web Audio nodes for 40+ FX, 4-Stem mutes, SP-6 sample banks, Pattern Player 16-step sequencer, Flux/Slip anchor, and HTML5 Video crossfader opacity/blend sync.
- **DJ Monkey AI State Machine**: Manages active/recent chat CRUD, local deterministic mixing advisor (genre/era/language interview, YouTube query links, exact transition-minute alert with user/admin permission gate), procedural Canvas image/video renderer, Web Audio beat generator, 6-voice headphone speech output, and draggable transcript overlay.
- **Hardware & Connectivity Controllers**: `Web MIDI` auto-discovery (`Pioneer DJ`, `AlphaTheta`, `Numark`, `Hercules`, DVS timecode, Link clock, Practice Mode keyboard/mouse), `WebUSB`/`WebSerial` DMX frame emitter synced to beat phase, and `AskTheDjSocketClient` for live QR guest requests.
