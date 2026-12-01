import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const GEMINI_MODEL = 'gemini-4-hydrogen';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

interface EnrichWordInput {
  id?: number;
  en: string;
  uk?: string;
}

interface EnrichedSynonymOutput {
  synonymEn: string;
  translationUk: string;
  nuanceUk: string;
}

interface EnrichedWordOutput {
  en: string;
  enNormalized: string;
  spellingWarning: string | null;
  uk: string;
  translationMatch: boolean;
  ipa: string;
  partOfSpeech: string;
  register: string;
  zipfScore: number;
  spokenUsage: 'щодня' | 'інколи' | 'рідше';
  topic: string;
  wordType: 'слово' | 'фразове дієслово' | 'ідіома' | 'сталий вираз' | 'розмовна фраза';
  level: 'A2' | 'B1' | 'B2' | 'C1';
  exampleEn: string;
  exampleUk: string;
  examples: Array<{ en: string; uk: string }>;
  collocations: string[];
  synonyms: EnrichedSynonymOutput[];
  antonyms: string[];
  similarMistakeUk: string;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '4mb' }));

  app.get('/api/ai/status', (_req, res) => {
    const aiConfigured = Boolean((process.env.GEMINI_API_KEY || '').trim());
    res.json({
      aiConfigured,
      model: aiConfigured ? GEMINI_MODEL : null,
      voiceAnalysisSupported: false,
    });
  });

  app.post('/api/ai/enrich-words', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'GEMINI_API_KEY не налаштовано на сервері. Скористайтеся автозаповненням словника.',
      });
      return;
    }

    const items = Array.isArray(req.body?.words) ? (req.body.words as EnrichWordInput[]) : [];
    const cleaned = items
      .filter((item) => item && typeof item.en === 'string' && item.en.trim().length > 0)
      .slice(0, 20);

    if (cleaned.length === 0) {
      res.status(400).json({ error: 'Передайте масив слів для перевірки та розширення.' });
      return;
    }

    try {
      const promptList = cleaned
        .map((w, idx) => `${idx + 1}. en: "${w.en.trim()}" | current_uk: "${(w.uk || '').trim()}"`)
        .join('\n');

      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: `Перевір і максимально розшир картку для кожного англійського слова чи виразу:
1. Уточни український переклад (uk).
2. Дай точну стандартну англійську транскрипцію IPA в слешах /.../ (без кирилиці).
3. Дай 3–5 справжніх розмовних і природних синонімів у полі synonyms (кожен: synonymEn, translationUk, nuanceUk — без заглушок!).
4. Дай 2–4 реальних антоніми у полі antonyms (якщо існують за змістом).
5. Дай 2 природні живі приклади речень у examples ({ en, uk }), а головний приклад продублюй в exampleEn / exampleUk.
6. Дай 3–4 часті словосполучення у collocations, типову помилку українців у similarMistakeUk, тему topic, wordType, partOfSpeech, register, zipfScore (1.5–7.0), spokenUsage.

Список:
${promptList}`,
        config: {
          systemInstruction:
            'Ти досвідчений викладач живої сучасної англійської мови для україномовної студентки. Завжди повертай точний JSON згідно зі схемою. У полі ipa обовʼязково давай стандартну англійську IPA-транскрипцію в слешах /.../. У полі synonyms ЗАВЖДИ давай від 3 до 5 справжніх англійських синонімів з українським перекладом і поясненням відтінку. У полі topic вибирай одну з тем: дім, їжа, покупки, робота, подорожі, здоров’я, емоції, стосунки, навчання, кіно та сценарії, йога, комунікація та аргументація.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              results: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    en: { type: Type.STRING },
                    enNormalized: { type: Type.STRING },
                    spellingWarning: { type: Type.STRING, nullable: true },
                    uk: { type: Type.STRING },
                    translationMatch: { type: Type.BOOLEAN },
                    ipa: { type: Type.STRING },
                    partOfSpeech: { type: Type.STRING },
                    register: { type: Type.STRING },
                    zipfScore: { type: Type.NUMBER },
                    spokenUsage: { type: Type.STRING },
                    topic: { type: Type.STRING },
                    wordType: { type: Type.STRING },
                    level: { type: Type.STRING },
                    exampleEn: { type: Type.STRING },
                    exampleUk: { type: Type.STRING },
                    examples: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          en: { type: Type.STRING },
                          uk: { type: Type.STRING },
                        },
                        required: ['en', 'uk'],
                      },
                    },
                    collocations: { type: Type.ARRAY, items: { type: Type.STRING } },
                    synonyms: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          synonymEn: { type: Type.STRING },
                          translationUk: { type: Type.STRING },
                          nuanceUk: { type: Type.STRING },
                        },
                        required: ['synonymEn', 'translationUk', 'nuanceUk'],
                      },
                    },
                    antonyms: { type: Type.ARRAY, items: { type: Type.STRING } },
                    similarMistakeUk: { type: Type.STRING },
                  },
                  required: [
                    'en',
                    'enNormalized',
                    'uk',
                    'translationMatch',
                    'ipa',
                    'partOfSpeech',
                    'register',
                    'zipfScore',
                    'spokenUsage',
                    'topic',
                    'wordType',
                    'level',
                    'exampleEn',
                    'exampleUk',
                    'examples',
                    'collocations',
                    'synonyms',
                    'antonyms',
                    'similarMistakeUk',
                  ],
                },
              },
            },
            required: ['results'],
          },
        },
      });

      const parsed = JSON.parse((response.text || '{"results":[]}').trim()) as {
        results?: EnrichedWordOutput[];
      };
      res.json({
        usedAi: true,
        model: GEMINI_MODEL,
        results: parsed.results || [],
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Помилка запиту до Gemini AI';
      console.error('Gemini enrich-words error:', err);
      res.status(502).json({ error: msg });
    }
  });

  app.post('/api/ai/audit-spoken-words', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({ error: 'GEMINI_API_KEY не налаштовано на сервері.' });
      return;
    }
    const words = Array.isArray(req.body?.words)
      ? (req.body.words as Array<{ en: string; uk?: string; zipfScore?: number }>).slice(0, 60)
      : [];
    if (words.length === 0) {
      res.json({ results: [] });
      return;
    }
    try {
      const listStr = words
        .map(
          (w, i) =>
            `${i + 1}. "${w.en}" — "${w.uk || ''}" (zipf: ${typeof w.zipfScore === 'number' ? w.zipfScore.toFixed(1) : '?'})`
        )
        .join('\n');

      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: `Перевір список слів для ЩОДЕННОЇ РОЗМОВНОЇ англійської мови:\n- action = "remove": якщо слово казкове, застаріле, вузько-побутове/дрібничкове (наприклад ogre, cymbals, bullfight, marmalade, alms, secession, poodle) і майже не вживається в живих сучасних розмовах.\n- action = "replace": якщо слово надто книжкове/офіційне, а в живій розмові зазвичай кажуть природніший вираз/фразове дієслово (наприклад eradicate -> get rid of / wipe out; scrutinize -> take a closer look at; comply with -> stick to / follow the rules; concede -> admit a point). Обов’язково вкажи replacementEn, replacementUk, replacementIpa.\n- action = "keep": якщо слово чи вираз корисні й регулярно звучать у живих розмовах, дискусіях, фільмах або роботі.\n\nСписок:\n${listStr}`,
        config: {
          systemInstruction:
            'Ти редактор розмовного словника сучасної живої англійської. Повертай лише реальні природні англійські відповідники і точний JSON за схемою.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              results: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    en: { type: Type.STRING },
                    action: { type: Type.STRING },
                    replacementEn: { type: Type.STRING, nullable: true },
                    replacementUk: { type: Type.STRING, nullable: true },
                    replacementIpa: { type: Type.STRING, nullable: true },
                    reasonUk: { type: Type.STRING },
                  },
                  required: ['en', 'action', 'reasonUk'],
                },
              },
            },
            required: ['results'],
          },
        },
      });
      const parsed = JSON.parse((response.text || '{"results":[]}').trim()) as {
        results?: Array<{
          en: string;
          action: 'keep' | 'replace' | 'remove';
          replacementEn?: string | null;
          replacementUk?: string | null;
          replacementIpa?: string | null;
          reasonUk: string;
        }>;
      };
      res.json({ usedAi: true, results: parsed.results || [] });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Помилка ШІ-аудиту';
      res.status(502).json({ error: msg });
    }
  });

  app.post('/api/ai/generate-passage', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({ error: 'GEMINI_API_KEY не налаштовано на сервері.' });
      return;
    }
    const words = Array.isArray(req.body?.words)
      ? (req.body.words as Array<{ en: string; uk: string }>).slice(0, 6)
      : [];
    const direction = req.body?.direction === 'en_to_uk' ? 'en_to_uk' : 'uk_to_en';
    const topic = String(req.body?.topic || 'Жива розмова та аргументація').trim();
    const rules = Array.isArray(req.body?.rules) ? (req.body.rules as string[]).slice(0, 5) : [];

    try {
      const wordListText = words.map((w) => `- "${w.en}" (${w.uk})`).join('\n');
      const rulesText = rules.length > 0 ? `\nПравила з фідбеку для вплетення: ${rules.join('; ')}` : '';
      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: `Створи зв’язний живий текст на тему "${topic}" (3–4 змістовні речення).
Напрямок: ${direction}.
ОБОВ’ЯЗКОВА УМОВА: Кожне слово з наведеного списку ПОВИННЕ бути реально й природно вплетене в контекст тексту (його український зміст має бути в textUk, а англійське слово або його точна форма — у idealEn/textEn). НІКОЛИ не додавай у текст дужок зі списком на кшталт "(Обов’язкові слова: ...)" і не згадуй штучні рівні мови!

Слова зі словника (використай 4–6 з них так, щоб вони реально були в реченнях):
${wordListText}${rulesText}`,
        config: {
          systemInstruction:
            'Ти автор реалістичних двомовних вправ на переклад. Текст українською повинен природно містити смисли потрібних слів, а англійський еталон idealEn має буквально використовувати ці англійські слова/вирази у живих реченнях без штучних рівневих тегів.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              titleUk: { type: Type.STRING },
              titleEn: { type: Type.STRING },
              textUk: { type: Type.STRING },
              textEn: { type: Type.STRING },
              idealEn: { type: Type.STRING },
              usedWords: { type: Type.ARRAY, items: { type: Type.STRING } },
              notesUk: { type: Type.STRING },
            },
            required: ['titleUk', 'titleEn', 'textUk', 'textEn', 'idealEn', 'usedWords', 'notesUk'],
          },
        },
      });
      const parsed = JSON.parse((response.text || '{}').trim()) as {
        titleUk?: string;
        titleEn?: string;
        textUk?: string;
        textEn?: string;
        idealEn?: string;
        usedWords?: string[];
        notesUk?: string;
      };
      const targetEn = String(parsed.idealEn || parsed.textEn || '').toLowerCase();
      const verifiedUsed = words
        .map((w) => w.en)
        .filter((en) => {
          const clean = en.toLowerCase().replace(/^to\s+/i, '').trim();
          const stem = clean.split(' ')[0]?.replace(/[^a-z]/g, '') || clean;
          return targetEn.includes(clean) || (stem.length >= 4 && targetEn.includes(stem));
        });

      res.json({
        titleUk: parsed.titleUk || topic,
        titleEn: parsed.titleEn || topic,
        textUk: String(parsed.textUk || '').replace(/\s*\(Обов’язкові слова:[^)]*\)/gi, ''),
        textEn: parsed.textEn || parsed.idealEn || '',
        idealEn: parsed.idealEn || parsed.textEn || '',
        usedWords: verifiedUsed.length > 0 ? verifiedUsed : parsed.usedWords || [],
        notesUk: parsed.notesUk || '',
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Помилка генерації тексту';
      res.status(502).json({ error: msg });
    }
  });

  app.post('/api/ai/check-translation', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({ error: 'GEMINI_API_KEY не налаштовано на сервері.' });
      return;
    }
    const sourceText = String(req.body?.sourceText || '');
    const userTranslation = String(req.body?.userTranslation || '');
    const idealEn = String(req.body?.idealEn || '');
    const disagreeReason = String(req.body?.disagreeReason || '');
    try {
      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: `Перевір переклад студентки.
Оригінал: ${sourceText}
Переклад користувачки: ${userTranslation}
${idealEn ? `Орієнтир: ${idealEn}` : ''}
${disagreeReason ? `Уточнення/заперечення студентки: ${disagreeReason}` : ''}
Розбий по реченнях і поясни українською, що добре, а де помилка (прийменники, артиклі, часи, порядок слів, точність лексики). Не пиши тегів рівня на кшталт C1/B2.`,
        config: {
          systemInstruction:
            'Ти точний і доброзичливий викладач англійської мови. Пояснюй конкретно й українською.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              overallSummaryUk: { type: Type.STRING },
              sentences: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    status: { type: Type.STRING },
                    original: { type: Type.STRING },
                    correction: { type: Type.STRING },
                    explanation_uk: { type: Type.STRING },
                    rule: { type: Type.STRING },
                    alternatives: { type: Type.ARRAY, items: { type: Type.STRING } },
                  },
                  required: ['status', 'original', 'correction', 'explanation_uk', 'rule', 'alternatives'],
                },
              },
            },
            required: ['overallSummaryUk', 'sentences'],
          },
        },
      });
      res.json(JSON.parse((response.text || '{}').trim()));
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Помилка перевірки перекладу';
      res.status(502).json({ error: msg });
    }
  });

  app.post('/api/ai/generate-question-drill', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({ error: 'GEMINI_API_KEY не налаштовано на сервері.' });
      return;
    }
    const words = Array.isArray(req.body?.words)
      ? (req.body.words as Array<{ en: string; uk: string }>).slice(0, 12)
      : [];
    const rules = Array.isArray(req.body?.rules) ? (req.body.rules as string[]).slice(0, 6) : [];

    try {
      const wordsStr = words.map((w) => `- "${w.en}" (${w.uk})`).join('\n');
      const rulesStr = rules.length > 0 ? `\nПравила з фідбеку: ${rules.join('; ')}` : '';
      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: `Створи рівно 6 різноманітних питальних речень українською для перекладу англійською (непрямі питання, заперечні питання, питання до підмета, прийменник у кінці, умовні питання, Present Perfect Continuous / Past Perfect).
КРИТИЧНА УМОВА: Кожне питання має містити у своєму змісті 1–2 слова/вирази зі списку словника нижче так, щоб переклад idealEn РЕАЛЬНО включав ті англійські слова, а promptUk природно передавав їх українською! У полі hintWords вкажи ТІЛЬКИ ті слова зі списку, які реально присутні у відповідному idealEn.

Словник:
${wordsStr}${rulesStr}`,
        config: {
          systemInstruction:
            'Завжди генеруй рівно 6 живих розмовних і продуманих запитань. Ніяких підказок у promptUk і жодних тегів рівнів C1/B2.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              items: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    promptUk: { type: Type.STRING },
                    hintWords: { type: Type.ARRAY, items: { type: Type.STRING } },
                    grammarFocusUk: { type: Type.STRING },
                    idealEn: { type: Type.STRING },
                    ruleUk: { type: Type.STRING },
                  },
                  required: ['id', 'promptUk', 'hintWords', 'grammarFocusUk', 'idealEn', 'ruleUk'],
                },
              },
            },
            required: ['items'],
          },
        },
      });
      const parsed = JSON.parse((response.text || '{"items":[]}').trim()) as {
        items?: Array<{
          id: string;
          promptUk: string;
          hintWords: string[];
          grammarFocusUk: string;
          idealEn: string;
          ruleUk: string;
        }>;
      };
      const verifiedItems = (parsed.items || []).map((it, idx) => {
        const lowerIdeal = (it.idealEn || '').toLowerCase();
        const realHints = (it.hintWords || []).filter((hw) => {
          const clean = hw.toLowerCase().replace(/^to\s+/i, '').trim();
          const stem = clean.split(' ')[0]?.replace(/[^a-z]/g, '') || clean;
          return lowerIdeal.includes(clean) || (stem.length >= 4 && lowerIdeal.includes(stem));
        });
        return {
          ...it,
          id: it.id || `ai_q_${idx + 1}`,
          hintWords: realHints,
        };
      });
      res.json({ items: verifiedItems });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Помилка генерації питань';
      res.status(502).json({ error: msg });
    }
  });

  app.post('/api/ai/check-question', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({ error: 'GEMINI_API_KEY не налаштовано на сервері.' });
      return;
    }
    const promptUk = String(req.body?.promptUk || '');
    const userAnswer = String(req.body?.userAnswer || '');
    const idealEn = String(req.body?.idealEn || '');
    const grammarFocusUk = String(req.body?.grammarFocusUk || '');

    try {
      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: `Перевір переклад питального речення.\nУкраїнське питання: ${promptUk}\nВідповідь студентки: ${userAnswer}\nЕталон: ${idealEn}\nФокус: ${grammarFocusUk}`,
        config: {
          systemInstruction:
            'Оціни граматику, порядок слів у питанні, прийменники й природність. Якщо варіант студентки інший, але граматично точний і природний — зарахуй isCorrect=true.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              isCorrect: { type: Type.BOOLEAN },
              correctedEn: { type: Type.STRING },
              explanationUk: { type: Type.STRING },
              ruleUk: { type: Type.STRING },
              alternatives: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: ['isCorrect', 'correctedEn', 'explanationUk', 'ruleUk', 'alternatives'],
          },
        },
      });
      res.json(JSON.parse((response.text || '{}').trim()));
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Помилка перевірки питання';
      res.status(502).json({ error: msg });
    }
  });

  interface TedItemPayload {
    id: string;
    kind: 'article' | 'talk';
    title: string;
    titleUk?: string;
    summaryUk: string;
    author: string;
    url: string;
    publishedAt?: string;
    categoryLabel: string;
    viewsCount?: number;
    durationMin?: number;
  }

  const tedCache = new Map<string, { expiresAt: number; items: TedItemPayload[]; source: 'live' | 'fallback' }>();

  function decodeHtmlEntities(input: string): string {
    return input
      .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
      .replace(/&#(\d+);/g, (_m, dec) => String.fromCharCode(Number(dec)))
      .replace(/&#x([0-9a-f]+);/gi, (_m, hex) => String.fromCharCode(parseInt(hex, 16)))
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#039;|&apos;/g, "'")
      .replace(/&nbsp;/g, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  const TED_CATEGORY_CONFIG: Record<string, { label: string; rssUrl?: string; includePopularTalks?: boolean }> = {
    all: {
      label: 'Популярне на TED',
      rssUrl: 'https://www.ted.com/ideas/feed/',
      includePopularTalks: true,
    },
    'we-humans': {
      label: 'Психологія та люди',
      rssUrl: 'https://www.ted.com/ideas/category/we-humans/feed/',
    },
    'arts-design': {
      label: 'Творчість і мистецтво',
      rssUrl: 'https://www.ted.com/ideas/category/arts-design/feed/',
    },
    business: {
      label: 'Робота й лідерство',
      rssUrl: 'https://www.ted.com/ideas/category/business/feed/',
    },
    science: {
      label: 'Наука й мислення',
      rssUrl: 'https://www.ted.com/ideas/category/science/feed/',
    },
    popular: {
      label: 'Популярні виступи TED',
      includePopularTalks: true,
    },
  };

  const VERIFIED_TED_FALLBACK: TedItemPayload[] = [
    {
      id: 'ted-fallback-1',
      kind: 'article',
      title: '6 ways to give that aren’t about money',
      titleUk: '6 способів ділитися, які не стосуються грошей',
      summaryUk: 'Як увага, вміння знайомити людей, передача знань і щира гостинність створюють сильний ефект довіри.',
      author: 'Chris Anderson',
      url: 'https://www.ted.com/ideas/6-ways-to-give-that-arent-about-money/',
      categoryLabel: 'Психологія та люди',
    },
    {
      id: 'ted-fallback-2',
      kind: 'article',
      title: 'A smart way to handle anxiety — courtesy of soccer great Lionel Messi',
      titleUk: 'Розумний спосіб впоратися з тривогою — приклад Ліонеля Мессі',
      summaryUk: 'Як перетворити тиск і хвилювання на спокійне сканування ситуації замість зациклення на помилках.',
      author: 'TED Ideas',
      url: 'https://www.ted.com/ideas/how-to-handle-anxiety-lionel-messi/',
      categoryLabel: 'Психологія та люди',
    },
    {
      id: 'ted-fallback-3',
      kind: 'article',
      title: 'Let’s stop calling them “soft skills” — and call them “real skills” instead',
      titleUk: 'Досить називати це «м’якими навичками» — це справжні базові навички',
      summaryUk: 'Чому емпатія, ясність у спілкуванні та відповідальність вирішують більше, ніж суха технічна експертиза.',
      author: 'Seth Godin',
      url: 'https://www.ted.com/ideas/soft-skills-and-real-skills/',
      categoryLabel: 'Робота й лідерство',
    },
    {
      id: 'ted-fallback-4',
      kind: 'talk',
      title: 'How to rewire your brain — and find your flow',
      titleUk: 'Як переналаштувати мозок і увійти у стан потоку',
      summaryUk: 'Нейробіологиня Хезер Берлін пояснює, як працює увага в момент глибокої творчості та як зняти внутрішній блок.',
      author: 'Heather Berlin',
      url: 'https://www.ted.com/talks/heather_berlin_how_to_rewire_your_brain_and_find_your_flow',
      categoryLabel: 'Популярні виступи TED',
      viewsCount: 867608,
      durationMin: 14,
    },
  ];

  async function fetchTedRssArticles(rssUrl: string, fallbackCategoryLabel: string): Promise<TedItemPayload[]> {
    const resp = await fetch(rssUrl, {
      headers: { 'User-Agent': 'RytmDnya/1.0 (+https://www.ted.com)' },
      signal: AbortSignal.timeout(7000),
    });
    if (!resp.ok) throw new Error(`TED RSS ${resp.status}`);
    const xml = await resp.text();
    const matches = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].slice(0, 8);
    const items: TedItemPayload[] = [];
    for (let idx = 0; idx < matches.length; idx += 1) {
      const block = matches[idx][1];
      const title = decodeHtmlEntities(block.match(/<title>([\s\S]*?)<\/title>/)?.[1] || '');
      const rawLink = (block.match(/<link>([\s\S]*?)<\/link>/)?.[1] || '').trim();
      const url = rawLink.startsWith('https://ideas.ted.com/')
        ? rawLink.replace('https://ideas.ted.com/', 'https://www.ted.com/ideas/')
        : rawLink;
      if (!title || !url.startsWith('https://www.ted.com/')) continue;

      const author = decodeHtmlEntities(block.match(/<dc:creator>([\s\S]*?)<\/dc:creator>/)?.[1] || 'TED Ideas');
      const pubDate = (block.match(/<pubDate>([\s\S]*?)<\/pubDate>/)?.[1] || '').trim();
      const rawDesc = decodeHtmlEntities(block.match(/<description>([\s\S]*?)<\/description>/)?.[1] || '');
      const cats = [...block.matchAll(/<category>([\s\S]*?)<\/category>/g)]
        .map((c) => decodeHtmlEntities(c[1]))
        .filter((c) => c && !['advice', 'blog', 'book excerpt'].includes(c.toLowerCase()));

      items.push({
        id: `ted-idea-${idx}-${url.slice(-24)}`,
        kind: 'article',
        title,
        summaryUk: rawDesc.length > 220 ? `${rawDesc.slice(0, 217)}...` : rawDesc,
        author: author || 'TED Ideas',
        url,
        publishedAt: pubDate ? pubDate.slice(0, 16) : undefined,
        categoryLabel: cats[0] || fallbackCategoryLabel,
      });
    }
    return items;
  }

  async function fetchPopularTedTalks(): Promise<TedItemPayload[]> {
    const resp = await fetch('https://www.ted.com/talks?sort=popular', {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; RytmDnya/1.0)' },
      signal: AbortSignal.timeout(7000),
    });
    if (!resp.ok) throw new Error(`TED talks ${resp.status}`);
    const html = await resp.text();
    const match = html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
    if (!match) return [];
    const parsed = JSON.parse(match[1]) as {
      props?: {
        pageProps?: {
          talks?: Array<{
            id?: string;
            title?: string;
            presenterDisplayName?: string;
            canonicalUrl?: string;
            viewedCount?: number;
            duration?: number;
            publishedAt?: string;
            topics?: { nodes?: Array<{ name?: string }> };
          }>;
        };
      };
    };
    const rawTalks = parsed.props?.pageProps?.talks || [];
    return rawTalks
      .filter((t) => t.title && t.canonicalUrl && t.canonicalUrl.startsWith('https://www.ted.com/'))
      .sort((a, b) => (b.viewedCount || 0) - (a.viewedCount || 0))
      .slice(0, 8)
      .map((t, idx) => {
        const topics = (t.topics?.nodes || []).map((n) => n.name).filter(Boolean).slice(0, 3);
        const mins = t.duration ? Math.max(1, Math.round(t.duration / 60)) : undefined;
        return {
          id: `ted-talk-${t.id || idx}`,
          kind: 'talk' as const,
          title: t.title || '',
          summaryUk:
            topics.length > 0
              ? `Популярний виступ TED на тему: ${topics.join(', ')}.`
              : 'Популярний виступ на TED.com із транскриптом для читання.',
          author: t.presenterDisplayName || 'TED Speaker',
          url: t.canonicalUrl || 'https://www.ted.com/talks',
          publishedAt: t.publishedAt ? t.publishedAt.slice(0, 10) : undefined,
          categoryLabel: topics[0] || 'Популярні виступи TED',
          viewsCount: t.viewedCount || undefined,
          durationMin: mins,
        };
      });
  }

  async function localizeTedItemsToUkrainian(items: TedItemPayload[]): Promise<TedItemPayload[]> {
    const ai = getGeminiClient();
    if (!ai || items.length === 0) return items;
    try {
      const compact = items.map((it, idx) => ({
        idx,
        title: it.title,
        summary: it.summaryUk,
        kind: it.kind,
      }));
      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: `Переклади заголовки і зроби лаконічний (1–2 речення) живий анонс українською для кожної рекомендації з TED.com:\n${JSON.stringify(compact)}`,
        config: {
          systemInstruction:
            'Ти редактор українського дайджесту TED. Перекладай точно, природно й без канцеляриту.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              items: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    idx: { type: Type.NUMBER },
                    titleUk: { type: Type.STRING },
                    summaryUk: { type: Type.STRING },
                  },
                  required: ['idx', 'titleUk', 'summaryUk'],
                },
              },
            },
            required: ['items'],
          },
        },
      });
      const parsed = JSON.parse((response.text || '{"items":[]}').trim()) as {
        items?: Array<{ idx: number; titleUk: string; summaryUk: string }>;
      };
      const byIdx = new Map((parsed.items || []).map((x) => [x.idx, x]));
      return items.map((it, idx) => {
        const loc = byIdx.get(idx);
        if (!loc) return it;
        return {
          ...it,
          titleUk: loc.titleUk || it.titleUk,
          summaryUk: loc.summaryUk || it.summaryUk,
        };
      });
    } catch {
      return items;
    }
  }

  app.get('/api/ted/recommendations', async (req, res) => {
    const rawCategory = String(req.query?.category || 'all').trim();
    const category = TED_CATEGORY_CONFIG[rawCategory] ? rawCategory : 'all';
    const forceRefresh = req.query?.refresh === '1';

    const cached = tedCache.get(category);
    if (!forceRefresh && cached && cached.expiresAt > Date.now()) {
      res.json({
        category,
        source: cached.source,
        items: cached.items,
      });
      return;
    }

    const cfg = TED_CATEGORY_CONFIG[category];
    try {
      const [articles, talks] = await Promise.all([
        cfg.rssUrl ? fetchTedRssArticles(cfg.rssUrl, cfg.label) : Promise.resolve([]),
        cfg.includePopularTalks ? fetchPopularTedTalks() : Promise.resolve([]),
      ]);

      let combined: TedItemPayload[] = [];
      if (category === 'all') {
        combined = [...articles.slice(0, 6), ...talks.slice(0, 4)];
      } else if (category === 'popular') {
        combined = talks.slice(0, 8);
      } else {
        combined = articles.slice(0, 8);
      }

      if (combined.length === 0) {
        res.json({
          category,
          source: 'fallback',
          items: VERIFIED_TED_FALLBACK,
        });
        return;
      }

      const localized = await localizeTedItemsToUkrainian(combined);
      tedCache.set(category, {
        expiresAt: Date.now() + 30 * 60 * 1000,
        items: localized,
        source: 'live',
      });
      res.json({
        category,
        source: 'live',
        items: localized,
      });
    } catch (err) {
      console.error('TED fetch error:', err);
      res.json({
        category,
        source: 'fallback',
        items: VERIFIED_TED_FALLBACK,
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.use((_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
