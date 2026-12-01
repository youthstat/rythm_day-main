const LOCAL_EN_TO_UK_DICTIONARY: Record<string, string> = {
  // From English_feedback_grades_debate_Nov_30 ("Better" column & common alternatives)
  'get rid of grades': 'позбутися оцінок',
  'get rid of': 'позбутися',
  'abolish': 'скасувати',
  'abolish grades': 'скасувати оцінки',
  'is passionate about this job': 'горить цією роботою, захоплюється цією роботою',
  'passionate about': 'захоплений чимось, горіти чимось',
  'hungry for it': 'прагнути цього, горіти бажанням',
  'a system that singles people out': 'система, яка виділяє / виокремлює людей',
  'single people out': 'виділяти, виокремлювати людей',
  'single out': 'виділяти, виокремлювати',
  'the one at the bottom': 'той, хто внизу рейтингу / пасе задніх',
  'at the bottom': 'внизу, на останньому місці',
  'at the bottom of the class': 'на останньому місці в класі',
  'favourite students': 'улюблені учні, улюбленці',
  'favorite students': 'улюблені учні, улюбленці',
  "the teacher's pets": 'улюбленці вчителя',
  'link between grades and stress': 'зв’язок між оцінками та стресом',
  'kind': 'добрий, доброзичливий, м’який',
  'gentle feedback': 'м’який, делікатний зворотний зв’язок',
  'correct': 'виправляти, правильний',
  'fix': 'виправити, полагодити',
  'improve': 'покращити, вдосконалити',
  'committee': 'комітет, комісія',
  'panel': 'журі, комісія, панель експертів',
  'his choice, their grades': 'його вибір, їхні оцінки',
  'his choice': 'його вибір',
  'their grades': 'їхні оцінки',
  "i'm not sure": 'я не впевнена / не впевнений',
  'not sure': 'не впевнений',
  // Extra common debate/feedback expressions
  'tell me again': 'повтори, будь ласка, ще раз',
  'how was it': 'як усе пройшло',
  'didn’t meet my expectations': 'не виправдав моїх очікувань',
  "didn't meet my expectations": 'не виправдав моїх очікувань',
  "don't need my help": 'не потребують моєї допомоги',
  'dodge the question': 'ухилятися від питання',
  'trial period': 'випробувальний термін',
  'high-stakes exam': 'іспит із високими ставками',
  'admissions committee': 'приймальна комісія',
  'assessment': 'оцінювання',
  'favouritism': 'фаворитизм',
  'favoritism': 'фаворитизм',
};

function normalizeLookup(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/’/g, "'")
    .replace(/^["“«']+|["”»']+$/g, '')
    .replace(/\s+/g, ' ');
}

export function hasCyrillicText(raw: string): boolean {
  return /[а-яіїєґА-ЯІЇЄҐ]/.test(raw);
}

export function isMissingUkTranslation(uk: string | null | undefined): boolean {
  const val = (uk || '').trim().toLowerCase();
  return !val || val === 'уточнити переклад';
}

export function lookupLocalUkTranslation(en: string): string | null {
  const norm = normalizeLookup(en);
  if (!norm) return null;

  if (LOCAL_EN_TO_UK_DICTIONARY[norm]) {
    return LOCAL_EN_TO_UK_DICTIONARY[norm];
  }

  const withoutTo = norm.replace(/^to\s+/, '');
  if (LOCAL_EN_TO_UK_DICTIONARY[withoutTo]) {
    return LOCAL_EN_TO_UK_DICTIONARY[withoutTo];
  }

  const withoutArticle = norm.replace(/^(?:a|an|the)\s+/, '');
  if (LOCAL_EN_TO_UK_DICTIONARY[withoutArticle]) {
    return LOCAL_EN_TO_UK_DICTIONARY[withoutArticle];
  }

  return null;
}

const runtimeTranslationCache = new Map<string, string>();

async function fetchGoogleTranslateUk(en: string): Promise<string | null> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=uk&dt=t&q=${encodeURIComponent(en)}`;
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) return null;
    const data = (await res.json()) as unknown;
    if (!Array.isArray(data) || !Array.isArray(data[0])) return null;
    const translated = (data[0] as unknown[])
      .map((chunk) => (Array.isArray(chunk) && typeof chunk[0] === 'string' ? chunk[0] : ''))
      .join('')
      .trim();
    if (translated && hasCyrillicText(translated) && normalizeLookup(translated) !== normalizeLookup(en)) {
      return translated;
    }
    return null;
  } catch {
    return null;
  }
}

async function fetchMyMemoryUk(en: string): Promise<string | null> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(en)}&langpair=en|uk`;
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) return null;
    const data = (await res.json()) as {
      responseStatus?: number;
      responseData?: { translatedText?: string };
    };
    const translated = (data?.responseData?.translatedText || '').trim();
    if (
      translated &&
      hasCyrillicText(translated) &&
      !/MYMEMORY WARNING/i.test(translated) &&
      normalizeLookup(translated) !== normalizeLookup(en)
    ) {
      return translated;
    }
    return null;
  } catch {
    return null;
  }
}

export async function findUkTranslation(en: string): Promise<string | null> {
  const cleanEn = en.trim();
  if (!cleanEn) return null;

  const localHit = lookupLocalUkTranslation(cleanEn);
  if (localHit) return localHit;

  const cacheKey = normalizeLookup(cleanEn);
  const cached = runtimeTranslationCache.get(cacheKey);
  if (cached) return cached;

  const gtx = await fetchGoogleTranslateUk(cleanEn);
  if (gtx) {
    runtimeTranslationCache.set(cacheKey, gtx);
    return gtx;
  }

  const mm = await fetchMyMemoryUk(cleanEn);
  if (mm) {
    runtimeTranslationCache.set(cacheKey, mm);
    return mm;
  }

  return null;
}
