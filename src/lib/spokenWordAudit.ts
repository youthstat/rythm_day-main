import type { WordItem } from '../types/app.ts';
import { canonicalWordKey } from './tutorFeedbackParser.ts';

export type SpokenAuditAction = 'replace' | 'remove';

export interface SpokenAuditSuggestion {
  wordId: number;
  en: string;
  uk: string;
  action: SpokenAuditAction;
  replacementEn?: string;
  replacementUk?: string;
  replacementIpa?: string;
  replacementPartOfSpeech?: string;
  reasonUk: string;
  zipfScore: number | null;
  source: 'curated' | 'ai' | 'frequency';
}

interface CuratedReplacementRule {
  replacementEn: string;
  replacementUk: string;
  replacementIpa: string;
  replacementPartOfSpeech: string;
  reasonUk: string;
}

export const SPOKEN_CURATED_REPLACEMENTS: Record<string, CuratedReplacementRule> = {
  eradicate: {
    replacementEn: 'get rid of / wipe out',
    replacementUk: 'позбутися, остаточно прибрати',
    replacementIpa: '/ɡet rɪd əv/',
    replacementPartOfSpeech: 'фразове дієслово',
    reasonUk: '«Eradicate» звучить офіційно-медично (про хвороби); у живій мові кажуть «get rid of» або «wipe out».',
  },
  scrutinize: {
    replacementEn: 'take a closer look at',
    replacementUk: 'уважно придивитися, ретельно перевірити',
    replacementIpa: '/teɪk ə ˈkloʊsər lʊk æt/',
    replacementPartOfSpeech: 'розмовна фраза',
    reasonUk: '«Scrutinize» частіше трапляється в пресі та звітах; у розмові природніше «take a closer look at» або «look closely at».',
  },
  'comply with': {
    replacementEn: 'stick to / follow the rules',
    replacementUk: 'дотримуватися (правил), триматися чогось',
    replacementIpa: '/stɪk tuː/',
    replacementPartOfSpeech: 'фразове дієслово',
    reasonUk: '«Comply with» — офіційно-юридичний зворот; у повсякденній мові вживають «follow the rules» або «stick to».',
  },
  concede: {
    replacementEn: 'admit a point / grant someone that',
    replacementUk: 'визнати слушність, погодитися в чомусь',
    replacementIpa: '/ədˈmɪt ə pɔɪnt/',
    replacementPartOfSpeech: 'розмовна фраза',
    reasonUk: 'Замість книжного «concede» у живих дебатах частіше кажуть «admit a point» або «I’ll give you that».',
  },
  'concede point': {
    replacementEn: 'admit a point / grant that',
    replacementUk: 'визнати аргумент, погодитися з точкою зору',
    replacementIpa: '/ədˈmɪt ə pɔɪnt/',
    replacementPartOfSpeech: 'розмовна фраза',
    reasonUk: '«Admit a point» / «grant that» звучать набагато живіше в усній дискусії.',
  },
  outmaneuver: {
    replacementEn: 'outsmart / stay one step ahead of',
    replacementUk: 'перехитрити, бути на крок попереду',
    replacementIpa: '/ˌaʊtˈsmɑːrt/',
    replacementPartOfSpeech: 'дієслово',
    reasonUk: '«Outmaneuver» — переважно політичний/історичний термін; у розмові природніше «outsmart» або «stay one step ahead».',
  },
  rebuttal: {
    replacementEn: 'comeback / pushback',
    replacementUk: 'відповідь-заперечення, контраргумент',
    replacementIpa: '/ˈkʌmbæk/',
    replacementPartOfSpeech: 'іменник',
    reasonUk: '«Rebuttal» — суто офіційні дебати/суди; у жвавій розмові кажуть «pushback» або «counterargument».',
  },
  coercion: {
    replacementEn: 'pressure / forcing someone',
    replacementUk: 'тиск, примус',
    replacementIpa: '/ˈpreʃər/',
    replacementPartOfSpeech: 'іменник',
    reasonUk: '«Coercion» — юридичний термін; у щоденному спілкуванні кажуть «pressure» або «forcing someone».',
  },
  stagnate: {
    replacementEn: 'hit a plateau / get stuck in a rut',
    replacementUk: 'тупцювати на місці, застрягти без розвитку',
    replacementIpa: '/hɪt ə plæˈtoʊ/',
    replacementPartOfSpeech: 'сталий вираз',
    reasonUk: 'Замість абстрактного «stagnate» носії у розмові кажуть «hit a plateau» або «get stuck in a rut».',
  },
  stagnation: {
    replacementEn: 'being stuck in a rut',
    replacementUk: 'застій, відсутність руху вперед',
    replacementIpa: '/stʌk ɪn ə rʌt/',
    replacementPartOfSpeech: 'розмовна фраза',
    reasonUk: '«Stuck in a rut» або «hitting a plateau» звучать природніше за формальне «stagnation».',
  },
  interdependent: {
    replacementEn: 'depend on each other / tied together',
    replacementUk: 'залежати одне від одного, бути пов’язаними',
    replacementIpa: '/dɪˈpend ɒn iːtʃ ˈʌðər/',
    replacementPartOfSpeech: 'розмовна фраза',
    reasonUk: 'У живій мові рідко вживають «interdependent» — природніше «depend on each other».',
  },
  unforeseeable: {
    replacementEn: 'hard to see coming / out of the blue',
    replacementUk: 'несподіваний, те, що важко передбачити',
    replacementIpa: '/aʊt əv ðə bluː/',
    replacementPartOfSpeech: 'розмовна фраза',
    reasonUk: '«Unforeseeable» звучить як рядок із договору; у розмові кажуть «unpredictable» або «out of the blue».',
  },
  unapproachable: {
    replacementEn: 'hard to talk to / stand-offish',
    replacementUk: 'замкнений, з ким важко заговорити',
    replacementIpa: '/hɑːrd tuː tɔːk tuː/',
    replacementPartOfSpeech: 'розмовна фраза',
    reasonUk: '«Hard to talk to» звучить значно природніше в живому описі людей.',
  },
  unquestioning: {
    replacementEn: 'blind / without thinking twice',
    replacementUk: 'сліпий, не замислюючись',
    replacementIpa: '/blaɪnd/',
    replacementPartOfSpeech: 'розмовна фраза',
    reasonUk: 'У розмові частіше кажуть «follow blindly» або «without thinking twice», ніж «unquestioning».',
  },
  detrimental: {
    replacementEn: 'harmful / do real damage to',
    replacementUk: 'шкідливий, такий, що шкодить',
    replacementIpa: '/ˈhɑːrmfəl/',
    replacementPartOfSpeech: 'прикметник',
    reasonUk: '«Detrimental» — суто академічне слово; у живій мові кажуть «harmful» або «bad for».',
  },
  mitigate: {
    replacementEn: 'soften / tone down / ease',
    replacementUk: 'пом’якшити, послабити',
    replacementIpa: '/ˈsɒfən/',
    replacementPartOfSpeech: 'дієслово',
    reasonUk: '«Mitigate» — офіційний/корпоративний стиль; у розмові кажуть «ease», «soften» або «tone down».',
  },
  deter: {
    replacementEn: 'hold someone back / put someone off',
    replacementUk: 'відлякати, відбити бажання, стримати',
    replacementIpa: '/pʊt ˈsʌmwʌn ɒf/',
    replacementPartOfSpeech: 'фразове дієслово',
    reasonUk: 'У розмові природніше «put someone off» або «scare someone away», ніж офіційне «deter».',
  },
  condone: {
    replacementEn: 'let something slide / look the other way',
    replacementUk: 'закривати очі, потурати',
    replacementIpa: '/let ˈsʌmθɪŋ slaɪd/',
    replacementPartOfSpeech: 'розмовна фраза',
    reasonUk: '«Condone» здебільшого офіційне; у живій мові кажуть «let it slide» або «turn a blind eye to».',
  },
  equivocal: {
    replacementEn: 'mixed / vague / hard to pin down',
    replacementUk: 'розмитий, неоднозначний',
    replacementIpa: '/veɪɡ/',
    replacementPartOfSpeech: 'прикметник',
    reasonUk: '«Equivocal» — рідкісне книжне слово; у мові вживають «vague», «mixed» або «unclear».',
  },
  scrupulous: {
    replacementEn: 'detail-oriented / super careful',
    replacementUk: 'дуже уважний до дрібниць, ретельний',
    replacementIpa: '/ˈsuːpər ˈkerfəl/',
    replacementPartOfSpeech: 'розмовна фраза',
    reasonUk: '«Scrupulous» у щоденній мові майже не звучить; краще «detail-oriented» або «super careful».',
  },
  discrepancy: {
    replacementEn: 'mismatch / gap',
    replacementUk: 'розбіжність, нестиковка',
    replacementIpa: '/ˈmɪsmætʃ/',
    replacementPartOfSpeech: 'іменник',
    reasonUk: '«Mismatch» або «gap» звучать живо й природно без канцеляриту «discrepancy».',
  },
  pervasive: {
    replacementEn: 'everywhere / widespread',
    replacementUk: 'повсюдний, скрізь присутній',
    replacementIpa: '/ˈwaɪdspred/',
    replacementPartOfSpeech: 'прикметник',
    reasonUk: '«Widespread» / «everywhere» значно природніші для усної мови.',
  },
  'admissions committee': {
    replacementEn: 'selection panel / admissions team',
    replacementUk: 'відбіркова комісія, журі',
    replacementIpa: '/sɪˈlekʃən ˈpænl/',
    replacementPartOfSpeech: 'словосполучення',
    reasonUk: 'Для живих розмов про навчання або проєкти зручно також мати вираз «selection panel».',
  },
  flourishing: {
    replacementEn: 'thriving / doing great',
    replacementUk: 'успішний, процвітаючий',
    replacementIpa: '/ˈθraɪvɪŋ/',
    replacementPartOfSpeech: 'прикметник',
    reasonUk: 'У живій англійській частіше кажуть «thriving» або «doing great».',
  },
  prosperity: {
    replacementEn: 'well-being / financial stability',
    replacementUk: 'добробут, стабільність',
    replacementIpa: '/wel ˈbiːɪŋ/',
    replacementPartOfSpeech: 'іменник',
    reasonUk: '«Well-being» чи «good standard of living» звучать природніше в побутовій розмові.',
  },
  'by virtue of': {
    replacementEn: 'thanks to / simply because of',
    replacementUk: 'завдяки, просто через те що',
    replacementIpa: '/θæŋks tuː/',
    replacementPartOfSpeech: 'розмовна фраза',
    reasonUk: '«By virtue of» — юридичний зворот; у мові краще «thanks to» або «because of».',
  },
};

export const SPOKEN_CURATED_REMOVALS: Record<string, string> = {
  ogre: 'Казковий персонаж із фільму (Shrek) — у повсякденній англійській майже не вживається.',
  'puss in boots': 'Власна назва казкового персонажа — не потрібна у словнику розмовної мови.',
  'fairy godmother': 'Казковий персонаж — рідко використовується в живих розмовах.',
  poodle: 'Вузька назва породи собаки зі старої гри — рідко потрібна щодня.',
  cymbals: 'Оркестровий інструмент зі старої гри — дуже рідкісне слово.',
  'cymbals (in orchestra)': 'Оркестровий інструмент — майже не вживається у щоденному спілкуванні.',
  bullfight: 'Специфічний термін (корида) — майже не трапляється в побутовій мові.',
  'bullfight (spanish: corrida)': 'Специфічний термін (корида) — зайвий у розмовному словнику.',
  marmalade: 'Дуже вузьке слово (апельсиновий джем), у розмові зазвичай кажуть «jam».',
  'marmalade (orange jam)': 'Дуже вузьке слово — у повсякденній мові зазвичай достатньо «jam».',
  glacier: 'Географічний термін (льодовик) — рідко трапляється у щоденних розмовах.',
  arctic: 'Географічна назва — не є розмовним виразом для щоденної практики.',
  'arctic (north, polar bears)': 'Географічна назва зі старої гри — не потрібна у розмовному списку.',
  antarctica: 'Географічна назва — рідко потребує окремого вивчення як розмовне слово.',
  'antarctica (south, penguins)': 'Географічна назва зі старої гри — зайва в активному списку.',
  'polar bear': 'Назва тварини зі старої гри — не дає розмовної користі.',
  volcano: 'Шкільне географічне слово — майже не використовується в розмовах.',
  'volcano / volcanoes': 'Шкільне географічне слово — рідко потрібне у щоденному спілкуванні.',
  pomegranate: 'Назва конкретного фрукта зі старої гри — надто вузькоспеціальна.',
  lantern: 'Рідкісний предмет побуту — у сучасній мові зазвичай кажуть «flashlight».',
  compass: 'Специфічний предмет зі старої гри — майже не вживається в діалогах.',
  telescope: 'Вузьке слово зі старої гри — рідко трапляється в живих розмовах.',
  'vinyl record': 'Предмет зі старої гри — вузька тема, не пріоритет для розмовної мови.',
  'flying car': 'Словосполучення з гри — не потрібне як окрема одиниця словника.',
  alms: 'Застаріле книжне слово («милостиня») — у сучасній англійській кажуть «charity» або «donations».',
  'subsistence farming': 'Підручниковий економічний термін — майже не трапляється в живій розмові.',
  secession: 'Вузький політологічний термін (сецесія) — не потрібен у розмовному запасі.',
  conscription: 'Офіційний військовий термін — у розмові зазвичай кажуть «the draft».',
  coup: 'Вузький політичний термін — рідко вживається в щоденному спілкуванні.',
  'crown oneself': 'Історичний вираз про Наполеона — не використовується у живій мові.',
  'prima donna': 'Італізм із теми оперного фантому — рідко звучить у звичайній розмові.',
  'gallows humor': 'Специфічний вираз («чорний гумор» частіше кажуть «dark humor»).',
  "maslow's hierarchy of needs": 'Психологічний термін із підручника — не розмовна лексика.',
  'scrap metal': 'Вузьке технічне слово («металобрухт») — не пріоритет для щоденної мови.',
  'consular fee': 'Бюрократичний термін — трапляється лише при оформленні візи.',
  'knight in shining armour': 'Книжне кліше з казок — у живій мові практично не використовується.',
  stepmother: 'Базове слово зі старої казки — не потребує активного повторення.',
  'single-income family': 'Соціологічний канцеляризм — рідко звучить у вільній розмові.',
  'unpaid care work': 'Академічний/соціологічний термін — у розмові говорять простіше.',
  'obedient / obedience': 'Рідше слово, у розмові природніше «follow orders» / «listen to someone».',
  'self-censorship': 'Публіцистичний термін, у повсякденній мові вживається рідко.',
  wizard: 'Казковий персонаж (чарівник) — майже не вживається у звичайній розмові.',
  witch: 'Казковий персонаж — рідко трапляється у щоденному спілкуванні.',
  dragon: 'Казкова істота — не пріоритет для щоденного розмовного словника.',
  goblin: 'Казковий персонаж — не вживається у побутовій англійській.',
  fairy: 'Казковий персонаж — рідко потрібне у щоденній мові.',
  unicorn: 'Казкова істота — рідкісне слово поза вузьким контекстом.',
  'magic wand': 'Казковий предмет — майже не використовується в розмовах.',
};

function normalizeAuditKey(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/’/g, "'")
    .replace(/\([^)]*\)/g, '')
    .replace(/^(?:to|a|an|the)\s+/i, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function auditSpokenWordsLocally(words: WordItem[]): {
  items: SpokenAuditSuggestion[];
  summaryUk: string;
} {
  const items: SpokenAuditSuggestion[] = [];
  const seenIds = new Set<number>();

  for (const w of words) {
    if (seenIds.has(w.id)) continue;
    const rawKey = normalizeAuditKey(w.en);
    const canonKey = canonicalWordKey(w.en);

    // 1) Check curated removals
    const removeReason =
      SPOKEN_CURATED_REMOVALS[rawKey] || SPOKEN_CURATED_REMOVALS[canonKey];
    if (removeReason) {
      seenIds.add(w.id);
      items.push({
        wordId: w.id,
        en: w.en,
        uk: w.uk,
        action: 'remove',
        reasonUk: removeReason,
        zipfScore: w.zipfScore,
        source: 'curated',
      });
      continue;
    }

    // 2) Check curated spoken replacements
    const replaceRule =
      SPOKEN_CURATED_REPLACEMENTS[rawKey] || SPOKEN_CURATED_REPLACEMENTS[canonKey];
    if (replaceRule) {
      seenIds.add(w.id);
      items.push({
        wordId: w.id,
        en: w.en,
        uk: w.uk,
        action: 'replace',
        replacementEn: replaceRule.replacementEn,
        replacementUk: replaceRule.replacementUk,
        replacementIpa: replaceRule.replacementIpa,
        replacementPartOfSpeech: replaceRule.replacementPartOfSpeech,
        reasonUk: replaceRule.reasonUk,
        zipfScore: w.zipfScore,
        source: 'curated',
      });
      continue;
    }

    // 3) Heuristic for rare single-word formal/bookish entries
    const cleanNoTo = w.en.trim().replace(/^to\s+/i, '');
    const isSingleWord = !cleanNoTo.includes(' ');
    if (
      isSingleWord &&
      typeof w.zipfScore === 'number' &&
      w.zipfScore > 0 &&
      w.zipfScore < 2.85 &&
      w.frequencyLabel === 'Рідко'
    ) {
      seenIds.add(w.id);
      items.push({
        wordId: w.id,
        en: w.en,
        uk: w.uk,
        action: 'remove',
        reasonUk: `Дуже низька частотність у живій мові (Zipf ${w.zipfScore.toFixed(1)}) — слово майже не трапляється у щоденному спілкуванні.`,
        zipfScore: w.zipfScore,
        source: 'frequency',
      });
    }
  }

  const removeCount = items.filter((i) => i.action === 'remove').length;
  const replaceCount = items.filter((i) => i.action === 'replace').length;

  return {
    items,
    summaryUk:
      items.length === 0
        ? 'Усі слова у твоєму словнику живі й корисні для розмовної англійської!'
        : `Знайдено ${items.length} позицій для очищення або розмовної заміни: ${replaceCount} замін на природні вирази та ${removeCount} рідкісних/нерозмовних слів для видалення.`,
  };
}
