import type { GrammarRuleModule, TutorFeedbackItem } from '../types/app.ts';

export const DETAILED_GRAMMAR_RULES: GrammarRuleModule[] = [
  {
    id: 'gr-01-to-be',
    orderNum: 1,
    category: 'Базова точність',
    level: 'A2–B2',
    titleUk: '1. Ніколи не викидай дієслово «to be» (am / is / are / was / were)',
    shortFormulaEn: 'Subject + am / is / are / was / were + adjective / noun / place',
    ruleSummaryUk:
      'Кожне англійське речення обов’язково має дієслово. Коли в реченні немає дії (описуємо стан, емоцію, рису або місце), дієсловом виступає форма «to be»: am / is / are (теперішній час) або was / were (минулий час).',
    whyHardForUkrainiansUk:
      'В українській мові ми кажемо «Я щаслива» або «Мій голос жахливий» без жодного дієслова. Через це мозок автоматично перекладає дослівно і пропускає is / are.',
    lifehackUk:
      'Якщо подумки в українське речення можна вставити слово «є» («Я [є] щаслива», «Це [є] складно») — англійською обов’язково став am, is або are.',
    speakingTipUk:
      'У розмовній мові завжди використовуй скорочення: I’m, you’re, he’s, she’s, it’s, we’re, they’re — так швидше і природніше.',
    wrongRightPairs: [
      { wrong: 'I so happy', right: "I'm so happy", noteUk: 'потрібно am після I' },
      { wrong: 'My voice so bad', right: 'My voice is so bad', noteUk: 'voice = it → is' },
      { wrong: 'You so worried', right: "You're so worried", noteUk: 'you → are' },
      { wrong: 'They still in the same stage', right: "They're still at the same level", noteUk: 'they → are + at the same level' },
    ],
    exercises: [
      {
        id: 'ex-01-1',
        type: 'fix',
        promptUk: 'Виправ речення, додавши правильну форму to be (скорочено або повністю):',
        questionEn: 'She tired.',
        correctAnswer: "She's tired.",
        acceptedAnswers: ["she's tired", 'she is tired'],
        explanationUk: 'Немає дієслова дії, тому після she ставимо is (або скорочено She’s).',
      },
      {
        id: 'ex-01-2',
        type: 'fix',
        promptUk: 'Виправ речення:',
        questionEn: 'We ready.',
        correctAnswer: "We're ready.",
        acceptedAnswers: ["we're ready", 'we are ready'],
        explanationUk: 'Після we потрібне дієслово-зв’язка are (We’re ready).',
      },
      {
        id: 'ex-01-3',
        type: 'mcq',
        promptUk: 'Обери речення без граматичного пропуску чи зайвої зв’язки:',
        questionEn: 'Який варіант звучить природно й точно в розмовному обговоренні?',
        options: [
          'The whole policy looks unfair and it still unclear to parents.',
          'The whole policy seems unfair and remains unclear to parents.',
          'The whole policy is look unfair and still unclear to parents.',
          'The whole policy looks unfair, so parents still confused.',
        ],
        correctAnswer: 'The whole policy seems unfair and remains unclear to parents.',
        explanationUk: 'Дієслова стану seem / remain не потребують is перед собою, але прикметник confused без дієслова-зв’язки (are/remain) вживати не можна.',
      },
    ],
    feedbackKeywords: ['to be', 'am', 'is', 'are', 'i am', "i'm", 'missing verb'],
  },
  {
    id: 'gr-02-small-not',
    orderNum: 2,
    category: 'Базова точність',
    level: 'A2–B2',
    titleUk: '2. Перевіряй маленьке слово «not» у запереченнях',
    shortFormulaEn: "don't / doesn't / didn't · can't · isn't / aren't · I'm not sure",
    ruleSummaryUk:
      'Заперечення в англійській будується за допомогою допоміжних дієслів із not: don’t / doesn’t / didn’t, can’t, isn’t / aren’t, wasn’t / weren’t. Одне пропущене not перевертає сенс на протилежний.',
    whyHardForUkrainiansUk:
      'У швидкому мовленні концентрація йде на головних словах (sure, afford, lucky), а коротке заперечення випадає або змішується з can замість am.',
    lifehackUk:
      'Перш ніж поставити крапку в заперечній думці, прокрути контрольний чек: «Чи прозвучало слово not?» І запам’ятай: sure — це прикметник, тому з ним завжди am (I’m not sure), а не can.',
    wrongRightPairs: [
      { wrong: 'I can sure', right: "I'm not sure", noteUk: 'sure вживається з to be, а не з can' },
      { wrong: 'for children who can afford it (маючи на увазі бідних)', right: "for children who can't afford it", noteUk: 'без not зміст протилежний' },
      { wrong: 'Anything change', right: 'Nothing changes', noteUk: 'nothing бере дієслово в однині (+s)' },
      { wrong: "They don't lucky", right: "They aren't lucky", noteUk: 'lucky — прикметник, тому aren’t, а не don’t' },
    ],
    exercises: [
      {
        id: 'ex-02-1',
        type: 'fix',
        promptUk: 'Скажи протилежне (зроби заперечення):',
        questionEn: "I'm sure.",
        correctAnswer: "I'm not sure.",
        acceptedAnswers: ["i'm not sure", 'i am not sure'],
        explanationUk: 'Заперечення до I’m sure — I’m not sure (ніколи не I don’t sure чи I can’t sure).',
      },
      {
        id: 'ex-02-2',
        type: 'fix',
        promptUk: 'Зроби заперечне речення:',
        questionEn: 'They can afford it.',
        correctAnswer: "They can't afford it.",
        acceptedAnswers: ["they can't afford it", 'they cannot afford it'],
        explanationUk: 'Після модального can додаємо not → can’t / cannot.',
      },
      {
        id: 'ex-02-3',
        type: 'mcq',
        promptUk: 'Як правильно сказати «Вони не щасливчики» (їм не пощастило)?',
        questionEn: 'Обери правильне заперечення з прикметником lucky:',
        options: ["They don't lucky.", "They aren't lucky.", 'They not lucky.', "They didn't lucky."],
        correctAnswer: "They aren't lucky.",
        explanationUk: 'Перед прикметником (lucky) замість do/don’t завжди стоїть форма to be → aren’t.',
      },
    ],
    feedbackKeywords: ['not', "i'm not sure", "can't", "aren't", 'nothing changes', 'negative'],
  },
  {
    id: 'gr-03-past-stories',
    orderNum: 3,
    category: 'Дієслова й часи',
    level: 'A2–B2',
    titleUk: '3. Тримай всю історію в минулому часі (Past Simple)',
    shortFormulaEn: 'Yesterday: Verb-ed / V2 + were (plural)',
    ruleSummaryUk:
      'Коли розповідаєш історію з минулого, кожне дієслово від першого до останнього речення має залишатися в минулому часі.',
    whyHardForUkrainiansUk:
      'Співрозмовники часто починають історію в минулому, але в середині емоційного переказу зісковзують у теперішній час (I see замість I saw).',
    lifehackUk:
      'На старті розповіді уяви перед очима великий напис «YESTERDAY» і тримай його, доки не закінчиш історію.',
    wrongRightPairs: [
      { wrong: 'I see a guy and I ask him', right: 'I saw a guy and I asked him' },
      { wrong: 'My father give me a lesson', right: 'My father gave me a lesson' },
      { wrong: 'I hide my job from friends', right: 'I hid my job from my friends' },
      { wrong: 'Grades was cancelled', right: 'Grades were cancelled', noteUk: 'grades — множина → were' },
    ],
    referenceTable: {
      titleUk: '12 ключових неправильних дієслів для розповіді історій',
      headers: ['Зараз (V1)', 'Минулий час (V2)', 'Переклад'],
      rows: [
        ['see', 'saw', 'бачити'],
        ['give', 'gave', 'давати'],
        ['hide', 'hid', 'ховати'],
        ['find', 'found', 'знаходити'],
        ['buy', 'bought', 'купувати'],
        ['think', 'thought', 'думати'],
        ['teach', 'taught', 'навчати'],
        ['go', 'went', 'йти / їхати'],
        ['say', 'said', 'казати'],
        ['tell', 'told', 'розповідати комусь'],
        ['spend', 'spent', 'витрачати'],
        ['feel', 'felt', 'відчувати'],
      ],
    },
    exercises: [
      {
        id: 'ex-03-1',
        type: 'fix',
        promptUk: 'Виправ речення, перевівши дієслова в минулий час:',
        questionEn: 'Yesterday I see my mentor and she give me great advice.',
        correctAnswer: 'Yesterday I saw my mentor and she gave me great advice.',
        acceptedAnswers: ['yesterday i saw my mentor and she gave me great advice'],
        explanationUk: 'Обидва дієслова історії мають бути в Past Simple: see → saw, give → gave.',
      },
      {
        id: 'ex-03-2',
        type: 'mcq',
        promptUk: 'Як правильно сказати «Оцінки скасували»?',
        questionEn: 'Обери правильний пасив у минулому часі:',
        options: ['Grades was cancelled.', 'Grades were cancelled.', 'Grades cancelled.', 'Grades is cancelled.'],
        correctAnswer: 'Grades were cancelled.',
        explanationUk: 'Grades — множина, тому в минулому часі обов’язково were, а не was.',
      },
      {
        id: 'ex-03-3',
        type: 'mcq',
        promptUk: 'Обери правильні форми V2 для hide, teach, spend:',
        questionEn: 'Який рядок не має жодної помилки?',
        options: ['hided, teached, spended', 'hid, taught, spent', 'hid, thought, spent', 'hidden, taught, spend'],
        correctAnswer: 'hid, taught, spent',
        explanationUk: 'hide → hid, teach → taught (thought — це від think), spend → spent.',
      },
    ],
    feedbackKeywords: ['past', 'tense', 'grades were', 'saw', 'gave', 'irregular', 'story'],
  },
  {
    id: 'gr-04-third-person-s',
    orderNum: 4,
    category: 'Дієслова й часи',
    level: 'A2–B2',
    titleUk: '4. He, she, it, everyone: обов’язково додавай -s',
    shortFormulaEn: 'He / She / It / Everyone / Nobody + Verb-s / has / doesn’t',
    ruleSummaryUk:
      'У Present Simple підмети he, she, it, а також слова everyone, everybody, nobody, somebody, everything потребують закінчення -s у дієслові (або has / doesn’t).',
    whyHardForUkrainiansUk:
      'В українській слово «всі» граматично множина («всі мають»), але англійське everyone — це граматична однина («кожен один має» → everyone has).',
    lifehackUk:
      'Уявляй, що everyone, nobody і somebody — це «один маленький чоловічок» (як he). А якщо з’являється doesn’t, закінчення -s перестрибує в слово does, і головне дієслово лишається чистим (He doesn’t care).',
    wrongRightPairs: [
      { wrong: "It's look like simple", right: 'It looks simple', noteUk: 'без is перед дієсловом дії' },
      { wrong: 'Everyone have a choice', right: 'Everyone has a choice', noteUk: 'everyone = однина → has' },
      { wrong: "He don't care", right: "He doesn't care", noteUk: 'he → doesn’t' },
    ],
    exercises: [
      {
        id: 'ex-04-1',
        type: 'mcq',
        promptUk: 'Заповни пропуск правильним дієсловом:',
        questionEn: 'Nobody _____ the real answer yet.',
        options: ['know', 'knows', 'knowing', "don't know"],
        correctAnswer: 'knows',
        explanationUk: 'Nobody граматично є одниною (як he/it), тому дієслово отримує -s → knows.',
      },
      {
        id: 'ex-04-2',
        type: 'fix',
        promptUk: 'Виправ речення в Present Simple:',
        questionEn: 'Everyone have their own view, and it seem logical.',
        correctAnswer: 'Everyone has their own view, and it seems logical.',
        acceptedAnswers: [
          'everyone has their own view, and it seems logical',
          'everyone has his or her own view, and it seems logical',
        ],
        explanationUk: 'Everyone → has; it → seems.',
      },
      {
        id: 'ex-04-3',
        type: 'mcq',
        promptUk: 'Як правильно сказати «Це виглядає просто»?',
        questionEn: 'Обери правильний варіант:',
        options: ["It's look simple.", 'It look like simple.', 'It looks simple.', 'It looking simple.'],
        correctAnswer: 'It looks simple.',
        explanationUk: 'Перед дієсловом look не ставимо is; додаємо -s → It looks simple.',
      },
    ],
    feedbackKeywords: ['everyone', 'nobody', 'third person', '-s', "doesn't", 'has'],
  },
  {
    id: 'gr-05-pronouns',
    orderNum: 5,
    category: 'Базова точність',
    level: 'A2–B2',
    titleUk: '5. Займенники: he / his / him та they / their / them',
    shortFormulaEn: 'Subject (he/they) · Possessive + Noun (his/their + noun) · Object (him/them)',
    ruleSummaryUk:
      'Один займенник виконує дію (he, she, they, I), другий показує належність перед іменником (his, her, their, my), а третій отримує дію після дієслова чи прийменника (him, her, them, me).',
    whyHardForUkrainiansUk:
      'В українській «його» звучить однаково і для належності («його вибір» = his choice), і для об’єкта дії («бачу його» = see him), через що в англійській часто ставлять him перед іменником або плутають his/their.',
    lifehackUk:
      'Займенники his, her, their, my ніколи не ходять самі — за ними завжди стоїть іменник (his army, their money). А him / them / me стоять після дієслова або прийменника (tell him, with them).',
    wrongRightPairs: [
      { wrong: 'him choice', right: 'his choice' },
      { wrong: 'them parents', right: 'their parents' },
      { wrong: 'Napoleon lost their control', right: 'Napoleon lost his control', noteUk: 'Наполеон — одна людина → his' },
    ],
    referenceTable: {
      titleUk: 'Шпаргалка форм займенників',
      headers: ['Хто робить дію', 'Чий (перед іменником)', 'Кому / кого (після дієслова)'],
      rows: [
        ['he (він)', 'his (його)', 'him (йому / його)'],
        ['she (вона)', 'her (її)', 'her (їй / її)'],
        ['they (вони)', 'their (їхній)', 'them (їм / їх)'],
        ['I (я)', 'my (мій)', 'me (мені / мене)'],
      ],
    },
    exercises: [
      {
        id: 'ex-05-1',
        type: 'mcq',
        promptUk: 'Обери правильну пару слів для пропусків:',
        questionEn: 'He wanted power, ___ army was huge, and people followed ___.',
        options: ['him / his', 'his / him', 'their / him', 'his / he'],
        correctAnswer: 'his / him',
        explanationUk: 'Перед іменником army стоїть присвійне his; після дієслова followed стоїть об’єктне him.',
      },
      {
        id: 'ex-05-2',
        type: 'fix',
        promptUk: 'Виправ займенник у реченні:',
        questionEn: 'Napoleon lost their control when him soldiers retreated.',
        correctAnswer: 'Napoleon lost his control when his soldiers retreated.',
        acceptedAnswers: ['napoleon lost his control when his soldiers retreated'],
        explanationUk: 'Napoleon — чоловік в однині, тому his control і his soldiers.',
      },
    ],
    feedbackKeywords: ['his', 'him', 'their', 'them', 'pronoun'],
  },
  {
    id: 'gr-06-questions',
    orderNum: 6,
    category: 'Питання й структура',
    level: 'A2–B2',
    titleUk: '6. Питання: питальне слово + помічник + людина + дієслово',
    shortFormulaEn: 'Wh-word + do / does / did / is / are / was + person + base verb?',
    ruleSummaryUk:
      'Пряме англійське запитання обов’язково потребує допоміжного дієслова (do / does / did / is / are / was) перед підметом. У хвостикових питаннях (tag questions) повторюємо допоміжне дієслово й підмет (isn’t it?).',
    whyHardForUkrainiansUk:
      'В українській ми будуємо питання самою інтонацією без зміни порядку слів («Чому цей хлопець стріляє в нього?»). Через це випадає did / is / are, а після did помилково лишають V2 (did he went).',
    lifehackUk:
      'Уяви, що did — це магніт, який забирає на себе весь минулий час. Після did головне дієслово завжди повертається в чисту форму: did he go (не went), did she say (не said).',
    wrongRightPairs: [
      { wrong: 'Why this guy shooting him?', right: 'Why did this guy shoot him? / Why is this guy shooting him?' },
      { wrong: 'What the person I choose?', right: 'Which person would I choose?' },
      { wrong: "How it's going for you? (про минуле)", right: 'How was it for you?' },
      { wrong: 'Who do you think is winner?', right: 'Who do you think won?' },
      { wrong: "It's the same, isn't?", right: "It's the same, isn't it?", noteUk: 'у хвостику завжди лишається підмет it' },
    ],
    exercises: [
      {
        id: 'ex-06-1',
        type: 'fix',
        promptUk: 'Перетвори твердження «He took power.» на запитання, що починається з When:',
        questionEn: 'When ___?',
        correctAnswer: 'When did he take power?',
        acceptedAnswers: ['when did he take power'],
        explanationUk: 'Питання в Past Simple: When + did + he + take (базова форма, не took).',
      },
      {
        id: 'ex-06-2',
        type: 'fix',
        promptUk: 'Перетвори твердження «She was popular.» на запитання, що починається з Why:',
        questionEn: 'Why ___?',
        correctAnswer: 'Why was she popular?',
        acceptedAnswers: ['why was she popular'],
        explanationUk: 'Коли в реченні вже є was/were, саме воно виноситься перед підметом: Why was she popular?',
      },
      {
        id: 'ex-06-3',
        type: 'mcq',
        promptUk: 'Обери правильний хвостик (tag question):',
        questionEn: "The argument sounds convincing, _____?",
        options: ["isn't?", "doesn't it?", "isn't it?", "doesn't?"],
        correctAnswer: "doesn't it?",
        explanationUk: 'У реченні дієслово sounds (Present Simple), підмет argument (it) → хвостик doesn’t it?',
      },
    ],
    feedbackKeywords: ['question', 'did', "isn't it", 'auxiliary', 'питання'],
  },
  {
    id: 'gr-07-say-tell-ask',
    orderNum: 7,
    category: 'Прийменники й лексика B2→C1',
    level: 'B2',
    titleUk: '7. Різниця між say, tell (+ особа) і ask',
    shortFormulaEn: 'say (that)... · tell SOMEONE (that)... · ask (someone) if/what...',
    ruleSummaryUk:
      '«Say» передає самі слова або думку без обов’язкового слухача. «Tell» завжди вимагає вказати, кому саме ти це кажеш (tell me, told her). «Ask» використовуємо лише для запитань або прохань.',
    whyHardForUkrainiansUk:
      'Українські «сказати», «розказати», «попросити» часто перекривають одне одного в побуті, і слово ask помилково вживають там, де людина просто висловлює тезу або передає відповідь.',
    lifehackUk:
      'Якщо в тебе в голові немає знака питання (або прохання про дію) — це точно не «ask». А якщо після слова одразу йде «me / him / them» — обирай «tell», а не «say».',
    wrongRightPairs: [
      { wrong: "I don't want to ask that money is luck", right: "I don't want to say that money is luck" },
      { wrong: 'My father asked me, okay, I can help', right: 'My father told me he could help' },
      { wrong: 'She said me the truth', right: 'She told me the truth / She said the truth to me' },
    ],
    referenceTable: {
      titleUk: 'Точне розмежування say / tell / ask',
      headers: ['Слово', 'Схема вживання', 'Природний приклад'],
      rows: [
        ['say', 'висловити думку чи слова', "I'd say luck matters less than persistence."],
        ['tell + особа', 'передати інформацію комусь', 'My father told me to earn my own money.'],
        ['ask', 'поставити питання або попросити', 'I asked him if I could join the debate.'],
      ],
    },
    exercises: [
      {
        id: 'ex-07-1',
        type: 'mcq',
        promptUk: 'Яке дієслово точне в цьому реченні?',
        questionEn: 'The coach _____ us that clear examples win debates.',
        options: ['said', 'told', 'asked', 'spoke'],
        correctAnswer: 'told',
        explanationUk: 'Одразу після дієслова стоїть особа (us), тому потрібне told.',
      },
      {
        id: 'ex-07-2',
        type: 'mcq',
        promptUk: 'Як природно висловити власну оцінку в дебатах?',
        questionEn: "I'd _____ that preparation matters more than luck.",
        options: ['tell', 'ask', 'say', 'tell to you'],
        correctAnswer: 'say',
        explanationUk: 'Стала фраза для висловлення думки без слухача — I’d say (that)...',
      },
    ],
    feedbackKeywords: ['say', 'tell', 'ask', 'told'],
  },
  {
    id: 'gr-08-comparatives',
    orderNum: 8,
    category: 'Прийменники й лексика B2→C1',
    level: 'A2–B2',
    titleUk: '8. Порівняння: -er / -est або more / most, ніколи разом',
    shortFormulaEn: 'Short (1 syl): cheaper / the cheapest · Long (2–3+ syl): more / the most expensive',
    ruleSummaryUk:
      'Короткі прикметники утворюють ступені порівняння за допомогою -er / -est. Довгі — за допомогою more / most. Подвійне порівняння («more cheaper») — груба помилка. Перед найвищим ступенем (superlative) ставимо артикль «the» та іменник або контекст.',
    whyHardForUkrainiansUk:
      'Для підсилення хочеться додати слово «більш» перед уже зміненим словом (як «більш дешевший»), або забути артикль the у найвищому ступені.',
    lifehackUk:
      'Рахуй склади. Один склад → -er (cheap → cheaper). Три й більше складів → more (expensive → more expensive). Якщо вже є -er, слово more заборонене!',
    wrongRightPairs: [
      { wrong: 'more cheaper', right: 'cheaper' },
      { wrong: 'more hardest', right: 'harder / the hardest' },
      { wrong: 'the most small', right: 'the smallest' },
      { wrong: 'luckiest (окремо без іменника/the)', right: 'the luckiest person' },
    ],
    exercises: [
      {
        id: 'ex-08-1',
        type: 'fix',
        promptUk: 'Прибери зайве подвійне порівняння:',
        questionEn: 'This strategy is more cheaper and more effective.',
        correctAnswer: 'This strategy is cheaper and more effective.',
        acceptedAnswers: ['this strategy is cheaper and more effective'],
        explanationUk: 'Cheap має 1 склад → просто cheaper (без more). Effective довге → more effective.',
      },
      {
        id: 'ex-08-2',
        type: 'mcq',
        promptUk: 'Як правильно сказати «найменший ризик»?',
        questionEn: 'Обери правильний найвищий ступінь:',
        options: ['the most small risk', 'the smaller risk', 'the smallest risk', 'most smallest risk'],
        correctAnswer: 'the smallest risk',
        explanationUk: 'Small — короткий прикметник: the smallest.',
      },
    ],
    feedbackKeywords: ['more', 'cheaper', 'hardest', 'comparative', 'superlative'],
  },
  {
    id: 'gr-09-no-will-after-if',
    orderNum: 9,
    category: 'Дієслова й часи',
    level: 'B2',
    titleUk: '9. Жодного «will» після «if», «when», «before», «after», «as soon as»',
    shortFormulaEn: 'If / When / As soon as + Present Simple, ... will + base verb',
    ruleSummaryUk:
      'У частині речення з умовою або часом (після if, when, before, after, until, as soon as) про майбутнє говоримо через Present Simple. Слово «will» переносимо лише в головну частину речення.',
    whyHardForUkrainiansUk:
      'В українській ми вільно ставимо майбутній час в обох частинах: «Якщо я зроблю помилку (майб.) / Якщо ти тиснутимеш (майб.), я відповім». Тому рука сама тягнеться до «If I will...».',
    lifehackUk:
      'Запам’ятай бар’єр: слова if, when, before, after, as soon as не пускають will у свою половину речення. Тримай Present Simple після них і став will лише після коми.',
    wrongRightPairs: [
      { wrong: 'If I will make a mistake, correct me', right: 'If I make a mistake, correct me' },
      { wrong: 'If you will push me, I push back', right: "If you push me, I'll push back" },
      { wrong: 'When I will finish, I will call you', right: "When I finish, I'll call you" },
    ],
    exercises: [
      {
        id: 'ex-09-1',
        type: 'fix',
        promptUk: 'Виправ помилку з will у першому умовному реченні:',
        questionEn: 'If you will explain your point clearly, the jury will agree.',
        correctAnswer: 'If you explain your point clearly, the jury will agree.',
        acceptedAnswers: ['if you explain your point clearly, the jury will agree'],
        explanationUk: 'Після if вживаємо Present Simple (explain), а will залишаємо в другій частині.',
      },
      {
        id: 'ex-09-2',
        type: 'mcq',
        promptUk: 'Як правильно сказати «Щойно я закінчу, я тобі зателефоную»?',
        questionEn: 'Обери правильне речення:',
        options: [
          "As soon as I'll finish, I call you.",
          "As soon as I finish, I'll call you.",
          "As soon as I'll finish, I'll call you.",
          'As soon as I finished, I call you.',
        ],
        correctAnswer: "As soon as I finish, I'll call you.",
        explanationUk: 'Після as soon as — Present Simple (finish), в основній частині — will call.',
      },
    ],
    feedbackKeywords: ['if', 'will', 'conditional', 'when', 'as soon as'],
  },
  {
    id: 'gr-10-articles',
    orderNum: 10,
    category: 'Артиклі й іменники',
    level: 'B2',
    titleUk: '10. Артиклі: a / an, the або нульовий артикль',
    shortFormulaEn: 'a/an = один із багатьох · the = саме той конкретний · Ø = країни, міста, абстрактні ідеї загалом',
    ruleSummaryUk:
      '«A / an» ставимо перед злічуваним іменником в однині, коли згадуємо його вперше («один із»). «The» — коли і ти, і співрозмовник точно знаєте, про який предмет ідеться. Без артикля вживаємо більшість країн, міст та загальні поняття (Money, Grades, Education).',
    whyHardForUkrainiansUk:
      'В українській мові артиклів немає взагалі, тому це найдовша тема для автоматизації: хочеться або пропустити артикль перед одиничним предметом (It was defeat ✗), або поставити зайве the перед країною (in the France ✗).',
    lifehackUk:
      'Простий тест у голові: якщо можеш подумки підставити «отой самий / саме цей» — бери «the». Якщо «якийсь один» — бери «a / an». Якщо говориш про ідею чи країну загалом — артикль не потрібен.',
    wrongRightPairs: [
      { wrong: 'in the France', right: 'in France', noteUk: 'більшість країн — без артикля' },
      { wrong: 'joined to revolution', right: 'joined the revolution', noteUk: 'конкретна історична подія + join без to' },
      { wrong: 'It was defeat', right: 'It was a defeat / It was a mistake', noteUk: 'злічуваний іменник в однині не буває «голим»' },
    ],
    exercises: [
      {
        id: 'ex-10-1',
        type: 'mcq',
        promptUk: 'Обери правильний варіант з артиклями:',
        questionEn: 'She studied _____ law in _____ Norway and got _____ great internship.',
        options: ['the / the / a', '— / — / a', 'a / the / the', '— / a / —'],
        correctAnswer: '— / — / a',
        explanationUk: 'Law (загальна сфера) і Norway (країна) — без артикля; internship (злічувана однина вперше) — з a.',
      },
      {
        id: 'ex-10-2',
        type: 'fix',
        promptUk: 'Виправ 2 помилки в реченні (артикль перед країною і перед одниною):',
        questionEn: 'In the France, it was mistake to ignore voters.',
        correctAnswer: 'In France, it was a mistake to ignore voters.',
        acceptedAnswers: ['in france, it was a mistake to ignore voters'],
        explanationUk: 'France без the; mistake в однині обов’язково бере артикль a (a mistake).',
      },
    ],
    feedbackKeywords: ['article', 'a/an', 'the', 'france', 'артикль'],
  },
  {
    id: 'gr-11-present-perfect-vs-past',
    orderNum: 11,
    category: 'Дієслова й часи',
    level: 'B2',
    titleUk: '11. Present Perfect vs Past Simple: досвід чи точний час?',
    shortFormulaEn: 'Experience / Result now: have/has + V3 · Exact time in past: V2 (Past Simple)',
    ruleSummaryUk:
      'Використовуй Present Perfect (have/has + V3), коли важливий сам досвід у житті без точної дати або дія триває досі. Щойно називаєш конкретний момент у минулому (yesterday, in 2023, two days ago) — миттєво переходь на Past Simple.',
    whyHardForUkrainiansUk:
      'В українській є лише один минулий час, тому важко розділити «Я жила в Норвегії (як факт мого досвіду)» і «Я жила там у 2023 році».',
    lifehackUk:
      'Запитай себе: чи є в реченні відповідь на «КОЛИ?» (yesterday, last week, in 2023)? Якщо так — Past Simple. Якщо дата неважлива, а важливий сам факт «у мене вже є цей досвід / це досі триває» — Present Perfect.',
    wrongRightPairs: [
      { wrong: 'I have lived in Norway in 2023', right: 'I lived in Norway in 2023', noteUk: 'є точна дата in 2023 → Past Simple' },
      { wrong: 'I live in Paris for two years (досі там)', right: "I've lived in Paris for two years", noteUk: 'почалося в минулому й триває дотепер → Present Perfect' },
    ],
    referenceTable: {
      titleUk: 'Швидкий вибір часу',
      headers: ['Ситуація', 'Час', 'Приклад'],
      rows: [
        ['Життєвий досвід (без дати)', 'Present Perfect', "I've lived in Norway and France."],
        ['Триває дотепер (for / since)', 'Present Perfect', "I've studied English for years."],
        ['Точний час у минулому (in 2023 / yesterday)', 'Past Simple', 'I lived in Norway in 2023.'],
      ],
    },
    exercises: [
      {
        id: 'ex-11-1',
        type: 'mcq',
        promptUk: 'Обери правильний час, зважаючи на маркер in 2023:',
        questionEn: 'I _____ to Oslo in 2023.',
        options: ['have moved', 'moved', 'move', 'was move'],
        correctAnswer: 'moved',
        explanationUk: 'Є точна дата в минулому (in 2023), тому використовуємо Past Simple (moved).',
      },
      {
        id: 'ex-11-2',
        type: 'mcq',
        promptUk: 'Обери правильний час для дії, яка почалася давно і досі триває:',
        questionEn: 'She _____ as a screenwriter for four years.',
        options: ['worked (і досі працює)', 'has worked', 'works', 'is work'],
        correctAnswer: 'has worked',
        explanationUk: 'Дія триває дотепер (for four years) → Present Perfect (has worked).',
      },
    ],
    feedbackKeywords: ['present perfect', 'past simple', 'experience', 'have/has'],
  },
  {
    id: 'gr-12-fixed-prepositions',
    orderNum: 12,
    category: 'Прийменники й лексика B2→C1',
    level: 'B2',
    titleUk: '12. Дієслова та прикметники з фіксованими прийменниками',
    shortFormulaEn: 'wait for · depend on · listen to · good at · interested in · afraid of · enter Ø',
    ruleSummaryUk:
      'У багатьох англійських дієсловах і прикметниках прийменник не збігається з українським. Їх треба вчити як одне ціле слово-зв’язку.',
    whyHardForUkrainiansUk:
      'Ми кажемо «залежить ВІД» (тягне сказати depend from замість on), «боїться» без прийменника (забуваємо of у afraid of), або «увійти В кімнату» (ставимо зайве into після enter).',
    lifehackUk:
      'Приклеюй прийменник одразу до слова під час озвучки: не просто «depend», а «depend-ON»; не «enter into», а «enter-кімнату».',
    wrongRightPairs: [
      { wrong: 'depend from your parents', right: 'depend on your parents' },
      { wrong: 'good in coding', right: 'good at coding' },
      { wrong: 'enter into the room', right: 'enter the room', noteUk: 'enter не бере into!' },
      { wrong: 'listen me', right: 'listen to me' },
      { wrong: 'work like an HR', right: 'work as an HR specialist', noteUk: 'професія / роль = as' },
    ],
    referenceTable: {
      titleUk: 'Обов’язкові пари дієслів і прикметників із прийменниками',
      headers: ['Пара', 'Приклад у реченні'],
      rows: [
        ['wait for', "I'm waiting for the debate."],
        ['depend on', 'It depends on your parents.'],
        ['listen to', 'Listen to me carefully.'],
        ['good at', "She's good at coding."],
        ['interested in', "I'm interested in psychology."],
        ['afraid of', 'Children are afraid of failing.'],
        ['buy something for someone', 'I bought it for my sister.'],
        ['close to', "She's close to her sister."],
        ['work as (a role)', 'I worked as an HR specialist.'],
        ['enter (без прийменника)', 'Enter the room.'],
      ],
    },
    exercises: [
      {
        id: 'ex-12-1',
        type: 'mcq',
        promptUk: 'Обери правильний прийменник після дієслова depend:',
        questionEn: 'Our final decision depends _____ the evidence we find.',
        options: ['from', 'of', 'on', 'at'],
        correctAnswer: 'on',
        explanationUk: 'Правильна зв’язка лише depend on (або rely on).',
      },
      {
        id: 'ex-12-2',
        type: 'fix',
        promptUk: 'Виправ два неправильні прийменники:',
        questionEn: 'When she entered into the studio, she said she is good in storytelling.',
        correctAnswer: 'When she entered the studio, she said she is good at storytelling.',
        acceptedAnswers: [
          'when she entered the studio, she said she is good at storytelling',
          'when she entered the studio, she said she was good at storytelling',
        ],
        explanationUk: 'Enter вживається без прийменника (enter the studio), а здібності передає пара good at.',
      },
    ],
    feedbackKeywords: ['preposition', 'depend on', 'rely on', 'wait for', 'enter', 'good at'],
  },

  // ---------------- EXTRA B2 -> C1 MODULES ("БАГАТО, ЩОБ ВИВЧИТИ ЩЕ БІЛЬШЕ") ----------------
  {
    id: 'gr-13-uncountable-and-criteria',
    orderNum: 13,
    category: 'Артиклі й іменники',
    level: 'B2→C1',
    titleUk: '13. Підступні незлічувані іменники та слово «criteria»',
    shortFormulaEn: 'advice / information / feedback / progress / research (Ø -s, singular) · criterion → criteria',
    ruleSummaryUk:
      'Слова advice, information, feedback, knowledge, progress, research, work, money в англійській НЕ мають множини (-s) і не беруть артикль a/an. А слово criteria — це вже множина від criterion.',
    whyHardForUkrainiansUk:
      'В українській ми легко кажемо «два хороших фідбеки», «багато порад», «ця критерія». У результаті з’являються помилкові *advices*, *informations*, *a feedback*, *criterias*.',
    lifehackUk:
      'Якщо хочеш порахувати пораду чи новину, додай прокладку «a piece of»: a piece of advice, a piece of feedback. І запам’ятай: «criteria» вже закінчується на -a, як множина — ніякого -s зверху (many criteria, one criterion).',
    wrongRightPairs: [
      { wrong: 'give me an advice / advices', right: 'give me advice / a piece of advice' },
      { wrong: 'one criterias / those criterias', right: 'one criterion / those criteria' },
      { wrong: 'a useful feedback', right: 'useful feedback / helpful feedback' },
      { wrong: 'Informations are outdated', right: 'The information is outdated' },
    ],
    exercises: [
      {
        id: 'ex-13-1',
        type: 'mcq',
        promptUk: 'Як правильно сказати «Ці критерії несправедливі»?',
        questionEn: 'Обери граматично точне речення B2→C1:',
        options: [
          'These criterias are unfair.',
          'This criteria are unfair.',
          'These criteria are unfair.',
          'Those criterion are unfair.',
        ],
        correctAnswer: 'These criteria are unfair.',
        explanationUk: 'Criteria — це вже множина (тому these + are, без -s). Однина — this criterion is.',
      },
      {
        id: 'ex-13-2',
        type: 'fix',
        promptUk: 'Виправ типові помилки з незлічуваними словами:',
        questionEn: 'She gave me a really helpful feedback and two good advices.',
        correctAnswer: 'She gave me really helpful feedback and two pieces of good advice.',
        acceptedAnswers: [
          'she gave me really helpful feedback and two pieces of good advice',
          'she gave me helpful feedback and good advice',
        ],
        explanationUk: 'Feedback і advice незлічувані: без a та без -s.',
      },
    ],
    feedbackKeywords: ['criteria', 'criterion', 'feedback', 'advice', 'uncountable'],
  },
  {
    id: 'gr-14-fewer-less-quantifiers',
    orderNum: 14,
    category: 'Артиклі й іменники',
    level: 'B2→C1',
    titleUk: '14. Fewer vs Less · A number of vs The amount of',
    shortFormulaEn: 'fewer + countable plural (mistakes, grades) · less + uncountable (stress, time)',
    ruleSummaryUk:
      '«Fewer» (менше) і «a number of» (кілька/низка) вживаємо зі словами, які можна порахувати поштучно в множині. «Less» і «an amount of» — з тим, що не рахується поштучно (час, стрес, мотивація, тиск).',
    whyHardForUkrainiansUk:
      'Одне українське слово «менше» підходить для всього: «менше оцінок» і «менше стресу». Через це в англійській майже завжди ставлять less замість fewer.',
    lifehackUk:
      'Перевіряй останню літеру слова: якщо бачиш множину на -s (grades, students, mistakes) — бери FEWER (бо можеш порахувати на пальцях). Немає -s (pressure, time, money) — бери LESS.',
    wrongRightPairs: [
      { wrong: 'less students / less mistakes', right: 'fewer students / fewer mistakes' },
      { wrong: 'big amount of people', right: 'a large number of people' },
      { wrong: 'fewer stress', right: 'less stress' },
    ],
    exercises: [
      {
        id: 'ex-14-1',
        type: 'mcq',
        promptUk: 'Обери точну пару для дебатів про освіту:',
        questionEn: 'Without rankings, students experience _____ anxiety and make _____ careless mistakes.',
        options: ['fewer / less', 'less / fewer', 'less / less', 'fewer / fewer'],
        correctAnswer: 'less / fewer',
        explanationUk: 'Anxiety незлічуване → less anxiety; mistakes у множині злічувані → fewer mistakes.',
      },
      {
        id: 'ex-14-2',
        type: 'mcq',
        promptUk: 'Увага на узгодження дієслова з "a number of" vs "the number of":',
        questionEn: '_____ applicants who withdrew after the first round _____ surprisingly high.',
        options: [
          'A number of / was',
          'The number of / was',
          'The number of / were',
          'A large amount of / was',
        ],
        correctAnswer: 'The number of / was',
        explanationUk: '«The number of + plural noun» означає «кількість (одна цифра)», тому бере дієслово в однині (was). Натомість «A number of» (= кілька) бере множину (were).',
      },
      {
        id: 'ex-14-3',
        type: 'fix',
        promptUk: 'Виправ 2 помилки з кількісними словами рівня C1:',
        questionEn: 'A big amount of participants reported fewer stress during the trial.',
        correctAnswer: 'A large number of participants reported less stress during the trial.',
        acceptedAnswers: [
          'a large number of participants reported less stress during the trial',
          'a large number of participants reported lower stress during the trial',
        ],
        explanationUk: 'Злічувані participants беруть a large number of (не amount); незлічуваний stress бере less (не fewer).',
      },
    ],
    feedbackKeywords: ['fewer', 'less', 'amount', 'number of'],
  },
  {
    id: 'gr-15-confused-verbs-b2-c1',
    orderNum: 15,
    category: 'Прийменники й лексика B2→C1',
    level: 'B2→C1',
    titleUk: '15. Точний вибір дієслів й іменників: abolish vs eradicate · improve vs upgrade',
    shortFormulaEn: 'abolish a system/grades · eradicate a disease · improve a skill · upgrade tech/gear',
    ruleSummaryUk:
      'На рівні B2→C1 точність залежить від того, з яким іменником поєднується слово. Системи, закони й правила ми «abolish» (скасовуємо), хвороби/бідність — «eradicate» (викорінюємо). Навички, здоров’я, якість — «improve», а техніку/софт/тариф — «upgrade». Комісію у школі чи парламенті називаємо «committee», а відсоток з продажів — «commission».',
    whyHardForUkrainiansUk:
      'У перекладі схожі слова виглядають синонімами («усунути», «покращити», «комісія»), але в англійській їхні контексти жорстко розділені.',
    lifehackUk:
      'Запам’ятай асоціації: ERadicate = як лікування хвороби (disease, poverty). ABolish = скасувати офіційний порядок (grades, law). UPgrade = оновити девайс або статус (laptop, ticket); IMprove = прокачати себе або ситуацію (skills, writing).',
    wrongRightPairs: [
      { wrong: 'eradicate grades', right: 'abolish / eliminate grades', noteUk: 'eradicate — про хвороби чи бідність' },
      { wrong: 'upgrade my speaking skills', right: 'improve / sharpen my speaking skills', noteUk: 'upgrade — для техніки й тарифів' },
      { wrong: 'relay on parents', right: 'rely on parents', noteUk: 'rely = покладатися; relay = передавати естафету' },
      { wrong: 'a school commission', right: 'a school committee / board', noteUk: 'commission — про виплати або держзамовлення' },
    ],
    exercises: [
      {
        id: 'ex-15-1',
        type: 'mcq',
        promptUk: 'Яке дієслово природно звучить зі словами «letter grades» у дебатах?',
        questionEn: 'Some reformers propose to _____ letter grades altogether.',
        options: ['eradicate', 'abolish', 'upgrade', 'relay'],
        correctAnswer: 'abolish',
        explanationUk: 'Офіційні системи, правила чи оцінювання скасовують словом abolish або phase out.',
      },
      {
        id: 'ex-15-2',
        type: 'mcq',
        promptUk: 'Обери правильну пару слів:',
        questionEn: 'You can _____ your laptop, but you _____ your argumentative skills.',
        options: ['improve / upgrade', 'upgrade / improve', 'rely / relay', 'abolish / eradicate'],
        correctAnswer: 'upgrade / improve',
        explanationUk: 'Техніку — upgrade, навички — improve.',
      },
    ],
    feedbackKeywords: ['abolish', 'eradicate', 'improve', 'upgrade', 'committee', 'commission', 'rely', 'relay'],
  },
  {
    id: 'gr-16-indirect-questions',
    orderNum: 16,
    category: 'Питання й структура',
    level: 'B2→C1',
    titleUk: '16. Непрямі (ввічливі) запитання: прямий порядок слів!',
    shortFormulaEn: 'Could you tell me + wh-word + SUBJECT + VERB? (без do/does/did)',
    ruleSummaryUk:
      'Коли питання починається ввічливою рамкою (Could you tell me..., Do you know..., I wonder..., Have you considered...), друга частина має ПРЯМИЙ порядок слів, як у звичайному реченні, без винесення do / does / did.',
    whyHardForUkrainiansUk:
      'Щойно вивчивши, що в питанні треба do/did перед підметом, мозок ставить його всюди, і виходить подвійне питання: *Do you know where did she go?* ✗.',
    lifehackUk:
      'У непрямому питанні перша частина («Do you know...?») вже забрала на себе всю «питальність». Тому після what / where / why / whether став звичайне речення: «...where she went».',
    wrongRightPairs: [
      { wrong: 'Could you tell me where does she live?', right: 'Could you tell me where she lives?' },
      { wrong: 'Do you know why did grades disappear?', right: 'Do you know why grades disappeared?' },
      { wrong: 'I wonder what is this based on?', right: 'I wonder what this is based on.' },
    ],
    exercises: [
      {
        id: 'ex-16-1',
        type: 'fix',
        promptUk: 'Виправ порядок слів у непрямому питанні:',
        questionEn: 'Could you tell me why did the committee reject this proposal?',
        correctAnswer: 'Could you tell me why the committee rejected this proposal?',
        acceptedAnswers: ['could you tell me why the committee rejected this proposal'],
        explanationUk: 'Після Could you tell me прибираємо did і ставимо дієслово в минулому часі після підмета: why the committee rejected.',
      },
      {
        id: 'ex-16-2',
        type: 'mcq',
        promptUk: 'Обери правильне ввічливе запитання:',
        questionEn: 'Чи не підкажеш, на чому ґрунтується цей висновок?',
        options: [
          'Do you know what is this conclusion based on?',
          'Do you know what this conclusion is based on?',
          'Do you know on what does this conclusion base?',
          'Do you know what this conclusion based on?',
        ],
        correctAnswer: 'Do you know what this conclusion is based on?',
        explanationUk: 'Прямий порядок слів: what + this conclusion + is based on.',
      },
    ],
    feedbackKeywords: ['indirect', 'do you know', 'could you tell me', 'непряме'],
  },
  {
    id: 'gr-17-gerund-vs-infinitive',
    orderNum: 17,
    category: 'Дієслова й часи',
    level: 'B2→C1',
    titleUk: '17. Герундій (-ing) vs Інфінітив (to + V)',
    shortFormulaEn: 'suggest / avoid / enjoy / consider / look forward to + V-ing · decide / manage / afford / fail + to V',
    ruleSummaryUk:
      'Частина дієслів і всі фрази з прийменником (including «look forward to», «be used to», «instead of») вимагають форми на -ing. Інші дієслова наміру чи планування вимагають інфінітиву з «to».',
    whyHardForUkrainiansUk:
      'В українській ми завжди кажемо інфінітив: «пропоную ПІТИ» (*suggest to go* ✗), «чекаю з нетерпінням НА ЗУСТРІЧ» (*look forward to meet* ✗).',
    lifehackUk:
      'Після БУДЬ-ЯКОГО прийменника (about, of, in, without, instead of, та навіть у сталій фразі look forward TO) майже завжди йде -ing! А «suggest / recommend» також тягнуть -ing (suggest changing, NOT suggest to change).',
    wrongRightPairs: [
      { wrong: 'I suggest to rewrite this scene', right: 'I suggest rewriting this scene' },
      { wrong: 'I look forward to hear from you', right: 'I look forward to hearing from you', noteUk: 'to тут прийменник → -ing' },
      { wrong: 'Before to start, think carefully', right: 'Before starting, think carefully' },
    ],
    exercises: [
      {
        id: 'ex-17-1',
        type: 'mcq',
        promptUk: 'Обери правильну форму після suggest:',
        questionEn: 'The editor suggested _____ the opening scene.',
        options: ['to cut', 'cutting', 'cut', 'to cutting'],
        correctAnswer: 'cutting',
        explanationUk: 'Дієслово suggest не вживається з to + V; правильна форма — suggest + V-ing (cutting).',
      },
      {
        id: 'ex-17-2',
        type: 'fix',
        promptUk: 'Виправ помилку після прийменника:',
        questionEn: 'We look forward to debate this topic instead of to memorize rules.',
        correctAnswer: 'We look forward to debating this topic instead of memorizing rules.',
        acceptedAnswers: ['we look forward to debating this topic instead of memorizing rules'],
        explanationUk: 'І після look forward to, і після instead of потрібен герундій (-ing).',
      },
    ],
    feedbackKeywords: ['suggest', 'gerund', 'infinitive', 'look forward', '-ing'],
  },
  {
    id: 'gr-18-modals-past-certainty',
    orderNum: 18,
    category: 'Дієслова й часи',
    level: 'B2→C1',
    titleUk: '18. Модальні конструкції про минуле та впевненість (must have / should have)',
    shortFormulaEn: 'must have V3 (точно так було) · can’t have V3 (не могло бути) · should have V3 (варто було, але ні)',
    ruleSummaryUk:
      'Щоб оцінити подію в минулому на рівні B2→C1, після модального дієслова ставимо have + V3: must have + V3 (майже 100% припущення), might/could have + V3 (можливо), should have + V3 (жаль або критика: варто було зробити інакше).',
    whyHardForUkrainiansUk:
      'Хочеться перекласти дослівно: «Він мав би сказати» як *He had to say*, хоча для жалю про невиконане правильне саме *He should have said*.',
    lifehackUk:
      'Зустрів «had to» — це просто факт змушеності в минулому («мусив і зробив»). А «should have + V3» — це емоція жалю або поради заднім числом («треба було б, але не зробив»).',
    wrongRightPairs: [
      { wrong: 'You had to tell me earlier! (докір)', right: 'You should have told me earlier!' },
      { wrong: 'She must forgot about the deadline', right: 'She must have forgotten about the deadline' },
    ],
    exercises: [
      {
        id: 'ex-18-1',
        type: 'mcq',
        promptUk: 'Вислови впевнений здогад про минулу подію:',
        questionEn: 'The director looks exhausted; the shoot _____ over twelve hours.',
        options: ['must last', 'must have lasted', 'should last', 'had to lasted'],
        correctAnswer: 'must have lasted',
        explanationUk: 'Припущення про минуле з високою впевненістю → must have + V3.',
      },
      {
        id: 'ex-18-2',
        type: 'mcq',
        promptUk: 'Вислови логічне заперечення про минуле («Не може бути, щоб...»):',
        questionEn: 'She is always meticulous, so she _____ that crucial clause by accident.',
        options: [
          "mustn't have overlooked",
          "can't have overlooked",
          "shouldn't overlook",
          "didn't have to overlook",
        ],
        correctAnswer: "can't have overlooked",
        explanationUk: 'Для впевненого заперечення припущення в минулому використовується лише can’t / couldn’t have + V3 (НІКОЛИ *mustn’t have*).',
      },
      {
        id: 'ex-18-3',
        type: 'fix',
        promptUk: 'Виправ помилку в докорі про минуле («Тобі варто було сказати мені заздалегідь»):',
        questionEn: 'You had to warn me before the committee met!',
        correctAnswer: 'You should have warned me before the committee met!',
        acceptedAnswers: ['you should have warned me before the committee met'],
        explanationUk: 'Had to — це факт обов’язку в минулому; критика чи порада заднім числом — should have + V3.',
      },
    ],
    feedbackKeywords: ['should have', 'must have', 'modal', 'might'],
  },
  {
    id: 'gr-19-passive-causative',
    orderNum: 19,
    category: 'Питання й структура',
    level: 'B2→C1',
    titleUk: '19. Пасивний стан і каузатив (be + V3 · have something done)',
    shortFormulaEn: 'be + V3 (grades were cancelled) · have/get + object + V3 (отримати послугу)',
    ruleSummaryUk:
      'Пасивний стан показує дію, де важливіший результат або об’єкт, а не виконавець: Grades were cancelled. Конструкція «have something done» означає, що роботу для тебе виконали інші люди (I had my script reviewed).',
    whyHardForUkrainiansUk:
      'В українській ми кажемо «Я перевірила свій сценарій у редактора», а в англійській «I checked my script» означає, що ти перевіряла його сама. Щоб показати роботу фахівця, потрібне I had my script reviewed.',
    lifehackUk:
      'Пам’ятай просте рівняння пасиву: форма TO BE + третя колонка дієслова (V3). У минулому для множини (grades, results, scripts) завжди WERE + V3, а не WAS!',
    wrongRightPairs: [
      { wrong: 'The script was write in three days', right: 'The script was written in three days' },
      { wrong: 'Grades was cancelled last year', right: 'Grades were cancelled last year' },
      { wrong: 'I cut my hair yesterday (у перукаря)', right: 'I had my hair cut yesterday' },
    ],
    exercises: [
      {
        id: 'ex-19-1',
        type: 'mcq',
        promptUk: 'Як правильно сказати «Мені вичитав сценарій професійний редактор»?',
        questionEn: 'Обери природний варіант C1:',
        options: [
          'I proofread my script by a professional.',
          'I had my script proofread by a professional.',
          'I got proofread my script.',
          'My script had proofread.',
        ],
        correctAnswer: 'I had my script proofread by a professional.',
        explanationUk: 'Каузатив: have/get + об’єкт (my script) + V3 (proofread).',
      },
      {
        id: 'ex-19-2',
        type: 'mcq',
        promptUk: 'Обери правильний пасив із модальним дієсловом про минуле:',
        questionEn: 'The outdated guidelines _____ long before parents began complaining.',
        options: [
          'should have revised',
          'should have been revised',
          'ought to revise',
          'were revising',
        ],
        correctAnswer: 'should have been revised',
        explanationUk: 'Guidelines не самі себе переглядають → пасив після модального: should have + been + V3 (revised).',
      },
      {
        id: 'ex-19-3',
        type: 'fix',
        promptUk: 'Перебудуй речення в каузатив (have + object + V3), щоб було зрозуміло, що переклад робило агентство:',
        questionEn: 'We translated our pitch deck by a specialized agency.',
        correctAnswer: 'We had our pitch deck translated by a specialized agency.',
        acceptedAnswers: [
          'we had our pitch deck translated by a specialized agency',
          'we got our pitch deck translated by a specialized agency',
        ],
        explanationUk: 'We translated означає «ми переклали самі»; коли роботу робить підрядник — We had our pitch deck translated.',
      },
    ],
    feedbackKeywords: ['passive', 'were cancelled', 'be based on', 'causative'],
  },
  {
    id: 'gr-20-relative-clauses',
    orderNum: 20,
    category: 'Питання й структура',
    level: 'B2→C1',
    titleUk: '20. Означальні речення: who / which / that / whose (і без зайвого займенника!)',
    shortFormulaEn: 'a system that singles people out · an author whose work... · (NO extra "it/them" at the end)',
    ruleSummaryUk:
      'Для людей використовуємо who / that, для речей та систем — which / that, для належності («чий/чия») — whose. Якщо інформація додаткова вставна — виділяємо комами й не ставимо that після коми.',
    whyHardForUkrainiansUk:
      'Найчастіша помилка: дублювання об’єкта в кінці речення («людина, яку я зустрів її» → *the person whom I met him* ✗) або плутанина who’s (хто є) з whose (чий).',
    lifehackUk:
      'Слово «that / which» вже замінило «it» або «him» усередині підрядного речення — тому в кінці НЕ додавай зайве it / him! І перевіряй: who’s = who is, whose = чий.',
    wrongRightPairs: [
      { wrong: 'the system that I rely on it', right: 'the system that I rely on' },
      { wrong: "a writer who's dialogue feels natural", right: 'a writer whose dialogue feels natural' },
      { wrong: 'The film, that won an award, was bold', right: 'The film, which won an award, was bold', noteUk: 'після коми не ставимо that' },
    ],
    exercises: [
      {
        id: 'ex-20-1',
        type: 'fix',
        promptUk: 'Прибери зайвий займенник у кінці означального речення:',
        questionEn: 'That is the debate topic that everyone is talking about it.',
        correctAnswer: 'That is the debate topic that everyone is talking about.',
        acceptedAnswers: [
          'that is the debate topic that everyone is talking about',
          'that is the debate topic everyone is talking about',
        ],
        explanationUk: 'Сполучне слово that уже замінює об’єкт, тому it у кінці зайве.',
      },
      {
        id: 'ex-20-2',
        type: 'mcq',
        promptUk: 'Обери речення рівня C1 без помилок у комах, прийменнику й займенниках:',
        questionEn: 'Який варіант граматично бездоганний?',
        options: [
          'The report, that she relied on, sparked intense debate.',
          'The report on which she relied sparked intense debate.',
          'The report which she relied on it sparked intense debate.',
          "The author who's findings were quoted resigned.",
        ],
        correctAnswer: 'The report on which she relied sparked intense debate.',
        explanationUk: 'Після коми не ставимо that; прийменник може стояти перед which (formal C1: on which she relied); зайве it заборонене; для належності потрібне whose.',
      },
      {
        id: 'ex-20-3',
        type: 'mcq',
        promptUk: 'Визнач правильний сенс вставного речення з комою та which:',
        questionEn: 'She refused to soften her tone, _____ caught the panel off guard.',
        options: ['that', 'what', 'which', 'who'],
        correctAnswer: 'which',
        explanationUk: 'Щоб прокоментувати всю попередню думку після коми, англійською вживається лише «, which» (ніколи не «, what» і не «, that»).',
      },
    ],
    feedbackKeywords: ['relative', 'which', 'whose', 'single out', 'that'],
  },
  {
    id: 'gr-21-conditionals-2-3',
    orderNum: 21,
    category: 'Дієслова й часи',
    level: 'B2→C1',
    titleUk: '21. Умовні речення 2-го і 3-го типів (гіпотези про теперішнє й минуле)',
    shortFormulaEn: '2nd (уявне зараз): If + Past Simple (were), ... would + V · 3rd (минуле): If + had V3, ... would have V3',
    ruleSummaryUk:
      '2-й тип описує уявні ситуації зараз або в майбутньому («Якби оцінки скасували зараз, студенти б менше тривожилися»). 3-й тип описує те, що вже не змінити в минулому («Якби я підготувалася вчора...»).',
    whyHardForUkrainiansUk:
      'У 2-му і 3-му типах у нашій мові «би» стоїть в обох частинах, через що часто пишуть *If I would have...* ✗.',
    lifehackUk:
      'Золоте правило всіх типів Conditionals: у частині з «IF» ніколи немає ні «will», ні «would». «Would» живе виключно по інший бік коми!',
    wrongRightPairs: [
      { wrong: 'If I would have more time, I would write daily', right: 'If I had more time, I would write daily' },
      { wrong: 'If she prepared earlier, she would have won', right: 'If she had prepared earlier, she would have won' },
    ],
    exercises: [
      {
        id: 'ex-21-1',
        type: 'mcq',
        promptUk: 'Побудуй правильне гіпотетичне речення про теперішню систему освіти:',
        questionEn: 'If schools _____ letter grades, students _____ more on real curiosity.',
        options: [
          'would abolish / focus',
          'abolished / would focus',
          'abolish / would focus',
          'had abolished / will focus',
        ],
        correctAnswer: 'abolished / would focus',
        explanationUk: '2-й умовний тип (гіпотеза зараз): If + Past Simple (abolished), ... would + V (would focus).',
      },
      {
        id: 'ex-21-2',
        type: 'mcq',
        promptUk: '3-й умовний тип (нереальне минуле):',
        questionEn: 'If the screenwriter _____ the opening monologue, the tension _____ flat.',
        options: [
          "didn't trim / would fall",
          "hadn't trimmed / wouldn't have fallen",
          "hadn't trimmed / would have fallen",
          "wouldn't have trimmed / fell",
        ],
        correctAnswer: "hadn't trimmed / would have fallen",
        explanationUk: '3-й тип: If + had (not) V3 → would have V3 (якби не скоротила сцену, напруга б зникла).',
      },
      {
        id: 'ex-21-3',
        type: 'fix',
        promptUk: 'Виправ типову помилку з would у частині з if:',
        questionEn: 'If we would rely less on scores, learners would take more creative risks.',
        correctAnswer: 'If we relied less on scores, learners would take more creative risks.',
        acceptedAnswers: ['if we relied less on scores, learners would take more creative risks'],
        explanationUk: 'У частині з if вживаємо Past Simple (relied), а would лишається тільки в головному реченні.',
      },
    ],
    feedbackKeywords: ['would', 'second conditional', 'third conditional', 'if i had'],
  },
  {
    id: 'gr-22-c1-emphasis-inversion',
    orderNum: 22,
    category: 'Питання й структура',
    level: 'B2→C1',
    titleUk: '22. Підсилення та інверсія C1 для сильних аргументів у дебатах',
    shortFormulaEn: 'Not only + aux + subject + verb · What really matters is... · Never have I seen...',
    ruleSummaryUk:
      'Для переконливого виступу на рівні C1 використовують розщеплені речення (What matters is..., It is X that...) та заперечну інверсію на початку речення (Not only does it..., Rarely do we...). Після заперечного виразу на старті порядок слів стає як у питанні!',
    whyHardForUkrainiansUk:
      'Навіть знаючи фразу «Not only...», українці ставлять прямий порядок слів (*Not only it reduces stress* ✗ замість *Not only does it reduce stress*).',
    lifehackUk:
      'Побачила заперечення чи обмеження на самому початку речення (Not only, Never, Rarely, Little) — вважай, що це тривожна кнопка, яка вимагає інверсії: став do/does/did/have перед підметом, ніби це запитання.',
    wrongRightPairs: [
      { wrong: 'Not only grades create stress, but also limit creativity', right: 'Not only do grades create stress, but they also limit creativity' },
      { wrong: 'That what I want to say is...', right: 'What I really want to emphasize is...' },
    ],
    exercises: [
      {
        id: 'ex-22-1',
        type: 'mcq',
        promptUk: 'Обери речення рівня C1 з правильною інверсією після Not only:',
        questionEn: 'Як правильно підсилити аргумент у фінальній промові?',
        options: [
          'Not only this policy helps learners, but also teachers.',
          'Not only does this policy help learners, but it also supports teachers.',
          'Not only helps this policy learners, but also teachers.',
          'Not only is this policy help learners, but also teachers.',
        ],
        correctAnswer: 'Not only does this policy help learners, but it also supports teachers.',
        explanationUk: 'Після Not only на старті обов’язкова інверсія: does + підмет (this policy) + базова форма дієслова (help).',
      },
      {
        id: 'ex-22-2',
        type: 'mcq',
        promptUk: 'Обери точну форму після Seldom на початку речення:',
        questionEn: 'Seldom _____ such a compelling rebuttal from a first-year speaker.',
        options: [
          'the jury has heard',
          'has the jury heard',
          'did the jury heard',
          'heard the jury',
        ],
        correctAnswer: 'has the jury heard',
        explanationUk: 'Seldom на старті вимагає інверсії: допоміжне дієслово (has) перед підметом (the jury) + V3 (heard).',
      },
      {
        id: 'ex-22-3',
        type: 'fix',
        promptUk: 'Перепиши початок речення з правильною інверсією після Little:',
        questionEn: 'Little we knew that the final scene would be cut.',
        correctAnswer: 'Little did we know that the final scene would be cut.',
        acceptedAnswers: ['little did we know that the final scene would be cut'],
        explanationUk: 'Little на початку речення («ми й гадки не мали») вимагає інверсії did + we + know.',
      },
    ],
    feedbackKeywords: ['not only', 'inversion', 'c1', 'what matters', 'emphasis'],
  },

  // ---------------- C1–C2 ADVANCED GRAMMAR & RHETORICAL PRECISION (23–30) ----------------
  {
    id: 'gr-23-negative-inversion',
    orderNum: 23,
    category: 'Питання й структура',
    level: 'C1–C2',
    titleUk: '23. Складна інверсія: Hardly... when · No sooner... than · Only after / Only when',
    shortFormulaEn: 'Hardly had S + V3 when... · No sooner had S + V3 than... · Only after [clause] + aux + S + V',
    ruleSummaryUk:
      'У конструкціях «Only after / Only when / Only by / Not until» інверсія відбувається НЕ одразу після сполучника, а в ГОЛОВНІЙ частині речення (друга половина!). А пари «Hardly... when» і «No sooner... than» суворо фіксовані.',
    whyHardForUkrainiansUk:
      'У конструкціях «Only when...» інверсію часто ставлять не туди (одразу після when) або змішують «No sooner... when» (потрібно than!).',
    lifehackUk:
      'Запам’ятай поділ: Hardly / Scarcely дружать із WHEN, а No sooner (порівняльний ступінь -er!) дружить лише з THAN. А в «Only after...» спершу спокійно договори умову, і лише у висновку переверни порядок слів.',
    wrongRightPairs: [
      { wrong: 'No sooner I had finished when he called', right: 'No sooner had I finished than he called' },
      { wrong: 'Only when did the bell ring, students left', right: 'Only when the bell rang did students leave' },
      { wrong: 'Not until midnight she stopped revising', right: 'Not until midnight did she stop revising' },
    ],
    exercises: [
      {
        id: 'ex-23-1',
        type: 'mcq',
        promptUk: 'Обери речення рівня C1 без жодної помилки в інверсії та сполучнику:',
        questionEn: 'Який варіант граматично точний?',
        options: [
          'No sooner had the host spoken when the audience cheered.',
          'No sooner had the host spoken than the audience cheered.',
          'Hardly the host had spoken than the audience cheered.',
          'Scarcely did the host spoke when the audience cheered.',
        ],
        correctAnswer: 'No sooner had the host spoken than the audience cheered.',
        explanationUk: 'No sooner + had + підмет + V3 вимагає парного сполучника than (не when).',
      },
      {
        id: 'ex-23-2',
        type: 'mcq',
        promptUk: 'Де має стояти інверсія після Not until?',
        questionEn: 'Not until the final draft was submitted _____ the flaw in her premise.',
        options: [
          'she noticed',
          'did she notice',
          'did she noticed',
          'noticed she',
        ],
        correctAnswer: 'did she notice',
        explanationUk: 'У реченнях із Not until інверсія відбувається в головному реченні (другій частині): did + she + notice.',
      },
      {
        id: 'ex-23-3',
        type: 'fix',
        promptUk: 'Перенеси інверсію в правильну частину речення:',
        questionEn: 'Only after did grades disappear, real curiosity returned.',
        correctAnswer: 'Only after grades disappeared did real curiosity return.',
        acceptedAnswers: ['only after grades disappeared did real curiosity return'],
        explanationUk: 'Після Only after іде прямий порядок слів (grades disappeared), а інверсія — у другій частині (did real curiosity return).',
      },
    ],
    feedbackKeywords: ['no sooner', 'hardly', 'not until', 'only after', 'inversion'],
  },
  {
    id: 'gr-24-cleft-sentences',
    orderNum: 24,
    category: 'Питання й структура',
    level: 'C1–C2',
    titleUk: '24. Розщеплені речення (It-cleft & Wh-cleft) для акценту в промовах',
    shortFormulaEn: "It is X that / who... · What distinguishes A from B is... · All I'm asking is...",
    ruleSummaryUk:
      'Щоб звучати переконливо в дебатах або есе, на C1 виділяють ключову думку конструкціями «It is/was [фокус] that...» або «What [дієслово] is [акцент]». Не використовуй «That what» на початку — лише «What».',
    whyHardForUkrainiansUk:
      'Дослівний переклад українського «Те, що мене турбує — це...» породжує помилку *That what worries me is...* ✗ або множину там, де після «What» потрібна форма дієслова в однині/узгодження.',
    lifehackUk:
      'Викидай «that» перед «what» на старті речення: «Те, що має значення» = просто «What matters is...». А якщо хочеш підсилити саме час чи причину: «It wasn’t until 2024 that...».',
    wrongRightPairs: [
      { wrong: 'That what motivates learners is curiosity', right: 'What motivates learners is curiosity' },
      { wrong: 'It was her tone which made me angry (коли про неживе — ок, про людей краще who; у формальному C1 it-cleft найчастіше бере that)', right: 'It was her condescending tone that alienated the panel' },
      { wrong: 'What they need are a clear rubric', right: 'What they need is a clear rubric' },
    ],
    exercises: [
      {
        id: 'ex-24-1',
        type: 'mcq',
        promptUk: 'Обери найприродніший C1 cleft для підсилення аргументу:',
        questionEn: 'Як сказати «Те, що справді підриває довіру — це суперечливі критерії»?',
        options: [
          'That what really undermines trust is contradictory criteria.',
          'What really undermines trust are contradictory criteria.',
          'Which really undermines trust is contradictory criteria.',
          'It really undermines trust that contradictory criteria.',
        ],
        correctAnswer: 'What really undermines trust are contradictory criteria.',
        explanationUk: 'Починаємо з What (без That), а дієслово-зв’язка перед множиною criteria може бути are (або is у формальному узгодженні — головне без That what!).',
      },
      {
        id: 'ex-24-2',
        type: 'fix',
        promptUk: 'Виправ типову кальку «That what...»:',
        questionEn: 'That what struck the audience most was her honesty.',
        correctAnswer: 'What struck the audience most was her honesty.',
        acceptedAnswers: ['what struck the audience most was her honesty'],
        explanationUk: 'What уже містить у собі значення «те, що», тому that перед ним зайве.',
      },
    ],
    feedbackKeywords: ['cleft', 'what matters', 'it was', 'that what'],
  },
  {
    id: 'gr-25-mixed-conditionals',
    orderNum: 25,
    category: 'Дієслова й часи',
    level: 'C1–C2',
    titleUk: '25. Змішані умовні речення та безсполучникова інверсія (Had I / Were it not)',
    shortFormulaEn: 'If + had V3, ... would + V (now) · Had S + V3, ... · Were it not for + noun, ...',
    ruleSummaryUk:
      'Змішані умовні речення поєднують минулу причину й теперішній наслідок (Якби ми реформували школу тоді, студенти ЗАРАЗ почувалися б впевненіше: If we had reformed..., students would feel...). На C1 замість «If» ставлять інверсію: «Had I known...», «Were they to abolish...».',
    whyHardForUkrainiansUk:
      'Ми часто тримаємося жорстких шаблонів лише 2-го або лише 3-го типу й плутаємо теперішній результат (would feel) із минулим (would have felt), а також ставимо «if» разом з інверсією (*If had I known* ✗).',
    lifehackUk:
      'Запитай про результат: це «зараз» чи «тоді в минулому»? Якщо «зараз» — бери would + V (без have V3). І пам’ятай: «Had» на першому місці уже з’їдає слово «If» — ніколи не пиши *If had I*!',
    wrongRightPairs: [
      { wrong: 'If I had taken that offer, I would have lived in Oslo now', right: 'If I had taken that offer, I would be living in Oslo now' },
      { wrong: 'If had she listened, she would agree now', right: 'Had she listened, she would agree now' },
      { wrong: "If it wasn't for her feedback, I would fail last year", right: 'Were it not for / Had it not been for her feedback, I would have failed last year' },
    ],
    exercises: [
      {
        id: 'ex-25-1',
        type: 'mcq',
        promptUk: 'Минула дія + наслідок ПРЯМО ЗАРАЗ (now):',
        questionEn: 'If the studio _____ proper funding back in 2022, we _____ struggling with debts today.',
        options: [
          'secured / would not be',
          'had secured / would not have been',
          'had secured / would not be',
          'would secure / were not',
        ],
        correctAnswer: 'had secured / would not be',
        explanationUk: 'Причина в минулому (back in 2022) → had secured; наслідок зараз (today) → wouldn’t be.',
      },
      {
        id: 'ex-25-2',
        type: 'mcq',
        promptUk: 'Обери коректну безсполучникову інверсію C1 (замість If):',
        questionEn: '_____ earlier about the deadline conflict, we could have rescheduled the debate.',
        options: [
          'If had we known',
          'Had we known',
          'Did we know',
          'Were we known',
        ],
        correctAnswer: 'Had we known',
        explanationUk: 'Інверсія 3-го умовного типу: опускаємо If і виносимо Had на перше місце → Had we known.',
      },
      {
        id: 'ex-25-3',
        type: 'fix',
        promptUk: 'Заміни «If we had not received» на офіційну C1-інверсію «Had it not been for» або «Had we not received»:',
        questionEn: 'If had we not received clear feedback, we would be stuck now.',
        correctAnswer: 'Had we not received clear feedback, we would be stuck now.',
        acceptedAnswers: [
          'had we not received clear feedback, we would be stuck now',
          'if we had not received clear feedback, we would be stuck now',
        ],
        explanationUk: 'З інверсією «if» викидається, а «not» стоїть ПІСЛЯ підмета (Had we not received, НІКОЛИ *Hadn’t we received* у формальній інверсії).',
      },
    ],
    feedbackKeywords: ['mixed conditional', 'had i known', 'were it not', 'now'],
  },
  {
    id: 'gr-26-unreal-past-subjunctive',
    orderNum: 26,
    category: 'Дієслова й часи',
    level: 'C1–C2',
    titleUk: '26. Unreal Past і Subjunctive: It’s high time · I’d rather you + Past · suggest that + V',
    shortFormulaEn: "It's high time + S + Past Simple · I'd rather you + Past Simple · insist/recommend that S + (should) + V",
    ruleSummaryUk:
      'Після виразів «It’s high time» (давно час), «I’d rather you» (я б воліла, щоб ти...) та «I wish / If only» (про теперішнє) англійська вимагає форми PAST SIMPLE, хоча йдеться про теперішній або майбутній час! А після «insist / recommend / demand that» в офіційному C1 ставлять чистий інфінітив без -s (that he resign).',
    whyHardForUkrainiansUk:
      'Здається абсурдним ставити минулий час для того, що стосується сьогодні («Давно час ми почали діяти» — *It’s high time we start* ✗) або писати *recommend that she speaks* замість *that she speak*.',
    lifehackUk:
      'Запам’ятай тригер «Бажаю / Час / Краще б ТИ зробив»: I wish + Past, It’s high time + Past, I’d rather YOU + Past. Якщо підмет той самий (I’d rather stay), минулий час НЕ потрібен!',
    wrongRightPairs: [
      { wrong: "It's high time we change the grading policy", right: "It's high time we changed the grading policy" },
      { wrong: "I'd rather you don't interrupt during rebuttals", right: "I'd rather you didn't interrupt during rebuttals" },
      { wrong: 'The board insisted that he apologizes publicly', right: 'The board insisted that he apologize publicly' },
    ],
    exercises: [
      {
        id: 'ex-26-1',
        type: 'mcq',
        promptUk: 'Обери правильну форму після I’d rather (інший підмет — you):',
        questionEn: "I'd rather you _____ your honest objection before we finalize the script.",
        options: ['share', 'shared', 'would share', 'sharing'],
        correctAnswer: 'shared',
        explanationUk: 'Коли після I’d rather з’являється інша особа (you), англійська вимагає Unreal Past → shared.',
      },
      {
        id: 'ex-26-2',
        type: 'mcq',
        promptUk: 'Академічний Subjunctive C1 після demand / insist / crucial that:',
        questionEn: 'It is essential that every panelist _____ the full brief prior to voting.',
        options: ['reads', 'read', 'to read', 'reading'],
        correctAnswer: 'read',
        explanationUk: 'У формальному Subjunctive після It is essential that / suggest that дієслово не бере -s для 3-ї особи однини (every panelist read).',
      },
      {
        id: 'ex-26-3',
        type: 'fix',
        promptUk: 'Виправ час дієслова після It’s high time:',
        questionEn: "It's high time the administration listens to students.",
        correctAnswer: "It's high time the administration listened to students.",
        acceptedAnswers: ["it's high time the administration listened to students"],
        explanationUk: 'Після It’s (high/about) time завжди ставимо Past Simple (listened).',
      },
    ],
    feedbackKeywords: ['high time', "i'd rather", 'wish', 'subjunctive', 'essential that'],
  },
  {
    id: 'gr-27-participle-clauses',
    orderNum: 27,
    category: 'Питання й структура',
    level: 'C1–C2',
    titleUk: '27. Дієприкметникові звороти (Having V3 / V3 / V-ing) без "висячого підмета"',
    shortFormulaEn: 'Having + V3, SAME Subject + V · Faced with X, SAME Subject + V (НЕ *Walking down the street, the rain started*)',
    ruleSummaryUk:
      'Звороти на початку речення («Having analysed the data, ...», «Overwhelmed by constant pressure, ...») стискають текст до рівня C1. Головне правило: особа або річ ОДРАЗУ після коми має бути тим самим виконавцем, про кого йшлося в звороті.',
    whyHardForUkrainiansUk:
      'Навіть у професійних текстах часто виникає dangling participle: *Having polished the dialogue, the script became much sharper* ✗ — виходить, що сам сценарій полірував діалог, а не автор!',
    lifehackUk:
      'Правило коми: подивися на найперший іменник одразу після коми. Запитай: «Це ВОНО робило дію до коми (V-ing / Having V3) чи З НИМ це зробили (V3)?» Якщо автор писав — після коми має стояти "the writer / she", а не "the script"!',
    wrongRightPairs: [
      { wrong: 'Having reviewed all drafts, the verdict was clear', right: 'Having reviewed all drafts, the committee reached a clear verdict' },
      { wrong: 'Criticizing for vagueness, he rewrote the thesis', right: 'Criticized for vagueness, he rewrote the thesis', noteUk: 'його критикували → пасивний V3' },
    ],
    exercises: [
      {
        id: 'ex-27-1',
        type: 'mcq',
        promptUk: 'Обери речення БЕЗ помилки "висячого дієприкметника" (dangling participle):',
        questionEn: 'Який варіант логічно й граматично точний на C1?',
        options: [
          'Having checked the facts twice, the article went to print.',
          'Exhausted by endless revisions, her laptop suddenly crashed.',
          'Having weighed both arguments, the moderator invited questions.',
          'Entering the auditorium, the stage lights blinded her.',
        ],
        correctAnswer: 'Having weighed both arguments, the moderator invited questions.',
        explanationUk: 'Тільки в реченні з moderator саме модератор зважив аргументи; у решті виходить, що стаття перевіряла факти, ноутбук був виснажений, а прожектори заходили в зал.',
      },
      {
        id: 'ex-27-2',
        type: 'mcq',
        promptUk: 'Активний чи пасивний зворот перед комою?',
        questionEn: '_____ with contradictory statistics, the speaker paused to clarify her source.',
        options: ['Confronting', 'Confronted', 'Having confront', 'To confront'],
        correctAnswer: 'Confronted',
        explanationUk: 'Спікерка зіткнулася / її поставили перед фактом (пасивне значення: be confronted with) → Confronted with...',
      },
    ],
    feedbackKeywords: ['participle', 'having', 'dangling', 'faced with'],
  },
  {
    id: 'gr-28-passive-reporting',
    orderNum: 28,
    category: 'Питання й структура',
    level: 'C1–C2',
    titleUk: '28. Без особовий пасив у звітах та аналітиці (is thought to / is said to have)',
    shortFormulaEn: 'Subject + is thought/believed/rumoured + to V (now) / to have V3 (past)',
    ruleSummaryUk:
      'Для об’єктивної оцінки без згадки конкретного джерела на C1 використовують: «Grading is widely believed to fuel anxiety» (про теперішнє) або «The policy is thought to have failed in the 1990s» (якщо дія вже відбулася в минулому).',
    whyHardForUkrainiansUk:
      'Замість цієї витонченої конструкції зазвичай обмежуються примітивним «People think that...» або забувають ставити перфектний інфінітив «to have V3» для минулої події.',
    lifehackUk:
      'Якщо те, про що «вважається зараз», сталося РАНІШЕ (минулий факт), завжди додавай «to HAVE + V3»: is believed TO HAVE caused (вважається, що спричинило раніше).',
    wrongRightPairs: [
      { wrong: 'The reform is said that it failed years ago', right: 'The reform is said to have failed years ago' },
      { wrong: 'She is believed to wins the prize last year', right: 'She is believed to have won the prize last year' },
    ],
    exercises: [
      {
        id: 'ex-28-1',
        type: 'mcq',
        promptUk: 'Обери правильний безособовий пасив про подію, що відбулася в минулому:',
        questionEn: 'The missing footage is widely rumoured _____ during the final editing stage.',
        options: [
          'to disappear',
          'to have disappeared',
          'that it disappeared',
          'having disappeared',
        ],
        correctAnswer: 'to have disappeared',
        explanationUk: 'Йдеться про подію в минулому → пасивне звітування вимагає перфектного інфінітиву to have + V3.',
      },
      {
        id: 'ex-28-2',
        type: 'fix',
        promptUk: 'Перебудуй у безособовий пасив C1 (почни з The curriculum):',
        questionEn: 'Experts claim that the new curriculum encourages deeper reasoning.',
        correctAnswer: 'The new curriculum is claimed to encourage deeper reasoning.',
        acceptedAnswers: [
          'the new curriculum is claimed to encourage deeper reasoning',
          'the new curriculum is believed to encourage deeper reasoning',
        ],
        explanationUk: 'The new curriculum + is claimed + to encourage (про загальну теперішню рису).',
      },
    ],
    feedbackKeywords: ['is believed to', 'is said to', 'to have', 'reporting'],
  },
  {
    id: 'gr-29-modal-nuances-past',
    orderNum: 29,
    category: 'Дієслова й часи',
    level: 'C1–C2',
    titleUk: '29. Тонкі модальні відтінки: needn’t have vs didn’t need to · might as well · bound to',
    shortFormulaEn: "needn't have V3 (зробив дарма) vs didn't need to V (і не робив) · might as well V · be bound to V",
    ruleSummaryUk:
      '«I didn’t need to prepare» — готуватися було не треба, тому я й не готувалася. «I needn’t have prepared» — я витратила час і підготувалася, але виявилося, що даремно! «We might as well» — можемо з таким же успіхом зробити це. «Is bound to» — майже неминуче станеться.',
    whyHardForUkrainiansUk:
      'В обох перших випадках українською звучить «мені не треба було...», хоча різниця в реальній дії кардинальна.',
    lifehackUk:
      'Бачиш 3 слова разом («needn’t have V3») — це зайва витрачена праця («навіщо ж я це робила, якщо це відмінили!»). Коротше «didn’t need to» — зекономлений час.',
    wrongRightPairs: [
      { wrong: "I printed 20 copies, though I didn't need to print them (коли вже надрукував дарма)", right: "I needn't have printed 20 copies — the meeting moved online" },
      { wrong: 'This tension is bound that it will escalate', right: 'This tension is bound to escalate' },
    ],
    exercises: [
      {
        id: 'ex-29-1',
        type: 'mcq',
        promptUk: 'Студентка просиділа всю ніч за есе, але вранці завдання скасували:',
        questionEn: 'She _____ up all night writing the essay; the professor cancelled it at dawn.',
        options: [
          "didn't need to stay",
          "needn't have stayed",
          "shouldn't stay",
          "mustn't have stayed",
        ],
        correctAnswer: "needn't have stayed",
        explanationUk: 'Дія БУЛА виконана даремно → needn’t have + V3 (stayed).',
      },
      {
        id: 'ex-29-2',
        type: 'mcq',
        promptUk: 'Вислови високу неминучість наслідку на рівні C1:',
        questionEn: 'Ignoring burnout among top performers is _____ backfire within months.',
        options: ['bound to', 'likely that it', 'supposed that', 'must be to'],
        correctAnswer: 'bound to',
        explanationUk: 'Be bound to + V означає «неминуче, майже напевно призведе до...».',
      },
    ],
    feedbackKeywords: ["needn't have", "didn't need to", 'bound to', 'might as well'],
  },
  {
    id: 'gr-30-contrast-hedging-c1',
    orderNum: 30,
    category: 'Прийменники й лексика B2→C1',
    level: 'C1–C2',
    titleUk: '30. Академічний контраст і дипломатичне пом’якшення (Whereas · Albeit · Much as)',
    shortFormulaEn: 'Despite / In spite of + noun/V-ing (БЕЗ of після Despite!) · Much as I admire X, ... · Albeit + adj/adv',
    ruleSummaryUk:
      'На рівні C1 контраст будують точно: «Despite» ніколи не бере «of» (Despite the setback / Despite being tired). «Although / Even though / Whereas» беруть ціле речення (підмет + дієслово). «Albeit» (= хоч і) ставиться перед коротким прикметником або прислівником без дієслова («a bold move, albeit risky»).',
    whyHardForUkrainiansUk:
      'Плутанина між «Despite» і «Although» породжує *Despite of* ✗ та *Despite it was difficult* ✗ (замість Despite the difficulty / Although it was difficult).',
    lifehackUk:
      'Перевірка в 1 секунду: після DESPITE / IN SPITE OF шукай іменник або -ing (Despite THE DELAY). Якщо є підмет + дієслово (THE FLIGHT WAS delayed) — потрібен ALTHOUGH / EVEN THOUGH / WHEREAS.',
    wrongRightPairs: [
      { wrong: 'Despite of the tight deadline, we delivered', right: 'Despite the tight deadline, we delivered' },
      { wrong: 'Despite he is eloquent, his facts are weak', right: 'Although / Much as he is eloquent, his facts are weak / Despite his eloquence, his facts are weak' },
      { wrong: 'It was progress, albeit it was slow', right: 'It was progress, albeit slow' },
    ],
    exercises: [
      {
        id: 'ex-30-1',
        type: 'mcq',
        promptUk: 'Обери правильний сполучник перед підрядним реченням (підмет + дієслово):',
        questionEn: '_____ the rubric looked objective on paper, tutors applied it inconsistently.',
        options: ['Despite', 'In spite of', 'Whereas / Although', 'Albeit'],
        correctAnswer: 'Whereas / Although',
        explanationUk: 'Після пропуску стоїть повне речення (the rubric looked...), тому потрібен сполучник Although або Whereas (не Despite і не Albeit).',
      },
      {
        id: 'ex-30-2',
        type: 'mcq',
        promptUk: 'Використов слово albeit природно на рівні C1:',
        questionEn: 'The committee reached a consensus, _____ after hours of heated negotiation.',
        options: ['despite', 'albeit', 'although', 'whereas'],
        correctAnswer: 'albeit',
        explanationUk: 'Albeit (= хоча й) ідеально скорочує вставку перед прислівниковим зворотом чи прикметником (albeit slowly / albeit after hours...).',
      },
      {
        id: 'ex-30-3',
        type: 'fix',
        promptUk: 'Виправ подвійну помилку зі словом Despite:',
        questionEn: 'Despite of the panel disagreed at first, they approved the pilot.',
        correctAnswer: 'Although the panel disagreed at first, they approved the pilot.',
        acceptedAnswers: [
          'although the panel disagreed at first, they approved the pilot',
          'even though the panel disagreed at first, they approved the pilot',
          'despite the panel disagreeing at first, they approved the pilot',
        ],
        explanationUk: 'Після Despite ніколи не ставимо of, і перед реченням «the panel disagreed» потрібен сполучник Although / Even though (або герундій: Despite the panel disagreeing).',
      },
    ],
    feedbackKeywords: ['despite', 'although', 'albeit', 'whereas', 'much as'],
  },
];

export const DEFAULT_DEVELOPER_PROPOSALS: Array<{
  title: string;
  category: string;
  details: string;
  source: string;
  status: 'pending' | 'done';
}> = [
  {
    title: 'Блок правил і тренажерів на артиклі (a / an / the / Ø з країнами й загальними поняттями)',
    category: 'Граматика',
    details: 'За новою граматикою: розрізнення "in France" vs "joined the revolution" vs "a mistake".',
    source: 'grammar_guide',
    status: 'done',
  },
  {
    title: 'Тренажер збереження Past Simple у розповіді історій та 12 неправильних дієслів',
    category: 'Граматика',
    details: 'Практика суцільних історій у минулому без зісковзування в теперішній час + таблиця V1→V2.',
    source: 'grammar_guide',
    status: 'done',
  },
  {
    title: 'Блок відпрацювання «to be» і перевірки «not» (I am not sure / grades were cancelled)',
    category: 'Фідбек репетитора',
    details: 'Прибирає типові пропуски am/is/are/were та плутанину "I can sure" → "I’m not sure".',
    source: 'tutor_feedback',
    status: 'done',
  },
  {
    title: 'Модуль точних пар дієслів із фідбеку (abolish vs eradicate · improve vs upgrade · rely on vs relay)',
    category: 'Лексика B2→C1',
    details: 'Контрастні вправи за таблицею Words used incorrectly з фідбеку репетитора.',
    source: 'tutor_feedback',
    status: 'done',
  },
  {
    title: 'Тренажер фіксованих прийменників після дієслів (depend on / wait for / good at / enter Ø)',
    category: 'Граматика',
    details: 'Спільне вивчення дієслово+прийменник як єдиної фрази + швидкі тести на помилки.',
    source: 'grammar_guide',
    status: 'done',
  },
  {
    title: 'Генератор тижневих правил автоматично з останнього .md-фідбеку репетитора',
    category: 'Функціонал',
    details: 'Автоматичне підтягування нових правил із фідбеку прямо в розділ «Тема тижня» та «Граматика».',
    source: 'tutor_feedback',
    status: 'done',
  },
];

export function matchGrammarRulesForTutorFeedback(
  feedbacks: TutorFeedbackItem[]
): GrammarRuleModule[] {
  if (!feedbacks || feedbacks.length === 0) return [];
  const corpusParts: string[] = [];
  for (const fb of feedbacks.slice(0, 3)) {
    corpusParts.push(fb.nextLessonTopicUk || '');
    corpusParts.push(fb.summaryUk || '');
    for (const gf of fb.grammarFocusJson || []) corpusParts.push(gf);
    for (const rec of fb.recommendationsJson || []) corpusParts.push(rec);
    for (const r of fb.rulesJson || []) {
      corpusParts.push(`${r.titleUk} ${r.wrongEn} ${r.betterEn} ${r.ruleUk} ${r.drillEn}`);
    }
    for (const w of fb.wordsToAddJson || []) {
      corpusParts.push(`${w.en} ${w.reasonUk || ''}`);
    }
  }
  const corpus = corpusParts.join(' ').toLowerCase();

  return DETAILED_GRAMMAR_RULES.filter((rule) => {
    const kws = rule.feedbackKeywords || [];
    return kws.some((kw) => corpus.includes(kw.toLowerCase()));
  });
}

export function extractDeveloperProposalTitlesFromFeedback(params: {
  nextLessonTopicUk?: string;
  grammarFocus: string[];
  rules: Array<{ titleUk: string; wrongEn: string; betterEn: string; ruleUk: string }>;
}): Array<{ title: string; category: string; details: string }> {
  const candidates: Array<{ title: string; category: string; details: string }> = [];
  for (const gf of params.grammarFocus || []) {
    const clean = gf.trim().replace(/\.+$/, '');
    if (clean.length >= 4) {
      candidates.push({
        title: `Правило та дрил: ${clean}`,
        category: 'Фідбек репетитора',
        details: params.nextLessonTopicUk
          ? `Виявлено у фідбеку (${params.nextLessonTopicUk})`
          : 'Додано автоматично з аналізу фідбеку репетитора',
      });
    }
  }
  for (const r of params.rules || []) {
    const cleanTitle = (r.titleUk || '').trim();
    if (!cleanTitle) continue;
    if (r.wrongEn && r.wrongEn !== '—' && r.betterEn && r.betterEn !== '—') {
      candidates.push({
        title: `Блок виправлення: ${r.wrongEn} → ${r.betterEn}`,
        category: 'Фідбек репетитора',
        details: r.ruleUk || cleanTitle,
      });
    }
  }
  return candidates;
}
