import React, { useMemo, useState } from 'react';
import { Globe, Search, Sparkles } from 'lucide-react';
import { WorldLanguageOption } from '../i18n/worldLanguages';

interface WorldLanguageSelectorProps {
  currentLanguage: WorldLanguageOption;
  selectedLanguage?: string;
  browserLocale?: string;
  allLanguages: WorldLanguageOption[];
  onSelect: (code: string) => void;
  label?: string;
}

export const WorldLanguageSelector: React.FC<WorldLanguageSelectorProps> = ({
  currentLanguage,
  selectedLanguage,
  browserLocale = 'es',
  allLanguages,
  onSelect,
  label = 'Idioma Mundial (170+ Idiomas + Auto + RTL)',
}) => {
  const [filter, setFilter] = useState('');

  const filtered = useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q) return allLanguages;
    return allLanguages.filter(
      (l) =>
        l.name.toLowerCase().includes(q) ||
        l.nativeName.toLowerCase().includes(q) ||
        (l.localizedName || '').toLowerCase().includes(q) ||
        l.code.toLowerCase().includes(q) ||
        l.region.toLowerCase().includes(q)
    );
  }, [allLanguages, filter]);

  const isAuto = selectedLanguage === 'auto';

  return (
    <div className="space-y-2.5 p-3 rounded-xl border border-[var(--cabin-border)] bg-[var(--cabin-panel)]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-bold inline-flex items-center gap-1.5 text-[var(--cabin-text)]">
          <Globe className="w-3.5 h-3.5 text-emerald-500" />
          {label}
        </span>
        <span className="text-[10px] font-mono-tech font-bold px-2 py-0.5 rounded border border-emerald-500/40 bg-emerald-500/10 text-emerald-500">
          {isAuto ? `AUTO → ${currentLanguage.code.toUpperCase()}` : currentLanguage.code.toUpperCase()} ·{' '}
          {currentLanguage.dir.toUpperCase()}
        </span>
      </div>

      {/* Auto System / Browser Language Option */}
      <button
        type="button"
        onClick={() => onSelect('auto')}
        className={`w-full px-2.5 py-2 rounded-lg border text-left text-xs flex items-center justify-between gap-2 cursor-pointer transition-colors ${
          isAuto
            ? 'border-emerald-500 bg-emerald-500/15 text-emerald-500 font-bold'
            : 'border-[var(--cabin-border)] bg-[var(--cabin-surface)] text-[var(--cabin-text)] hover:border-emerald-500/40'
        }`}
      >
        <span className="inline-flex items-center gap-1.5 truncate">
          <Sparkles className="w-3.5 h-3.5 shrink-0" />
          Automático (Sistema / Navegador · {browserLocale})
        </span>
        <span className="text-[10px] font-mono-tech shrink-0">
          {isAuto ? 'ACTIVO' : 'USAR AUTO'}
        </span>
      </button>

      <div className="relative">
        <Search className="w-3.5 h-3.5 text-[var(--cabin-muted)] absolute left-2.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="Buscar entre 170+ idiomas (Español, English, العربية, עברית, 日本語, Polski...)"
          className="w-full pl-8 pr-2.5 py-1.5 rounded-lg border border-[var(--cabin-border)] bg-[var(--cabin-surface)] text-[var(--cabin-text)] text-xs"
        />
      </div>

      <div className="max-h-40 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 gap-1.5 pr-0.5">
        {filtered.slice(0, 75).map((item) => {
          const active = !isAuto && item.code === currentLanguage.code;
          return (
            <button
              key={item.code}
              type="button"
              onClick={() => onSelect(item.code)}
              className={`px-2 py-1.5 rounded-lg border text-left text-[11px] cursor-pointer transition-colors ${
                active
                  ? 'border-emerald-500 bg-emerald-500/15 text-emerald-500 font-bold'
                  : 'border-[var(--cabin-border)] bg-[var(--cabin-surface)] text-[var(--cabin-text)] hover:border-emerald-500/40'
              }`}
            >
              <div className="truncate font-semibold">{item.nativeName}</div>
              <div className="text-[9px] text-[var(--cabin-muted)] truncate">
                {item.localizedName || item.name} ({item.code})
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
