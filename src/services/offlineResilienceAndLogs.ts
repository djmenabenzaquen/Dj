import { EqSystemMode } from '../engines/multiModeMixerDsp';
import { CabinThemeMode } from '../engines/localMonkeyAndTheme';
import { HeadphoneOutputMode, SpeakerOutputMode } from '../engines/audioRoutingExtended';
import { WaveformMode, ScratchPalette } from '../engines/ultra4kRenderEngine';

export interface IngresoEntry {
  id: string;
  uid: string;
  username: string;
  email: string;
  role: 'admin' | 'user';
  quotaLabel: '2 TB' | '500 GB';
  mode: 'online' | 'offline';
  deviceLabel: string;
  createdAt: string;
}

export interface PendingCloudOp {
  id: string;
  kind: 'upsert_track' | 'upsert_chat' | 'upsert_profile' | 'append_ingreso';
  payload: Record<string, unknown>;
  createdAt: string;
}

export interface InstantFilterItem {
  id: string;
  name: string;
  query: string;
  minBpm?: number;
  maxBpm?: number;
}

export interface ColorRuleItem {
  id: string;
  label: string;
  keyword: string;
  hex: string;
}

export interface FilterFolderItem {
  id: string;
  name: string;
  minBpm?: number;
  maxBpm?: number;
  genreKeyword?: string;
}

export interface CustomPadMacro {
  padIndex: number;
  label: string;
  steps: ('play_toggle' | 'cue' | 'loop_4' | 'fx_echo' | 'fx_filter' | 'kick' | 'airhorn' | 'sync')[];
}

export interface LinkedTrackPair {
  sourceTrackId: string;
  targetTrackId: string;
}

export interface BoothSessionSnapshot {
  themeMode: CabinThemeMode;
  skinLayout: 'starter' | 'essentials' | 'pro' | 'performance';
  deckCount: 2 | 4;
  eqMode: EqSystemMode;
  keyDisplayMode: 'musical' | 'harmonic';
  waveformMode: WaveformMode;
  scratchPalette: ScratchPalette;
  speakerMode: SpeakerOutputMode;
  headphoneMode: HeadphoneOutputMode;
  crossfader: number;
  deckATrackId?: string;
  deckBTrackId?: string;
  deckAPosSec: number;
  deckBPosSec: number;
  savedAt: string;
}

export interface ProWorkspaceState {
  instantFilters: InstantFilterItem[];
  colorRules: ColorRuleItem[];
  filterFolders: FilterFolderItem[];
  customPadMacros: CustomPadMacro[];
  sidelistIds: string[];
  linkedTracksMap: Record<string, string[]>;
  karaokeQueue: string[];
}

const KEYS = {
  INGRESOS: 'menahem_ingresos_ledger_v1',
  CLOUD_QUEUE: 'menahem_cloud_sync_queue_v1',
  SNAPSHOT: 'menahem_booth_snapshot_v1',
  PRO_WORKSPACE: 'menahem_pro_workspace_v1',
};

const DEFAULT_PRO_WORKSPACE: ProWorkspaceState = {
  instantFilters: [
    { id: 'flt-house', name: 'Club 120-128', query: '', minBpm: 120, maxBpm: 128 },
    { id: 'flt-urbano', name: 'Urbano 90-108', query: '', minBpm: 90, maxBpm: 108 },
    { id: 'flt-peak', name: 'Peak 129-145', query: '', minBpm: 129, maxBpm: 145 },
  ],
  colorRules: [
    { id: 'cr-1', label: 'Calentamiento', keyword: 'warm', hex: '#10b981' },
    { id: 'cr-2', label: 'Hora Pico', keyword: 'club', hex: '#ef4444' },
    { id: 'cr-3', label: 'Latino', keyword: 'latin', hex: '#f59e0b' },
  ],
  filterFolders: [
    { id: 'ff-open', name: 'Open Format 95-128', minBpm: 95, maxBpm: 128 },
    { id: 'ff-techno', name: 'Peak Techno 130+', minBpm: 130, maxBpm: 165 },
  ],
  customPadMacros: [
    { padIndex: 0, label: 'Drop Echo+Sync', steps: ['sync', 'fx_echo'] },
    { padIndex: 1, label: 'Loop 4 + Kick', steps: ['loop_4', 'kick'] },
    { padIndex: 2, label: 'Sweep Airhorn', steps: ['fx_filter', 'airhorn'] },
  ],
  sidelistIds: [],
  linkedTracksMap: {},
  karaokeQueue: [],
};

export function loadLocalIngresos(): IngresoEntry[] {
  try {
    const raw = localStorage.getItem(KEYS.INGRESOS);
    return raw ? (JSON.parse(raw) as IngresoEntry[]) : [];
  } catch {
    return [];
  }
}

export function appendLocalIngreso(entry: IngresoEntry): IngresoEntry[] {
  const existing = loadLocalIngresos().filter((e) => e.id !== entry.id);
  const next = [entry, ...existing].slice(0, 100);
  try {
    localStorage.setItem(KEYS.INGRESOS, JSON.stringify(next));
  } catch {
    // Ignore storage quota
  }
  return next;
}

export function loadPendingCloudQueue(): PendingCloudOp[] {
  try {
    const raw = localStorage.getItem(KEYS.CLOUD_QUEUE);
    return raw ? (JSON.parse(raw) as PendingCloudOp[]) : [];
  } catch {
    return [];
  }
}

export function enqueueCloudOp(op: Omit<PendingCloudOp, 'id' | 'createdAt'>): PendingCloudOp[] {
  const full: PendingCloudOp = {
    ...op,
    id: `op_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    createdAt: new Date().toISOString(),
  };
  const next = [...loadPendingCloudQueue(), full].slice(-100);
  try {
    localStorage.setItem(KEYS.CLOUD_QUEUE, JSON.stringify(next));
  } catch {
    // Ignore storage quota
  }
  return next;
}

export function savePendingCloudQueue(queue: PendingCloudOp[]): void {
  try {
    localStorage.setItem(KEYS.CLOUD_QUEUE, JSON.stringify(queue));
  } catch {
    // Ignore storage quota
  }
}

export function saveBoothSnapshot(snapshot: BoothSessionSnapshot): void {
  try {
    localStorage.setItem(KEYS.SNAPSHOT, JSON.stringify(snapshot));
  } catch {
    // Ignore storage quota
  }
}

export function loadBoothSnapshot(): BoothSessionSnapshot | null {
  try {
    const raw = localStorage.getItem(KEYS.SNAPSHOT);
    return raw ? (JSON.parse(raw) as BoothSessionSnapshot) : null;
  } catch {
    return null;
  }
}

export function loadProWorkspace(): ProWorkspaceState {
  try {
    const raw = localStorage.getItem(KEYS.PRO_WORKSPACE);
    if (!raw) return DEFAULT_PRO_WORKSPACE;
    const parsed = JSON.parse(raw) as Partial<ProWorkspaceState>;
    return { ...DEFAULT_PRO_WORKSPACE, ...parsed };
  } catch {
    return DEFAULT_PRO_WORKSPACE;
  }
}

export function saveProWorkspace(state: ProWorkspaceState): void {
  try {
    localStorage.setItem(KEYS.PRO_WORKSPACE, JSON.stringify(state));
  } catch {
    // Ignore storage quota
  }
}
