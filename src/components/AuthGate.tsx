import React, { useState } from 'react';
import {
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  LogIn,
  Moon,
  Sun,
  ShieldCheck,
  Trash2,
  UserPlus,
  WifiOff,
} from 'lucide-react';
import {
  ADMIN_QUOTA_GB,
  PRIMARY_ADMIN_EMAIL,
  RememberedLocalProfile,
  USER_QUOTA_GB,
  UserPublicProfile,
  auth,
  buildDefaultUserProfile,
  ensureAndLoadCloudUser,
  findRememberedProfileByEmail,
  formatFirebaseAuthErrorMessage,
  getFirebaseAuthErrorCode,
  hashPasswordWithWebCrypto,
  hashPinWithWebCrypto,
  loadRememberedProfiles,
  recordIngresoEntry,
  registerEmailPassword,
  removeRememberedProfile,
  sanitizeFirestoreId,
  saveRememberedProfile,
  signInEmailPassword,
  signInWithGooglePopup,
  verifyPasswordWithWebCrypto,
  verifyPinWithWebCrypto,
} from '../services/firebaseClient';
import { CabinThemeMode } from '../engines/localMonkeyAndTheme';

interface AuthGateProps {
  themeMode: CabinThemeMode;
  onToggleTheme: () => void;
  onAuthenticated: (profile: UserPublicProfile, mode: 'online' | 'offline') => void;
}

type RecoveryAction =
  | { kind: 'operation_not_allowed'; email: string }
  | { kind: 'pin_only'; email: string; matchedProfile: RememberedLocalProfile };

export function AuthGate({ themeMode, onToggleTheme, onAuthenticated }: AuthGateProps) {
  const [tab, setTab] = useState<'quick' | 'login' | 'register'>('quick');
  const [remembered, setRemembered] = useState<RememberedLocalProfile[]>(() =>
    loadRememberedProfiles()
  );
  const [selectedProfile, setSelectedProfile] = useState<RememberedLocalProfile | null>(
    () => loadRememberedProfiles()[0] || null
  );
  const [pinDigits, setPinDigits] = useState<string>('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Registration fields
  const [displayName, setDisplayName] = useState('');
  const [age, setAge] = useState('22');
  const [sex, setSex] = useState<'M' | 'F' | 'O'>('M');
  const [photoUrl, setPhotoUrl] = useState('');
  const [pinLength, setPinLength] = useState<4 | 6>(4);
  const [registerPin, setRegisterPin] = useState('');
  const [rememberDevice, setRememberDevice] = useState(true);

  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [recoveryAction, setRecoveryAction] = useState<RecoveryAction | null>(null);

  const switchTab = (nextTab: 'quick' | 'login' | 'register') => {
    setTab(nextTab);
    setErrorMsg(null);
    setRecoveryAction(null);
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string' && reader.result.length < 480) {
        setPhotoUrl(reader.result);
      } else {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          canvas.width = 64;
          canvas.height = 64;
          const ctx = canvas.getContext('2d');
          ctx?.drawImage(img, 0, 0, 64, 64);
          setPhotoUrl(canvas.toDataURL('image/jpeg', 0.6));
        };
        if (typeof reader.result === 'string') img.src = reader.result;
      }
    };
    reader.readAsDataURL(file);
  };

  const finalizeIngresoAndEnter = async (
    profile: UserPublicProfile,
    userEmail: string,
    mode: 'online' | 'offline',
    pinPlain?: string,
    extraLocal?: {
      age?: number;
      sex?: 'M' | 'F' | 'O';
      pinLength?: 4 | 6;
      passwordPlain?: string;
      forceLocalSave?: boolean;
    }
  ) => {
    const normalizedEmail = userEmail.trim().toLowerCase();
    const existingLocal = findRememberedProfileByEmail(normalizedEmail);
    const hasValidPin = Boolean(pinPlain && (pinPlain.length === 4 || pinPlain.length === 6));
    const hasValidPassword = Boolean(
      extraLocal?.passwordPlain && extraLocal.passwordPlain.length >= 6
    );
    const shouldSaveLocal =
      extraLocal?.forceLocalSave ||
      (rememberDevice && (hasValidPin || hasValidPassword)) ||
      (Boolean(existingLocal) && (hasValidPin || hasValidPassword));

    if (shouldSaveLocal) {
      const pinHash = hasValidPin
        ? await hashPinWithWebCrypto(pinPlain!, profile.uid)
        : existingLocal?.pinHash || '';
      const resolvedPinLength: 4 | 6 = hasValidPin
        ? extraLocal?.pinLength || (pinPlain!.length === 6 ? 6 : 4)
        : existingLocal?.pinLength || 4;

      let passwordHash = existingLocal?.passwordHash;
      let passwordSalt = existingLocal?.passwordSalt;
      if (hasValidPassword) {
        const hashed = await hashPasswordWithWebCrypto(extraLocal!.passwordPlain!);
        passwordHash = hashed.hash;
        passwordSalt = hashed.salt;
      }

      if (pinHash || passwordHash) {
        const saved = saveRememberedProfile({
          uid: profile.uid,
          displayName: profile.displayName,
          email: normalizedEmail,
          age: extraLocal?.age ?? existingLocal?.age ?? 24,
          sex: extraLocal?.sex ?? existingLocal?.sex ?? 'O',
          photoUrl: profile.photoUrl || existingLocal?.photoUrl,
          role: profile.role,
          quotaLimitGb: profile.quotaLimitGb,
          pinHash,
          pinLength: resolvedPinLength,
          passwordHash,
          passwordSalt,
          updatedAt: new Date().toISOString(),
        });
        setRemembered(saved);
        setSelectedProfile(saved[0] || null);
      }
    }

    await recordIngresoEntry({
      uid: profile.uid,
      username: profile.displayName,
      email: normalizedEmail,
      role: profile.role,
      quotaLabel: profile.quotaLimitGb >= ADMIN_QUOTA_GB ? '2 TB' : '500 GB',
      mode,
      deviceLabel: navigator.platform || 'Cabina Web/Escritorio',
    });

    onAuthenticated(profile, mode);
  };

  const enterFromLocalProfile = async (localProfile: RememberedLocalProfile) => {
    const activeAuthUser = auth.currentUser;
    const hasMatchingCloudAuth = Boolean(
      activeAuthUser &&
        activeAuthUser.emailVerified &&
        (activeAuthUser.email || '').trim().toLowerCase() ===
          localProfile.email.trim().toLowerCase() &&
        navigator.onLine
    );
    const effectiveUid = hasMatchingCloudAuth
      ? sanitizeFirestoreId(activeAuthUser!.uid)
      : localProfile.uid;
    const restored = buildDefaultUserProfile({
      uid: effectiveUid,
      displayName: localProfile.displayName,
      email: localProfile.email,
      photoUrl: localProfile.photoUrl,
      isAdminUser: localProfile.role === 'admin',
    });
    restored.quotaLimitGb = localProfile.quotaLimitGb;
    await finalizeIngresoAndEnter(
      restored,
      localProfile.email,
      hasMatchingCloudAuth ? 'online' : 'offline'
    );
  };

  const handleGoogleLogin = async () => {
    setErrorMsg(null);
    setRecoveryAction(null);
    setBusy(true);
    try {
      const user = await signInWithGooglePopup();
      const cloudProfile = await ensureAndLoadCloudUser(user);
      const isPrimary = (user.email || '').toLowerCase() === PRIMARY_ADMIN_EMAIL;
      if (isPrimary) {
        cloudProfile.role = 'admin';
        cloudProfile.quotaLimitGb = ADMIN_QUOTA_GB;
      }
      await finalizeIngresoAndEnter(cloudProfile, user.email || '', 'online');
    } catch (err) {
      setErrorMsg(formatFirebaseAuthErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const tryLocalPasswordLogin = async (
    normalizedEmail: string,
    rawPassword: string
  ): Promise<'unlocked' | 'wrong_password' | 'pin_only' | 'not_found'> => {
    const localMatch = findRememberedProfileByEmail(normalizedEmail);
    if (!localMatch) return 'not_found';

    if (localMatch.passwordHash && localMatch.passwordSalt) {
      const valid = await verifyPasswordWithWebCrypto(
        rawPassword,
        localMatch.passwordHash,
        localMatch.passwordSalt
      );
      if (!valid) {
        setErrorMsg('Contraseña incorrecta para el perfil local guardado en este equipo.');
        return 'wrong_password';
      }
      await enterFromLocalProfile(localMatch);
      return 'unlocked';
    }

    if (localMatch.pinHash) {
      setErrorMsg(
        'Este perfil guardado en el equipo fue configurado solo con PIN rápido.'
      );
      setRecoveryAction({
        kind: 'pin_only',
        email: normalizedEmail,
        matchedProfile: localMatch,
      });
      return 'pin_only';
    }

    return 'not_found';
  };

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setRecoveryAction(null);

    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail || !password) {
      setErrorMsg('Ingresa tu correo electrónico y contraseña.');
      return;
    }

    setBusy(true);
    try {
      if (!navigator.onLine) {
        const localResult = await tryLocalPasswordLogin(normalizedEmail, password);
        if (localResult === 'not_found') {
          setErrorMsg(
            'Sin conexión a internet y no hay un perfil local cifrado con este correo en este equipo.'
          );
          setRecoveryAction({ kind: 'operation_not_allowed', email: normalizedEmail });
        }
        return;
      }

      try {
        const user = await signInEmailPassword(normalizedEmail, password);
        const cloudProfile = await ensureAndLoadCloudUser(user);
        await finalizeIngresoAndEnter(cloudProfile, user.email || normalizedEmail, 'online', undefined, {
          passwordPlain: password,
        });
        return;
      } catch (err) {
        const code = getFirebaseAuthErrorCode(err);
        if (code === 'auth/operation-not-allowed' || code === 'auth/network-request-failed') {
          const localResult = await tryLocalPasswordLogin(normalizedEmail, password);
          if (localResult === 'not_found') {
            setErrorMsg(
              'El acceso con Correo y Contraseña en la nube no está activado en Firebase. Entra con Google o crea tu perfil local cifrado con estos mismos datos.'
            );
            setRecoveryAction({ kind: 'operation_not_allowed', email: normalizedEmail });
          }
          return;
        }
        setErrorMsg(formatFirebaseAuthErrorMessage(err));
      }
    } finally {
      setBusy(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setRecoveryAction(null);

    const parsedAge = Number(age);
    if (!Number.isFinite(parsedAge) || parsedAge < 10 || parsedAge > 120) {
      setErrorMsg('La edad mínima permitida para la cabina es de 10 años.');
      return;
    }
    if (!displayName.trim() || !email.trim()) {
      setErrorMsg('Completa nombre de DJ y correo.');
      return;
    }
    if (rememberDevice && registerPin.length > 0 && registerPin.length !== pinLength) {
      setErrorMsg(`El PIN rápido debe tener exactamente ${pinLength} dígitos.`);
      return;
    }
    const hasPin = rememberDevice && registerPin.length === pinLength;
    const hasPassword = password.length >= 6;
    if (!hasPin && !hasPassword) {
      setErrorMsg(
        'Ingresa una contraseña de al menos 6 caracteres o activa un PIN rápido para proteger tu perfil local.'
      );
      return;
    }

    setBusy(true);
    const normalizedEmail = email.trim().toLowerCase();
    const isAdminMail = normalizedEmail === PRIMARY_ADMIN_EMAIL;

    try {
      if (navigator.onLine && hasPassword) {
        try {
          const user = await registerEmailPassword({
            email: normalizedEmail,
            pass: password,
            displayName: displayName.trim(),
            photoUrl: photoUrl || undefined,
          });
          const pinHash = hasPin
            ? await hashPinWithWebCrypto(registerPin, sanitizeFirestoreId(user.uid))
            : '';
          const profile = await ensureAndLoadCloudUser(user, {
            age: parsedAge,
            sex,
            pinHash,
            rememberDevice,
          });
          await finalizeIngresoAndEnter(
            profile,
            normalizedEmail,
            'online',
            hasPin ? registerPin : undefined,
            {
              age: parsedAge,
              sex,
              pinLength,
              passwordPlain: password,
              forceLocalSave: rememberDevice,
            }
          );
          return;
        } catch (err) {
          const code = getFirebaseAuthErrorCode(err);
          if (code === 'auth/email-already-in-use' || code === 'auth/invalid-email' || code === 'auth/weak-password') {
            setErrorMsg(formatFirebaseAuthErrorMessage(err));
            return;
          }
          // Fall through smoothly to encrypted local booth profile when provider is disabled or offline
        }
      }

      const localUid = sanitizeFirestoreId(`local_${normalizedEmail}`);
      const localProfile = buildDefaultUserProfile({
        uid: localUid,
        displayName: displayName.trim(),
        email: normalizedEmail,
        photoUrl: photoUrl || undefined,
        isAdminUser: isAdminMail,
      });
      localProfile.quotaLimitGb = isAdminMail ? ADMIN_QUOTA_GB : USER_QUOTA_GB;

      await finalizeIngresoAndEnter(
        localProfile,
        normalizedEmail,
        'offline',
        hasPin ? registerPin : undefined,
        {
          age: parsedAge,
          sex,
          pinLength,
          passwordPlain: hasPassword ? password : undefined,
          forceLocalSave: true,
        }
      );
    } finally {
      setBusy(false);
    }
  };

  const handleUnlockRemembered = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProfile) return;
    setErrorMsg(null);
    setRecoveryAction(null);
    setBusy(true);
    try {
      const validPin = await verifyPinWithWebCrypto(
        pinDigits,
        selectedProfile.uid,
        selectedProfile.pinHash
      );
      if (!validPin) {
        setErrorMsg('PIN incorrecto. Verifica los dígitos.');
        return;
      }
      await enterFromLocalProfile(selectedProfile);
    } catch {
      setErrorMsg('Error verificando PIN local.');
    } finally {
      setBusy(false);
    }
  };

  const openLocalProfileRegistrationFromLogin = () => {
    const cleanMail = (recoveryAction?.email || email).trim().toLowerCase();
    if (cleanMail && !displayName.trim()) {
      const prefix = cleanMail.split('@')[0]?.replace(/[._-]+/g, ' ') || 'DJ Invitado';
      setDisplayName(
        prefix
          .split(' ')
          .filter(Boolean)
          .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
          .join(' ')
      );
    }
    if (cleanMail) setEmail(cleanMail);
    switchTab('register');
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 sm:p-6 bg-[var(--cabin-bg)] text-[var(--cabin-text)]">
      <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 rounded-2xl border border-[var(--cabin-border)] bg-[var(--cabin-surface)] shadow-2xl overflow-hidden">
        {/* Left Signature Splash Column */}
        <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between bg-[var(--cabin-panel)] border-b lg:border-b-0 lg:border-r border-[var(--cabin-border)]">
          <div>
            <div className="flex items-center justify-between gap-3 mb-6">
              <span className="text-xs font-mono-tech tracking-wider text-emerald-500 font-semibold whitespace-nowrap">
                Signature Edition · 4K Booth
              </span>
              <button
                type="button"
                onClick={onToggleTheme}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-surface)] hover:border-emerald-500/50 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                title="Cambiar tema Luz Nocturna / Luz de Día"
              >
                {themeMode === 'dark' ? (
                  <>
                    <Sun className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    Luz de Día
                  </>
                ) : (
                  <>
                    <Moon className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                    Luz Nocturna
                  </>
                )}
              </button>
            </div>

            <div className="flex items-center gap-4">
              <img
                src="/assets/aistudio/Logo_DJ_MBH_Acuarela_afa198d5.jpeg"
                alt="Menahem Pro Dj Programs"
                className="w-20 h-20 rounded-xl object-cover border border-[var(--cabin-border)] shadow-md shrink-0"
              />
              <div>
                <h1 className="font-display text-2xl font-extrabold leading-tight">
                  Menahem Pro Dj Programs
                </h1>
                <p className="text-xs text-[var(--cabin-muted)] mt-1">
                  Por Dj Menahem Benzaquen · Numark DJ2GO2 &amp; Universal MIDI
                </p>
              </div>
            </div>

            <div className="mt-6 space-y-2.5 text-xs text-[var(--cabin-muted)]">
              <div className="p-3 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-surface)]">
                <p className="font-semibold text-[var(--cabin-text)]">
                  Sincronización Nube + Cabina Sin Wi-Fi
                </p>
                <p className="mt-0.5">
                  Cuota 2 TB para administrador principal y 500 GB para DJs estándar, con respaldo cifrado local para trabajar en fiestas sin internet.
                </p>
              </div>
              <div className="p-3 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-surface)]">
                <p className="font-semibold text-[var(--cabin-text)]">
                  DJ Monkey AI Local · 0 Créditos
                </p>
                <p className="mt-0.5">
                  Asistencia por audífonos en 6 voces, 40+ FX, DMX512 USB y QR Ask The DJ en red local.
                </p>
              </div>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-[var(--cabin-border)] flex items-center justify-between gap-2 text-xs text-[var(--cabin-muted)]">
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
              Acceso Google + Perfil Local Cifrado
            </span>
            {!navigator.onLine && (
              <span className="inline-flex items-center gap-1 text-amber-500 font-semibold whitespace-nowrap">
                <WifiOff className="w-3.5 h-3.5" /> Modo Offline
              </span>
            )}
          </div>
        </div>

        {/* Right Auth Panel */}
        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <button
              type="button"
              disabled={busy}
              onClick={handleGoogleLogin}
              className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
            >
              <LogIn className="w-4 h-4" />
              Continuar con Google (Nube Verificada · Admin 2 TB)
            </button>

            <div className="mt-5 flex flex-wrap items-center gap-2 border-b border-[var(--cabin-border)] pb-2">
              <button
                type="button"
                onClick={() => switchTab('quick')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  tab === 'quick'
                    ? 'bg-[var(--cabin-panel)] text-[var(--cabin-text)] border border-[var(--cabin-border)]'
                    : 'text-[var(--cabin-muted)] hover:text-[var(--cabin-text)]'
                }`}
              >
                Acceso Rápido{remembered.length > 0 ? ` (${remembered.length})` : ''}
              </button>
              <button
                type="button"
                onClick={() => switchTab('login')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  tab === 'login'
                    ? 'bg-[var(--cabin-panel)] text-[var(--cabin-text)] border border-[var(--cabin-border)]'
                    : 'text-[var(--cabin-muted)] hover:text-[var(--cabin-text)]'
                }`}
              >
                Correo y Contraseña
              </button>
              <button
                type="button"
                onClick={() => switchTab('register')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer inline-flex items-center gap-1 ${
                  tab === 'register'
                    ? 'bg-[var(--cabin-panel)] text-[var(--cabin-text)] border border-[var(--cabin-border)]'
                    : 'text-[var(--cabin-muted)] hover:text-[var(--cabin-text)]'
                }`}
              >
                <UserPlus className="w-3.5 h-3.5" />
                Crear Perfil Cabina
              </button>
            </div>

            {errorMsg && (
              <div className="mt-3 p-3 rounded-xl border border-amber-500/40 bg-amber-500/10 text-xs space-y-2.5">
                <p className="font-medium text-amber-600 dark:text-amber-300">{errorMsg}</p>
                {recoveryAction?.kind === 'operation_not_allowed' && (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleGoogleLogin}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold cursor-pointer inline-flex items-center gap-1.5"
                    >
                      <LogIn className="w-3.5 h-3.5" />
                      Continuar con Google
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={openLocalProfileRegistrationFromLogin}
                      className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold cursor-pointer inline-flex items-center gap-1.5"
                    >
                      <KeyRound className="w-3.5 h-3.5" />
                      Crear perfil local con estos datos
                    </button>
                  </div>
                )}
                {recoveryAction?.kind === 'pin_only' && (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        setSelectedProfile(recoveryAction.matchedProfile);
                        setPinDigits('');
                        switchTab('quick');
                      }}
                      className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold cursor-pointer inline-flex items-center gap-1.5"
                    >
                      <Lock className="w-3.5 h-3.5" />
                      Desbloquear con PIN rápido
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleGoogleLogin}
                      className="px-3 py-1.5 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-surface)] text-[var(--cabin-text)] font-semibold cursor-pointer"
                    >
                      Continuar con Google
                    </button>
                  </div>
                )}
              </div>
            )}

            {tab === 'quick' && (
              <div className="mt-4 space-y-4">
                {remembered.length > 0 ? (
                  <form onSubmit={handleUnlockRemembered} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {remembered.map((prof) => {
                        const active = selectedProfile?.uid === prof.uid;
                        const hasPin = Boolean(prof.pinHash);
                        const hasPass = Boolean(prof.passwordHash);
                        return (
                          <div
                            key={prof.uid}
                            onClick={() => {
                              setSelectedProfile(prof);
                              setPinDigits('');
                              setErrorMsg(null);
                              setRecoveryAction(null);
                            }}
                            className={`p-3 rounded-xl border cursor-pointer flex items-center justify-between gap-2 ${
                              active
                                ? 'border-emerald-500 bg-emerald-500/10'
                                : 'border-[var(--cabin-border)] bg-[var(--cabin-panel)]'
                            }`}
                          >
                            <div className="min-w-0">
                              <p className="font-semibold text-sm truncate">{prof.displayName}</p>
                              <p className="text-[11px] text-[var(--cabin-muted)] truncate">
                                {prof.email} · {prof.quotaLimitGb >= ADMIN_QUOTA_GB ? '2 TB' : '500 GB'}
                              </p>
                              <p className="text-[10px] text-emerald-500 font-medium mt-0.5">
                                {hasPin && hasPass
                                  ? 'PIN + Contraseña cifrada'
                                  : hasPin
                                    ? `PIN rápido (${prof.pinLength} dígitos)`
                                    : 'Contraseña local cifrada'}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={(ev) => {
                                ev.stopPropagation();
                                const next = removeRememberedProfile(prof.uid);
                                setRemembered(next);
                                setSelectedProfile(next[0] || null);
                              }}
                              className="p-1 text-[var(--cabin-muted)] hover:text-red-500 cursor-pointer"
                              title="Olvidar dispositivo"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        );
                      })}
                    </div>

                    {selectedProfile && selectedProfile.pinHash ? (
                      <div className="p-4 rounded-xl border border-[var(--cabin-border)] bg-[var(--cabin-panel)] space-y-3">
                        <label className="block text-xs font-semibold">
                          PIN rápido ({selectedProfile.pinLength} dígitos) para {selectedProfile.displayName}
                        </label>
                        <div className="flex flex-wrap items-center gap-2">
                          <Lock className="w-4 h-4 text-[var(--cabin-muted)]" />
                          <input
                            type="password"
                            inputMode="numeric"
                            maxLength={selectedProfile.pinLength}
                            value={pinDigits}
                            onChange={(e) => setPinDigits(e.target.value.replace(/\D/g, ''))}
                            placeholder={'•'.repeat(selectedProfile.pinLength)}
                            className="w-40 px-3 py-2 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-surface)] font-mono-tech text-center tracking-widest text-base"
                            required
                          />
                          <button
                            type="submit"
                            disabled={busy}
                            className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                          >
                            Desbloquear Cabina
                          </button>
                        </div>
                      </div>
                    ) : selectedProfile ? (
                      <div className="p-4 rounded-xl border border-[var(--cabin-border)] bg-[var(--cabin-panel)] flex flex-wrap items-center justify-between gap-3">
                        <div className="text-xs">
                          <p className="font-semibold text-[var(--cabin-text)]">
                            {selectedProfile.displayName} usa contraseña local cifrada
                          </p>
                          <p className="text-[var(--cabin-muted)] mt-0.5">
                            Inicia con tu correo y contraseña sin necesidad de conexión.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setEmail(selectedProfile.email);
                            setPassword('');
                            switchTab('login');
                          }}
                          className="px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"
                        >
                          <KeyRound className="w-3.5 h-3.5" />
                          Entrar con contraseña
                        </button>
                      </div>
                    ) : null}
                  </form>
                ) : (
                  <div className="p-5 rounded-xl border border-[var(--cabin-border)] bg-[var(--cabin-panel)] space-y-3">
                    <div className="flex items-start gap-3">
                      <div className="p-2 rounded-lg bg-emerald-500/15 text-emerald-500 shrink-0">
                        <ShieldCheck className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-[var(--cabin-text)]">
                          Sin perfiles locales guardados todavía
                        </p>
                        <p className="text-xs text-[var(--cabin-muted)] mt-1 leading-relaxed">
                          Usa el botón verde <span className="font-semibold text-[var(--cabin-text)]">Continuar con Google</span> para entrar con tu cuenta en la nube, o crea un perfil local cifrado con PIN y contraseña para tocar sin internet.
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => switchTab('register')}
                        className="px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                        Crear Perfil Local (Sin Wi-Fi)
                      </button>
                      <button
                        type="button"
                        onClick={() => switchTab('login')}
                        className="px-3.5 py-2 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-surface)] text-[var(--cabin-text)] text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"
                      >
                        <KeyRound className="w-3.5 h-3.5" />
                        Tengo Correo y Contraseña
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {tab === 'login' && (
              <form onSubmit={handleEmailLogin} className="mt-4 space-y-3">
                <p className="text-[11px] text-[var(--cabin-muted)]">
                  Valida con tu cuenta en la nube o automáticamente contra tu perfil local cifrado guardado en este equipo.
                </p>
                <div>
                  <label className="block text-xs font-semibold mb-1">Correo electrónico</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="dj@ejemplo.com"
                    className="w-full px-3 py-2 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Contraseña</label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full px-3 py-2 pr-10 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)] text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((s) => !s)}
                      className="absolute right-2.5 top-2.5 text-[var(--cabin-muted)] cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
                >
                  {busy ? 'Verificando acceso...' : 'Entrar a Cabina'}
                </button>
              </form>
            )}

            {tab === 'register' && (
              <form onSubmit={handleRegister} className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Nombre artístico / DJ</label>
                  <input
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="DJ Invitado"
                    className="w-full px-3 py-2 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Correo electrónico</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="usuario@cabina.com"
                    className="w-full px-3 py-2 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Edad (mínimo 10 años)</label>
                  <input
                    type="number"
                    min={10}
                    max={120}
                    required
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Sexo</label>
                  <select
                    value={sex}
                    onChange={(e) => setSex(e.target.value as 'M' | 'F' | 'O')}
                    className="w-full px-3 py-2 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)] text-sm"
                  >
                    <option value="M">Masculino</option>
                    <option value="F">Femenino</option>
                    <option value="O">Otro / Prefiero no decir</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Contraseña (6+ caracteres)</label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Mínimo 6 caracteres (cifrado local)"
                      className="w-full px-3 py-2 pr-9 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-panel)] text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((s) => !s)}
                      className="absolute right-2.5 top-2.5 text-[var(--cabin-muted)] cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Foto de perfil (opcional)</label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    className="w-full text-xs file:mr-2 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:bg-[var(--cabin-panel)] file:text-[var(--cabin-text)] cursor-pointer"
                  />
                </div>

                <div className="sm:col-span-2 p-3 rounded-xl border border-[var(--cabin-border)] bg-[var(--cabin-panel)] flex flex-wrap items-center justify-between gap-3">
                  <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rememberDevice}
                      onChange={(e) => setRememberDevice(e.target.checked)}
                    />
                    Guardar PIN rápido en este dispositivo
                  </label>

                  {rememberDevice && (
                    <div className="flex items-center gap-2">
                      <select
                        value={pinLength}
                        onChange={(e) => {
                          setPinLength(Number(e.target.value) as 4 | 6);
                          setRegisterPin('');
                        }}
                        className="px-2 py-1 rounded border border-[var(--cabin-border)] bg-[var(--cabin-surface)] text-xs"
                      >
                        <option value={4}>4 dígitos</option>
                        <option value={6}>6 dígitos</option>
                      </select>
                      <input
                        type="password"
                        inputMode="numeric"
                        maxLength={pinLength}
                        value={registerPin}
                        onChange={(e) => setRegisterPin(e.target.value.replace(/\D/g, ''))}
                        placeholder={`PIN ${pinLength}`}
                        className="w-24 px-2 py-1 rounded border border-[var(--cabin-border)] bg-[var(--cabin-surface)] text-xs font-mono-tech text-center"
                      />
                    </div>
                  )}
                </div>

                <div className="sm:col-span-2">
                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
                  >
                    {busy ? 'Guardando perfil cifrado...' : 'Crear Cuenta y Abrir Cabina'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
