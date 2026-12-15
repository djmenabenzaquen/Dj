import { initializeApp, getApps, FirebaseApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  updateProfile,
  onAuthStateChanged,
  User,
  Auth,
} from 'firebase/auth';
import {
  initializeFirestore,
  getFirestore,
  memoryLocalCache,
  persistentLocalCache,
  persistentMultipleTabManager,
  Firestore,
  doc,
  getDoc,
  getDocFromServer,
  setDoc,
  deleteDoc,
  collection,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  serverTimestamp,
  getDocs,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { CabinThemeMode, MonkeyChatMessage, MonkeyVoiceId } from '../engines/localMonkeyAndTheme';
import { EqSystemMode } from '../engines/multiModeMixerDsp';
import { HeadphoneOutputMode, SpeakerOutputMode } from '../engines/audioRoutingExtended';
import {
  IngresoEntry,
  appendLocalIngreso,
  enqueueCloudOp,
  loadPendingCloudQueue,
  savePendingCloudQueue,
} from './offlineResilienceAndLogs';

export const PRIMARY_ADMIN_EMAIL = 'djmenabenzaquen@gmail.com';
export const ADMIN_QUOTA_GB = 2048; // 2 TB
export const USER_QUOTA_GB = 500; // 500 GB

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export interface UserPublicProfile {
  uid: string;
  displayName: string;
  photoUrl?: string;
  role: 'user' | 'admin';
  themeMode: CabinThemeMode;
  skinLayout: 'starter' | 'essentials' | 'pro' | 'performance';
  eqMode: EqSystemMode;
  keyDisplayMode: 'musical' | 'harmonic';
  headphoneMode: HeadphoneOutputMode;
  speakerMode: SpeakerOutputMode;
  quotaLimitGb: number;
  quotaUsedBytes: number;
  allowAiAppChanges: boolean;
  allowAiLiveRecommendations: boolean;
  sixMonthMajorUpdateAnchor: string;
  updatedAt?: unknown;
}

export interface SyncedLibraryTrack {
  id: string;
  ownerUid: string;
  title: string;
  artist?: string;
  genre?: string;
  bpm: number;
  camelotKey: string;
  musicalKey?: string;
  rating?: number;
  crateColor?: string;
  deleteLocked?: boolean;
  trimStartSec?: number;
  trimEndSec?: number;
  gainDb?: number;
  hotCues?: number[];
  updatedAt?: unknown;
}

export interface SyncedMonkeyChat {
  id: string;
  ownerUid: string;
  title: string;
  voiceId: MonkeyVoiceId;
  messages: MonkeyChatMessage[];
  updatedAt?: unknown;
}

export interface SystemUpdateNotice {
  version: string;
  title: string;
  notes: string;
  publishedByEmail: string;
  createdAt?: unknown;
}

export interface AdminInviteItem {
  id: string;
  email: string;
  invitedByUid: string;
  status: 'pending' | 'accepted' | 'revoked';
  createdAt?: unknown;
}

export interface RememberedLocalProfile {
  uid: string;
  displayName: string;
  email: string;
  age: number;
  sex: 'M' | 'F' | 'O';
  photoUrl?: string;
  role: 'user' | 'admin';
  quotaLimitGb: number;
  pinHash: string;
  pinLength: 4 | 6;
  passwordHash?: string;
  passwordSalt?: string;
  updatedAt: string;
}

const LOCAL_PROFILES_KEY = 'menahem_remembered_profiles_v1';

let appInstance: FirebaseApp;
let authInstance: Auth;
let dbInstance: Firestore;

if (getApps().length === 0) {
  appInstance = initializeApp(firebaseConfig);
  try {
    dbInstance = initializeFirestore(
      appInstance,
      {
        experimentalForceLongPolling: true,
        localCache: persistentLocalCache({
          tabManager: persistentMultipleTabManager(),
        }),
      },
      firebaseConfig.firestoreDatabaseId
    );
  } catch {
    try {
      dbInstance = initializeFirestore(
        appInstance,
        {
          experimentalForceLongPolling: true,
          localCache: memoryLocalCache(),
        },
        firebaseConfig.firestoreDatabaseId
      );
    } catch {
      dbInstance = getFirestore(appInstance, firebaseConfig.firestoreDatabaseId);
    }
  }
} else {
  appInstance = getApps()[0];
  dbInstance = getFirestore(appInstance, firebaseConfig.firestoreDatabaseId);
}

authInstance = getAuth(appInstance);

export const firebaseApp = appInstance;
export const auth = authInstance;
export const db = dbInstance;

export function sanitizeFirestoreId(raw: string): string {
  const clean = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  return clean || `doc_${Date.now()}`;
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

function isTransientUnavailableError(error: unknown): boolean {
  if (!error) return false;
  if (typeof error === 'object' && 'code' in error) {
    const code = String((error as { code?: unknown }).code || '').toLowerCase();
    if (code === 'unavailable' || code === 'failed-precondition') {
      return true;
    }
  }
  const msg = (error instanceof Error ? error.message : String(error)).toLowerCase();
  return (
    msg.includes('client is offline') ||
    msg.includes('could not reach cloud firestore backend') ||
    msg.includes('code=unavailable')
  );
}

async function testConnection(): Promise<void> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return;
  }
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function generateRandomSaltHex(byteLength = 16): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function hashPinWithWebCrypto(pin: string, saltUid: string): Promise<string> {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    enc.encode(pin),
    { name: 'PBKDF2' },
    false,
    ['deriveBits']
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: enc.encode(`menahem_salt_${saltUid}`),
      iterations: 60000,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );
  return Array.from(new Uint8Array(bits))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function verifyPinWithWebCrypto(
  pin: string,
  saltUid: string,
  expectedPinHash: string
): Promise<boolean> {
  if (!expectedPinHash) return false;
  const candidate = await hashPinWithWebCrypto(pin, saltUid);
  return constantTimeEqual(candidate, expectedPinHash);
}

export async function hashPasswordWithWebCrypto(
  password: string,
  saltHex?: string
): Promise<{ hash: string; salt: string }> {
  const salt = saltHex || generateRandomSaltHex(16);
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    enc.encode(password),
    { name: 'PBKDF2' },
    false,
    ['deriveBits']
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: enc.encode(`menahem_pwd_${salt}`),
      iterations: 100000,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );
  const hash = Array.from(new Uint8Array(bits))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return { hash, salt };
}

export async function verifyPasswordWithWebCrypto(
  password: string,
  expectedHash: string,
  saltHex: string
): Promise<boolean> {
  if (!expectedHash || !saltHex) return false;
  const { hash } = await hashPasswordWithWebCrypto(password, saltHex);
  return constantTimeEqual(hash, expectedHash);
}

export function getFirebaseAuthErrorCode(err: unknown): string {
  if (err && typeof err === 'object' && 'code' in err && typeof (err as { code?: unknown }).code === 'string') {
    return (err as { code: string }).code;
  }
  const msg = err instanceof Error ? err.message : String(err || '');
  const match = msg.match(/\((auth\/[a-z0-9-]+)\)/i);
  return match ? match[1].toLowerCase() : '';
}

export function formatFirebaseAuthErrorMessage(err: unknown): string {
  const code = getFirebaseAuthErrorCode(err);
  switch (code) {
    case 'auth/operation-not-allowed':
      return 'El inicio con Correo y Contraseña en la nube no está activado en Firebase. Puedes entrar con Google o usar un perfil local cifrado en este equipo.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Correo o contraseña incorrectos. Verifica tus datos o entra con Google.';
    case 'auth/invalid-email':
      return 'El formato del correo electrónico no es válido.';
    case 'auth/too-many-requests':
      return 'Demasiados intentos seguidos. Espera un momento o usa tu perfil local con PIN.';
    case 'auth/popup-closed-by-user':
      return 'Se cerró la ventana de Google antes de completar el acceso.';
    case 'auth/popup-blocked':
      return 'El navegador bloqueó la ventana de Google. Permite ventanas emergentes e inténtalo de nuevo.';
    case 'auth/network-request-failed':
      return 'Sin conexión con la nube. Usa tu perfil local guardado con PIN o contraseña local.';
    case 'auth/email-already-in-use':
      return 'Ese correo ya está registrado. Inicia sesión con tu contraseña o con Google.';
    default: {
      const raw = err instanceof Error ? err.message.trim().replace(/\.+$/, '') : '';
      return raw || 'No se pudo completar el acceso. Intenta de nuevo o usa Continuar con Google.';
    }
  }
}

export function loadRememberedProfiles(): RememberedLocalProfile[] {
  try {
    const raw = localStorage.getItem(LOCAL_PROFILES_KEY);
    return raw ? (JSON.parse(raw) as RememberedLocalProfile[]) : [];
  } catch {
    return [];
  }
}

export function findRememberedProfileByEmail(email: string): RememberedLocalProfile | null {
  const target = email.trim().toLowerCase();
  if (!target) return null;
  return loadRememberedProfiles().find((p) => p.email.trim().toLowerCase() === target) || null;
}

export function saveRememberedProfile(profile: RememberedLocalProfile): RememberedLocalProfile[] {
  const normalizedEmail = profile.email.trim().toLowerCase();
  const normalizedProfile: RememberedLocalProfile = {
    ...profile,
    email: normalizedEmail,
  };
  const list = loadRememberedProfiles().filter(
    (p) => p.uid !== normalizedProfile.uid && p.email.trim().toLowerCase() !== normalizedEmail
  );
  const next = [normalizedProfile, ...list].slice(0, 8);
  try {
    localStorage.setItem(LOCAL_PROFILES_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota
  }
  return next;
}

export function removeRememberedProfile(uid: string): RememberedLocalProfile[] {
  const next = loadRememberedProfiles().filter((p) => p.uid !== uid);
  try {
    localStorage.setItem(LOCAL_PROFILES_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota
  }
  return next;
}

export function buildDefaultUserProfile(params: {
  uid: string;
  displayName: string;
  email: string;
  photoUrl?: string;
  isAdminUser: boolean;
}): UserPublicProfile {
  return {
    uid: params.uid,
    displayName: params.displayName.slice(0, 80) || 'DJ Invitado',
    photoUrl: (params.photoUrl || '').slice(0, 500),
    role: params.isAdminUser ? 'admin' : 'user',
    themeMode: 'dark',
    skinLayout: 'pro',
    eqMode: 'stems5',
    keyDisplayMode: 'harmonic',
    headphoneMode: 'aux_wired',
    speakerMode: 'pure_aux_35mm',
    quotaLimitGb: params.isAdminUser ? ADMIN_QUOTA_GB : USER_QUOTA_GB,
    quotaUsedBytes: 0,
    allowAiAppChanges: params.isAdminUser,
    allowAiLiveRecommendations: true,
    sixMonthMajorUpdateAnchor: new Date().toISOString().slice(0, 10),
  };
}

export async function signInWithGooglePopup(): Promise<User> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const cred = await signInWithPopup(auth, provider);
  return cred.user;
}

export async function signInEmailPassword(email: string, pass: string): Promise<User> {
  const cred = await signInWithEmailAndPassword(auth, email.trim(), pass);
  return cred.user;
}

export async function registerEmailPassword(params: {
  email: string;
  pass: string;
  displayName: string;
  photoUrl?: string;
}): Promise<User> {
  const cred = await createUserWithEmailAndPassword(auth, params.email.trim(), params.pass);
  await updateProfile(cred.user, {
    displayName: params.displayName.trim(),
    photoURL: params.photoUrl || undefined,
  });
  return cred.user;
}

export async function signOutBooth(): Promise<void> {
  await signOut(auth);
}

export function subscribeAuthUser(cb: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, cb);
}

export async function ensureAndLoadCloudUser(
  user: User,
  extraInfo?: { age?: number; sex?: 'M' | 'F' | 'O'; pinHash?: string; rememberDevice?: boolean }
): Promise<UserPublicProfile> {
  const uid = sanitizeFirestoreId(user.uid);
  const email = (user.email || '').toLowerCase();
  const isPrimaryAdmin = email === PRIMARY_ADMIN_EMAIL && user.emailVerified;
  const userPath = `users/${uid}`;

  let existingAdmin = isPrimaryAdmin;
  if (!existingAdmin && user.emailVerified) {
    try {
      const admSnap = await getDoc(doc(db, 'admins', uid));
      if (admSnap.exists()) existingAdmin = true;
    } catch {
      // Non-admin check ignores missing access
    }
  }

  let profile: UserPublicProfile;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (snap.exists()) {
      profile = snap.data() as UserPublicProfile;
    } else {
      profile = buildDefaultUserProfile({
        uid,
        displayName: user.displayName || email.split('@')[0] || 'DJ Menahem',
        email,
        photoUrl: user.photoURL || '',
        isAdminUser: existingAdmin,
      });
      await setDoc(doc(db, 'users', uid), {
        ...profile,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    if (isTransientUnavailableError(error)) {
      profile = buildDefaultUserProfile({
        uid,
        displayName: user.displayName || email.split('@')[0] || 'DJ Menahem',
        email,
        photoUrl: user.photoURL || '',
        isAdminUser: existingAdmin,
      });
      return profile;
    }
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }

  // Record private profile on first setup or when provided
  if (extraInfo || isPrimaryAdmin) {
    const privPath = `users/${uid}/private/profile`;
    try {
      const privSnap = await getDoc(doc(db, 'users', uid, 'private', 'profile'));
      if (!privSnap.exists() || extraInfo) {
        await setDoc(
          doc(db, 'users', uid, 'private', 'profile'),
          {
            uid,
            email: user.email || `${uid}@local.dj`,
            age: Math.max(10, Math.min(120, Number(extraInfo?.age) || 24)),
            sex: extraInfo?.sex || 'O',
            pinHash: extraInfo?.pinHash || '',
            rememberDevice: extraInfo?.rememberDevice ?? true,
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
      }
    } catch (error) {
      if (!isTransientUnavailableError(error)) {
        handleFirestoreError(error, OperationType.WRITE, privPath);
      }
    }
  }

  // Bootstrap primary admin doc
  if (isPrimaryAdmin) {
    try {
      const admSnap = await getDoc(doc(db, 'admins', uid));
      if (!admSnap.exists()) {
        await setDoc(doc(db, 'admins', uid), {
          uid,
          email: PRIMARY_ADMIN_EMAIL,
          grantedBy: uid,
          createdAt: serverTimestamp(),
        });
      }
    } catch (error) {
      if (!isTransientUnavailableError(error)) {
        handleFirestoreError(error, OperationType.CREATE, `admins/${uid}`);
      }
    }
  }

  return profile!;
}

function resolveCloudUid(requestedUid: string, allowOtherUidForAdmin = false): string | null {
  const current = auth.currentUser;
  if (!current) return null;
  const authUid = sanitizeFirestoreId(current.uid);
  const safeRequested = sanitizeFirestoreId(requestedUid);
  if (!safeRequested || safeRequested.startsWith('local_') || safeRequested === 'local') {
    return authUid;
  }
  if (safeRequested === authUid || allowOtherUidForAdmin) {
    return safeRequested;
  }
  return authUid;
}

export async function updateCloudUserPrefs(
  uid: string,
  patch: Partial<UserPublicProfile>
): Promise<void> {
  const safeUid = resolveCloudUid(uid, true);
  if (!safeUid || !auth.currentUser?.emailVerified || (typeof navigator !== 'undefined' && !navigator.onLine)) {
    enqueueCloudOp({ kind: 'upsert_profile', payload: { uid: sanitizeFirestoreId(uid), patch } });
    return;
  }
  const path = `users/${safeUid}`;
  try {
    await setDoc(
      doc(db, 'users', safeUid),
      {
        ...patch,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (error) {
    if (isTransientUnavailableError(error)) {
      enqueueCloudOp({ kind: 'upsert_profile', payload: { uid: safeUid, patch } });
      return;
    }
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function recordIngresoEntry(entry: Omit<IngresoEntry, 'id' | 'createdAt'>): Promise<IngresoEntry> {
  const entryId = sanitizeFirestoreId(`ing_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`);
  const fullLocal: IngresoEntry = {
    ...entry,
    id: entryId,
    createdAt: new Date().toISOString(),
  };
  appendLocalIngreso(fullLocal);

  if (auth.currentUser && auth.currentUser.emailVerified && navigator.onLine) {
    const path = `ingresos/${entryId}`;
    try {
      await setDoc(doc(db, 'ingresos', entryId), {
        id: entryId,
        uid: auth.currentUser.uid,
        username: entry.username.slice(0, 80),
        email: entry.email.slice(0, 160),
        role: entry.role,
        quotaLabel: entry.quotaLabel,
        mode: entry.mode,
        deviceLabel: entry.deviceLabel.slice(0, 80),
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      if (isTransientUnavailableError(error)) {
        enqueueCloudOp({ kind: 'append_ingreso', payload: fullLocal as unknown as Record<string, unknown> });
        return fullLocal;
      }
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  } else {
    enqueueCloudOp({ kind: 'append_ingreso', payload: fullLocal as unknown as Record<string, unknown> });
  }
  return fullLocal;
}

export async function syncLibraryTrackToCloud(uid: string, track: SyncedLibraryTrack): Promise<boolean> {
  const safeUid = resolveCloudUid(uid);
  const safeId = sanitizeFirestoreId(track.id);
  if (!safeUid || !auth.currentUser || !auth.currentUser.emailVerified || !navigator.onLine) {
    return false;
  }
  const path = `users/${safeUid}/libraryTracks/${safeId}`;
  const safeTrimStart = Math.max(0, track.trimStartSec ?? 0);
  const safeTrimEnd = Math.max(safeTrimStart, track.trimEndSec ?? safeTrimStart);
  try {
    await setDoc(
      doc(db, 'users', safeUid, 'libraryTracks', safeId),
      {
        id: safeId,
        ownerUid: safeUid,
        title: (track.title || 'Sin título').slice(0, 160),
        artist: (track.artist || '').slice(0, 120),
        genre: (track.genre || 'Club').slice(0, 60),
        bpm: Math.max(30, Math.min(280, track.bpm || 124)),
        camelotKey: (track.camelotKey || '8A').slice(0, 12),
        musicalKey: (track.musicalKey || 'Am').slice(0, 16),
        rating: Math.max(0, Math.min(5, track.rating ?? 4)),
        crateColor: (track.crateColor || '#10b981').slice(0, 24),
        deleteLocked: Boolean(track.deleteLocked),
        trimStartSec: safeTrimStart,
        trimEndSec: safeTrimEnd,
        gainDb: Math.max(-24, Math.min(24, track.gainDb ?? 0)),
        hotCues: (track.hotCues || []).slice(0, 8),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
    return true;
  } catch (error) {
    console.error(`Firestore syncLibraryTrackToCloud error at ${path}:`, error);
    return false;
  }
}

export async function deleteLibraryTrackFromCloud(uid: string, trackId: string): Promise<void> {
  const safeUid = resolveCloudUid(uid);
  const safeId = sanitizeFirestoreId(trackId);
  if (!safeUid || !auth.currentUser || !auth.currentUser.emailVerified) return;
  const path = `users/${safeUid}/libraryTracks/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', safeUid, 'libraryTracks', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function syncMonkeyChatToCloud(uid: string, chat: SyncedMonkeyChat): Promise<void> {
  const safeUid = resolveCloudUid(uid);
  const safeId = sanitizeFirestoreId(chat.id);
  if (!safeUid || !auth.currentUser || !auth.currentUser.emailVerified || !navigator.onLine) {
    enqueueCloudOp({ kind: 'upsert_chat', payload: { uid: safeUid || sanitizeFirestoreId(uid), chat: { ...chat, id: safeId } } });
    return;
  }
  const path = `users/${safeUid}/monkeyChats/${safeId}`;
  const validVoices = ['m1', 'm2', 'm3', 'f1', 'f2', 'f3'] as const;
  const safeVoice = validVoices.includes(chat.voiceId as (typeof validVoices)[number])
    ? chat.voiceId
    : 'm1';
  const safeTitle = (chat.title || 'Sesión Cabina').trim().slice(0, 120) || 'Sesión Cabina';
  const safeMessages = (chat.messages || []).slice(-50).map((m) => ({
    id: String(m.id || `m_${Date.now()}`),
    role: m.role === 'user' ? 'user' : 'assistant',
    text: String(m.text || '').slice(0, 2000),
    timestamp: String(m.timestamp || ''),
  }));
  try {
    await setDoc(
      doc(db, 'users', safeUid, 'monkeyChats', safeId),
      {
        id: safeId,
        ownerUid: safeUid,
        title: safeTitle,
        voiceId: safeVoice,
        messages: safeMessages,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (error) {
    if (isTransientUnavailableError(error)) {
      enqueueCloudOp({ kind: 'upsert_chat', payload: { uid: safeUid, chat: { ...chat, id: safeId } } });
      return;
    }
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteMonkeyChatFromCloud(uid: string, chatId: string): Promise<void> {
  const safeUid = resolveCloudUid(uid);
  const safeId = sanitizeFirestoreId(chatId);
  if (!safeUid || !auth.currentUser || !auth.currentUser.emailVerified) return;
  const path = `users/${safeUid}/monkeyChats/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', safeUid, 'monkeyChats', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeUserTracks(
  uid: string,
  cb: (tracks: SyncedLibraryTrack[]) => void
): () => void {
  const safeUid = resolveCloudUid(uid);
  if (!safeUid) return () => {};
  const path = `users/${safeUid}/libraryTracks`;
  return onSnapshot(
    collection(db, 'users', safeUid, 'libraryTracks'),
    (snap) => {
      cb(snap.docs.map((d) => d.data() as SyncedLibraryTrack));
    },
    (error) => {
      if (isTransientUnavailableError(error)) return;
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeMonkeyChats(
  uid: string,
  cb: (chats: SyncedMonkeyChat[]) => void
): () => void {
  const safeUid = resolveCloudUid(uid);
  if (!safeUid) return () => {};
  const path = `users/${safeUid}/monkeyChats`;
  return onSnapshot(
    collection(db, 'users', safeUid, 'monkeyChats'),
    (snap) => {
      cb(snap.docs.map((d) => d.data() as SyncedMonkeyChat));
    },
    (error) => {
      if (isTransientUnavailableError(error)) return;
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeIngresos(
  uid: string,
  isAdmin: boolean,
  cb: (entries: IngresoEntry[]) => void
): () => void {
  const safeUid = resolveCloudUid(uid);
  if (!safeUid) return () => {};
  const path = 'ingresos';
  const q = isAdmin
    ? query(collection(db, 'ingresos'), orderBy('createdAt', 'desc'), limit(40))
    : query(collection(db, 'ingresos'), where('uid', '==', safeUid), limit(30));

  return onSnapshot(
    q,
    (snap) => {
      const list: IngresoEntry[] = snap.docs.map((d) => {
        const data = d.data() as Record<string, unknown>;
        const ts = data.createdAt as { toDate?: () => Date } | undefined;
        return {
          id: String(data.id || d.id),
          uid: String(data.uid || ''),
          username: String(data.username || 'DJ'),
          email: String(data.email || ''),
          role: (data.role === 'admin' ? 'admin' : 'user'),
          quotaLabel: (data.quotaLabel === '2 TB' ? '2 TB' : '500 GB'),
          mode: (data.mode === 'offline' ? 'offline' : 'online'),
          deviceLabel: String(data.deviceLabel || 'Cabina'),
          createdAt: ts && typeof ts.toDate === 'function' ? ts.toDate().toISOString() : new Date().toISOString(),
        };
      });
      cb(list);
    },
    (error) => {
      if (isTransientUnavailableError(error)) return;
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeSystemUpdateNotice(cb: (notice: SystemUpdateNotice | null) => void): () => void {
  const path = 'system/latestUpdate';
  return onSnapshot(
    doc(db, 'system', 'latestUpdate'),
    (snap) => {
      cb(snap.exists() ? (snap.data() as SystemUpdateNotice) : null);
    },
    (error) => {
      if (isTransientUnavailableError(error)) return;
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export async function publishSystemUpdateNotice(notice: {
  version: string;
  title: string;
  notes: string;
  publishedByEmail: string;
}): Promise<void> {
  const path = 'system/latestUpdate';
  try {
    const ref = doc(db, 'system', 'latestUpdate');
    const existingSnap = await getDoc(ref);
    const createdAtVal = existingSnap.exists()
      ? (existingSnap.data().createdAt ?? serverTimestamp())
      : serverTimestamp();
    await setDoc(ref, {
      ...notice,
      createdAt: createdAtVal,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function createAdminInvite(emailToInvite: string, invitedByUid: string): Promise<void> {
  const inviteId = sanitizeFirestoreId(`inv_${Date.now()}_${emailToInvite.split('@')[0]}`);
  const path = `adminInvites/${inviteId}`;
  try {
    await setDoc(doc(db, 'adminInvites', inviteId), {
      id: inviteId,
      email: emailToInvite.trim().toLowerCase(),
      invitedByUid: sanitizeFirestoreId(invitedByUid),
      status: 'pending',
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function listAllUsersForAdmin(): Promise<UserPublicProfile[]> {
  const path = 'users';
  try {
    const snap = await getDocs(collection(db, 'users'));
    return snap.docs.map((d) => d.data() as UserPublicProfile);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function listAdminInvites(): Promise<AdminInviteItem[]> {
  const path = 'adminInvites';
  try {
    const snap = await getDocs(collection(db, 'adminInvites'));
    return snap.docs.map((d) => d.data() as AdminInviteItem);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function flushPendingCloudOps(activeUid: string): Promise<number> {
  const queue = loadPendingCloudQueue();
  if (queue.length === 0 || !auth.currentUser || !navigator.onLine) return 0;

  let synced = 0;
  const remaining = [];
  for (const op of queue) {
    try {
      if (op.kind === 'upsert_profile') {
        const p = op.payload as { uid?: string; patch?: Partial<UserPublicProfile> };
        if (p.patch) await updateCloudUserPrefs(p.uid || activeUid, p.patch);
      } else if (op.kind === 'upsert_track') {
        const p = op.payload as { uid?: string; track?: SyncedLibraryTrack };
        if (p.track) await syncLibraryTrackToCloud(p.uid || activeUid, p.track);
      } else if (op.kind === 'upsert_chat') {
        const p = op.payload as { uid?: string; chat?: SyncedMonkeyChat };
        if (p.chat) await syncMonkeyChatToCloud(p.uid || activeUid, p.chat);
      } else if (op.kind === 'append_ingreso') {
        const ing = op.payload as unknown as IngresoEntry;
        const entryId = sanitizeFirestoreId(ing.id);
        await setDoc(doc(db, 'ingresos', entryId), {
          id: entryId,
          uid: auth.currentUser.uid,
          username: (ing.username || 'DJ').slice(0, 80),
          email: (ing.email || auth.currentUser.email || '').slice(0, 160),
          role: ing.role === 'admin' ? 'admin' : 'user',
          quotaLabel: ing.quotaLabel === '2 TB' ? '2 TB' : '500 GB',
          mode: ing.mode === 'offline' ? 'offline' : 'online',
          deviceLabel: (ing.deviceLabel || 'Cabina').slice(0, 80),
          createdAt: serverTimestamp(),
        });
      }
      synced++;
    } catch {
      remaining.push(op);
    }
  }
  savePendingCloudQueue(remaining);
  return synced;
}
