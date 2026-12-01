import React, { useMemo, useState } from 'react';
import { apiFetch, speakEnglishWord } from '../lib/api.ts';
import {
  CheckCircle2,
  Compass,
  FileCheck2,
  History,
  Layers,
  RotateCcw,
  Sparkles,
  Volume2,
} from 'lucide-react';

export type SpecializedTrainerId =
  | 'articles'
  | 'past_story'
  | 'to_be_not'
  | 'verb_pairs'
  | 'prepositions'
  | 'c1_inversion_clefts'
  | 'c1_mixed_unreal'
  | 'c1_participles_modals';

interface SpecializedGrammarTrainersProps {
  accent: 'US' | 'UK';
  completedRuleIds: string[];
  onRefresh: () => void;
  initialTrainer?: SpecializedTrainerId;
}

interface TrainerDrill {
  id: string;
  tag: string;
  promptUk: string;
  sentenceEn: string;
  options?: string[];
  correct: string;
  accepted?: string[];
  explanationUk: string;
  spokenSentenceEn: string;
}

const TRAINER_TABS: Array<{
  id: SpecializedTrainerId;
  ruleId: string;
  shortLabel: string;
  titleUk: string;
  subtitleUk: string;
}> = [
  {
    id: 'articles',
    ruleId: 'trainer-articles',
    shortLabel: '1. Артиклі (a/an/the/Ø)',
    titleUk: 'Блок правил і тренажер на артиклі (a / an / the / Ø)',
    subtitleUk: 'Країни, інституції, абстрактні поняття, узагальнення й винятки без зайвого "the".',
  },
  {
    id: 'past_story',
    ruleId: 'trainer-past-story',
    shortLabel: '2. Past Simple + V2',
    titleUk: 'Тренажер збереження Past Simple у розповіді історій та неправильних дієслів',
    subtitleUk: 'Швидка перевірка V1→V2 + утримання минулого часу та розрізнення підступних пар (lay/lie, rise/raise).',
  },
  {
    id: 'to_be_not',
    ruleId: 'trainer-to-be-not',
    shortLabel: '3. «to be» і «not»',
    titleUk: 'Блок відпрацювання «to be», заперечень «not» та інверсійних заперечень',
    subtitleUk: "I'm not sure, grades were cancelled, neither/nor, hardly any без подвійного заперечення.",
  },
  {
    id: 'verb_pairs',
    ruleId: 'trainer-verb-pairs',
    shortLabel: '4. Точні пари слів',
    titleUk: 'Модуль точних пар дієслів та лексичних пасток (abolish/eradicate · imply/infer · affect/effect)',
    subtitleUk: 'Контрастні вправи за фідбеком репетитора й точністю слововживання.',
  },
  {
    id: 'prepositions',
    ruleId: 'trainer-prepositions',
    shortLabel: '5. Прийменники',
    titleUk: 'Тренажер фіксованих прийменників (depend on · comply with · attribute to · enter Ø)',
    subtitleUk: 'Зв’язки дієслово/прикметник + прийменник, де український переклад найчастіше підводить.',
  },
  {
    id: 'c1_inversion_clefts',
    ruleId: 'trainer-c1-inversion-clefts',
    shortLabel: '6. Інверсія та Cleft',
    titleUk: 'Риторична точність: Інверсія (Not only · No sooner · Only after) та Cleft Sentences',
    subtitleUk: 'Складний порядок слів у дебатах, есе та підсиленні аргументів без кальки «That what».',
  },
  {
    id: 'c1_mixed_unreal',
    ruleId: 'trainer-c1-mixed-unreal',
    shortLabel: '7. Умовні і Subjunctive',
    titleUk: 'Змішані умовні, інверсія (Had I / Were it not) та Unreal Past / Subjunctive',
    subtitleUk: 'Комбінація минулої умови й теперішнього наслідку, I’d rather you + Past, It’s high time + Past.',
  },
  {
    id: 'c1_participles_modals',
    ruleId: 'trainer-c1-participles-modals',
    shortLabel: '8. Дієприкметники, пасив і модальність',
    titleUk: 'Participle Clauses, безособовий пасив (is thought to have), needn’t have vs Albeit',
    subtitleUk: 'Як стискати складні речення, уникати висячих зворотів і тонко виражати контраст.',
  },
];

const ARTICLE_DRILLS: TrainerDrill[] = [
  {
    id: 'art-1',
    tag: 'Країна (Ø)',
    promptUk: 'Обери правильний артикль перед назвою країни:',
    sentenceEn: 'She moved to _____ France to study cinema.',
    options: ['a', 'an', 'the', 'Ø (без артикля)'],
    correct: 'Ø (без артикля)',
    explanationUk: 'Більшість країн (France, Norway, Ukraine) вживаються БЕЗ артикля.',
    spokenSentenceEn: 'She moved to France to study cinema.',
  },
  {
    id: 'art-2',
    tag: 'Злічувана однина (a)',
    promptUk: 'Обери артикль перед одиничним злічуваним іменником:',
    sentenceEn: 'Ignoring student stress was _____ serious mistake.',
    options: ['a', 'an', 'the', 'Ø (без артикля)'],
    correct: 'a',
    explanationUk: 'Mistake — злічуваний іменник в однині при першій згадці, тому обов’язково бере a.',
    spokenSentenceEn: 'Ignoring student stress was a serious mistake.',
  },
  {
    id: 'art-3',
    tag: 'Конкретна подія (the)',
    promptUk: 'Йдеться про конкретну історичну подію:',
    sentenceEn: 'Thousands of citizens joined _____ revolution in 1789.',
    options: ['a', 'an', 'the', 'Ø (без артикля)'],
    correct: 'the',
    explanationUk: 'Конкретна відома подія («саме та революція») → the (і join без прийменника to).',
    spokenSentenceEn: 'Thousands of citizens joined the revolution in 1789.',
  },
  {
    id: 'art-4',
    tag: 'Загальне поняття (Ø)',
    promptUk: 'Говоримо про загальну ідею освіти й оцінок у світі:',
    sentenceEn: '_____ education should inspire curiosity, not fear.',
    options: ['A', 'An', 'The', 'Ø (без артикля)'],
    correct: 'Ø (без артикля)',
    explanationUk: 'Абстрактні загальні поняття (education, money, stress) загалом вживаються без артикля.',
    spokenSentenceEn: 'Education should inspire curiosity, not fear.',
  },
  {
    id: 'art-5',
    tag: 'Голосний звук (an)',
    promptUk: 'Обери артикль перед honest (початкова h не читається!):',
    sentenceEn: 'The committee asked for _____ honest assessment.',
    options: ['a', 'an', 'the', 'Ø (без артикля)'],
    correct: 'an',
    explanationUk: 'У слові honest [ˈɒnɪst] звук голосний, тому ставимо an (an honest assessment).',
    spokenSentenceEn: 'The committee asked for an honest assessment.',
  },
  {
    id: 'art-6',
    tag: 'Країна з States/Kingdom (the)',
    promptUk: 'Назва країни містить слово States / Kingdom / Republic:',
    sentenceEn: 'That grading model started in _____ United States.',
    options: ['a', 'an', 'the', 'Ø (без артикля)'],
    correct: 'the',
    explanationUk: 'Якщо в назві країни є States, Kingdom або Republic — ставимо the (the United States).',
    spokenSentenceEn: 'That grading model started in the United States.',
  },
  {
    id: 'art-7',
    tag: 'Множина загалом (Ø)',
    promptUk: 'Множина в загальному значенні (про всі оцінки):',
    sentenceEn: '_____ grades often push children to chase numbers.',
    options: ['A', 'An', 'The', 'Ø (без артикля)'],
    correct: 'Ø (без артикля)',
    explanationUk: 'Коли говоримо про категорію в множині загалом (grades, exams), артикль не ставимо.',
    spokenSentenceEn: 'Grades often push children to chase numbers.',
  },
  {
    id: 'art-8',
    tag: 'Повторна згадка (the)',
    promptUk: 'Друга згадка про вже відоме завдання:',
    sentenceEn: 'We gave candidates a trial task, and _____ trial task revealed their real skills.',
    options: ['a', 'an', 'the', 'Ø (без артикля)'],
    correct: 'the',
    explanationUk: 'Вперше — a trial task, вдруге (про те саме завдання) — the trial task.',
    spokenSentenceEn: 'We gave candidates a trial task, and the trial task revealed their real skills.',
  },
  {
    id: 'art-9',
    tag: 'Інституції за призначенням (C1)',
    promptUk: 'Коли мається на увазі функція закладу загалом (ув’язнення / навчання / лікування), а не конкретна будівля:',
    sentenceEn: 'After two years in _____ university, she transferred to _____ Sorbonne in Paris.',
    options: ['the / —', '— / the', 'a / —', 'the / the'],
    correct: '— / the',
    explanationUk: '«In university / at university» (навчання загалом) вживається без артикля, тоді як відомі заклади з конкретною назвою часто беруть the (the Sorbonne).',
    spokenSentenceEn: 'After two years in university, she transferred to the Sorbonne in Paris.',
  },
  {
    id: 'art-10',
    tag: 'Унікальний одиничний об’єкт з означенням',
    promptUk: 'Обери точну комбінацію артиклів у реченні C1:',
    sentenceEn: '_____ research she published shed _____ light on _____ bias nobody had noticed.',
    options: ['The / — / a', '— / a / the', 'A / the / —', 'The / the / —'],
    correct: 'The / — / a',
    explanationUk: 'Research уточнене зворотом «she published» → The; вираз «shed light on» — сталий без артикля; bias уперше як «одне конкретне упередження» → a bias.',
    spokenSentenceEn: 'The research she published shed light on a bias nobody had noticed.',
  },
];

const IRREGULAR_12_VERBS = [
  { v1: 'see', v2: 'saw', uk: 'бачити' },
  { v1: 'give', v2: 'gave', uk: 'давати' },
  { v1: 'hide', v2: 'hid', uk: 'ховати' },
  { v1: 'find', v2: 'found', uk: 'знаходити' },
  { v1: 'buy', v2: 'bought', uk: 'купувати' },
  { v1: 'think', v2: 'thought', uk: 'думати' },
  { v1: 'teach', v2: 'taught', uk: 'навчати' },
  { v1: 'go', v2: 'went', uk: 'йти / їхати' },
  { v1: 'say', v2: 'said', uk: 'казати' },
  { v1: 'tell', v2: 'told', uk: 'розповідати комусь' },
  { v1: 'spend', v2: 'spent', uk: 'витрачати' },
  { v1: 'feel', v2: 'felt', uk: 'відчувати' },
];

const PAST_STORY_DRILLS: TrainerDrill[] = [
  {
    id: 'ps-1',
    tag: 'Збереження Past Simple',
    promptUk: 'Тримай усю історію в минулому (виправ теперішній час):',
    sentenceEn: 'Yesterday I see the mentor, and she tell me the truth.',
    correct: 'Yesterday I saw the mentor, and she told me the truth.',
    accepted: ['yesterday i saw the mentor, and she told me the truth'],
    explanationUk: 'Обидва дієслова історії мають бути в V2: see → saw, tell → told.',
    spokenSentenceEn: 'Yesterday I saw the mentor, and she told me the truth.',
  },
  {
    id: 'ps-2',
    tag: 'Множина в Past Simple',
    promptUk: 'Обери правильний варіант для розповіді про минулий рік:',
    sentenceEn: 'Last year, _____ and students _____ relieved.',
    options: [
      'grades was cancelled / feel',
      'grades were cancelled / felt',
      'grades cancelled / felt',
      'grades were cancelled / feel',
    ],
    correct: 'grades were cancelled / felt',
    explanationUk: 'Grades (множина) → were cancelled; історія триває в минулому → feel → felt.',
    spokenSentenceEn: 'Last year, grades were cancelled and students felt relieved.',
  },
  {
    id: 'ps-3',
    tag: 'hide / find / spend',
    promptUk: 'Обери рядок без помилок у формах V2:',
    sentenceEn: 'He _____ his notes, _____ a quiet café, and _____ two hours rewriting.',
    options: ['hided / finded / spended', 'hid / found / spent', 'hidden / found / spend', 'hid / founded / spent'],
    correct: 'hid / found / spent',
    explanationUk: 'hide → hid, find → found (founded = заснувати!), spend → spent.',
    spokenSentenceEn: 'He hid his notes, found a quiet cafe, and spent two hours rewriting.',
  },
  {
    id: 'ps-4',
    tag: 'buy / think / teach',
    promptUk: 'Виправ 3 неправильні дієслова на минулий час:',
    sentenceEn: 'At first I think the course was easy, then she teach me a better structure.',
    correct: 'At first I thought the course was easy, then she taught me a better structure.',
    accepted: ['at first i thought the course was easy, then she taught me a better structure'],
    explanationUk: 'think → thought, teach → taught.',
    spokenSentenceEn: 'At first I thought the course was easy, then she taught me a better structure.',
  },
  {
    id: 'ps-5',
    tag: 'give / go / say',
    promptUk: 'Обери правильний варіант продовження історії:',
    sentenceEn: 'After the panel _____ me feedback, I _____ home and _____ nothing.',
    options: ['gave / went / said', 'give / go / say', 'gived / went / said', 'gave / gone / told'],
    correct: 'gave / went / said',
    explanationUk: 'give → gave, go → went, say → said (без особи після себе!).',
    spokenSentenceEn: 'After the panel gave me feedback, I went home and said nothing.',
  },
  {
    id: 'ps-6',
    tag: 'seek / draw / bear (C1 V2)',
    promptUk: 'Обери рядок із точними формами Past Simple (seek, draw, bear):',
    sentenceEn: 'When critics attacked the play, the director _____ legal counsel, _____ a clear line, and _____ the pressure.',
    options: ['seeked / drawed / beared', 'sought / drew / bore', 'sought / drawn / born', 'seeks / drew / bore'],
    correct: 'sought / drew / bore',
    explanationUk: 'seek → sought, draw → drew (drawn — це V3), bear («витримувати») → bore.',
    spokenSentenceEn: 'When critics attacked the play, the director sought legal counsel, drew a clear line, and bore the pressure.',
  },
  {
    id: 'ps-7',
    tag: 'lie vs lay (найпідступніша пара)',
    promptUk: 'Вона лежала на сцені, доки оператор поклав мікрофон поруч (Past Simple):',
    sentenceEn: 'She _____ motionless on the floor while the sound engineer _____ the boom mic beside her.',
    options: ['laid / lay', 'lay / laid', 'lied / laid', 'lain / laid'],
    correct: 'lay / laid',
    explanationUk: 'lie (лежати, без об’єкта) у минулому → lay! lay (покласти щось) у минулому → laid. (lied = збрехала).',
    spokenSentenceEn: 'She lay motionless on the floor while the sound engineer laid the boom mic beside her.',
  },
  {
    id: 'ps-8',
    tag: 'arise / rise / raise',
    promptUk: 'Обери точну пару дієслів у минулому часі:',
    sentenceEn: 'Unexpected tensions _____ after the board _____ tuition fees.',
    options: ['raised / rose', 'arose / raised', 'rose / risen', 'arisen / raised'],
    correct: 'arose / raised',
    explanationUk: 'Проблеми «виникли» самі по собі → arose (arise → arose); правління «підняло» (кого/що?) → raised (raise + об’єкт).',
    spokenSentenceEn: 'Unexpected tensions arose after the board raised tuition fees.',
  },
];

const TO_BE_NOT_DRILLS: TrainerDrill[] = [
  {
    id: 'bn-1',
    tag: "I'm not sure",
    promptUk: 'Виправ помилку з фідбеку «I can sure who is winner»:',
    sentenceEn: 'I can sure who won the debate.',
    correct: "I'm not sure who won the debate.",
    accepted: ["i'm not sure who won the debate", 'i am not sure who won the debate'],
    explanationUk: 'Sure — прикметник, тому потрібне дієслово to be (am) і слово not → I’m not sure.',
    spokenSentenceEn: "I'm not sure who won the debate.",
  },
  {
    id: 'bn-2',
    tag: 'were vs was',
    promptUk: 'Обери правильне речення з множиною:',
    sentenceEn: 'Як правильно сказати «Усі оцінки скасували, а мої аргументи були точними»?',
    options: [
      'Grades was cancelled, and my thoughts is correct.',
      'Grades were cancelled, and my thoughts are correct.',
      'Grades were cancelled, and my thoughts were correct.',
      'Grades cancelled, and my thoughts correct.',
    ],
    correct: 'Grades were cancelled, and my thoughts were correct.',
    explanationUk: 'І grades, і thoughts у множині в минулому беруть WERE (а не was/is).',
    spokenSentenceEn: 'Grades were cancelled, and my thoughts were correct.',
  },
  {
    id: 'bn-3',
    tag: 'Пропуск not',
    promptUk: 'Обери заперечення, яке не перевертає зміст на протилежний:',
    sentenceEn: 'The candidate failed because he _____ my expectations.',
    options: ['can accept', "didn't meet", "don't met", 'was not meet'],
    correct: "didn't meet",
    explanationUk: 'В минулому часі заперечення до meet — didn’t meet expectations («не виправдав очікувань»).',
    spokenSentenceEn: "The candidate failed because he didn't meet my expectations.",
  },
  {
    id: 'bn-4',
    tag: 'Без зайвого is перед дієсловом дії',
    promptUk: 'Виправ зайве "is" та "like" з фідбеку («It’s look like so simple»):',
    sentenceEn: "It's look like so simple.",
    correct: 'It looks so simple.',
    accepted: ['it looks so simple', 'it looks simple'],
    explanationUk: 'Коли є дієслово дії look, зв’язка is заборонена — ставимо -s: It looks so simple.',
    spokenSentenceEn: 'It looks so simple.',
  },
  {
    id: 'bn-5',
    tag: 'Прикметник + not',
    promptUk: 'Виправ заперечення перед прикметником lucky:',
    sentenceEn: "Those children don't lucky, and they couldn't need help (маючи на увазі «їм не потрібна»). ",
    correct: "Those children aren't lucky, and they don't need help.",
    accepted: [
      "those children aren't lucky, and they don't need help",
      'those children are not lucky, and they do not need help',
    ],
    explanationUk: 'З прикметником lucky ставимо aren’t (to be + not), а з дієсловом need — don’t need.',
    spokenSentenceEn: "Those children aren't lucky, and they don't need help.",
  },
  {
    id: 'bn-6',
    tag: 'Додаємо to be в емоціях',
    promptUk: 'Додай пропущене дієслово to be:',
    sentenceEn: 'Today I so happy, and you so worried.',
    correct: "Today I'm so happy, and you're so worried.",
    accepted: [
      "today i'm so happy, and you're so worried",
      'today i am so happy, and you are so worried',
    ],
    explanationUk: 'Happy і worried — прикметники стану, тому обов’язкові зв’язки I’m / you’re.',
    spokenSentenceEn: "Today I'm so happy, and you're so worried.",
  },
  {
    id: 'bn-7',
    tag: 'Заборона подвійного заперечення (hardly / scarcely)',
    promptUk: 'Слово hardly вже означає заперечення («майже не»). Обери правильний варіант:',
    sentenceEn: 'During the Q&A session, there _____ any evidence to back up his claim.',
    options: [
      "wasn't hardly",
      'was hardly',
      "weren't almost",
      'were hardly',
    ],
    correct: 'was hardly',
    explanationUk: 'Evidence незлічуване (тому was, а не were), і після hardly слово not ЗАБОРОНЕНЕ (було б подвійне заперечення).',
    spokenSentenceEn: 'During the Q&A session, there was hardly any evidence to back up his claim.',
  },
  {
    id: 'bn-8',
    tag: 'neither / nor + інверсія',
    promptUk: 'Погодься з попереднім запереченням («І я теж не...» / «І колега також не...»):',
    sentenceEn: 'The reviewer did not endorse the first draft, and _____ the producer.',
    options: ['so did not', 'neither did', 'nor was', "neither didn't"],
    correct: 'neither did',
    explanationUk: 'Перше речення з did not → погоджуємося через neither/nor + did + підмет (НІКОЛИ *neither didn’t* і не *was*, бо основне дієслово endorse!).',
    spokenSentenceEn: 'The reviewer did not endorse the first draft, and neither did the producer.',
  },
];

const VERB_PAIR_CARDS = [
  {
    left: 'abolish (grades / a law)',
    right: 'eradicate (a disease / poverty)',
    noteUk: 'Систему й правила скасовують — abolish; хвороби й бідність викорінюють — eradicate.',
  },
  {
    left: 'improve (skills / a draft)',
    right: 'upgrade (a laptop / a ticket)',
    noteUk: 'Навички, мову й роботу покращують — improve; техніку й тарифи оновлюють — upgrade.',
  },
  {
    left: 'rely on (evidence / friends)',
    right: 'relay (a message / race)',
    noteUk: 'Покладатися — rely on; передавати сигнал чи естафету — relay.',
  },
  {
    left: 'committee (admissions board)',
    right: 'commission (fee / payment)',
    noteUk: 'Приймальна чи шкільна комісія — committee; відсоток із продажів — commission.',
  },
];

const VERB_PAIR_DRILLS: TrainerDrill[] = [
  {
    id: 'vp-1',
    tag: 'abolish vs eradicate',
    promptUk: 'Обери точне слово для скасування шкільних оцінок:',
    sentenceEn: 'Several progressive schools decided to _____ letter grades.',
    options: ['eradicate', 'abolish', 'upgrade', 'relay'],
    correct: 'abolish',
    explanationUk: 'Системи й офіційні правила скасовують словом abolish (або get rid of).',
    spokenSentenceEn: 'Several progressive schools decided to abolish letter grades.',
  },
  {
    id: 'vp-2',
    tag: 'improve vs upgrade',
    promptUk: 'Обери точну пару для роботи студента й комп’ютера:',
    sentenceEn: 'You can _____ your laptop, while feedback helps you _____ your writing.',
    options: ['improve / upgrade', 'upgrade / improve', 'rely / relay', 'abolish / eradicate'],
    correct: 'upgrade / improve',
    explanationUk: 'Техніку — upgrade, а навички чи роботу — improve.',
    spokenSentenceEn: 'You can upgrade your laptop, while feedback helps you improve your writing.',
  },
  {
    id: 'vp-3',
    tag: 'rely on vs relay',
    promptUk: 'Яке слово означає «покладатися на реальні факти»?',
    sentenceEn: 'Strong speakers _____ concrete evidence rather than vague claims.',
    options: ['relay on', 'rely on', 'depend from', 'relay to'],
    correct: 'rely on',
    explanationUk: 'Покладатися = rely on (не relay on — це «передавати естафету»).',
    spokenSentenceEn: 'Strong speakers rely on concrete evidence rather than vague claims.',
  },
  {
    id: 'vp-4',
    tag: 'committee vs commission',
    promptUk: 'Як правильно назвати приймальну комісію університету?',
    sentenceEn: 'The admissions _____ reviewed every motivation letter.',
    options: ['commission', 'committee', 'company', 'community'],
    correct: 'committee',
    explanationUk: 'Група людей, яка приймає рішення про вступ чи проєкти — admissions committee.',
    spokenSentenceEn: 'The admissions committee reviewed every motivation letter.',
  },
  {
    id: 'vp-5',
    tag: 'passionate about vs burned',
    promptUk: 'Обери природну фразу замість кальки «he burned this job»:',
    sentenceEn: 'Hire someone who is genuinely _____ the work.',
    options: ['burned this job', 'passionate about', 'distinguished in', 'peaceful about'],
    correct: 'passionate about',
    explanationUk: '«Горіти справою» англійською — be passionate about (або hungry for).',
    spokenSentenceEn: 'Hire someone who is genuinely passionate about the work.',
  },
  {
    id: 'vp-6',
    tag: 'link between · singles out · correct',
    promptUk: 'Виправ 2 хибні слова з таблиці фідбеку («chain between» і «recorrect»):',
    sentenceEn: 'There is a chain between grades and stress, so we must recorrect the system.',
    correct: 'There is a link between grades and stress, so we must correct the system.',
    accepted: [
      'there is a link between grades and stress, so we must correct the system',
      'there is a link between grades and stress, so we must fix the system',
    ],
    explanationUk: '«Зв’язок між» — a link between; слова *recorrect* не існує — кажемо correct або fix.',
    spokenSentenceEn: 'There is a link between grades and stress, so we must correct the system.',
  },
  {
    id: 'vp-7',
    tag: 'imply vs infer',
    promptUk: 'Мовець натякає — слухач робить висновок. Обери правильну пару:',
    sentenceEn: 'The speaker only _____ that cuts were coming, yet journalists _____ an immediate shutdown.',
    options: [
      'inferred / implied',
      'implied / inferred',
      'implied / relayed',
      'assured / inferred',
    ],
    correct: 'implied / inferred',
    explanationUk: 'Автор чи мовець натякає/має на увазі → imply; слухач/читач домислює висновок → infer.',
    spokenSentenceEn: 'The speaker only implied that cuts were coming, yet journalists inferred an immediate shutdown.',
  },
  {
    id: 'vp-8',
    tag: 'complement vs compliment · affect vs effect',
    promptUk: 'Обери речення БЕЗ орфографічної та змістової пастки:',
    sentenceEn: 'Який варіант передає «Цей діалог доповнює сцену й справляє сильний ефект»?',
    options: [
      'The dialogue compliments the scene and has a strong affect.',
      'The dialogue complements the scene and has a strong effect.',
      'The dialogue complements the scene and effects it strongly.',
      'The dialogue compliments the scene and creates a big affect.',
    ],
    correct: 'The dialogue complements the scene and has a strong effect.',
    explanationUk: 'Complement (з «e») = гармонійно доповнювати; compliment = хвалити. Effect (іменник) = вплив/ефект; affect = дієслово «впливати».',
    spokenSentenceEn: 'The dialogue complements the scene and has a strong effect.',
  },
];

const PREPOSITION_DRILLS: TrainerDrill[] = [
  {
    id: 'pr-1',
    tag: 'depend on',
    promptUk: 'Обери фіксований прийменник після depend:',
    sentenceEn: 'Your progress depends _____ daily practice, not luck.',
    options: ['from', 'on', 'of', 'at'],
    correct: 'on',
    explanationUk: 'Depend завжди бере прийменник on (ніколи не from!).',
    spokenSentenceEn: 'Your progress depends on daily practice, not luck.',
  },
  {
    id: 'pr-2',
    tag: 'enter Ø',
    promptUk: 'Який прийменник потрібен після enter?',
    sentenceEn: 'Everyone went silent when the director entered _____ the room.',
    options: ['into', 'in', 'to', 'Ø (без прийменника)'],
    correct: 'Ø (без прийменника)',
    explanationUk: 'Після enter прийменник не ставиться: enter the room (НІКОЛИ enter into the room).',
    spokenSentenceEn: 'Everyone went silent when the director entered the room.',
  },
  {
    id: 'pr-3',
    tag: 'good at',
    promptUk: 'Здібності й навички — який прийменник після good?',
    sentenceEn: "She's really good _____ structuring debate arguments.",
    options: ['in', 'at', 'on', 'for'],
    correct: 'at',
    explanationUk: 'Стала зв’язка для навичок — good at (ніколи не good in!).',
    spokenSentenceEn: "She's really good at structuring debate arguments.",
  },
  {
    id: 'pr-4',
    tag: 'wait for',
    promptUk: 'Обери прийменник після wait:',
    sentenceEn: "I'm waiting _____ the tutor's feedback.",
    options: ['to', 'on', 'for', 'Ø (без прийменника)'],
    correct: 'for',
    explanationUk: 'Чекати на щось/когось — wait for.',
    spokenSentenceEn: "I'm waiting for the tutor's feedback.",
  },
  {
    id: 'pr-5',
    tag: 'listen to',
    promptUk: 'Обери прийменник після listen:',
    sentenceEn: 'Listen _____ both sides before taking a stance.',
    options: ['to', 'at', 'for', 'Ø (без прийменника)'],
    correct: 'to',
    explanationUk: 'Listen завжди бере прийменник to (listen to me, listen to music).',
    spokenSentenceEn: 'Listen to both sides before taking a stance.',
  },
  {
    id: 'pr-6',
    tag: 'afraid of',
    promptUk: 'Який прийменник після afraid?',
    sentenceEn: 'Many students are afraid _____ making small grammar slips.',
    options: ['from', 'of', 'about', 'Ø (без прийменника)'],
    correct: 'of',
    explanationUk: 'Боятися чогось — afraid of + noun/V-ing.',
    spokenSentenceEn: 'Many students are afraid of making small grammar slips.',
  },
  {
    id: 'pr-7',
    tag: 'work as',
    promptUk: 'Вказуємо професію чи роль:',
    sentenceEn: 'Before filmmaking, she worked _____ a script editor.',
    options: ['like', 'as', 'for', 'by'],
    correct: 'as',
    explanationUk: 'Професія або роль людини — work as (а не work like).',
    spokenSentenceEn: 'Before filmmaking, she worked as a script editor.',
  },
  {
    id: 'pr-8',
    tag: 'join Ø',
    promptUk: 'Згадай виправлення з граматики («joined to revolution»):',
    sentenceEn: 'Two new analysts joined _____ the admissions committee.',
    options: ['to', 'into', 'with', 'Ø (без прийменника)'],
    correct: 'Ø (без прийменника)',
    explanationUk: 'Join у значенні «приєднатися до групи/події» вживається БЕЗ прийменника (joined the committee).',
    spokenSentenceEn: 'Two new analysts joined the admissions committee.',
  },
  {
    id: 'pr-9',
    tag: 'attribute X to Y · immune to',
    promptUk: 'Обери точні прийменники у науковому чи аналітичному стилі:',
    sentenceEn: 'Critics attribute her success _____ relentless revision, noting no artist is immune _____ self-doubt.',
    options: ['to / to', 'for / from', 'with / of', 'on / against'],
    correct: 'to / to',
    explanationUk: 'Сталі зв’язки: attribute [результат] TO [причини] та be immune TO [чомусь].',
    spokenSentenceEn: 'Critics attribute her success to relentless revision, noting no artist is immune to self-doubt.',
  },
  {
    id: 'pr-10',
    tag: 'comply with · refrain from',
    promptUk: 'Офіційний стиль — обери точну пару прийменників:',
    sentenceEn: 'Panelists must comply _____ the time limit and refrain _____ personal remarks.',
    options: ['to / of', 'with / from', 'by / against', 'with / of'],
    correct: 'with / from',
    explanationUk: 'Дотримуватися правил — comply WITH (без to!); утримуватися від — refrain FROM + noun/V-ing.',
    spokenSentenceEn: 'Panelists must comply with the time limit and refrain from personal remarks.',
  },
];

const C1_INVERSION_CLEFTS_DRILLS: TrainerDrill[] = [
  {
    id: 'ic-1',
    tag: 'No sooner... than',
    promptUk: 'Обери речення з бездоганним порядком слів і парним сполучником:',
    sentenceEn: '_____ the debate begun _____ the microphone failed.',
    options: [
      'No sooner had / than',
      'No sooner had / when',
      'Hardly had / than',
      'No sooner did / than',
    ],
    correct: 'No sooner had / than',
    explanationUk: 'Після No sooner ставимо had + підмет + V3 (begun) і обов’язковий парний сполучник than (Hardly вимагає when).',
    spokenSentenceEn: 'No sooner had the debate begun than the microphone failed.',
  },
  {
    id: 'ic-2',
    tag: 'Only after + інверсія в 2-й частині',
    promptUk: 'Де має стояти інверсія у конструкції «Only after...»?',
    sentenceEn: 'Only after the pilot ended _____ how much pressure grades had created.',
    options: [
      'teachers realized',
      'did teachers realize',
      'had realized teachers',
      'did teachers realized',
    ],
    correct: 'did teachers realize',
    explanationUk: 'Підрядне речення після Only after має прямий порядок слів, а інверсія (did teachers realize) обов’язково ставиться в головній частині.',
    spokenSentenceEn: 'Only after the pilot ended did teachers realize how much pressure grades had created.',
  },
  {
    id: 'ic-3',
    tag: 'Not until + інверсія',
    promptUk: 'Виправ порядок слів у реченні з «Not until»:',
    sentenceEn: 'Not until she rewrote the final monologue the tension worked.',
    correct: 'Not until she rewrote the final monologue did the tension work.',
    accepted: ['not until she rewrote the final monologue did the tension work'],
    explanationUk: 'Після Not until + підрядна умова в головному реченні відбувається інверсія: did the tension work.',
    spokenSentenceEn: 'Not until she rewrote the final monologue did the tension work.',
  },
  {
    id: 'ic-4',
    tag: 'Under no circumstances',
    promptUk: 'Почни фразу категоричним запереченням:',
    sentenceEn: 'Under no circumstances _____ confidential feedback with rival teams.',
    options: [
      'you should share',
      'should you share',
      'you must share',
      'do you should share',
    ],
    correct: 'should you share',
    explanationUk: 'Будь-який заперечний вираз на початку (Under no circumstances, On no account) запускає інверсію: should + you + share.',
    spokenSentenceEn: 'Under no circumstances should you share confidential feedback with rival teams.',
  },
  {
    id: 'ic-5',
    tag: 'Little + інверсія',
    promptUk: 'Перепиши початок речення, виправивши прямий порядок слів:',
    sentenceEn: 'Little we suspected that the essay prompt had been leaked.',
    correct: 'Little did we suspect that the essay prompt had been leaked.',
    accepted: ['little did we suspect that the essay prompt had been leaked'],
    explanationUk: 'Little на початку (= ми й не здогадувалися) вимагає інверсії did + we + suspect.',
    spokenSentenceEn: 'Little did we suspect that the essay prompt had been leaked.',
  },
  {
    id: 'ic-6',
    tag: 'Wh-cleft без зайвого "That"',
    promptUk: 'Позбудься кальки «That what» у розщепленому реченні:',
    sentenceEn: 'That what divides the committee is the lack of transparent metrics.',
    correct: 'What divides the committee is the lack of transparent metrics.',
    accepted: ['what divides the committee is the lack of transparent metrics'],
    explanationUk: 'Слово What саме по собі означає «те, що», тому that перед ним ставити помилково.',
    spokenSentenceEn: 'What divides the committee is the lack of transparent metrics.',
  },
  {
    id: 'ic-7',
    tag: 'So + adj + be (інверсія наслідку)',
    promptUk: 'Обери вишукану інверсію з «So... that»:',
    sentenceEn: 'So compelling _____ that even her sharpest critics fell silent.',
    options: [
      'her rebuttal was',
      'was her rebuttal',
      'did her rebuttal',
      'her rebuttal did be',
    ],
    correct: 'was her rebuttal',
    explanationUk: 'Коли «So + прикметник» виноситься на початок речення, дієслово-зв’язка (was) перестрибує перед підмет: So compelling was her rebuttal that...',
    spokenSentenceEn: 'So compelling was her rebuttal that even her sharpest critics fell silent.',
  },
  {
    id: 'ic-8',
    tag: 'It wasn’t until... that',
    promptUk: 'Обери природний It-cleft для акценту на часі:',
    sentenceEn: 'It was not until the final act _____ her true motive.',
    options: [
      'when the audience grasped',
      'that the audience grasped',
      'which the audience grasped',
      'did the audience grasp',
    ],
    correct: 'that the audience grasped',
    explanationUk: 'Рамка «It was not until [час] THAT [подія]» фіксує сполучник THAT (не when!) і НЕ потребує інверсії всередині that-clause.',
    spokenSentenceEn: 'It was not until the final act that the audience grasped her true motive.',
  },
];

const C1_MIXED_UNREAL_DRILLS: TrainerDrill[] = [
  {
    id: 'mu-1',
    tag: 'Mixed Conditional (Минуле → Зараз)',
    promptUk: 'Обери правильний зв’язок між минулим рішенням і теперішнім результатом:',
    sentenceEn: 'If we _____ a fairer assessment model five years ago, learners _____ far more confident today.',
    options: [
      'introduced / would have felt',
      'had introduced / would feel',
      'would introduce / felt',
      'had introduced / will feel',
    ],
    correct: 'had introduced / would feel',
    explanationUk: 'Умова стосується 5 років тому (had introduced), а наслідок — today (would feel).',
    spokenSentenceEn: 'If we had introduced a fairer assessment model five years ago, learners would feel far more confident today.',
  },
  {
    id: 'mu-2',
    tag: 'Mixed Conditional (Постійна риса → Минуле)',
    promptUk: 'Риса характеру постійна (2-й тип), а подія трапилась учора (3-й тип):',
    sentenceEn: 'If she _____ more assertive by nature, she _____ to the biased score yesterday.',
    options: [
      'were / would have objected',
      'had been / would object',
      'was / objected',
      'would be / would have objected',
    ],
    correct: 'were / would have objected',
    explanationUk: 'Постійна властивість («якби вона загалом була рішучішою») → If she were; конкретний вчинок учора → would have objected.',
    spokenSentenceEn: 'If she were more assertive by nature, she would have objected to the biased score yesterday.',
  },
  {
    id: 'mu-3',
    tag: 'Інверсія без "If": Had I / Were it not',
    promptUk: 'Виправ подвійну помилку в умовному реченні з інверсією:',
    sentenceEn: 'If had she checked the rubric earlier, she would not panic now.',
    correct: 'Had she checked the rubric earlier, she would not be panicking now.',
    accepted: [
      'had she checked the rubric earlier, she would not be panicking now',
      'had she checked the rubric earlier, she would not panic now',
      "had she checked the rubric earlier, she wouldn't be panicking now",
      "had she checked the rubric earlier, she wouldn't panic now",
    ],
    explanationUk: 'При інверсії слово «If» обов’язково викидаємо, а на перше місце ставимо Had → Had she checked...',
    spokenSentenceEn: 'Had she checked the rubric earlier, she would not be panicking now.',
  },
  {
    id: 'mu-4',
    tag: 'Were it not for (Якби не...)',
    promptUk: 'Як природно сказати «Якби не підтримка менторки, цей проєкт би зірвався»?',
    sentenceEn: '_____ the mentor’s timely intervention, the whole debate tournament would have collapsed.',
    options: [
      'If it were not',
      'Were it not for',
      'Had it not been',
      'Unless for',
    ],
    correct: 'Were it not for',
    explanationUk: 'Фіксовані формули без "If": Were it not for + іменник (або Had it not been for + іменник для суто минулого).',
    spokenSentenceEn: "Were it not for the mentor's timely intervention, the whole debate tournament would have collapsed.",
  },
  {
    id: 'mu-5',
    tag: 'Unreal Past: It’s high time',
    promptUk: 'Перепиши речення, застосувавши правильний час після It’s high time:',
    sentenceEn: "It's high time we rethink how we measure progress.",
    correct: "It's high time we rethought how we measure progress.",
    accepted: [
      "it's high time we rethought how we measure progress",
      'it is high time we rethought how we measure progress',
    ],
    explanationUk: 'Після It’s (high/about) time + підмет завжди стоїть Past Simple (rethink → rethought), хоча мова про теперішнє.',
    spokenSentenceEn: "It's high time we rethought how we measure progress.",
  },
  {
    id: 'mu-6',
    tag: "I'd rather YOU + Past",
    promptUk: 'Підмети різні (I та you) — обери форму дієслова:',
    sentenceEn: "I'd rather you _____ vague buzzwords in tomorrow's opening statement.",
    options: ['avoid', 'avoided', 'will avoid', 'would avoid'],
    correct: 'avoided',
    explanationUk: 'Після I’d rather + інший підмет (you) потрібен Unreal Past (avoided).',
    spokenSentenceEn: "I'd rather you avoided vague buzzwords in tomorrow's opening statement.",
  },
  {
    id: 'mu-7',
    tag: 'Formal Subjunctive (Mandative)',
    promptUk: 'Академічне речення після «insisted that» — увага на 3-тю особу однини:',
    sentenceEn: 'The committee insisted that every applicant _____ a portfolio before the interview.',
    options: ['submits', 'submit', 'to submit', 'submitting'],
    correct: 'submit',
    explanationUk: 'У формальному Subjunctive після insist / recommend / demand that ставимо чистий інфінітив без -s (every applicant submit).',
    spokenSentenceEn: 'The committee insisted that every applicant submit a portfolio before the interview.',
  },
  {
    id: 'mu-8',
    tag: 'But for + noun (умовний зворот)',
    promptUk: 'Обери точну форму дієслова після «But for your patience» (= Якби не твоє терпіння):',
    sentenceEn: 'But for your patience during rehearsals, I _____ out halfway through the week.',
    options: ['drop', 'would have dropped', 'had dropped', 'will drop'],
    correct: 'would have dropped',
    explanationUk: '«But for + noun» замінює повну умовну частину («If it hadn’t been for...»), тому в результаті ставимо would have + V3.',
    spokenSentenceEn: 'But for your patience during rehearsals, I would have dropped out halfway through the week.',
  },
];

const C1_PARTICIPLES_MODALS_DRILLS: TrainerDrill[] = [
  {
    id: 'pm-1',
    tag: 'Dangling Participle Check',
    promptUk: 'Знайди єдине речення, де зворот на початку узгоджений із підметом після коми:',
    sentenceEn: 'Який варіант не містить комічної логічної помилки?',
    options: [
      'Having read the whole script, several plot holes stood out immediately.',
      'Overwhelmed by constant testing, anxiety levels rose among teens.',
      'Having examined the raw figures, the analyst revised her forecast.',
      'Walking into the editing bay, the raw footage looked promising.',
    ],
    correct: 'Having examined the raw figures, the analyst revised her forecast.',
    explanationUk: 'Лише «the analyst» могла фізично дослідити цифри (Having examined). У решті речень сюжетні дірки читали сценарій, а кадри заходили в монтажну.',
    spokenSentenceEn: 'Having examined the raw figures, the analyst revised her forecast.',
  },
  {
    id: 'pm-2',
    tag: 'Past Participle (V3) vs Present (-ing)',
    promptUk: 'Когось «змусили/переконали» чи він сам це робив? Обери початок речення:',
    sentenceEn: '_____ by the lack of transparency, several parents petitioned the school board.',
    options: ['Frustrating', 'Frustrated', 'Having frustrate', 'To frustrate'],
    correct: 'Frustrated',
    explanationUk: 'Батьків розчарувала нестача прозорості (пасивний стан → V3: Frustrated by...).',
    spokenSentenceEn: 'Frustrated by the lack of transparency, several parents petitioned the school board.',
  },
  {
    id: 'pm-3',
    tag: 'Passive Reporting: is thought to have V3',
    promptUk: 'Повідомляємо про ймовірну причину минулої події у формальному стилі:',
    sentenceEn: 'The leaked memo is believed _____ an abrupt shift in the debate rules last spring.',
    options: [
      'to trigger',
      'to have triggered',
      'that it triggered',
      'triggering',
    ],
    correct: 'to have triggered',
    explanationUk: 'Подія сталася у минулому (last spring), тому після is believed ставимо перфектний інфінітив to have + V3.',
    spokenSentenceEn: 'The leaked memo is believed to have triggered an abrupt shift in the debate rules last spring.',
  },
  {
    id: 'pm-4',
    tag: "needn't have V3 vs didn't need to",
    promptUk: 'Учасник витратив годину на виступ, але виявляється, модератор скоротив раунд ще до старту:',
    sentenceEn: 'He _____ a twenty-minute speech; the format had already been cut to five minutes.',
    options: [
      "didn't need to prepare (якщо й не готував)",
      "needn't have prepared (підготував дарма)",
      "mustn't have prepared",
      "shouldn't prepare",
    ],
    correct: "needn't have prepared (підготував дарма)",
    explanationUk: 'Якщо людина вже виконала дію, яка виявилася непотрібною → needn’t have + V3.',
    spokenSentenceEn: "He needn't have prepared a twenty-minute speech; the format had already been cut to five minutes.",
  },
  {
    id: 'pm-5',
    tag: "can't have V3 (впевнене спростування)",
    promptUk: 'Запереч неможливу дію в минулому на 99%:',
    sentenceEn: 'She checks every citation twice; she _____ that statistics line up by pure chance.',
    options: [
      "mustn't have invented",
      "can't have fabricated",
      "shouldn't fabricate",
      "didn't have to fabricate",
    ],
    correct: "can't have fabricated",
    explanationUk: 'Антонім до must have V3 («точно зробив») — лише can’t / couldn’t have V3 («не могло бути, щоб зробила»).',
    spokenSentenceEn: "She checks every citation twice; she can't have fabricated those figures.",
  },
  {
    id: 'pm-6',
    tag: 'Despite без "of" + іменник/V-ing',
    promptUk: 'Виправ типові помилки зі словом Despite:',
    sentenceEn: 'Despite of she prepared thoroughly, her voice trembled at first.',
    correct: 'Although she prepared thoroughly, her voice trembled at first.',
    accepted: [
      'although she prepared thoroughly, her voice trembled at first',
      'even though she prepared thoroughly, her voice trembled at first',
      'despite preparing thoroughly, her voice trembled at first',
      'despite her thorough preparation, her voice trembled at first',
    ],
    explanationUk: 'Despite ніколи не бере «of», і після Despite ставлять іменник або герундій (-ing), тоді як перед реченням «she prepared» потрібен сполучник Although / Even though.',
    spokenSentenceEn: 'Although she prepared thoroughly, her voice trembled at first.',
  },
  {
    id: 'pm-7',
    tag: 'Much as + clause (= Хоч як би)',
    promptUk: 'Вишукана поступка на початку речення:',
    sentenceEn: '_____ her passion for experimental cinema, the producer rejected the bloated budget.',
    options: ['Despite', 'Much as I admire', 'Even though', 'Albeit'],
    correct: 'Despite',
    explanationUk: 'Далі йде іменникова фраза «her passion...» без дієслова, тому тут точне саме Despite («Попри її пристрасть...»).',
    spokenSentenceEn: 'Despite her passion for experimental cinema, the producer rejected the bloated budget.',
  },
  {
    id: 'pm-8',
    tag: 'Albeit (= хоча й + прикметник/прислівник)',
    promptUk: 'Обери слово, яке органічно вставляється перед коротким уточненням без дієслова:',
    sentenceEn: 'The committee approved the pilot programme, _____ with strict quarterly checkpoints.',
    options: ['whereas', 'albeit', 'despite of', 'although it'],
    correct: 'albeit',
    explanationUk: 'Albeit (= хоч і) ідеально поєднується з короткими означеннями та обставинами без присудка (albeit slowly / albeit with conditions).',
    spokenSentenceEn: 'The committee approved the pilot programme, albeit with strict quarterly checkpoints.',
  },
];

function normalizeEn(s: string): string {
  return s
    .trim()
    .toLowerCase()
    .replace(/’/g, "'")
    .replace(/[.?!]+$/, '')
    .replace(/\s+/g, ' ');
}

export const SpecializedGrammarTrainers: React.FC<SpecializedGrammarTrainersProps> = ({
  accent,
  completedRuleIds,
  onRefresh,
  initialTrainer = 'articles',
}) => {
  const [activeTrainer, setActiveTrainer] = useState<SpecializedTrainerId>(initialTrainer);
  const [picked, setPicked] = useState<Record<string, string>>({});
  const [typed, setTyped] = useState<Record<string, string>>({});
  const [checkedTyped, setCheckedTyped] = useState<Record<string, { ok: boolean; expected: string }>>({});
  const [verbAnswers, setVerbAnswers] = useState<Record<string, string>>({});
  const [verbChecked, setVerbChecked] = useState<Record<string, boolean>>({});
  const [savingDone, setSavingDone] = useState(false);

  const meta = TRAINER_TABS.find((t) => t.id === activeTrainer) || TRAINER_TABS[0];
  const completedSet = useMemo(() => new Set(completedRuleIds), [completedRuleIds]);
  const isDone = completedSet.has(meta.ruleId);

  const drills: TrainerDrill[] = useMemo(() => {
    if (activeTrainer === 'articles') return ARTICLE_DRILLS;
    if (activeTrainer === 'past_story') return PAST_STORY_DRILLS;
    if (activeTrainer === 'to_be_not') return TO_BE_NOT_DRILLS;
    if (activeTrainer === 'verb_pairs') return VERB_PAIR_DRILLS;
    if (activeTrainer === 'prepositions') return PREPOSITION_DRILLS;
    if (activeTrainer === 'c1_inversion_clefts') return C1_INVERSION_CLEFTS_DRILLS;
    if (activeTrainer === 'c1_mixed_unreal') return C1_MIXED_UNREAL_DRILLS;
    return C1_PARTICIPLES_MODALS_DRILLS;
  }, [activeTrainer]);

  const correctCount = useMemo(() => {
    let ok = 0;
    for (const d of drills) {
      if (d.options) {
        if (picked[d.id] === d.correct) ok += 1;
      } else if (checkedTyped[d.id]?.ok) {
        ok += 1;
      }
    }
    return ok;
  }, [drills, picked, checkedTyped]);

  const handleCheckTyped = (d: TrainerDrill) => {
    const val = normalizeEn(typed[d.id] || '');
    if (!val) return;
    const valid = [normalizeEn(d.correct), ...(d.accepted || []).map(normalizeEn)];
    setCheckedTyped((prev) => ({
      ...prev,
      [d.id]: { ok: valid.includes(val), expected: d.correct },
    }));
  };

  const handleResetTrainer = () => {
    const ids = new Set(drills.map((d) => d.id));
    setPicked((prev) => {
      const next = { ...prev };
      ids.forEach((id) => delete next[id]);
      return next;
    });
    setTyped((prev) => {
      const next = { ...prev };
      ids.forEach((id) => delete next[id]);
      return next;
    });
    setCheckedTyped((prev) => {
      const next = { ...prev };
      ids.forEach((id) => delete next[id]);
      return next;
    });
    if (activeTrainer === 'past_story') {
      setVerbAnswers({});
      setVerbChecked({});
    }
  };

  const handleToggleDone = async () => {
    setSavingDone(true);
    try {
      await apiFetch('/api/grammar/complete', {
        method: 'POST',
        body: JSON.stringify({ ruleId: meta.ruleId, completed: !isDone }),
      });
      onRefresh();
    } finally {
      setSavingDone(false);
    }
  };

  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
            <Compass className="h-3.5 w-3.5" />
            {TRAINER_TABS.length} інтерактивних тренажерів за граматикою та фідбеком
          </p>
          <h3 className="mt-1 text-lg font-bold text-slate-50">{meta.titleUk}</h3>
          <p className="mt-0.5 text-xs text-slate-400">{meta.subtitleUk}</p>
        </div>

        <div className="flex items-center gap-2">
          <span className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-semibold text-emerald-300 tabular-nums">
            Результат: {correctCount} / {drills.length}
          </span>
          <button
            onClick={handleResetTrainer}
            className="min-h-[36px] inline-flex items-center gap-1.5 rounded-xl border border-slate-700 px-3 text-xs text-slate-300 hover:bg-slate-800"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Скинути
          </button>
        </div>
      </div>

      {/* 5 Trainer Module Tabs */}
      <div className="flex flex-wrap gap-1.5 rounded-xl border border-slate-800 bg-slate-950 p-1.5">
        {TRAINER_TABS.map((t) => {
          const done = completedSet.has(t.ruleId);
          return (
            <button
              key={t.id}
              onClick={() => setActiveTrainer(t.id)}
              className={`min-h-[36px] inline-flex items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                activeTrainer === t.id
                  ? 'bg-emerald-700 text-white'
                  : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              {done && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-300 shrink-0" />}
              {t.shortLabel}
            </button>
          );
        })}
      </div>

      {/* Quick Cheat-Sheet per Trainer */}
      {activeTrainer === 'articles' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5 space-y-1">
            <p className="font-bold text-emerald-300">a / an — один із багатьох</p>
            <p className="text-slate-300">
              Злічувана однина вперше: <em>a mistake, a trial task, an honest answer</em> (голосний звук!).
            </p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5 space-y-1">
            <p className="font-bold text-emerald-300">the — саме цей конкретний</p>
            <p className="text-slate-300">
              Повторна згадка, конкретна подія або країни з States/Republic/Kingdom: <em>the revolution, the United States</em>.
            </p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5 space-y-1">
            <p className="font-bold text-emerald-300">Ø — без артикля</p>
            <p className="text-slate-300">
              Країни й міста (<em>in France, in Norway</em>), абстрактні ідеї й множина загалом (<em>Education, Grades, Stress</em>).
            </p>
          </div>
        </div>
      )}

      {activeTrainer === 'past_story' && (
        <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
              <History className="h-3.5 w-3.5" />
              Швидка перевірка 12 неправильних дієслів (введи V2 у минулому часі):
            </p>
            <button
              onClick={() => {
                const next: Record<string, string> = {};
                const chk: Record<string, boolean> = {};
                IRREGULAR_12_VERBS.forEach((v) => {
                  next[v.v1] = v.v2;
                  chk[v.v1] = true;
                });
                setVerbAnswers(next);
                setVerbChecked(chk);
              }}
              className="text-[11px] font-semibold text-emerald-400 hover:underline"
            >
              Показати всі форми V2
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
            {IRREGULAR_12_VERBS.map((v) => {
              const typedV2 = (verbAnswers[v.v1] || '').trim().toLowerCase();
              const isChecked = verbChecked[v.v1];
              const isOk = typedV2 === v.v2;
              return (
                <div
                  key={v.v1}
                  className="rounded-xl border border-slate-800 bg-slate-900 p-2.5 space-y-1.5"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-100">{v.v1}</span>
                    <span className="text-[11px] text-slate-400">{v.uk}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <input
                      value={verbAnswers[v.v1] || ''}
                      onChange={(e) => {
                        setVerbAnswers((prev) => ({ ...prev, [v.v1]: e.target.value }));
                        setVerbChecked((prev) => ({ ...prev, [v.v1]: true }));
                      }}
                      placeholder="V2..."
                      className={`w-full min-h-[32px] rounded-lg border px-2 text-xs font-semibold ${
                        !isChecked || !typedV2
                          ? 'border-slate-700 bg-slate-950 text-slate-100'
                          : isOk
                            ? 'border-emerald-600 bg-emerald-950/40 text-emerald-300'
                            : 'border-rose-700 bg-rose-950/30 text-rose-200'
                      }`}
                    />
                    <button
                      onClick={() => speakEnglishWord(`${v.v1}, ${v.v2}`, accent)}
                      className="h-8 w-8 shrink-0 inline-flex items-center justify-center rounded-lg bg-slate-800 text-slate-300 hover:text-emerald-300"
                      aria-label={`Озвучити ${v.v1} ${v.v2}`}
                    >
                      <Volume2 className="h-3 w-3" />
                    </button>
                  </div>
                  {isChecked && typedV2 && !isOk && (
                    <p className="text-[11px] text-emerald-400 font-semibold">V2: {v.v2}</p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {activeTrainer === 'to_be_not' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5 space-y-1">
            <p className="font-bold text-emerald-300">Перевірка «to be» (am / is / are / was / were)</p>
            <p className="text-slate-300">
              Перед прикметниками (<em>happy, sure, worried, lucky</em>) завжди став to be. Множина в минулому = <strong>were</strong> (<em>grades were cancelled</em>). Перед дієсловом дії <em>looks</em> не став <em>is</em>!
            </p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5 space-y-1">
            <p className="font-bold text-emerald-300">Перевірка «not» (щоб не перевернути зміст)</p>
            <p className="text-slate-300">
              ✗ <em>I can sure</em> → ✓ <strong>I&apos;m not sure</strong> · ✗ <em>can accept</em> → ✓ <strong>didn&apos;t meet expectations</strong> · ✗ <em>couldn&apos;t need</em> → ✓ <strong>don&apos;t need help</strong>.
            </p>
          </div>
        </div>
      )}

      {activeTrainer === 'verb_pairs' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {VERB_PAIR_CARDS.map((card) => (
            <div
              key={card.left}
              className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5 space-y-1 text-xs"
            >
              <p className="font-bold text-slate-100">
                <span className="text-emerald-300">{card.left}</span>{' '}
                <span className="text-slate-500">vs</span>{' '}
                <span className="text-sky-300">{card.right}</span>
              </p>
              <p className="text-slate-300 leading-relaxed">{card.noteUk}</p>
            </div>
          ))}
        </div>
      )}

      {activeTrainer === 'prepositions' && (
        <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5 text-xs text-slate-300 flex flex-wrap gap-x-4 gap-y-1.5">
          <span><strong className="text-emerald-300">depend on</strong> (залежати від)</span>
          <span><strong className="text-emerald-300">rely on</strong> (покладатися)</span>
          <span><strong className="text-emerald-300">wait for</strong> (чекати на)</span>
          <span><strong className="text-emerald-300">listen to</strong> (слухати)</span>
          <span><strong className="text-emerald-300">good at</strong> (здібний до)</span>
          <span><strong className="text-emerald-300">afraid of</strong> (боятися)</span>
          <span><strong className="text-emerald-300">attribute to</strong> (приписувати)</span>
          <span><strong className="text-emerald-300">comply with</strong> (дотримуватись)</span>
          <span><strong className="text-amber-300">enter Ø / join Ø</strong> (без прийменника!)</span>
        </div>
      )}

      {activeTrainer === 'c1_inversion_clefts' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5 space-y-1">
            <p className="font-bold text-emerald-300">Інверсія на старті = порядок як у питанні</p>
            <p className="text-slate-300">
              <em>Not only / Never / Seldom / Little + aux + S + V</em> · <em>Hardly... when</em> · <em>No sooner... than</em> · у <em>Only after / Not until</em> інверсія в <strong>2-й частині</strong>!
            </p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5 space-y-1">
            <p className="font-bold text-emerald-300">Cleft Sentences без кальки</p>
            <p className="text-slate-300">
              <strong>What matters is...</strong> (ніколи <em>That what</em>!) · <strong>It wasn&apos;t until X that Y</strong> (без when!).
            </p>
          </div>
        </div>
      )}

      {activeTrainer === 'c1_mixed_unreal' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5 space-y-1">
            <p className="font-bold text-emerald-300">Mixed Conditionals + Інверсія без If</p>
            <p className="text-slate-300">
              Минула причина → зараз: <strong>If S had V3, S would V</strong>. Інверсія: <strong>Had we known...</strong>, <strong>Were it not for...</strong> (ніколи <em>If had</em>!).
            </p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5 space-y-1">
            <p className="font-bold text-emerald-300">Unreal Past &amp; Subjunctive</p>
            <p className="text-slate-300">
              <strong>It&apos;s high time + Past</strong> · <strong>I&apos;d rather you + Past</strong> · офіційне <strong>insist / essential that S + V</strong> (без -s!).
            </p>
          </div>
        </div>
      )}

      {activeTrainer === 'c1_participles_modals' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5 space-y-1">
            <p className="font-bold text-emerald-300">Participles &amp; Reporting</p>
            <p className="text-slate-300">
              Підмет одразу після коми має збігатися з дієприкметниковим зворотом. Минуле в пасивному звітуванні: <strong>is thought to have V3</strong>.
            </p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5 space-y-1">
            <p className="font-bold text-emerald-300">Модальність і контраст</p>
            <p className="text-slate-300">
              <strong>needn&apos;t have V3</strong> = зробив дарма · <strong>Despite + noun/-ing</strong> (БЕЗ of!) · <strong>Albeit + adj/adv</strong>.
            </p>
          </div>
        </div>
      )}

      {/* Interactive Drills List */}
      <div className="space-y-3">
        {drills.map((d, idx) => {
          const pickedOpt = picked[d.id];
          const typedRes = checkedTyped[d.id];
          const hasAnswer = Boolean(pickedOpt || typedRes);
          const isOk = pickedOpt ? pickedOpt === d.correct : Boolean(typedRes?.ok);

          return (
            <div
              key={d.id}
              className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[11px] font-semibold text-emerald-400">
                    {idx + 1}. {d.tag}
                  </span>
                  <p className="text-xs text-slate-400 mt-0.5">{d.promptUk}</p>
                </div>
                <button
                  onClick={() => speakEnglishWord(d.spokenSentenceEn, accent)}
                  className="min-h-[32px] min-w-[32px] inline-flex items-center justify-center rounded-lg bg-slate-800 text-slate-300 hover:text-emerald-300 shrink-0"
                  aria-label="Озвучити правильне речення"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                </button>
              </div>

              <p className="text-sm font-semibold text-slate-100">{d.sentenceEn}</p>

              {d.options ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {d.options.map((opt) => {
                    const selected = pickedOpt === opt;
                    const style = !pickedOpt
                      ? 'border-slate-700 hover:bg-slate-800 text-slate-200'
                      : opt === d.correct
                        ? 'border-emerald-600 bg-emerald-950/50 text-emerald-200'
                        : selected
                          ? 'border-rose-500 bg-rose-950/50 text-rose-200'
                          : 'border-slate-800 text-slate-500 opacity-60';
                    return (
                      <button
                        key={opt}
                        onClick={() => setPicked((prev) => ({ ...prev, [d.id]: opt }))}
                        className={`min-h-[40px] rounded-xl border px-3.5 py-2 text-left text-xs font-semibold transition-colors ${style}`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    value={typed[d.id] || ''}
                    onChange={(e) => setTyped((prev) => ({ ...prev, [d.id]: e.target.value }))}
                    placeholder="Введи виправлене речення англійською..."
                    className="flex-1 min-h-[40px] rounded-xl border border-slate-700 bg-slate-900 px-3 text-sm text-slate-100"
                  />
                  <button
                    onClick={() => handleCheckTyped(d)}
                    className="min-h-[40px] rounded-xl bg-slate-100 px-4 text-xs font-semibold text-slate-900 hover:bg-slate-200 whitespace-nowrap"
                  >
                    Перевірити
                  </button>
                </div>
              )}

              {hasAnswer && (
                <div
                  className={`rounded-lg border p-3 text-xs space-y-1 ${
                    isOk
                      ? 'border-emerald-900 bg-emerald-950/30 text-emerald-200'
                      : 'border-rose-900 bg-rose-950/30 text-rose-200'
                  }`}
                >
                  <p className="font-bold">
                    {isOk ? '✓ Точно! ' : `✗ Правильний варіант: ${d.correct}`}
                  </p>
                  <p>{d.explanationUk}</p>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <button
        onClick={handleToggleDone}
        disabled={savingDone}
        className={`w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl px-5 text-xs sm:text-sm font-semibold transition-colors ${
          isDone
            ? 'border border-emerald-700 bg-emerald-950/40 text-emerald-300'
            : 'bg-emerald-700 text-white hover:bg-emerald-600'
        }`}
      >
        <FileCheck2 className="h-4 w-4" />
        {savingDone
          ? 'Збереження...'
          : isDone
            ? 'Цей тренажер пройдено ✓ (натисни, щоб зняти відмітку)'
            : 'Позначити тренажер пройденим (зарахувати англійську сьогодні)'}
      </button>
    </section>
  );
};
