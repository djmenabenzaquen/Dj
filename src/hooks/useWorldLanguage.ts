import { useCallback, useEffect, useMemo, useState } from 'react';
import { BASE_TRANSLATIONS, BoothStrings, resolveBoothStrings } from '../i18n/translations';
import {
  WorldLanguageOption,
  findWorldLanguage,
  getWorldLanguageList,
  translateWorldText,
} from '../i18n/worldLanguages';

const STORAGE_LANG_KEY = 'menahem_world_language_v1';

export function getBrowserLocale(): string {
  if (typeof navigator !== 'undefined') {
    return navigator.language || navigator.languages?.[0] || 'es';
  }
  return 'es';
}

function detectInitialSelectedLanguage(): string {
  try {
    const saved = localStorage.getItem(STORAGE_LANG_KEY);
    if (saved) return saved;
  } catch {
    // Ignore storage access errors
  }
  return 'es';
}

export function useWorldLanguage() {
  const [selectedLanguage, setSelectedLanguageState] = useState<string>(
    detectInitialSelectedLanguage
  );

  const browserLocale = useMemo(() => getBrowserLocale(), []);
  const activeLocale = selectedLanguage === 'auto' ? browserLocale : selectedLanguage;

  const language: WorldLanguageOption = useMemo(
    () => findWorldLanguage(activeLocale),
    [activeLocale]
  );

  const allLanguages = useMemo(
    () => getWorldLanguageList(language.code),
    [language.code]
  );

  const baseStrings: BoothStrings = useMemo(
    () => resolveBoothStrings(language.code),
    [language.code]
  );

  const [strings, setStrings] = useState<BoothStrings>(baseStrings);

  useEffect(() => {
    setStrings(baseStrings);

    const shortCode = language.code.toLowerCase().split('-')[0];
    if (BASE_TRANSLATIONS[shortCode]) return;

    let cancelled = false;
    const entries = Object.entries(BASE_TRANSLATIONS.es) as Array<[keyof BoothStrings, string]>;
    Promise.all(
      entries.map(async ([key, esVal]) => {
        const translated = await translateWorldText(esVal, language.code);
        return [key, translated] as const;
      })
    ).then((pairs) => {
      if (cancelled) return;
      const next = { ...BASE_TRANSLATIONS.es };
      pairs.forEach(([k, v]) => {
        next[k] = v;
      });
      setStrings(next);
    });

    return () => {
      cancelled = true;
    };
  }, [baseStrings, language.code]);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = language.code;
      document.documentElement.dir = language.dir;
    }
    try {
      localStorage.setItem(STORAGE_LANG_KEY, selectedLanguage);
    } catch {
      // Ignore storage quota
    }
  }, [language.code, language.dir, selectedLanguage]);

  const setLanguageCode = useCallback((nextCode: string) => {
    if (nextCode === 'auto') {
      setSelectedLanguageState('auto');
      return;
    }
    const valid = findWorldLanguage(nextCode);
    setSelectedLanguageState(valid.code);
  }, []);

  const translateLabel = useCallback(
    (text: string) => translateWorldText(text, language.code),
    [language.code]
  );

  return {
    language,
    selectedLanguage,
    activeLocale: language.code,
    languageCode: language.code,
    browserLocale,
    direction: language.dir,
    strings,
    setLanguageCode,
    allLanguages,
    translateLabel,
  };
}
