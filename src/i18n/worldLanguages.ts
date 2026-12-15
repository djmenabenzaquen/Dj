export interface WorldLanguageOption {
  code: string;
  name: string;
  nativeName: string;
  localizedName?: string;
  dir: 'ltr' | 'rtl';
  region: string;
}

const RTL_PREFIXES = new Set(['ar', 'he', 'fa', 'ur', 'ps', 'sd', 'yi', 'ckb', 'dv', 'ug', 'arc', 'syr']);

export function isRtlLocale(locale: string): boolean {
  const base = (locale || 'es').toLowerCase().split('-')[0];
  return RTL_PREFIXES.has(base);
}

function lang(code: string, name: string, nativeName: string, region: string): WorldLanguageOption {
  return {
    code,
    name,
    nativeName,
    dir: isRtlLocale(code) ? 'rtl' : 'ltr',
    region,
  };
}

const CORE_WORLD_LANGUAGES: WorldLanguageOption[] = [
  lang('es', 'Spanish', 'Español', 'Américas / Europa'),
  lang('es-MX', 'Spanish (Mexico)', 'Español (México)', 'Américas'),
  lang('es-ES', 'Spanish (Spain)', 'Español (España)', 'Europa'),
  lang('es-AR', 'Spanish (Argentina)', 'Español (Argentina)', 'Américas'),
  lang('es-CO', 'Spanish (Colombia)', 'Español (Colombia)', 'Américas'),
  lang('es-CL', 'Spanish (Chile)', 'Español (Chile)', 'Américas'),
  lang('es-PE', 'Spanish (Peru)', 'Español (Perú)', 'Américas'),
  lang('en', 'English', 'English', 'Global'),
  lang('en-US', 'English (US)', 'English (United States)', 'Américas'),
  lang('en-GB', 'English (UK)', 'English (United Kingdom)', 'Europa'),
  lang('en-AU', 'English (Australia)', 'English (Australia)', 'Oceanía'),
  lang('en-CA', 'English (Canada)', 'English (Canada)', 'Américas'),
  lang('pt', 'Portuguese', 'Português', 'Américas / Europa'),
  lang('pt-BR', 'Portuguese (Brazil)', 'Português (Brasil)', 'Américas'),
  lang('pt-PT', 'Portuguese (Portugal)', 'Português (Portugal)', 'Europa'),
  lang('fr', 'French', 'Français', 'Europa / África'),
  lang('fr-CA', 'French (Canada)', 'Français (Canada)', 'Américas'),
  lang('fr-BE', 'French (Belgium)', 'Français (Belgique)', 'Europa'),
  lang('fr-CH', 'French (Switzerland)', 'Français (Suisse)', 'Europa'),
  lang('de', 'German', 'Deutsch', 'Europa'),
  lang('de-AT', 'German (Austria)', 'Deutsch (Österreich)', 'Europa'),
  lang('de-CH', 'German (Switzerland)', 'Deutsch (Schweiz)', 'Europa'),
  lang('it', 'Italian', 'Italiano', 'Europa'),
  lang('nl', 'Dutch', 'Nederlands', 'Europa'),
  lang('nl-BE', 'Dutch (Belgium)', 'Nederlands (België)', 'Europa'),
  lang('pl', 'Polish', 'Polski', 'Europa'),
  lang('ru', 'Russian', 'Русский', 'Europa / Asia'),
  lang('uk', 'Ukrainian', 'Українська', 'Europa'),
  lang('tr', 'Turkish', 'Türkçe', 'Europa / Asia'),
  lang('el', 'Greek', 'Ελληνικά', 'Europa'),
  lang('sv', 'Swedish', 'Svenska', 'Europa'),
  lang('no', 'Norwegian', 'Norsk', 'Europa'),
  lang('nb', 'Norwegian Bokmål', 'Norsk bokmål', 'Europa'),
  lang('nn', 'Norwegian Nynorsk', 'Norsk nynorsk', 'Europa'),
  lang('da', 'Danish', 'Dansk', 'Europa'),
  lang('fi', 'Finnish', 'Suomi', 'Europa'),
  lang('is', 'Icelandic', 'Íslenska', 'Europa'),
  lang('cs', 'Czech', 'Čeština', 'Europa'),
  lang('sk', 'Slovak', 'Slovenčina', 'Europa'),
  lang('hu', 'Hungarian', 'Magyar', 'Europa'),
  lang('ro', 'Romanian', 'Română', 'Europa'),
  lang('bg', 'Bulgarian', 'Български', 'Europa'),
  lang('hr', 'Croatian', 'Hrvatski', 'Europa'),
  lang('sr', 'Serbian', 'Српски', 'Europa'),
  lang('sl', 'Slovenian', 'Slovenščina', 'Europa'),
  lang('bs', 'Bosnian', 'Bosanski', 'Europa'),
  lang('mk', 'Macedonian', 'Македонски', 'Europa'),
  lang('sq', 'Albanian', 'Shqip', 'Europa'),
  lang('lt', 'Lithuanian', 'Lietuvių', 'Europa'),
  lang('lv', 'Latvian', 'Latviešu', 'Europa'),
  lang('et', 'Estonian', 'Eesti', 'Europa'),
  lang('ga', 'Irish', 'Gaeilge', 'Europa'),
  lang('cy', 'Welsh', 'Cymraeg', 'Europa'),
  lang('gd', 'Scottish Gaelic', 'Gàidhlig', 'Europa'),
  lang('br', 'Breton', 'Brezhoneg', 'Europa'),
  lang('ca', 'Catalan', 'Català', 'Europa'),
  lang('eu', 'Basque', 'Euskara', 'Europa'),
  lang('gl', 'Galician', 'Galego', 'Europa'),
  lang('oc', 'Occitan', 'Occitan', 'Europa'),
  lang('mt', 'Maltese', 'Malti', 'Europa'),
  lang('lb', 'Luxembourgish', 'Lëtzebuergesch', 'Europa'),
  lang('fy', 'Western Frisian', 'Frysk', 'Europa'),
  lang('fo', 'Faroese', 'Føroyskt', 'Europa'),
  lang('be', 'Belarusian', 'Беларуская', 'Europa'),
  lang('co', 'Corsican', 'Corsu', 'Europa'),
  lang('ar', 'Arabic', 'العربية', 'Medio Oriente / África'),
  lang('ar-SA', 'Arabic (Saudi)', 'العربية (السعودية)', 'Medio Oriente'),
  lang('ar-EG', 'Arabic (Egypt)', 'العربية (مصر)', 'África'),
  lang('ar-AE', 'Arabic (UAE)', 'العربية (الإمارات)', 'Medio Oriente'),
  lang('ar-MA', 'Arabic (Morocco)', 'العربية (المغرب)', 'África'),
  lang('he', 'Hebrew', 'עברית', 'Medio Oriente'),
  lang('fa', 'Persian', 'فارسی', 'Medio Oriente'),
  lang('ur', 'Urdu', 'اردو', 'Asia'),
  lang('ps', 'Pashto', 'پښتو', 'Asia'),
  lang('ku', 'Kurdish', 'Kurdî', 'Medio Oriente'),
  lang('ckb', 'Kurdish (Sorani)', 'کوردی', 'Medio Oriente'),
  lang('yi', 'Yiddish', 'ייִדיש', 'Global'),
  lang('sd', 'Sindhi', 'سنڌي', 'Asia'),
  lang('dv', 'Divehi', 'ދިވެހި', 'Asia'),
  lang('ug', 'Uyghur', 'ئۇيغۇرچە', 'Asia'),
  lang('ja', 'Japanese', '日本語', 'Asia'),
  lang('ko', 'Korean', '한국어', 'Asia'),
  lang('zh', 'Chinese (Simplified)', '中文 (简体)', 'Asia'),
  lang('zh-CN', 'Chinese (Mainland)', '中文 (中国)', 'Asia'),
  lang('zh-TW', 'Chinese (Traditional)', '中文 (繁體)', 'Asia'),
  lang('zh-HK', 'Cantonese', '粵語', 'Asia'),
  lang('hi', 'Hindi', 'हिन्दी', 'Asia'),
  lang('bn', 'Bengali', 'বাংলা', 'Asia'),
  lang('pa', 'Punjabi', 'ਪੰਜਾਬੀ', 'Asia'),
  lang('gu', 'Gujarati', 'ગુજરાતી', 'Asia'),
  lang('mr', 'Marathi', 'मराठी', 'Asia'),
  lang('ta', 'Tamil', 'தமிழ்', 'Asia'),
  lang('te', 'Telugu', 'తెలుగు', 'Asia'),
  lang('kn', 'Kannada', 'ಕನ್ನಡ', 'Asia'),
  lang('ml', 'Malayalam', 'മലയാളം', 'Asia'),
  lang('or', 'Odia', 'ଓଡ଼ିଆ', 'Asia'),
  lang('as', 'Assamese', 'অসমীয়া', 'Asia'),
  lang('mai', 'Maithili', 'मैथिली', 'Asia'),
  lang('sa', 'Sanskrit', 'संस्कृतम्', 'Asia'),
  lang('ne', 'Nepali', 'नेपाली', 'Asia'),
  lang('si', 'Sinhala', 'සිංහල', 'Asia'),
  lang('th', 'Thai', 'ไทย', 'Asia'),
  lang('vi', 'Vietnamese', 'Tiếng Việt', 'Asia'),
  lang('id', 'Indonesian', 'Bahasa Indonesia', 'Asia'),
  lang('ms', 'Malay', 'Bahasa Melayu', 'Asia'),
  lang('tl', 'Tagalog / Filipino', 'Filipino', 'Asia'),
  lang('ceb', 'Cebuano', 'Cebuano', 'Asia'),
  lang('ilo', 'Ilocano', 'Ilokano', 'Asia'),
  lang('jv', 'Javanese', 'Basa Jawa', 'Asia'),
  lang('su', 'Sundanese', 'Basa Sunda', 'Asia'),
  lang('my', 'Burmese', 'မြန်မာဘာသာ', 'Asia'),
  lang('km', 'Khmer', 'ខ្មែរ', 'Asia'),
  lang('lo', 'Lao', 'ລາວ', 'Asia'),
  lang('bo', 'Tibetan', 'བོད་སྐད་', 'Asia'),
  lang('dz', 'Dzongkha', 'རྫོང་ཁ', 'Asia'),
  lang('mn', 'Mongolian', 'Монгол', 'Asia'),
  lang('kk', 'Kazakh', 'Қазақша', 'Asia'),
  lang('uz', 'Uzbek', 'Oʻzbekcha', 'Asia'),
  lang('ky', 'Kyrgyz', 'Кыргызча', 'Asia'),
  lang('tg', 'Tajik', 'Тоҷикӣ', 'Asia'),
  lang('tk', 'Turkmen', 'Türkmençe', 'Asia'),
  lang('tt', 'Tatar', 'Татарча', 'Asia'),
  lang('ba', 'Bashkir', 'Башҡортса', 'Asia'),
  lang('az', 'Azerbaijani', 'Azərbaycan', 'Asia'),
  lang('ka', 'Georgian', 'ქართული', 'Europa / Asia'),
  lang('hy', 'Armenian', 'Հայերեն', 'Europa / Asia'),
  lang('sw', 'Swahili', 'Kiswahili', 'África'),
  lang('am', 'Amharic', 'አማርኛ', 'África'),
  lang('ti', 'Tigrinya', 'ትግርኛ', 'África'),
  lang('om', 'Oromo', 'Afaan Oromoo', 'África'),
  lang('ha', 'Hausa', 'Hausa', 'África'),
  lang('yo', 'Yoruba', 'Yorùbá', 'África'),
  lang('ig', 'Igbo', 'Igbo', 'África'),
  lang('zu', 'Zulu', 'isiZulu', 'África'),
  lang('xh', 'Xhosa', 'isiXhosa', 'África'),
  lang('af', 'Afrikaans', 'Afrikaans', 'África'),
  lang('so', 'Somali', 'Soomaali', 'África'),
  lang('rw', 'Kinyarwanda', 'Ikinyarwanda', 'África'),
  lang('rn', 'Kirundi', 'Ikirundi', 'África'),
  lang('lg', 'Ganda', 'Luganda', 'África'),
  lang('ln', 'Lingala', 'Lingála', 'África'),
  lang('kg', 'Kongo', 'Kikongo', 'África'),
  lang('wo', 'Wolof', 'Wolof', 'África'),
  lang('bm', 'Bambara', 'Bamanankan', 'África'),
  lang('ee', 'Ewe', 'Eʋegbe', 'África'),
  lang('ak', 'Akan / Twi', 'Akan', 'África'),
  lang('ff', 'Fula', 'Fulfulde', 'África'),
  lang('ny', 'Chichewa', 'Chichewa', 'África'),
  lang('mg', 'Malagasy', 'Malagasy', 'África'),
  lang('sn', 'Shona', 'chiShona', 'África'),
  lang('st', 'Sesotho', 'Sesotho', 'África'),
  lang('tn', 'Tswana', 'Setswana', 'África'),
  lang('ts', 'Tsonga', 'Xitsonga', 'África'),
  lang('ss', 'Swati', 'siSwati', 'África'),
  lang('ve', 'Venda', 'Tshivenḓa', 'África'),
  lang('nr', 'South Ndebele', 'isiNdebele', 'África'),
  lang('ht', 'Haitian Creole', 'Kreyòl Ayisyen', 'Américas'),
  lang('qu', 'Quechua', 'Runasimi', 'Américas'),
  lang('gn', 'Guarani', 'Avañeʼẽ', 'Américas'),
  lang('ay', 'Aymara', 'Aymar Aru', 'Américas'),
  lang('nah', 'Nahuatl', 'Nāhuatl', 'Américas'),
  lang('kl', 'Kalaallisut', 'Kalaallisut', 'Américas'),
  lang('iu', 'Inuktitut', 'ᐃᓄᒃᑎᑐᑦ', 'Américas'),
  lang('mi', 'Maori', 'Te Reo Māori', 'Oceanía'),
  lang('sm', 'Samoan', 'Gagana Sāmoa', 'Oceanía'),
  lang('to', 'Tongan', 'Lea faka-Tonga', 'Oceanía'),
  lang('fj', 'Fijian', 'Vosa Vakaviti', 'Oceanía'),
  lang('haw', 'Hawaiian', 'ʻŌlelo Hawaiʻi', 'Oceanía'),
  lang('ty', 'Tahitian', 'Reo Tahiti', 'Oceanía'),
  lang('tpi', 'Tok Pisin', 'Tok Pisin', 'Oceanía'),
  lang('eo', 'Esperanto', 'Esperanto', 'Global'),
  lang('la', 'Latin', 'Latina', 'Global'),
  lang('ia', 'Interlingua', 'Interlingua', 'Global'),
];

export const WORLD_LANGUAGES: WorldLanguageOption[] = CORE_WORLD_LANGUAGES;

export function getWorldLanguageList(displayLocale = 'es'): WorldLanguageOption[] {
  let displayNames: Intl.DisplayNames | null = null;
  try {
    if (typeof Intl !== 'undefined' && 'DisplayNames' in Intl) {
      displayNames = new Intl.DisplayNames([displayLocale, 'en'], { type: 'language' });
    }
  } catch {
    displayNames = null;
  }

  return CORE_WORLD_LANGUAGES.map((item) => {
    let localized = item.name;
    try {
      const resolved = displayNames?.of(item.code);
      if (resolved && resolved.toLowerCase() !== item.code.toLowerCase()) {
        localized = resolved.charAt(0).toUpperCase() + resolved.slice(1);
      }
    } catch {
      localized = item.name;
    }
    return {
      ...item,
      localizedName: localized,
    };
  });
}

export function findWorldLanguage(code: string): WorldLanguageOption {
  const clean = (code || 'es').trim();
  const exact = CORE_WORLD_LANGUAGES.find((l) => l.code.toLowerCase() === clean.toLowerCase());
  if (exact) return exact;
  const base = clean.toLowerCase().split('-')[0];
  return CORE_WORLD_LANGUAGES.find((l) => l.code.toLowerCase() === base) || CORE_WORLD_LANGUAGES[0];
}

const TRANSLATION_CACHE_PREFIX = 'menahem_dj_i18n_v2_';
const memoryTranslationCache = new Map<string, string>();

export async function translateWorldText(text: string, targetLocale: string): Promise<string> {
  if (!text) return text;
  const shortCode = targetLocale.toLowerCase().split('-')[0];
  if (shortCode === 'es') return text;

  const cacheKey = `${targetLocale.toLowerCase()}::${text}`;
  const inMem = memoryTranslationCache.get(cacheKey);
  if (inMem) return inMem;

  try {
    const stored = localStorage.getItem(`${TRANSLATION_CACHE_PREFIX}${cacheKey}`);
    if (stored) {
      memoryTranslationCache.set(cacheKey, stored);
      return stored;
    }
  } catch {
    // Ignore storage quota
  }

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return text;
  }

  try {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 3500);
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=es&tl=${encodeURIComponent(
      targetLocale
    )}&dt=t&q=${encodeURIComponent(text)}`;
    const res = await fetch(url, { signal: controller.signal });
    window.clearTimeout(timeoutId);
    if (!res.ok) return text;
    const data = (await res.json()) as unknown;
    const translated =
      Array.isArray(data) && Array.isArray(data[0])
        ? (data[0] as Array<[string]>).map((chunk) => chunk?.[0] || '').join('')
        : text;

    if (translated && translated.trim()) {
      memoryTranslationCache.set(cacheKey, translated);
      try {
        localStorage.setItem(`${TRANSLATION_CACHE_PREFIX}${cacheKey}`, translated);
      } catch {
        // Ignore quota
      }
      return translated;
    }
    return text;
  } catch {
    return text;
  }
}
