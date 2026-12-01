import type { TutorFeedbackItem, WordItem } from '../types/app.ts';
import { canonicalWordKey } from './tutorFeedbackParser.ts';

export type PracticePoolFilter =
  | 'all'
  | 'review_words'
  | 'errors_priority'
  | 'most_frequent'
  | 'least_frequent'
  | 'recently_added'
  | 'new_words';

export type CommonMistakeCategory =
  | 'Усі'
  | 'Прийменники'
  | 'Дієслова'
  | 'Граматика'
  | 'Лексика й фальшиві друзі';

export interface CommonMistakeQuestion {
  id: string;
  category: Exclude<CommonMistakeCategory, 'Усі'>;
  titleUk: string;
  promptUk: string;
  sentenceWithGapEn: string;
  wrongSampleEn: string;
  correctOption: string;
  options: string[];
  explanationUk: string;
  ruleUk: string;
  wordId: number;
  source: 'curated' | 'tutor' | 'user_mistake';
}

export type PracticeCategoryFilter =
  | 'all'
  | 'phrases'
  | 'phrasal_verbs'
  | 'verbs'
  | 'nouns'
  | 'adjectives'
  | 'frequent';

export interface ClozeQuestion {
  sentenceWithBlank: string;
  fullExampleEn: string;
  correct: string;
  options: string[];
  explanationUk: string;
}

export interface CollocationQuestion {
  wordId: number;
  targetEn: string;
  targetUk: string;
  hintIpa: string | null;
  sentenceWithBlank: string;
  fullPhraseEn: string;
  fullSentenceEn: string;
  correct: string;
  options: string[];
  explanationUk: string;
}

export interface ErrorSpotQuestion {
  id: string;
  wordId: number;
  targetEn: string;
  targetUk: string;
  categoryLabel: string;
  sentencePromptEn: string;
  options: string[];
  correct: string;
  flawedHighlight: string;
  explanationUk: string;
  ruleUk: string;
}

interface ThesaurusEntry {
  synonyms?: string[];
  antonyms?: string[];
  whyUk?: string;
}

// Comprehensive spoken & expressive thesaurus keyed by canonicalKey (no leading "to", "a/an/the", or parentheticals)
const THESAURUS_DATA: Record<string, ThesaurusEntry> = {
  // Core conversational & debate vocabulary
  resilient: {
    synonyms: ['adaptable', 'hardy', 'tough', 'buoyant'],
    antonyms: ['fragile', 'brittle', 'vulnerable', 'delicate'],
    whyUk: 'Resilient — здатний швидко відновлюватися після труднощів (≈ adaptable, hardy; антонім — fragile / brittle).',
  },
  eloquent: {
    synonyms: ['articulate', 'expressive', 'persuasive', 'fluent'],
    antonyms: ['inarticulate', 'halting', 'tongue-tied', 'awkward'],
    whyUk: 'Eloquent — переконливий і виразний у мовленні (≈ articulate, expressive; антонім — inarticulate / halting).',
  },
  meticulous: {
    synonyms: ['scrupulous', 'thorough', 'precise', 'painstaking'],
    antonyms: ['careless', 'sloppy', 'negligent', 'haphazard'],
    whyUk: 'Meticulous — прискіпливий до кожної деталі (≈ scrupulous, painstaking; антонім — sloppy / negligent).',
  },
  ambiguous: {
    synonyms: ['equivocal', 'vague', 'cryptic', 'open to interpretation'],
    antonyms: ['unambiguous', 'explicit', 'clear-cut', 'definite'],
    whyUk: 'Ambiguous — двозначний, нечіткий (≈ equivocal, vague; антонім — explicit / clear-cut).',
  },
  persuasive: {
    synonyms: ['compelling', 'convincing', 'cogent', 'influential'],
    antonyms: ['unconvincing', 'implausible', 'flimsy', 'weak'],
    whyUk: 'Persuasive — переконливий (≈ compelling, cogent; антонім — unconvincing / flimsy).',
  },
  consistent: {
    synonyms: ['steady', 'coherent', 'reliable', 'uniform'],
    antonyms: ['erratic', 'inconsistent', 'contradictory', 'unpredictable'],
    whyUk: 'Consistent — послідовний, без протиріч (≈ steady, coherent; антонім — erratic / contradictory).',
  },
  abolish: {
    synonyms: ['repeal', 'eliminate', 'do away with', 'phase out'],
    antonyms: ['establish', 'institute', 'reinstate', 'enact'],
    whyUk: 'Abolish — офіційно скасувати закон, оцінки чи систему (≈ repeal, do away with; антонім — institute / reinstate).',
  },
  eradicate: {
    synonyms: ['wipe out', 'stamp out', 'eliminate completely', 'root out'],
    antonyms: ['foster', 'cultivate', 'perpetuate', 'spread'],
    whyUk: 'Eradicate — повністю викорінити хворобу чи бідність (≈ wipe out, root out; антонім — perpetuate / foster).',
  },
  evaluate: {
    synonyms: ['assess', 'appraise', 'gauge', 'weigh up'],
    antonyms: ['overlook', 'disregard', 'neglect', 'dismiss'],
    whyUk: 'Evaluate — зважено оцінити (≈ assess, appraise; антонім — disregard / overlook).',
  },
  memorize: {
    synonyms: ['learn by heart', 'commit to memory', 'retain'],
    antonyms: ['forget', 'blank out on', 'unlearn'],
    whyUk: 'Memorize — завчити напам’ять (≈ commit to memory; антонім — forget).',
  },
  incentive: {
    synonyms: ['motivation', 'stimulus', 'inducement', 'spur'],
    antonyms: ['deterrent', 'disincentive', 'obstacle', 'hindrance'],
    whyUk: 'Incentive — стимул діяти (≈ inducement, spur; антонім — deterrent / disincentive).',
  },
  criteria: {
    synonyms: ['benchmarks', 'standards', 'yardsticks', 'parameters'],
    whyUk: 'Criteria — критерії оцінювання (≈ benchmarks, standards; завжди множина!).',
  },
  upgrade: {
    synonyms: ['modernize', 'enhance', 'update', 'scale up'],
    antonyms: ['downgrade', 'degrade', 'deteriorate'],
    whyUk: 'Upgrade — оновити версію техніки, тарифу або статус (≈ modernize; антонім — downgrade).',
  },
  improve: {
    synonyms: ['refine', 'sharpen', 'enhance', 'polish'],
    antonyms: ['worsen', 'deteriorate', 'impair', 'undermine'],
    whyUk: 'Improve — вдосконалити навички чи стан справ (≈ refine, sharpen; антонім — impair / worsen).',
  },
  rely: {
    synonyms: ['depend', 'count on', 'lean on', 'bank on'],
    antonyms: ['distrust', 'question', 'doubt'],
    whyUk: 'Rely on — покладатися (≈ depend on, bank on; антонім — distrust).',
  },
  'rely on': {
    synonyms: ['depend on', 'count on', 'bank on', 'lean on'],
    antonyms: ['distrust', 'do without', 'dispense with'],
    whyUk: 'To rely on — покладатися на когось чи щось (≈ count on, bank on; антонім — dispense with / distrust).',
  },
  'depend on': {
    synonyms: ['rely on', 'hinge on', 'rest on', 'be contingent on'],
    antonyms: ['be independent of', 'stand apart from'],
    whyUk: 'Depend on — залежати від чинника (≈ hinge on, be contingent on; антонім — be independent of).',
  },
  'be dependent on': {
    synonyms: ['rely heavily on', 'hinge on', 'be reliant on'],
    antonyms: ['be self-sufficient', 'be autonomous', 'be independent of'],
    whyUk: 'Be dependent on — бути залежним (≈ be reliant on; антонім — be self-sufficient).',
  },
  fair: {
    synonyms: ['impartial', 'unbiased', 'equitable', 'just'],
    antonyms: ['biased', 'unjust', 'partial', 'prejudiced'],
    whyUk: 'Fair — справедливий, неупереджений (≈ impartial, equitable; антонім — biased / partial).',
  },
  inevitable: {
    synonyms: ['unavoidable', 'inescapable', 'bound to happen', 'certain'],
    antonyms: ['avoidable', 'preventable', 'optional', 'contingent'],
    whyUk: 'Inevitable — неминучий (≈ inescapable, unavoidable; антонім — preventable / avoidable).',
  },
  substantial: {
    synonyms: ['considerable', 'sizable', 'significant', 'meaningful'],
    antonyms: ['negligible', 'trivial', 'marginal', 'insignificant'],
    whyUk: 'Substantial — вагомий, значний (≈ considerable, sizable; антонім — negligible / marginal).',
  },
  mitigate: {
    synonyms: ['alleviate', 'ease', 'cushion', 'lessen'],
    antonyms: ['aggravate', 'exacerbate', 'intensify', 'worsen'],
    whyUk: 'Mitigate — пом’якшити ризик або шкоду (≈ alleviate, cushion; антонім — exacerbate / aggravate).',
  },
  scrutinize: {
    synonyms: ['examine closely', 'inspect rigorously', 'dissect', 'audit'],
    antonyms: ['skim over', 'glance at', 'overlook', 'gloss over'],
    whyUk: 'Scrutinize — прискіпливо досліджувати (≈ dissect, inspect rigorously; антонім — gloss over / skim).',
  },
  coherent: {
    synonyms: ['lucid', 'logical', 'well-structured', 'consistent'],
    antonyms: ['incoherent', 'disjointed', 'muddled', 'chaotic'],
    whyUk: 'Coherent — зв’язний і логічний (≈ lucid, well-structured; антонім — disjointed / muddled).',
  },
  crucial: {
    synonyms: ['pivotal', 'vital', 'paramount', 'indispensable'],
    antonyms: ['trivial', 'peripheral', 'incidental', 'minor'],
    whyUk: 'Crucial — вирішальний, критично важливий (≈ pivotal, paramount; антонім — peripheral / trivial).',
  },
  pragmatic: {
    synonyms: ['practical', 'realistic', 'matter-of-fact', 'sensible'],
    antonyms: ['idealistic', 'utopian', 'impractical', 'quixotic'],
    whyUk: 'Pragmatic — прагматичний, орієнтований на реальний результат (≈ realistic; антонім — utopian / idealistic).',
  },
  compelling: {
    synonyms: ['persuasive', 'cogent', 'captivating', 'irresistible'],
    antonyms: ['unconvincing', 'feeble', 'vapid', 'weak'],
    whyUk: 'Compelling — надзвичайно переконливий або захопливий (≈ cogent; антонім — feeble / unconvincing).',
  },
  undermine: {
    synonyms: ['erode', 'sabotage', 'chip away at', 'compromise'],
    antonyms: ['bolster', 'reinforce', 'fortify', 'strengthen'],
    whyUk: 'Undermine — підривати довіру чи основу (≈ erode, chip away at; антонім — bolster / fortify).',
  },
  foster: {
    synonyms: ['cultivate', 'nurture', 'encourage', 'promote'],
    antonyms: ['stifle', 'suppress', 'curb', 'hinder'],
    whyUk: 'Foster — плекати й сприяти розвитку (≈ cultivate, nurture; антонім — stifle / suppress).',
  },
  imply: {
    synonyms: ['insinuate', 'hint at', 'suggest indirectly', 'intimate'],
    antonyms: ['state explicitly', 'spell out', 'declare openly'],
    whyUk: 'Imply — натякати між рядків (≈ insinuate, hint at; антонім — state explicitly / spell out).',
  },
  acknowledge: {
    synonyms: ['concede', 'recognize', 'admit', 'grant'],
    antonyms: ['deny', 'repudiate', 'dispute', 'brush aside'],
    whyUk: 'Acknowledge — визнати факт чи чийсь внесок (≈ concede, grant; антонім — deny / repudiate).',
  },
  concede: {
    synonyms: ['acknowledge reluctantly', 'grant', 'admit', 'yield'],
    antonyms: ['stand firm', 'contest', 'refute', 'deny'],
    whyUk: 'Concede — визнати слушність аргументу опонента (≈ yield, grant; антонім — refute / contest).',
  },
  'concede point': {
    synonyms: ['grant an argument', 'acknowledge a valid point', 'yield'],
    antonyms: ['dismiss an argument', 'stand your ground', 'rebut'],
    whyUk: 'To concede a point — поступитися й визнати сильний аргумент у дебатах.',
  },
  prevalent: {
    synonyms: ['widespread', 'pervasive', 'commonplace', 'rife'],
    antonyms: ['scarce', 'rare', 'isolated', 'uncommon'],
    whyUk: 'Prevalent — широко поширений (≈ pervasive, widespread; антонім — scarce / isolated).',
  },
  reluctant: {
    synonyms: ['hesitant', 'unwilling', 'disinclined', 'loath'],
    antonyms: ['eager', 'keen', 'enthusiastic', 'willing'],
    whyUk: 'Reluctant — неохочий, схильний вагатися (≈ disinclined, hesitant; антонім — eager / keen).',
  },
  tangible: {
    synonyms: ['concrete', 'palpable', 'measurable', 'real'],
    antonyms: ['intangible', 'abstract', 'elusive', 'nebulous'],
    whyUk: 'Tangible — відчутний, реальний на дотик чи в результаті (≈ palpable, concrete; антонім — elusive / intangible).',
  },
  viable: {
    synonyms: ['feasible', 'workable', 'practicable', 'achievable'],
    antonyms: ['unworkable', 'futile', 'unfeasible', 'impractical'],
    whyUk: 'Viable — життєздатний, реалістичний до втілення (≈ feasible, workable; антонім — unfeasible / futile).',
  },
  vulnerable: {
    synonyms: ['susceptible', 'exposed', 'defenseless', 'at risk'],
    antonyms: ['invulnerable', 'resilient', 'shielded', 'impervious'],
    whyUk: 'Vulnerable — вразливий (≈ susceptible, exposed; антонім — impervious / shielded).',
  },
  vulnerability: {
    synonyms: ['fragility', 'susceptibility', 'exposure', 'weak spot'],
    antonyms: ['resilience', 'invulnerability', 'fortitude', 'strength'],
    whyUk: 'Vulnerability — вразливість (≈ susceptibility; антонім — fortitude / resilience).',
  },

  // User's English Word Bank (Part 1 & Part 2 sessions)
  actually: {
    synonyms: ['in fact', 'as a matter of fact', 'in reality'],
    antonyms: ['ostensibly', 'seemingly', 'on the surface'],
    whyUk: 'Actually — «насправді» (НЕ «актуально»!); ≈ as a matter of fact.',
  },
  basically: {
    synonyms: ['fundamentally', 'at its core', 'essentially'],
    antonyms: ['on the surface', 'incidentally', 'in detail'],
    whyUk: 'Basically — «по суті, в основі» (≈ essentially, fundamentally).',
  },
  'fair enough': {
    synonyms: ['that makes sense', 'point taken', 'reasonable enough'],
    antonyms: ['unacceptable', 'out of the question', 'hardly fair'],
    whyUk: 'Fair enough — «слушно, логічно, погоджуюсь із цим».',
  },
  'makes sense': {
    synonyms: ['adds up', 'holds water', 'stands to reason'],
    antonyms: ['doesn\'t add up', 'makes no sense', 'rings hollow'],
    whyUk: 'Makes sense — звучить логічно й обґрунтовано (≈ holds water; антонім — doesn\'t add up).',
  },
  'that doesn\'t add up': {
    synonyms: ['that makes no sense', 'something is off', 'it doesn\'t hold water'],
    antonyms: ['that makes complete sense', 'the logic checks out'],
    whyUk: 'That doesn\'t add up — аргументи або факти не сходяться.',
  },
  'beside the point': {
    synonyms: ['irrelevant', 'off-topic', 'neither here nor there'],
    antonyms: ['central to the issue', 'spot-on', 'directly relevant'],
    whyUk: 'Beside the point — не стосується суті питання (≈ off-topic, irrelevant).',
  },
  'missing the point': {
    synonyms: ['misinterpreting the core issue', 'barking up the wrong tree'],
    antonyms: ['hitting the nail on the head', 'grasping the essence'],
    whyUk: 'Missing the point — упускати головну суть думки.',
  },
  'at the end of the day': {
    synonyms: ['ultimately', 'when all is said and done', 'in the final analysis'],
    antonyms: ['at first glance', 'on the surface'],
    whyUk: 'At the end of the day — «зрештою, у підсумку» (≈ ultimately, when all is said and done).',
  },
  'play devil\'s advocate': {
    synonyms: ['argue the counter-position', 'challenge the consensus for debate'],
    antonyms: ['echo the majority view', 'rubber-stamp'],
    whyUk: 'Play devil\'s advocate — навмисно зайняти протилежну позицію, щоб перевірити аргументи на міцність.',
  },
  'back up a claim': {
    synonyms: ['substantiate an argument', 'support with evidence', 'corroborate'],
    antonyms: ['make an unsubstantiated claim', 'undermine a claim', 'retract'],
    whyUk: 'Back up a claim — підкріпити тезу доказами (≈ substantiate, corroborate).',
  },
  'wiped out': {
    synonyms: ['exhausted', 'worn out', 'drained', 'running on empty'],
    antonyms: ['energized', 'recharged', 'refreshed', 'invigorated'],
    whyUk: 'Wiped out — повністю знесилена (≈ drained, running on empty; антонім — energized / recharged).',
  },
  'worn out': {
    synonyms: ['exhausted', 'wiped out', 'spent', 'fatigued'],
    antonyms: ['rested', 'recharged', 'vigorous', 'refreshed'],
    whyUk: 'Worn out — фізично або емоційно виснажена (≈ fatigued, wiped out).',
  },
  drained: {
    synonyms: ['depleted', 'exhausted', 'worn out', 'spent'],
    antonyms: ['invigorated', 'energized', 'recharged'],
    whyUk: 'Drained — емоційно вичерпана (≈ depleted, worn out; антонім — invigorated).',
  },
  'on track': {
    synonyms: ['on schedule', 'progressing smoothly', 'staying the course'],
    antonyms: ['falling behind', 'derailed', 'off course'],
    whyUk: 'Be on track — рухатися за планом (антонім — fall behind / off course).',
  },
  'fall behind': {
    synonyms: ['lag behind', 'lose ground', 'slip off schedule'],
    antonyms: ['stay on track', 'catch up', 'forge ahead'],
    whyUk: 'Fall behind — відставати від графіка чи групи (≈ lag behind; антонім — stay on track).',
  },
  'get the ball rolling': {
    synonyms: ['kick things off', 'initiate the process', 'set things in motion'],
    antonyms: ['stall the project', 'put things on hold', 'drag one\'s feet'],
    whyUk: 'Get the ball rolling — зрушити справу з місця, дати старт (≈ kick things off; антонім — stall).',
  },
  'follow up': {
    synonyms: ['circle back', 'check in again', 'pursue further'],
    antonyms: ['drop the matter', 'leave it hanging'],
    whyUk: 'Follow up — повернутися з нагадуванням чи уточненням (≈ circle back).',
  },
  'touch base': {
    synonyms: ['check in briefly', 'reconnect', 'sync up'],
    antonyms: ['lose contact', 'cut off communication'],
    whyUk: 'Touch base — коротко звірити статус і плани (≈ sync up, check in).',
  },
  launch: {
    synonyms: ['roll out', 'unveil', 'kick off', 'debut'],
    antonyms: ['shut down', 'withdraw', 'shelve', 'discontinue'],
    whyUk: 'Launch — запустити проєкт чи продукт (≈ roll out, unveil; антонім — shelve).',
  },
  'turn up unannounced': {
    synonyms: ['show up unexpectedly', 'arrive out of the blue'],
    antonyms: ['give advance notice', 'schedule ahead'],
    whyUk: 'Turn up unannounced — прийти без попередження (≈ arrive out of the blue).',
  },
  'drop by': {
    synonyms: ['stop by', 'pop in', 'pay a brief visit'],
    antonyms: ['stay away', 'cancel the visit'],
    whyUk: 'Drop by — ненадовго зазирнути в гості (≈ pop in).',
  },
  'find fault with': {
    synonyms: ['nitpick', 'pick holes in', 'carp at'],
    antonyms: ['praise', 'commend', 'approve of'],
    whyUk: 'Find fault with — прискіпливо шукати недоліки (≈ nitpick, pick holes in).',
  },
  nitpick: {
    synonyms: ['quibble', 'split hairs', 'find fault with'],
    antonyms: ['look at the big picture', 'overlook minor flaws'],
    whyUk: 'Nitpick — чіплятися до дрібниць (≈ split hairs, quibble; антонім — look at the big picture).',
  },
  'dodge question': {
    synonyms: ['evade the question', 'sidestep the issue', 'hedge'],
    antonyms: ['answer directly', 'address head-on', 'give a straight answer'],
    whyUk: 'Dodge a question — ухилятися від прямої відповіді (≈ evade, sidestep; антонім — address head-on).',
  },
  'dodge the question': {
    synonyms: ['evade the question', 'sidestep the issue', 'beat around the bush'],
    antonyms: ['answer directly', 'confront head-on', 'be forthright'],
    whyUk: 'Dodge the question — уникати прямої відповіді (≈ sidestep the issue; антонім — answer directly).',
  },
  'stand my ground': {
    synonyms: ['hold firm', 'refuse to back down', 'stick to my guns'],
    antonyms: ['cave in', 'back down', 'yield'],
    whyUk: 'Stand my ground — твердо тримати свою позицію (≈ stick to my guns; антонім — cave in / back down).',
  },
  'keep my cool': {
    synonyms: ['stay composed', 'remain level-headed', 'keep a cool head'],
    antonyms: ['lose my temper', 'fly off the handle', 'snap'],
    whyUk: 'Keep my cool — зберігати самовладання (≈ stay composed; антонім — lose my temper).',
  },
  'open up': {
    synonyms: ['confide in someone', 'speak candidly', 'lower your guard'],
    antonyms: ['clam up', 'shut down', 'keep to yourself'],
    whyUk: 'Open up — щиро поділитися почуттями чи думками (≈ confide in; антонім — clam up).',
  },
  'be open about': {
    synonyms: ['speak candidly about', 'be transparent about', 'make no secret of'],
    antonyms: ['be secretive about', 'conceal', 'be evasive about'],
    whyUk: 'To be open about — відкрито говорити без приховувань (≈ speak candidly about, be transparent about; антонім — be evasive about / conceal).',
  },
  'set boundaries': {
    synonyms: ['draw the line', 'establish clear limits', 'protect your space'],
    antonyms: ['let others walk over you', 'blur the limits'],
    whyUk: 'Set boundaries — встановити чіткі особисті межі (≈ draw the line).',
  },
  'from scratch': {
    synonyms: ['from the ground up', 'from square one', 'anew'],
    antonyms: ['from an existing template', 'ready-made'],
    whyUk: 'From scratch — з повного нуля (≈ from the ground up).',
  },
  'on my own': {
    synonyms: ['single-handedly', 'independently', 'unaided'],
    antonyms: ['with backup', 'collaboratively', 'jointly'],
    whyUk: 'On my own — самотужки, без сторонньої допомоги (≈ single-handedly).',
  },
  'single-handedly': {
    synonyms: ['on my own', 'unaided', 'by myself'],
    antonyms: ['collaboratively', 'as a team', 'jointly'],
    whyUk: 'Single-handedly — самостійно, без команди (≈ unaided; антонім — collaboratively).',
  },
  'nail it': {
    synonyms: ['pull it off flawlessly', 'hit the mark', 'ace it'],
    antonyms: ['mess it up', 'fall flat', 'bomb'],
    whyUk: 'Nail it — виконати бездоганно (≈ ace it, hit the mark; антонім — fall flat).',
  },
  'reach out': {
    synonyms: ['get in touch with', 'contact', 'make an overture'],
    antonyms: ['cut ties', 'ignore', 'ghost'],
    whyUk: 'Reach out to — вийти на зв’язок або запропонувати контакт (≈ get in touch with).',
  },
  'track down': {
    synonyms: ['locate', 'hunt down', 'trace'],
    antonyms: ['lose track of', 'misplace'],
    whyUk: 'Track down — розшукати, знайти джерело чи людину (≈ trace, locate).',
  },
  'pay off': {
    synonyms: ['bear fruit', 'yield results', 'prove worthwhile'],
    antonyms: ['backfire', 'go to waste', 'come to nothing'],
    whyUk: 'Pay off — окупитися, дати результат (≈ bear fruit; антонім — go to waste / backfire).',
  },
  'come across as': {
    synonyms: ['strike others as', 'give the impression of being', 'seem'],
    whyUk: 'Come across as — справляти певне враження на людей (≈ strike others as).',
  },
  intimidating: {
    synonyms: ['daunting', 'forbidding', 'formidable'],
    antonyms: ['approachable', 'welcoming', 'reassuring'],
    whyUk: 'Intimidating — такий, що вселяє страх чи скутість (≈ daunting; антонім — approachable / welcoming).',
  },
  unapproachable: {
    synonyms: ['aloof', 'standoffish', 'distant'],
    antonyms: ['approachable', 'warm', 'accessible', 'welcoming'],
    whyUk: 'Unapproachable — неприступний у спілкуванні (≈ aloof, standoffish; антонім — approachable / warm).',
  },
  'live up to': {
    synonyms: ['fulfill expectations', 'measure up to', 'meet the standard'],
    antonyms: ['fall short of', 'disappoint', 'let down'],
    whyUk: 'Live up to — виправдати очікування (≈ measure up to; антонім — fall short of).',
  },
  'turn a blind eye to': {
    synonyms: ['deliberately overlook', 'pretend not to see', 'wink at'],
    antonyms: ['confront directly', 'call out', 'hold accountable'],
    whyUk: 'Turn a blind eye to — навмисно не помічати проблему (≈ deliberately overlook; антонім — call out).',
  },
  'in hindsight': {
    synonyms: ['looking back', 'with the benefit of hindsight', 'retrospectively'],
    antonyms: ['in advance', 'beforehand', 'in foresight'],
    whyUk: 'In hindsight — оцінюючи ситуацію заднім числом (≈ retrospectively; антонім — beforehand).',
  },
  concise: {
    synonyms: ['succinct', 'terse', 'to the point', 'brief'],
    antonyms: ['long-winded', 'verbose', 'wordy', 'rambling'],
    whyUk: 'Concise — стислий і змістовний (≈ succinct; антонім — long-winded / verbose).',
  },
  'long-winded': {
    synonyms: ['verbose', 'wordy', 'rambling', 'prolix'],
    antonyms: ['concise', 'succinct', 'brief', 'to the point'],
    whyUk: 'Long-winded — надто затягнутий і багатослівний (≈ verbose, rambling; антонім — concise / succinct).',
  },
  reserved: {
    synonyms: ['reticent', 'restrained', 'guarded', 'low-key'],
    antonyms: ['outgoing', 'effusive', 'expressive', 'extroverted'],
    whyUk: 'Reserved — стриманий в емоціях і словах (≈ reticent, guarded; антонім — effusive / outgoing).',
  },
  'read between the lines': {
    synonyms: ['infer the hidden meaning', 'catch the subtext'],
    antonyms: ['take everything at face value', 'read literally'],
    whyUk: 'Read between the lines — вловлювати прихований підтекст (антонім — take at face value).',
  },
  'feel out of place': {
    synonyms: ['feel like a fish out of water', 'not belong', 'feel awkward'],
    antonyms: ['feel right at home', 'fit in seamlessly'],
    whyUk: 'Feel out of place — почуватися чужим у середовищі (антонім — feel right at home).',
  },
  pricey: {
    synonyms: ['steep', 'overpriced', 'costly', 'extortionate'],
    antonyms: ['affordable', 'reasonably priced', 'inexpensive', 'a bargain'],
    whyUk: 'Pricey — дорогуватий (≈ steep, costly; антонім — affordable / a bargain).',
  },
  mislead: {
    synonyms: ['deceive', 'give the wrong impression', 'lead astray'],
    antonyms: ['inform accurately', 'enlighten', 'clarify'],
    whyUk: 'Mislead — свідомо або фактами вводити в оману (≈ deceive, lead astray).',
  },
  unforeseeable: {
    synonyms: ['unpredictable', 'unexpected', 'out of the blue'],
    antonyms: ['predictable', 'foreseeable', 'anticipated'],
    whyUk: 'Unforeseeable — неможливий для передбачення (≈ unpredictable; антонім — foreseeable).',
  },
  unpredictable: {
    synonyms: ['erratic', 'volatile', 'unforeseeable', 'capricious'],
    antonyms: ['predictable', 'consistent', 'steady', 'reliable'],
    whyUk: 'Unpredictable — мінливий і непередбачуваний (≈ erratic, volatile; антонім — steady / predictable).',
  },
  'lean towards': {
    synonyms: ['gravitate toward', 'favor slightly', 'incline toward'],
    antonyms: ['rule out', 'oppose', 'shy away from'],
    whyUk: 'Lean towards — схилятися до певного вибору (≈ incline toward, gravitate toward).',
  },
  'lean toward': {
    synonyms: ['gravitate toward', 'favor slightly', 'incline toward'],
    antonyms: ['rule out', 'oppose', 'reject'],
    whyUk: 'Lean toward — схилятися до ідеї чи рішення (≈ incline toward).',
  },
  swamped: {
    synonyms: ['snowed under', 'overwhelmed', 'buried in work'],
    antonyms: ['at leisure', 'unburdened', 'free'],
    whyUk: 'Swamped (with work) — завалений справами (≈ snowed under).',
  },
  'cope with': {
    synonyms: ['handle', 'grapple with', 'manage', 'weather'],
    antonyms: ['crumple under', 'succumb to', 'break down'],
    whyUk: 'Cope with — справлятися з тиском або труднощами (≈ grapple with, weather; антонім — succumb to).',
  },
  'on edge': {
    synonyms: ['tense', 'jittery', 'high-strung', 'agitated'],
    antonyms: ['at ease', 'composed', 'calm', 'relaxed'],
    whyUk: 'Be on edge — бути на взводі, знервованим (≈ jittery, tense; антонім — at ease).',
  },
  'fit in': {
    synonyms: ['blend in', 'belong', 'assimilate'],
    antonyms: ['stick out', 'be left out', 'feel out of place'],
    whyUk: 'Fit in — органічно вписатися в колектив (≈ blend in; антонім — stick out / be left out).',
  },
  outcast: {
    synonyms: ['outsider', 'pariah', 'misfit'],
    antonyms: ['insider', 'favorite', 'pillar of the community'],
    whyUk: 'Outcast — ізгой, людина поза групою (≈ pariah, outsider; антонім — insider).',
  },
  'be moved by': {
    synonyms: ['be deeply touched by', 'feel stirred by'],
    antonyms: ['remain indifferent to', 'be unmoved by'],
    whyUk: 'Be moved by — бути глибоко зворушеною (≈ be touched by; антонім — remain indifferent to).',
  },
  'captivated by': {
    synonyms: ['entranced by', 'mesmerized by', 'spellbound by'],
    antonyms: ['bored by', 'repelled by', 'indifferent to'],
    whyUk: 'Captivated by — заворожена (≈ mesmerized by, spellbound; антонім — bored by).',
  },
  'strike a chord': {
    synonyms: ['resonate deeply', 'hit home', 'touch a nerve'],
    antonyms: ['fall flat', 'leave cold'],
    whyUk: 'Strike a chord — відгукнутися в душі, зачепити за живе (≈ resonate deeply; антонім — leave cold).',
  },
  condone: {
    synonyms: ['tolerate', 'excuse tacitly', 'overlook', 'sanction'],
    antonyms: ['condemn', 'denounce', 'prohibit'],
    whyUk: 'Condone — мовчки схвалювати чи виправдовувати неприйнятне (≈ tolerate; антонім — condemn / denounce).',
  },
  excuse: {
    synonyms: ['justify', 'pardon', 'rationalize'],
    antonyms: ['condemn', 'hold accountable', 'blame'],
    whyUk: 'Excuse (verb) — виправдовувати чиюсь поведінку (≈ rationalize, pardon; антонім — hold accountable).',
  },
  subtle: {
    synonyms: ['nuanced', 'understated', 'delicate', 'faint'],
    antonyms: ['blatant', 'obvious', 'heavy-handed', 'overt'],
    whyUk: 'Subtle — тонкий, ледь вловимий (≈ nuanced, understated; антонім — blatant / heavy-handed).',
  },
  broke: {
    synonyms: ['penniless', 'strapped for cash', 'destitute'],
    antonyms: ['affluent', 'wealthy', 'flush', 'well-off'],
    whyUk: 'Broke — без грошей на мілині (≈ strapped for cash; антонім — affluent / well-off).',
  },
  valuable: {
    synonyms: ['precious', 'invaluable', 'worthwhile', 'treasured'],
    antonyms: ['worthless', 'trivial', 'dispensable'],
    whyUk: 'Valuable — цінний (≈ worthwhile; антонім — worthless).',
  },
  'self-sufficient': {
    synonyms: ['autonomous', 'self-reliant', 'independent'],
    antonyms: ['dependent', 'helpless', 'reliant'],
    whyUk: 'Self-sufficient — самодостатній (≈ autonomous, self-reliant; антонім — dependent).',
  },
  oversimplified: {
    synonyms: ['reductive', 'black-and-white', 'facile'],
    antonyms: ['nuanced', 'comprehensive', 'multifaceted'],
    whyUk: 'Oversimplified — надміру спрощений, без нюансів (≈ reductive; антонім — nuanced / multifaceted).',
  },
  'trade-off': {
    synonyms: ['compromise', 'balancing act', 'quid pro quo'],
    whyUk: 'Trade-off — компроміс, коли заради однієї вигоди жертвуєш іншою (≈ compromise).',
  },
  loophole: {
    synonyms: ['legal gap', 'ambiguity', 'technicality'],
    whyUk: 'Loophole — прогалина в законі чи правилах, яку обходять (≈ technicality).',
  },
  objective: {
    synonyms: ['impartial', 'unbiased', 'dispassionate', 'neutral'],
    antonyms: ['subjective', 'biased', 'partial', 'one-sided'],
    whyUk: 'Objective — об’єктивний, заснований на фактах (≈ impartial, dispassionate; антонім — subjective / biased).',
  },
  subjective: {
    synonyms: ['personal', 'opinionated', 'biased'],
    antonyms: ['objective', 'impartial', 'factual', 'neutral'],
    whyUk: 'Subjective — суб’єктивний, особистісний (антонім — objective / impartial).',
  },
  bias: {
    synonyms: ['prejudice', 'partiality', 'slant', 'preconception'],
    antonyms: ['impartiality', 'objectivity', 'neutrality', 'fairness'],
    whyUk: 'Bias — упередження (≈ partiality, preconception; антонім — impartiality / objectivity).',
  },
  biased: {
    synonyms: ['prejudiced', 'partial', 'one-sided', 'slanted'],
    antonyms: ['unbiased', 'impartial', 'objective', 'fair'],
    whyUk: 'Biased — упереджений (≈ slanted, one-sided; антонім — impartial / unbiased).',
  },
  impartial: {
    synonyms: ['unbiased', 'disinterested', 'neutral', 'even-handed'],
    antonyms: ['biased', 'prejudiced', 'partisan'],
    whyUk: 'Impartial — безсторонній, справедливий суддя (≈ even-handed; антонім — partisan / biased).',
  },
  judgmental: {
    synonyms: ['critical', 'censorious', 'dismissive', 'holier-than-thou'],
    antonyms: ['open-minded', 'empathetic', 'tolerant', 'non-judgmental'],
    whyUk: 'Judgmental — схильний засуджувати інших (≈ censorious; антонім — open-minded / empathetic).',
  },
  'drift apart': {
    synonyms: ['grow distant', 'lose touch gradually', 'become estranged'],
    antonyms: ['grow closer', 'bond', 'stay tight-knit'],
    whyUk: 'Drift apart — поступово віддалитися одне від одного (≈ grow distant; антонім — bond / grow closer).',
  },
  outgrow: {
    synonyms: ['grow beyond', 'move past', 'leave behind'],
    antonyms: ['cling to', 'remain stuck in'],
    whyUk: 'Outgrow — перерости звичку чи коло спілкування (≈ grow beyond).',
  },
  stagnate: {
    synonyms: ['plateau', 'stall', 'stand still'],
    antonyms: ['flourish', 'thrive', 'evolve', 'progress'],
    whyUk: 'Stagnate — застрягати без розвитку (≈ stall, plateau; антонім — flourish / thrive).',
  },
  stagnation: {
    synonyms: ['inertia', 'gridlock', 'standstill', 'paralysis'],
    antonyms: ['flourishing', 'growth', 'momentum', 'prosperity'],
    whyUk: 'Stagnation — застій (≈ inertia, standstill; антонім — flourishing / momentum).',
  },
  spontaneous: {
    synonyms: ['impromptu', 'unscripted', 'off-the-cuff', 'impulsive'],
    antonyms: ['rehearsed', 'premeditated', 'calculated', 'scripted'],
    whyUk: 'Spontaneous — спонтанний, непідготовлений заздалегідь (≈ impromptu, unscripted; антонім — rehearsed).',
  },
  'think on your feet': {
    synonyms: ['improvise quickly', 'react swiftly under pressure'],
    antonyms: ['freeze up', 'rely on a prepared script'],
    whyUk: 'Think on your feet — миттєво реагувати й будувати аргумент на ходу.',
  },
  'wipe out': {
    synonyms: ['obliterate', 'eradicate', 'annihilate', 'erase'],
    antonyms: ['preserve', 'revive', 'restore'],
    whyUk: 'Wipe out — стерти без сліду (≈ obliterate, erase; антонім — preserve / restore).',
  },
  outshine: {
    synonyms: ['eclipse', 'surpass', 'overshadow', 'upstage'],
    antonyms: ['pale in comparison to', 'lag behind'],
    whyUk: 'Outshine — перевершити й затьмарити (≈ eclipse, surpass; антонім — pale in comparison).',
  },
  'comply with': {
    synonyms: ['abide by', 'adhere to', 'conform to', 'obey'],
    antonyms: ['violate', 'defy', 'flout', 'breach'],
    whyUk: 'Comply with — дотримуватися правил чи закону (≈ abide by, adhere to; антонім — flout / defy).',
  },
  deter: {
    synonyms: ['discourage', 'dissuade', 'hold back', 'inhibit'],
    antonyms: ['encourage', 'spur', 'embolden', 'incentivize'],
    whyUk: 'Deter — стримувати чи відлякувати від дії (≈ dissuade; антонім — embolden / incentivize).',
  },
  interdependent: {
    synonyms: ['mutually reliant', 'interconnected', 'intertwined'],
    antonyms: ['self-contained', 'autonomous', 'isolated'],
    whyUk: 'Interdependent — взаємозалежний (≈ intertwined; антонім — autonomous).',
  },
  outweigh: {
    synonyms: ['exceed', 'override', 'tip the scales over'],
    antonyms: ['pale beside', 'be outweighed by', 'fall short of'],
    whyUk: 'Outweigh — переважувати за значенням чи користю (≈ exceed, override).',
  },
  affordable: {
    synonyms: ['reasonably priced', 'budget-friendly', 'within reach'],
    antonyms: ['prohibitive', 'pricey', 'exorbitant', 'extortionate'],
    whyUk: 'Affordable — доступний за ціною (антонім — prohibitive / exorbitant).',
  },
  'double-edged sword': {
    synonyms: ['mixed blessing', 'blessing and a curse'],
    whyUk: 'A double-edged sword — палиця з двома кінцями (має і плюси, і небезпеки).',
  },
  rebuttal: {
    synonyms: ['refutation', 'counter-response', 'rejoinder'],
    antonyms: ['endorsement', 'concession', 'agreement'],
    whyUk: 'Rebuttal — аргументоване спростування позиції опонента (≈ refutation; антонім — concession).',
  },
  proofread: {
    synonyms: ['copyedit', 'check for slips', 'revise carefully'],
    whyUk: 'Proofread — вичитувати текст на помилки (≈ copyedit).',
  },
  'prone to errors': {
    synonyms: ['error-prone', 'susceptible to mistakes', 'fallible'],
    antonyms: ['foolproof', 'accurate', 'reliable'],
    whyUk: 'Prone to errors — схильний до хиб (≈ fallible; антонім — foolproof).',
  },
  'roll out': {
    synonyms: ['launch', 'deploy', 'introduce widely'],
    antonyms: ['phase out', 'recall', 'scrap'],
    whyUk: 'Roll out — поступово впроваджувати продукт або реформу (≈ deploy; антонім — recall / scrap).',
  },
  'lay off': {
    synonyms: ['make redundant', 'let go', 'downsize'],
    antonyms: ['hire', 'recruit', 'bring on board'],
    whyUk: 'Lay off — скоротити працівників (≈ make redundant; антонім — hire / recruit).',
  },
  'cost-effective': {
    synonyms: ['economical', 'efficient', 'good value for money'],
    antonyms: ['wasteful', 'costly', 'inefficient'],
    whyUk: 'Cost-effective — економічно вигідний у співвідношенні ціна/результат.',
  },
  'stand out': {
    synonyms: ['distinguish oneself', 'rise above the crowd', 'shine'],
    antonyms: ['blend into the background', 'fade in', 'be generic'],
    whyUk: 'Stand out — яскраво вирізнятися (≈ distinguish oneself; антонім — blend in / be generic).',
  },
  generic: {
    synonyms: ['formulaic', 'cookie-cutter', 'unoriginal', 'bland'],
    antonyms: ['distinctive', 'original', 'bespoke', 'one-of-a-kind'],
    whyUk: 'Generic — шаблонний, без індивідуальності (≈ formulaic, cookie-cutter; антонім — bespoke / distinctive).',
  },
  'brush aside': {
    synonyms: ['dismiss lightly', 'shrug off', 'sweep under the rug'],
    antonyms: ['take seriously', 'address thoroughly', 'scrutinize'],
    whyUk: 'Brush aside — відмахнутися від зауваження (≈ shrug off, dismiss; антонім — take seriously).',
  },
  trustworthy: {
    synonyms: ['dependable', 'credible', 'reliable', 'upright'],
    antonyms: ['unreliable', 'duplicitous', 'shady', 'untrustworthy'],
    whyUk: 'Trustworthy — надійний, гідний довіри (≈ credible, dependable; антонім — duplicitous / shady).',
  },
  accountability: {
    synonyms: ['answerability', 'responsibility', 'oversight'],
    antonyms: ['impunity', 'evasion of responsibility'],
    whyUk: 'Accountability — підзвітність і відповідальність за наслідки (антонім — impunity).',
  },
  retaliation: {
    synonyms: ['reprisal', 'vengeance', 'payback', 'backlash'],
    antonyms: ['forgiveness', 'reconciliation', 'amnesty'],
    whyUk: 'Retaliation — відплата чи переслідування у відповідь (≈ reprisal; антонім — reconciliation).',
  },
  breach: {
    synonyms: ['violate', 'infringe', 'break an agreement'],
    antonyms: ['uphold', 'honor', 'comply with'],
    whyUk: 'To breach — порушити угоду чи довіру (≈ violate, infringe; антонім — uphold / honor).',
  },
  coercion: {
    synonyms: ['intimidation', 'compulsion', 'duress', 'arm-twisting'],
    antonyms: ['consent', 'voluntary choice', 'persuasion'],
    whyUk: 'Coercion — примус і тиск (≈ duress, compulsion; антонім — voluntary choice / consent).',
  },
  prosperity: {
    synonyms: ['affluence', 'flourishing', 'thriving well-being'],
    antonyms: ['deprivation', 'stagnation', 'hardship', 'poverty'],
    whyUk: 'Prosperity — процвітання й добробут (≈ affluence; антонім — hardship / stagnation).',
  },
  flourishing: {
    synonyms: ['thriving', 'booming', 'vibrant', 'prospering'],
    antonyms: ['declining', 'stagnating', 'withering'],
    whyUk: 'Flourishing — квітучий, успішний (≈ thriving; антонім — stagnating / withering).',
  },
  insecurity: {
    synonyms: ['self-doubt', 'diffidence', 'vulnerability'],
    antonyms: ['self-assurance', 'poise', 'confidence'],
    whyUk: 'Insecurity — внутрішня невпевненість (≈ self-doubt; антонім — poise / self-assurance).',
  },
  generalize: {
    synonyms: ['paint with a broad brush', 'overgeneralize', 'stereotype'],
    antonyms: ['specify', 'differentiate', 'judge case by case'],
    whyUk: 'Generalize — робити широкі узагальнення (антонім — differentiate / specify).',
  },
  justify: {
    synonyms: ['vindicate', 'warrant', 'substantiate', 'defend'],
    antonyms: ['condemn', 'discredit', 'refute'],
    whyUk: 'Justify — обґрунтувати чи виправдати рішення (≈ warrant, vindicate; антонім — discredit).',
  },
  outmaneuver: {
    synonyms: ['outsmart', 'outwit', 'gain the upper hand over'],
    antonyms: ['fall into a trap', 'be outsmarted'],
    whyUk: 'Outmaneuver — перехитрити стратегічно (≈ outwit, outsmart).',
  },
  'passionate about': {
    synonyms: ['devoted to', 'deeply committed to', 'ardent about'],
    antonyms: ['indifferent to', 'apathetic toward', 'half-hearted about'],
    whyUk: 'Be passionate about — по-справжньому горіти справою (≈ devoted to; антонім — apathetic toward).',
  },
  'single someone out': {
    synonyms: ['pick someone out', 'target individually', 'spotlight'],
    antonyms: ['treat everyone equally', 'lump together'],
    whyUk: 'Single someone out — виокремити одну людину з усіх (частіше для критики чи особливої уваги).',
  },
  'single out': {
    synonyms: ['isolate', 'pinpoint', 'pick out'],
    antonyms: ['generalize', 'treat uniformly'],
    whyUk: 'Single out — виокремити когось або щось окремо (≈ pinpoint, isolate).',
  },
  'get rid of': {
    synonyms: ['eliminate', 'do away with', 'discard', 'shed'],
    antonyms: ['retain', 'preserve', 'hold onto', 'keep'],
    whyUk: 'Get rid of — позбутися (≈ do away with, shed; антонім — retain / hold onto).',
  },
  'figure out': {
    synonyms: ['work out', 'unravel', 'decipher', 'get to the bottom of'],
    antonyms: ['remain baffled by', 'overlook'],
    whyUk: 'Figure out — розібратися, знайти розв’язок (≈ unravel, decipher).',
  },
  'put off': {
    synonyms: ['postpone', 'defer', 'adjourn', 'procrastinate on'],
    antonyms: ['expedite', 'bring forward', 'tackle immediately'],
    whyUk: 'Put off — відкласти на потім (≈ defer, postpone; антонім — expedite).',
  },
  'turn down': {
    synonyms: ['reject', 'decline', 'spurn'],
    antonyms: ['accept', 'embrace', 'take up'],
    whyUk: 'Turn down — відхилити пропозицію (≈ decline, spurn; антонім — accept / embrace).',
  },
  'point out': {
    synonyms: ['highlight', 'flag', 'underscore', 'call attention to'],
    antonyms: ['gloss over', 'conceal', 'ignore'],
    whyUk: 'Point out — звернути увагу на деталь або помилку (≈ flag, underscore).',
  },
  'in the long run': {
    synonyms: ['over the long haul', 'ultimately', 'eventually'],
    antonyms: ['in the short term', 'immediately'],
    whyUk: 'In the long run — у довгостроковій перспективі (антонім — in the short term).',
  },
  'make ends meet': {
    synonyms: ['scrape by', 'stay afloat financially', 'cover basic expenses'],
    antonyms: ['live in luxury', 'have money to burn'],
    whyUk: 'Make ends meet — ледь зводити кінці з кінцями (≈ scrape by).',
  },
  'double standards': {
    synonyms: ['hypocrisy', 'unequal rules', 'selective fairness'],
    antonyms: ['even-handedness', 'equal footing', 'consistency'],
    whyUk: 'Double standards — подвійні стандарти, різні правила для своїх і чужих.',
  },
  'on equal footing': {
    synonyms: ['on a level playing field', 'on the same terms', 'as peers'],
    antonyms: ['at a disadvantage', 'under unequal terms'],
    whyUk: 'On equal footing — на рівних умовах і без привілеїв (≈ on a level playing field).',
  },
  'zone out': {
    synonyms: ['space out', 'drift off', 'lose focus'],
    antonyms: ['tune in', 'stay sharp', 'concentrate intently'],
    whyUk: 'Zone out — відключитися подумки, втратити фокус (≈ space out; антонім — tune in).',
  },
  'bust stereotype': {
    synonyms: ['shatter a myth', 'debunk a misconception', 'defy expectations'],
    antonyms: ['reinforce a cliché', 'perpetuate a stereotype'],
    whyUk: 'Bust a stereotype — розбити усталений стереотип (≈ debunk a misconception).',
  },
  rival: {
    synonyms: ['competitor', 'adversary', 'contender'],
    antonyms: ['ally', 'partner', 'collaborator'],
    whyUk: 'Rival — суперник, конкурент (≈ contender, adversary; антонім — ally).',
  },
  'get the word out': {
    synonyms: ['spread the news', 'publicize', 'amplify'],
    antonyms: ['keep under wraps', 'hush up'],
    whyUk: 'Get the word out — поширити звістку (≈ publicize; антонім — hush up).',
  },
  vent: {
    synonyms: ['let off steam', 'get it off your chest', 'unburden yourself'],
    antonyms: ['bottle feelings up', 'suppress emotions'],
    whyUk: 'Vent — емоційно виговоритися (≈ let off steam; антонім — bottle up).',
  },
  'let off steam': {
    synonyms: ['blow off steam', 'vent frustration', 'unwind'],
    antonyms: ['bottle up stress', 'simmer quietly'],
    whyUk: 'Let off steam — зняти напругу й випустити пару.',
  },
  'break the pattern': {
    synonyms: ['disrupt the habit', 'change course', 'shake up the routine'],
    antonyms: ['stay stuck in a rut', 'repeat the cycle'],
    whyUk: 'Break the pattern — розірвати звичний сценарій поведінки.',
  },
  'flip the script': {
    synonyms: ['turn the tables', 'reverse expectations', 'invert the dynamic'],
    antonyms: ['follow the cliché', 'play along passively'],
    whyUk: 'Flip the script — несподівано змінити правила чи хід подій.',
  },
  'turn the tables': {
    synonyms: ['flip the script', 'reverse the power dynamic', 'gain the upper hand'],
    antonyms: ['remain on the defensive', 'concede advantage'],
    whyUk: 'Turn the tables — перехопити ініціативу й помінятися ролями.',
  },
  'circle back': {
    synonyms: ['revisit the point', 'return to the topic', 'follow up'],
    antonyms: ['move on permanently', 'drop the subject'],
    whyUk: 'Circle back — повернутися до теми, про яку згадували раніше.',
  },
  'circle back to': {
    synonyms: ['return to', 'revisit', 'pick up where we left off on'],
    antonyms: ['move past', 'abandon the topic'],
    whyUk: 'Circle back to — повернутися до питання в розмові чи роботі.',
  },
  'stay on topic': {
    synonyms: ['stick to the point', 'remain focused'],
    antonyms: ['go off on a tangent', 'ramble', 'digress'],
    whyUk: 'Stay on topic — не відхилятися від теми (антонім — go off on a tangent / digress).',
  },
  'contradict yourself': {
    synonyms: ['be inconsistent', 'undercut your own point'],
    antonyms: ['stay consistent', 'hold a coherent line'],
    whyUk: 'Contradict yourself — заперечувати власним словам (антонім — stay consistent).',
  },
  'put words in someone\'s mouth': {
    synonyms: ['misquote someone', 'attribute false claims'],
    antonyms: ['quote accurately', 'represent fairly'],
    whyUk: 'Put words in someone\'s mouth — приписувати людині те, чого вона не казала.',
  },
  'give someone a heads-up': {
    synonyms: ['warn in advance', 'tip off politely'],
    antonyms: ['blindside someone', 'catch off guard'],
    whyUk: 'Heads-up — завчасне попередження (антонім — catch off guard).',
  },
  'heads-up': {
    synonyms: ['advance notice', 'early warning', 'tip-off'],
    antonyms: ['surprise ambush', 'no prior warning'],
    whyUk: 'A heads-up — попередження наперед (≈ advance notice).',
  },
  'take credit for': {
    synonyms: ['claim praise for', 'own the achievement'],
    antonyms: ['give credit where due', 'acknowledge others'],
    whyUk: 'Take credit for — приписати заслугу собі (≈ claim praise for).',
  },
  'put on a pedestal': {
    synonyms: ['idolize', 'idealize blindly', 'worship'],
    antonyms: ['see realistically', 'knock off a pedestal', 'disdain'],
    whyUk: 'Put someone on a pedestal — надміру ідеалізувати (≈ idolize).',
  },
  'rose-tinted glasses': {
    synonyms: ['blind optimism', 'naïve idealism'],
    antonyms: ['clear-eyed realism', 'cynicism'],
    whyUk: 'Rose-tinted glasses — бачення світу без реальних проблем.',
  },
  'red flag': {
    synonyms: ['warning sign', 'alarm bell', 'danger signal'],
    antonyms: ['green light', 'reassuring sign'],
    whyUk: 'Red flag — тривожний сигнал небезпеки (антонім — green light).',
  },
  'see someone\'s true colours': {
    synonyms: ['see who someone really is', 'unmask someone'],
    antonyms: ['be fooled by appearances'],
    whyUk: 'See someone\'s true colours — побачити справжній характер без маски.',
  },
  'goosebumps': {
    synonyms: ['chills', 'tingles', 'thrill'],
    whyUk: 'Goosebumps — мурашки по шкірі від сильних емоцій (≈ chills).',
  },
  'hooked': {
    synonyms: ['captivated', 'addicted', 'obsessed'],
    antonyms: ['indifferent', 'bored', 'detached'],
    whyUk: 'Hooked — захоплений настільки, що не можеш відірватися.',
  },
  'be hooked': {
    synonyms: ['be captivated', 'be addicted', 'be absorbed'],
    antonyms: ['lose interest', 'be indifferent'],
    whyUk: 'To be hooked — підсісти на серіал, ідею або звичку.',
  },
  'high-stakes exam': {
    synonyms: ['make-or-break test', 'decisive assessment'],
    antonyms: ['low-stakes quiz', 'informal check-in'],
    whyUk: 'High-stakes exam — іспит, від якого залежить подальше майбутнє.',
  },
  'favouritism': {
    synonyms: ['partiality', 'preferential treatment', 'cronyism'],
    antonyms: ['impartiality', 'fairness', 'meritocracy'],
    whyUk: 'Favouritism — упереджене виділення «улюбленців» (≈ preferential treatment; антонім — meritocracy).',
  },
  'blind spot': {
    synonyms: ['oversight', 'unnoticed weakness', 'gap in perception'],
    antonyms: ['self-awareness', 'keen insight'],
    whyUk: 'Blind spot — сліпа зона, те, чого не помічаєш про себе або тему.',
  },
  'gut feeling': {
    synonyms: ['hunch', 'intuition', 'instinct'],
    antonyms: ['hard data', 'empirical proof', 'cold calculation'],
    whyUk: 'Gut feeling — інтуїтивне відчуття (≈ hunch; антонім — hard data).',
  },
  'vicious circle': {
    synonyms: ['self-perpetuating cycle', 'downward spiral'],
    antonyms: ['virtuous cycle', 'upward spiral'],
    whyUk: 'Vicious circle — замкнене коло проблем (антонім — virtuous cycle).',
  },
  'seize power': {
    synonyms: ['take control by force', 'usurp authority'],
    antonyms: ['step down', 'relinquish power'],
    whyUk: 'Seize power — захопити владу (≈ usurp; антонім — relinquish power).',
  },
};

function normalizeThesaurusKey(raw: string): string {
  return canonicalWordKey(raw);
}

// Group pools for smart grammatical-form-matched distractors
const VERB_PHRASE_DISTRACTORS = [
  'brush aside',
  'gloss over',
  'cave in',
  'back down',
  'hold accountable',
  'measure up to',
  'evade the issue',
  'spell out clearly',
  'step back from',
  'write off',
  'hinge on',
  'catch off guard',
  'drag your feet',
  'call into question',
];

const ADJECTIVE_DISTRACTORS = [
  'arbitrary',
  'superficial',
  'negligible',
  'equivocal',
  'erratic',
  'lenient',
  'reluctant',
  'aloof',
  'futile',
  'blatant',
  'complacent',
  'volatile',
  'reductive',
  'pervasive',
];

const NOUN_DISTRACTORS = [
  'complacency',
  'oversight',
  'compromise',
  'reprisal',
  'impunity',
  'consensus',
  'discrepancy',
  'deterrent',
  'inertia',
  'preconception',
  'concession',
  'restraint',
];

function classifyWordShape(value: string, pos?: string | null): 'verb_phrase' | 'adj' | 'noun' {
  const clean = value.trim().toLowerCase();
  const p = (pos || '').toLowerCase();
  if (
    /^to\s+/.test(clean) ||
    /^(?:be|get|take|put|turn|stand|keep|come|reach|track|live|feel|lean|cope|fit|break|flip|drop|roll|lay|set|zone|circle|brush|wipe)\s+/.test(clean) ||
    p.includes('verb') ||
    p.includes('дієслов') ||
    p.includes('фразов')
  ) {
    return 'verb_phrase';
  }
  if (
    p.includes('adj') ||
    p.includes('прикмет') ||
    /(?:ive|ous|ant|ent|able|ible|less|ful|ic|al|ed|ing)$/.test(clean.split(/\s+/)[0] || '')
  ) {
    return 'adj';
  }
  if (p.includes('noun') || p.includes('імен')) {
    return 'noun';
  }
  return clean.includes(' ') ? 'verb_phrase' : 'adj';
}

function deterministicPick<T>(items: T[], seedText: string, count: number): T[] {
  if (items.length <= count) return [...items];
  let hash = 0;
  for (let i = 0; i < seedText.length; i += 1) {
    hash = (hash * 31 + seedText.charCodeAt(i)) % 9973;
  }
  const scored = items.map((item, idx) => ({
    item,
    score: ((hash + idx * 137) % 997) / 997,
  }));
  scored.sort((a, b) => a.score - b.score);
  return scored.slice(0, count).map((x) => x.item);
}

const THESAURUS_MULTIWORD_ENTRIES = Object.entries(THESAURUS_DATA).filter(
  ([k]) => k.length >= 5 && k.includes(' ')
);

function findThesaurusMatch(word: WordItem): { key: string; entry: ThesaurusEntry } | null {
  const cKey = normalizeThesaurusKey(word.en);
  if (THESAURUS_DATA[cKey]) {
    return { key: cKey, entry: THESAURUS_DATA[cKey] };
  }
  // Try stripping optional pronouns like "someone" / "something"
  const noPron = cKey.replace(/\b(?:someone|somebody|something|yourself|myself)\b/g, '').replace(/\s+/g, ' ').trim();
  if (noPron && THESAURUS_DATA[noPron]) {
    return { key: noPron, entry: THESAURUS_DATA[noPron] };
  }
  // Try matching multi-word phrases that match keys ending/starting closely
  if (cKey.includes(' ')) {
    for (const [k, entry] of THESAURUS_MULTIWORD_ENTRIES) {
      if (cKey === k || cKey.includes(k)) {
        return { key: k, entry };
      }
    }
  }
  return null;
}

export function getWordPracticeCategories(w: WordItem): PracticeCategoryFilter[] {
  const cats = new Set<PracticeCategoryFilter>();
  const pos = (w.partOfSpeech || '').toLowerCase();
  const catNames = (w.categories || []).map((c) => c.name.toLowerCase());
  const cleanEn = w.en.trim().toLowerCase();
  const wordsCount = cleanEn.split(/\s+/).filter(Boolean).length;

  const isPhrasal =
    pos.includes('фразов') ||
    pos.includes('phrasal') ||
    catNames.some((n) => n.includes('фразов'));

  const isPhrase =
    wordsCount > 1 ||
    pos.includes('фраз') ||
    pos.includes('вираз') ||
    pos.includes('ідіома') ||
    pos.includes('idiom') ||
    catNames.some((n) => n.includes('фраз') || n.includes('вираз') || n.includes('ідіом'));

  const isVerb =
    (!isPhrasal && (pos.includes('дієсл') || pos.includes('verb'))) ||
    (!isPhrasal && /^to\s+[a-z-]+$/.test(cleanEn));

  if (isPhrasal) cats.add('phrasal_verbs');
  if (isPhrase) cats.add('phrases');
  if (isVerb) cats.add('verbs');
  if (pos.includes('імен') || pos.includes('noun')) cats.add('nouns');
  if (pos.includes('прикмет') || pos.includes('adj')) cats.add('adjectives');
  if (
    (w.zipfScore ?? 0) >= 4.0 ||
    w.frequencyLabel === 'Дуже часто' ||
    w.frequencyLabel === 'Часто' ||
    w.isNgsl
  ) {
    cats.add('frequent');
  }

  return Array.from(cats);
}

export function extractWordTopicFilters(words: WordItem[]): Array<{ name: string; count: number }> {
  const counts = new Map<string, number>();
  for (const w of words) {
    const seenForWord = new Set<string>();
    for (const c of w.categories || []) {
      const name = (c.name || '').trim();
      if (!name) continue;
      if (c.type === 'тема' || c.type === 'рівень' || c.type === 'тип') {
        const lower = name.toLowerCase();
        if (!seenForWord.has(lower)) {
          seenForWord.add(lower);
          counts.set(name, (counts.get(name) || 0) + 1);
        }
      }
    }
  }
  return Array.from(counts.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

export function getWordPracticeCount(w: WordItem): number {
  const historyLen = w.attemptHistoryJson?.length ?? 0;
  const sumDays = (w.correctDaysJson?.length ?? 0) + (w.recentErrorDatesJson?.length ?? 0);
  const cardReps = w.card?.reps ?? 0;
  return Math.max(historyLen, sumDays, cardReps);
}

export function getWordErrorPriorityScore(w: WordItem): number {
  let score = 0;
  if (w.status === 'не знаю') score += 100;
  if (w.needsReview) score += 60;
  score += Math.min(80, (w.recentErrorDatesJson?.length ?? 0) * 25);
  score += Math.min(60, (w.card?.lapses ?? 0) * 20);
  if (getWordPracticeCount(w) === 0) score += 28;
  if (w.status === 'повторюю') score += 35;
  if (w.status === 'вчу') score += 20;
  if (w.status === 'нове') score += 10;
  if (w.status === 'вивчена' || w.status === 'вивчила' || w.status === 'вивчено') score -= 30;
  return score;
}

export function sortWordsByPriority(words: WordItem[]): WordItem[] {
  return [...words].sort((a, b) => {
    const diff = getWordErrorPriorityScore(b) - getWordErrorPriorityScore(a);
    if (diff !== 0) return diff;
    const repsDiff = getWordPracticeCount(a) - getWordPracticeCount(b);
    if (repsDiff !== 0) return repsDiff;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
}

export function sortWordsByFrequency(words: WordItem[], order: 'desc' | 'asc' = 'desc'): WordItem[] {
  return [...words].sort((a, b) => {
    const scoreA = typeof a.zipfScore === 'number' ? a.zipfScore : 3.0;
    const scoreB = typeof b.zipfScore === 'number' ? b.zipfScore : 3.0;
    const diff = order === 'desc' ? scoreB - scoreA : scoreA - scoreB;
    if (Math.abs(diff) > 0.001) return diff;
    return a.en.localeCompare(b.en);
  });
}

export function getWordAttemptStats(word: WordItem): {
  correctCount: number;
  wrongCount: number;
  lastOk: boolean | null;
} {
  const history = word.attemptHistoryJson;
  if (Array.isArray(history) && history.length > 0) {
    let correctCount = 0;
    let wrongCount = 0;
    for (const entry of history) {
      if (entry.ok) correctCount += 1;
      else wrongCount += 1;
    }
    return {
      correctCount,
      wrongCount,
      lastOk: history[history.length - 1]?.ok ?? null,
    };
  }
  const correctFallback = word.correctDaysJson?.length ?? 0;
  const wrongFallback = Math.max(
    word.recentErrorDatesJson?.length ?? 0,
    word.card?.lapses ?? 0
  );
  return {
    correctCount: correctFallback,
    wrongCount: wrongFallback,
    lastOk: wrongFallback > 0 && correctFallback === 0 ? false : correctFallback > 0 ? true : null,
  };
}

function buildBalancedDistractors(
  targetWord: WordItem,
  correctOption: string,
  excludeList: string[],
  allWords: WordItem[],
  seed: string
): string[] {
  const targetCanon = canonicalWordKey(targetWord.en);
  const correctCanon = canonicalWordKey(correctOption);
  const excludeCanons = new Set([
    targetCanon,
    correctCanon,
    ...excludeList.map((e) => canonicalWordKey(e)),
  ]);

  const targetShape = classifyWordShape(correctOption, targetWord.partOfSpeech);

  const shapedPool =
    targetShape === 'verb_phrase'
      ? VERB_PHRASE_DISTRACTORS
      : targetShape === 'noun'
        ? NOUN_DISTRACTORS
        : ADJECTIVE_DISTRACTORS;

  const seen = new Set<string>(excludeCanons);
  const combined: string[] = [];

  for (const w of allWords) {
    if (w.id === targetWord.id) continue;
    const trimmed = w.en.trim();
    if (trimmed.length < 3 || trimmed.length > 34) continue;
    // Exclude full conversational clauses, questions, exclamations, or capitalized discourse starters
    if (/[?!.]/.test(trimmed) || /\b(?:i'm|it's|that's|what's|where's|let me|you're)\b/i.test(trimmed)) continue;
    if (targetShape === 'verb_phrase' && /^(?:a|an|the)\s+/i.test(trimmed)) continue;
    if (classifyWordShape(trimmed, w.partOfSpeech) !== targetShape) continue;
    const c = canonicalWordKey(trimmed);
    if (!c || seen.has(c)) continue;
    seen.add(c);
    combined.push(trimmed.toLowerCase());
    if (combined.length >= 24) break;
  }

  for (const item of shapedPool) {
    const c = canonicalWordKey(item);
    if (!c || seen.has(c)) continue;
    seen.add(c);
    combined.push(item);
  }

  return deterministicPick(combined, seed, 3);
}

export function getAllSynonymsForWord(
  word: WordItem
): Array<{ synonymEn: string; translationUk: string; frequencyLabel: string; nuanceUk: string }> {
  const wordCanon = canonicalWordKey(word.en);
  const seen = new Set<string>([wordCanon]);
  const out: Array<{ synonymEn: string; translationUk: string; frequencyLabel: string; nuanceUk: string }> = [];

  for (const s of word.synonyms || []) {
    const trimmed = s.synonymEn?.trim();
    const c = trimmed ? canonicalWordKey(trimmed) : '';
    if (!trimmed || !c || seen.has(c)) continue;
    seen.add(c);
    out.push({
      synonymEn: trimmed,
      translationUk: s.translationUk || '',
      frequencyLabel: s.frequencyLabel || 'Часто',
      nuanceUk: s.nuanceUk || '',
    });
  }

  const th = findThesaurusMatch(word);
  for (const s of th?.entry.synonyms || []) {
    const trimmed = s.trim();
    const c = canonicalWordKey(trimmed);
    if (!trimmed || !c || seen.has(c)) continue;
    seen.add(c);
    out.push({
      synonymEn: trimmed,
      translationUk: '',
      frequencyLabel: 'Часто',
      nuanceUk: 'Близьке за змістом у живій мові',
    });
  }

  return out;
}

export function getAllAntonymsForWord(word: WordItem): string[] {
  const wordCanon = canonicalWordKey(word.en);
  const seen = new Set<string>([wordCanon]);
  const out: string[] = [];

  const th = findThesaurusMatch(word);
  for (const a of [...(word.antonymsJson || []), ...(th?.entry.antonyms || [])]) {
    const trimmed = a?.trim();
    const c = trimmed ? canonicalWordKey(trimmed) : '';
    if (!trimmed || !c || seen.has(c)) continue;
    seen.add(c);
    out.push(trimmed);
  }
  return out;
}

// NEVER generates fake synonyms like "(equivalent expression)" or "similar to"
export function buildSynonymOptionsForWord(
  word: WordItem,
  allWords: WordItem[]
): { correct: string; options: string[]; whyUk: string } | null {
  const allSyns = getAllSynonymsForWord(word);
  if (allSyns.length === 0) return null;

  const th = findThesaurusMatch(word);
  const rotIdx = getWordPracticeCount(word) % allSyns.length;
  const chosen = allSyns[rotIdx] || allSyns[0];
  const correct = chosen.synonymEn;
  const allSynStrings = allSyns.map((s) => s.synonymEn);
  const otherSyns = allSynStrings.filter((s) => s.toLowerCase() !== correct.toLowerCase());

  const distractors = buildBalancedDistractors(
    word,
    correct,
    [...allSynStrings, ...getAllAntonymsForWord(word)],
    allWords,
    `syn:${word.id}:${word.en}:${rotIdx}`
  );

  const options = deterministicPick([correct, ...distractors], `opt-syn:${word.id}:${word.en}:${rotIdx}`, 4);
  const extraHint = otherSyns.length > 0 ? ` Інші синоніми: ${otherSyns.slice(0, 4).join(', ')}.` : '';
  const whyUk =
    th?.entry.whyUk ||
    (chosen.nuanceUk
      ? `${chosen.nuanceUk}${extraHint}`
      : `«${word.en}» (${word.uk}) за змістом відповідає «${correct}».${extraHint}`);

  return { correct, options, whyUk };
}

// NEVER generates fake antonyms like "opposite of ..."
export function buildAntonymOptionsForWord(
  word: WordItem,
  allWords: WordItem[]
): { correct: string; options: string[]; whyUk: string } | null {
  const allAnts = getAllAntonymsForWord(word);
  if (allAnts.length === 0) return null;

  const th = findThesaurusMatch(word);
  const rotIdx = getWordPracticeCount(word) % allAnts.length;
  const correct = allAnts[rotIdx] || allAnts[0];
  const otherAnts = allAnts.filter((a) => a.toLowerCase() !== correct.toLowerCase());

  const distractors = buildBalancedDistractors(
    word,
    correct,
    [
      ...allAnts,
      ...getAllSynonymsForWord(word).map((s) => s.synonymEn),
    ],
    allWords,
    `ant:${word.id}:${word.en}:${rotIdx}`
  );

  const options = deterministicPick([correct, ...distractors], `opt-ant:${word.id}:${word.en}:${rotIdx}`, 4);
  const extraHint = otherAnts.length > 0 ? ` Інші антоніми: ${otherAnts.slice(0, 3).join(', ')}.` : '';
  const whyUk =
    th?.entry.whyUk ||
    `«${word.en}» (${word.uk}) має протилежне значення до «${correct}».${extraHint}`;

  return { correct, options, whyUk };
}

// Context sentences WITHOUT any Ukrainian translation spoiler before answering
const CONTEXT_SENTENCES: Record<string, string> = {
  'be open about': 'In healthy debates, participants should _____ their assumptions instead of hiding their motives.',
  'open up': 'It took several quiet conversations before he finally felt safe enough to _____ about his doubts.',
  'turn a blind eye to': 'A fair committee cannot afford to _____ subtle favouritism just to avoid awkwardness.',
  'dodge the question': 'Rather than giving a clear stance, the spokesperson tried to _____ by changing the subject.',
  'dodge question': 'When pressed for concrete figures, the minister attempted to _____ with vague slogans.',
  'get rid of': 'Critics argue that schools should _____ arbitrary letter grades and focus on qualitative feedback.',
  'abolish': 'Several educators proposed to _____ high-stakes ranking in primary schools altogether.',
  'eradicate': 'Targeted healthcare funding helped _____ preventable diseases in rural regions.',
  'concise': 'Her opening statement was remarkably _____, packing three solid arguments into ninety seconds.',
  'long-winded': 'The speaker lost the audience halfway through a _____ explanation that missed the main point.',
  'ambiguous': 'Because the policy wording was deliberately _____, every department interpreted the rule differently.',
  'resilient': 'Small daily habits make creative routines far more _____ when unexpected disruptions hit.',
  'eloquent': 'Her _____ rebuttal shifted the mood of the room without raising her voice once.',
  'meticulous': 'Before submitting the screenplay, she did a _____ line-by-line check of every dialogue beat.',
  'mitigate': 'Clear review criteria help _____ anxiety while keeping expectations transparent.',
  'undermine': 'Constant double standards quickly _____ trust between leadership and staff.',
  'scrutinize': 'Independent journalists began to _____ the numbers behind the agency’s glowing report.',
  'outweigh': 'For most freelancers, autonomy and flexible hours far _____ the comfort of a fixed routine.',
  'concede': 'To stay credible in a debate, you sometimes have to _____ a strong counterpoint before reframing.',
  'comply with': 'Every platform must _____ strict privacy rules if it handles verified user identities.',
  'stand my ground': 'Even when the room pushed back, I decided to _____ and defend the core evidence.',
  'keep my cool': 'Even under pointed cross-examination, it pays to _____ rather than react defensively.',
  'live up to': 'The hyped sequel failed to _____ the high bar set by the original film.',
  'in hindsight': '_____, turning down that rush project saved us months of burnout.',
  'on balance': '_____, the benefits of remote collaboration still edge out the drawbacks.',
  'double-edged sword': 'Constant connectivity is a _____: it speeds up feedback while blurring work boundaries.',
  'vicious circle': 'Fear of mistakes leads to silence, which slows progress—creating a classic _____.',
  'prone to errors': 'Rushed manual copy-pasting is notoriously _____ when deadlines pile up.',
  'roll out': {
    toString: () => '',
  } as unknown as string,
  'in the long run': 'Shortcuts look tempting today, yet consistent craft wins _____.',
  'at the end of the day': '_____, actions matter far more than polished promises.',
  'play devil\'s advocate': 'Let me _____ for a moment: what happens if the opposite policy turns out cheaper?',
  'back up a claim': 'You cannot simply assert that grades motivate everyone—you have to _____ with solid data.',
  'take credit for': 'It feels unfair when someone steps in late only to _____ months of quiet groundwork.',
  'drift apart': 'Without shared routines, even close friends can gradually _____ over the years.',
  'generic': 'Audiences instantly tune out when dialogue sounds _____ instead of grounded in character.',
  'stand out': 'Precise verbs help your argument _____ in a sea of vague generalizations.',
  'brush aside': 'Managers shouldn’t _____ recurring burnout complaints as a lack of resilience.',
  'blind spot': 'Overconfidence often hides a critical _____ right until the final review.',
  'gut feeling': 'While a _____ can warn you early, high-stakes decisions still demand concrete evidence.',
  'read between the lines': 'She said everything was fine, yet if you _____, the exhaustion was unmistakable.',
  'figure out': 'Give yourself quiet space to _____ why the second act feels rushed.',
  'put off': 'The more you _____ difficult feedback conversations, the heavier they become.',
  'turn down': 'She chose to _____ a lucrative offer that clashed with her values.',
  'come across as': 'Unscripted pauses can actually make you _____ more thoughtful rather than hesitant.',
  'make ends meet': 'With rising living costs, many young artists struggle just to _____ while building a portfolio.',
  'rely on': 'Experienced editors _____ clear evidence rather than vague adjectives.',
  'favouritism': 'Without transparent rubrics, grading easily slips into subtle _____ toward vocal students.',
};
// Fix the placeholder above cleanly
CONTEXT_SENTENCES['roll out'] = 'The company plans to _____ the updated platform gradually across three regions.';

function buildFallbackEnglishContext(word: WordItem): string {
  const shape = classifyWordShape(word.en, word.partOfSpeech);
  const canon = canonicalWordKey(word.en);
  if (CONTEXT_SENTENCES[canon]) {
    return CONTEXT_SENTENCES[canon];
  }
  const clean = word.en.trim();
  const isPluralNoun = clean.endsWith('s') && shape === 'noun';
  const topic = (word.categories || []).find((c) => c.type === 'тема')?.name;
  const domainPrefix = topic ? `During a discussion on ${topic.toLowerCase()}, ` : 'In everyday conversation, ';

  if (/^to\s+/.test(clean.toLowerCase())) {
    return `${domainPrefix}the speaker argued that it is crucial _____ carefully before jumping to conclusions.`;
  }
  if (shape === 'verb_phrase') {
    return `${domainPrefix}experienced communicators know when to _____ rather than gloss over the real issue.`;
  }
  if (shape === 'noun') {
    return isPluralNoun
      ? `${domainPrefix}ignoring subtle _____ often distorts the entire conclusion.`
      : `${domainPrefix}the debate came down to a question of _____ rather than surface-level style.`;
  }
  return `${domainPrefix}her explanation was notably _____, which changed how the panel viewed the case.`;
}

export function buildClozeQuestion(word: WordItem, allWords: WordItem[]): ClozeQuestion {
  const rawEx = word.examplesJson?.[0]?.en?.trim() || '';
  const cleanEn = word.en.trim();
  const baseNoTo = cleanEn.replace(/^to\s+/i, '').trim();

  // Match either full expression or base verb (or simple inflections for single words)
  const candidates = Array.from(new Set([cleanEn, baseNoTo])).filter(Boolean);
  let matchedRegex: RegExp | null = null;
  if (rawEx) {
    for (const cand of candidates) {
      const escaped = cand.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const r = new RegExp(`\\b${escaped}(?:s|ed|ing|d)?\\b`, 'i');
      if (r.test(rawEx)) {
        matchedRegex = r;
        break;
      }
    }
  }

  let sentenceWithBlank: string;
  let fullExampleEn: string;
  let correctDisplay = cleanEn;

  if (rawEx && matchedRegex) {
    const matchText = rawEx.match(matchedRegex)?.[0] || cleanEn;
    sentenceWithBlank = rawEx.replace(matchedRegex, '_____');
    fullExampleEn = rawEx;
    // Keep canonical option unless matched inflected differs meaningfully
    correctDisplay = cleanEn;
    if (matchText.toLowerCase() !== cleanEn.toLowerCase() && !cleanEn.includes(' ')) {
      correctDisplay = matchText;
    }
  } else {
    sentenceWithBlank = buildFallbackEnglishContext(word);
    // Avoid "to to ..." if template already ends in "to" or expects bare phrase
    if (sentenceWithBlank.includes('crucial _____') && !/^to\s+/i.test(cleanEn)) {
      sentenceWithBlank = sentenceWithBlank.replace('crucial _____', 'crucial to _____');
    }
    if (sentenceWithBlank.includes('to _____') && /^to\s+/i.test(cleanEn)) {
      sentenceWithBlank = sentenceWithBlank.replace('to _____', '_____');
    }
    fullExampleEn = sentenceWithBlank.replace('_____', cleanEn);
  }

  const distractors = buildBalancedDistractors(
    word,
    correctDisplay,
    [],
    allWords,
    `cloze:${word.id}:${word.en}`
  );
  const options = deterministicPick([correctDisplay, ...distractors], `cloze-opt:${word.id}`, 4);

  const explanationUk = `«${cleanEn}» (${word.uk}) — точний вибір за змістом і граматикою.`;

  return {
    sentenceWithBlank,
    fullExampleEn,
    correct: correctDisplay,
    options,
    explanationUk,
  };
}

// Exercise 6: Collocations & Lexical Precision (replaces duplicate context_build; NO Ukrainian spoiler upfront!)
const COLLOCATION_FRAMES: Array<{
  matchCanon: string;
  sentenceWithBlank: string;
  fullPhraseEn: string;
  correct: string;
  distractors: string[];
  whyUk: string;
}> = [
  {
    matchCanon: 'be open about',
    sentenceWithBlank: 'Healthy teams try to be open _____ their doubts early on.',
    fullPhraseEn: 'be open about',
    correct: 'about',
    distractors: ['on', 'with', 'for'],
    whyUk: 'Сталий прийменник: be open ABOUT something (відкрито говорити про щось).',
  },
  {
    matchCanon: 'turn blind eye to',
    sentenceWithBlank: 'You cannot turn a _____ eye to double standards just to keep the peace.',
    fullPhraseEn: 'turn a blind eye to',
    correct: 'blind',
    distractors: ['closed', 'deaf', 'dark'],
    whyUk: 'Ідіома: turn a BLIND eye to (закривати очі на проблему; не *closed eye*).',
  },
  {
    matchCanon: 'read between lines',
    sentenceWithBlank: 'When diplomats soften criticism, journalists have to read _____ the lines.',
    fullPhraseEn: 'read between the lines',
    correct: 'between',
    distractors: ['under', 'behind', 'inside'],
    whyUk: 'Фразеологізм: read BETWEEN the lines (читати між рядків).',
  },
  {
    matchCanon: 'back up claim',
    sentenceWithBlank: 'If you raise a bold objection, you must _____ up your claim with solid proof.',
    fullPhraseEn: 'back up a claim',
    correct: 'back',
    distractors: ['hold', 'stand', 'bring'],
    whyUk: 'Колокація: BACK up a claim / argument (підкріпити доказами).',
  },
  {
    matchCanon: 'play devil\'s advocate',
    sentenceWithBlank: 'To stress-test the proposal, she volunteered to play devil’s _____.',
    fullPhraseEn: 'play devil\'s advocate',
    correct: 'advocate',
    distractors: ['lawyer', 'critic', 'counsel'],
    whyUk: 'Стала ідіома: play devil’s ADVOCATE (не *lawyer*).',
  },
  {
    matchCanon: 'take into account',
    sentenceWithBlank: 'Fair assessment should take personal effort _____ account.',
    fullPhraseEn: 'take into account',
    correct: 'into',
    distractors: ['in', 'to', 'under'],
    whyUk: 'Стійка конструкція: take INTO account (брати до уваги).',
  },
  {
    matchCanon: 'rely on',
    sentenceWithBlank: 'Good decisions rely _____ verifiable facts rather than gut instinct alone.',
    fullPhraseEn: 'rely on',
    correct: 'on',
    distractors: ['from', 'to', 'at'],
    whyUk: 'Фіксований прийменник: rely ON (ніколи не *rely from* чи *relay on*).',
  },
  {
    matchCanon: 'depend on',
    sentenceWithBlank: 'The pacing of a debate depends _____ how clearly both sides define terms.',
    fullPhraseEn: 'depend on',
    correct: 'on',
    distractors: ['from', 'of', 'by'],
    whyUk: 'Фіксований прийменник: depend ON (ніколи не *depend from*).',
  },
  {
    matchCanon: 'prone to errors',
    sentenceWithBlank: 'Without human oversight, fast automation remains prone _____ subtle errors.',
    fullPhraseEn: 'prone to errors',
    correct: 'to',
    distractors: ['for', 'of', 'with'],
    whyUk: 'Прикметник prone завжди керує прийменником TO: prone TO errors.',
  },
  {
    matchCanon: 'make ends meet',
    sentenceWithBlank: 'In expensive cities, interns often work part-time just to make ends _____.',
    fullPhraseEn: 'make ends meet',
    correct: 'meet',
    distractors: ['match', 'touch', 'fit'],
    whyUk: 'Ідіома: make ends MEET (зводити кінці з кінцями).',
  },
  {
    matchCanon: 'come across as',
    sentenceWithBlank: 'Short, concrete examples help you come _____ as confident and prepared.',
    fullPhraseEn: 'come across as',
    correct: 'across',
    distractors: ['over', 'along', 'through'],
    whyUk: 'Фразове дієслово: come ACROSS as (справляти враження).',
  },
  {
    matchCanon: 'live up to',
    sentenceWithBlank: 'Few adaptations manage to live _____ to the tension of the original novel.',
    fullPhraseEn: 'live up to',
    correct: 'up',
    distractors: ['out', 'on', 'over'],
    whyUk: 'Фразове дієслово: live UP to expectations (виправдати очікування).',
  },
  {
    matchCanon: 'strike chord',
    sentenceWithBlank: 'That closing monologue really struck a _____ with first-time founders.',
    fullPhraseEn: 'strike a chord',
    correct: 'chord',
    distractors: ['string', 'note', 'tone'],
    whyUk: 'Ідіома: strike a CHORD (відгукнутися в серці; омофон до cord — не плутати!).',
  },
  {
    matchCanon: 'abolish',
    sentenceWithBlank: 'Reformers urged the board to _____ outdated entrance exams altogether.',
    fullPhraseEn: 'abolish exams / grades',
    correct: 'abolish',
    distractors: ['eradicate', 'upgrade', 'relay'],
    whyUk: 'Колокація: ABOLISH a system / grades / law (скасувати порядок; eradicate — про хвороби).',
  },
  {
    matchCanon: 'eradicate',
    sentenceWithBlank: 'Public health campaigns aimed to _____ the disease within a decade.',
    fullPhraseEn: 'eradicate a disease / poverty',
    correct: 'eradicate',
    distractors: ['abolish', 'upgrade', 'postpone'],
    whyUk: 'Колокація: ERADICATE a disease / poverty (повністю викорінити хворобу чи лихо).',
  },
  {
    matchCanon: 'dodge question',
    sentenceWithBlank: 'Instead of owning the mistake, he tried to _____ the question completely.',
    fullPhraseEn: 'dodge the question',
    correct: 'dodge',
    distractors: ['duck away', 'reject', 'decline'],
    whyUk: 'Природна колокація: DODGE a question (ухилятися від запитання).',
  },
  {
    matchCanon: 'in hindsight',
    sentenceWithBlank: '_____ hindsight, setting stricter boundaries on day one would have helped.',
    fullPhraseEn: 'in hindsight',
    correct: 'In',
    distractors: ['On', 'At', 'By'],
    whyUk: 'Стала зв’язка: IN hindsight (оглядаючись назад).',
  },
  {
    matchCanon: 'on balance',
    sentenceWithBlank: '_____ balance, structured feedback motivates learners more than rankings.',
    fullPhraseEn: 'on balance',
    correct: 'On',
    distractors: ['In', 'At', 'By'],
    whyUk: 'Вставна конструкція дебатів: ON balance (якщо зважити всі «за» і «проти»).',
  },
  {
    matchCanon: 'passionate about',
    sentenceWithBlank: 'Audiences immediately notice when a creator is genuinely passionate _____ the topic.',
    fullPhraseEn: 'be passionate about',
    correct: 'about',
    distractors: ['with', 'for', 'of'],
    whyUk: 'Стійке керування: passionate ABOUT something.',
  },
  {
    matchCanon: 'single someone out',
    sentenceWithBlank: 'A supportive mentor gives critique without singling any student _____.',
    fullPhraseEn: 'single someone out',
    correct: 'out',
    distractors: ['off', 'up', 'away'],
    whyUk: 'Фразове дієслово: single someone OUT (виокремити когось).',
  },
];

export function buildCollocationQuestion(word: WordItem, allWords: WordItem[]): CollocationQuestion {
  const canon = canonicalWordKey(word.en);
  const direct = COLLOCATION_FRAMES.find(
    (c) => c.matchCanon === canon || (c.matchCanon.length >= 5 && canon.includes(c.matchCanon))
  );
  if (direct) {
    return {
      wordId: word.id,
      targetEn: word.en,
      targetUk: word.uk,
      hintIpa: word.ipa,
      sentenceWithBlank: direct.sentenceWithBlank,
      fullPhraseEn: direct.fullPhraseEn,
      fullSentenceEn: direct.sentenceWithBlank.replace('_____', direct.correct),
      correct: direct.correct,
      options: deterministicPick([direct.correct, ...direct.distractors], `col:${word.id}:${direct.correct}`, 4),
      explanationUk: `${direct.whyUk} («${word.en}» = ${word.uk})`,
    };
  }

  // If word has its own collocation from AI/Free Dictionary, turn its partner word into a precision gap
  const firstCol = word.collocationsJson?.[0]?.trim();
  if (firstCol && firstCol.includes(' ')) {
    const tokens = firstCol.split(/\s+/);
    const wordTokens = word.en.trim().toLowerCase().split(/\s+/);
    const partner = tokens.find((t) => !wordTokens.includes(t.toLowerCase()) && t.length >= 2);
    if (partner) {
      const escapedPartner = partner.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const blankedCol = firstCol.replace(new RegExp(`\\b${escapedPartner}\\b`, 'i'), '_____');
      const distractorBank = ['arbitrary', 'subtle', 'heavy', 'clear', 'strong', 'make', 'take', 'set', 'into', 'on', 'about', 'for']
        .filter((d) => d.toLowerCase() !== partner.toLowerCase());
      const distractors = deterministicPick(distractorBank, `col-dyn:${word.id}:${partner}`, 3);
      return {
        wordId: word.id,
        targetEn: word.en,
        targetUk: word.uk,
        hintIpa: word.ipa,
        sentenceWithBlank: `Complete the natural English collocation: "${blankedCol}"`,
        fullPhraseEn: firstCol,
        fullSentenceEn: firstCol,
        correct: partner,
        options: deterministicPick([partner, ...distractors], `col-opt:${word.id}`, 4),
        explanationUk: `Природна сполучуваність: «${firstCol}» («${word.en}» — ${word.uk}).`,
      };
    }
  }

  // If multi-word expression (phrasal verb / prepositional phrase), gap the particle / preposition!
  const rawClean = word.en.trim().replace(/^to\s+/i, '');
  const parts = rawClean.split(/\s+/);
  const particles = ['up', 'down', 'out', 'in', 'on', 'off', 'away', 'back', 'over', 'through', 'into', 'around', 'about', 'with', 'for', 'to', 'from', 'at', 'of', 'by'];
  const particleIdx = parts.findIndex((p, idx) => idx > 0 && particles.includes(p.toLowerCase().replace(/[^a-z]/g, '')));
  if (particleIdx > 0) {
    const correctPart = parts[particleIdx].replace(/[^a-zA-Z-]/g, '');
    const gappedPhrase = parts.map((p, idx) => (idx === particleIdx ? '_____' : p)).join(' ');
    const otherParticles = particles.filter((p) => p !== correctPart.toLowerCase());
    const distractors = deterministicPick(otherParticles, `part:${word.id}:${correctPart}`, 3);
    const fullPhraseEn = rawClean;
    return {
      wordId: word.id,
      targetEn: word.en,
      targetUk: word.uk,
      hintIpa: word.ipa,
      sentenceWithBlank: `Choose the exact particle or preposition that completes "${gappedPhrase}".`,
      fullPhraseEn,
      fullSentenceEn: fullPhraseEn,
      correct: correctPart,
      options: deterministicPick([correctPart, ...distractors], `part-opt:${word.id}`, 4),
      explanationUk: `Точна конструкція — «${fullPhraseEn}» (${word.uk}). Важливо пам’ятати саме прийменник/частку «${correctPart}».`,
    };
  }

  // Single-word fallback: pick the exact natural collocate that pairs with an English frame (no Ukrainian spoiler)
  const cloze = buildClozeQuestion(word, allWords);
  return {
    wordId: word.id,
    targetEn: word.en,
    targetUk: word.uk,
    hintIpa: word.ipa,
    sentenceWithBlank: cloze.sentenceWithBlank,
    fullPhraseEn: word.en,
    fullSentenceEn: cloze.fullExampleEn,
    correct: cloze.correct,
    options: cloze.options,
    explanationUk: cloze.explanationUk,
  };
}

// Exercise 7: Error Spotting & Natural Correction (NO upfront hints or titles!)
const CURATED_ERROR_SPOTTING: Array<{
  id: string;
  categoryLabel: string;
  sentencePromptEn: string;
  flawedHighlight: string;
  correct: string;
  distractors: string[];
  explanationUk: string;
  ruleUk: string;
}> = [
  {
    id: 'es-1',
    categoryLabel: 'Лексична точність',
    sentencePromptEn: 'Many progressive educators propose to eradicate letter grades altogether to reduce anxiety.',
    flawedHighlight: 'eradicate letter grades',
    correct: 'Replace "eradicate" with "abolish" (official systems are abolished, not eradicated)',
    distractors: [
      'Replace "propose to" with "suggesting" and keep "eradicate"',
      'Change "letter grades" to "the letter grades" and keep "eradicate"',
      'The sentence has no error and sounds completely natural',
    ],
    explanationUk: 'Офіційні системи, правила чи оцінювання скасовують дієсловом «abolish» (або phase out), тоді як «eradicate» вживається щодо хвороб, корупції чи бідності.',
    ruleUk: 'abolish a system/grades · eradicate a disease',
  },
  {
    id: 'es-2',
    categoryLabel: 'Складний пасив і число',
    sentencePromptEn: 'Last semester, standardized grades was cancelled so students could focus on deep feedback.',
    flawedHighlight: 'grades was cancelled',
    correct: 'Change "was cancelled" to "were cancelled"',
    distractors: [
      'Change "Last semester" to "Since last semester"',
      'Replace "deep feedback" with "a deep feedback"',
      'Change "could focus" to "can focused"',
    ],
    explanationUk: 'Підмет «grades» стоїть у множині, тому в Past Simple Passive обов’язково вживаємо «were cancelled» (не was). Також «feedback» незлічуваний, без артикля «a».',
    ruleUk: 'Plural subject + were + V3',
  },
  {
    id: 'es-3',
    categoryLabel: 'Дієслова та керування',
    sentencePromptEn: 'The committee suggested to revise the criteria before the next admissions cycle.',
    flawedHighlight: 'suggested to revise',
    correct: 'Change "suggested to revise" to "suggested revising"',
    distractors: [
      'Change "criteria" to "criterias"',
      'Add "about" after "suggested"',
      'The sentence is already grammatically accurate',
    ],
    explanationUk: 'Після дієслова «suggest» не ставимо інфінітив з часткою «to» (*suggest to do* ✗). Правильно: suggest + V-ing («suggested revising») або suggest that someone revise.',
    ruleUk: 'suggest + V-ing (never "suggest to + verb")',
  },
  {
    id: 'es-4',
    categoryLabel: 'Інверсія',
    sentencePromptEn: 'Not only grades trigger stress among teenagers, but they also narrow real curiosity.',
    flawedHighlight: 'Not only grades trigger',
    correct: 'Use inversion: "Not only do grades trigger..."',
    distractors: [
      'Replace "also" with "too" at the end',
      'Change "narrow" to "narrows"',
      'Remove "but" before "they also"',
    ],
    explanationUk: 'Коли речення починається із заперечного підсилення «Not only...», потрібна інверсія як у питанні: Not only + do/does/did + підмет + базове дієслово.',
    ruleUk: 'Not only + aux + subject + base verb',
  },
  {
    id: 'es-5',
    categoryLabel: 'Злічувані й незлічувані',
    sentencePromptEn: 'The panel reviewed fewer stress and less careless mistakes once rankings disappeared.',
    flawedHighlight: 'fewer stress and less careless mistakes',
    correct: 'Swap them: "less stress and fewer careless mistakes"',
    distractors: [
      'Change "disappeared" to "were disappeared"',
      'Replace "once" with "despite of"',
      'Change "careless mistakes" to "careless mistake"',
    ],
    explanationUk: '«Stress» — незлічуваний іменник, тому з ним уживаємо «less stress»; «mistakes» — злічувана множина, тому «fewer mistakes».',
    ruleUk: 'less + uncountable · fewer + plural countable',
  },
  {
    id: 'es-6',
    categoryLabel: 'Умовні речення (Conditionals)',
    sentencePromptEn: 'If schools would eliminate rigid quotas earlier, more talent would thrive today.',
    flawedHighlight: 'If schools would eliminate',
    correct: 'Use Past Simple / Past Perfect in the if-clause: "If schools had eliminated..."',
    distractors: [
      'Replace "would thrive" with "will thriving"',
      'Change "more talent" to "more talents"',
      'Keep "would eliminate" and add "did" after "if"',
    ],
    explanationUk: 'У підрядній частині з «If» не вживаємо «would»! Для змішаної умови (минуле рішення → теперішній результат) пишемо: If schools had eliminated..., more talent would thrive today.',
    ruleUk: 'No "would" inside an if-clause',
  },
  {
    id: 'es-7',
    categoryLabel: 'Прийменникові пастки',
    sentencePromptEn: 'Despite of strong counterarguments, the admissions commission relied from outdated scores.',
    flawedHighlight: 'Despite of / relied from',
    correct: 'Use "Despite" (no "of") and "committee relied on"',
    distractors: [
      'Keep "Despite of" and change "relied from" to "relayed on"',
      'Replace "Despite of" with "Although of"',
      'Change "scores" to "a score"',
    ],
    explanationUk: 'Тут 3 типові пастки: (1) «Despite» вживається без «of» (або «In spite of»); (2) приймальна комісія — «committee» (не commission); (3) покладатися — «rely on» (не from).',
    ruleUk: 'Despite + noun/-ing (no of) · committee · rely on',
  },
  {
    id: 'es-8',
    categoryLabel: 'Непрямі запитання',
    sentencePromptEn: 'Could you clarify what are those evaluation criteria based on?',
    flawedHighlight: 'what are those evaluation criteria',
    correct: 'Use statement word order: "...what those evaluation criteria are based on?"',
    distractors: [
      'Change "criteria" to "criterias"',
      'Put "on" at the start: "on what are those..."',
      'Replace "clarify" with "explain me"',
    ],
    explanationUk: 'Після ввічливої рамки («Could you clarify...») в непрямому питанні порядок слів ПРЯМИЙ: питальне слово + підмет + дієслово (...what those evaluation criteria are based on).',
    ruleUk: 'Indirect question = Wh-word + Subject + Verb',
  },
  {
    id: 'es-9',
    categoryLabel: 'Герундій після прийменника',
    sentencePromptEn: 'We look forward to debate this motion openly instead of blindly repeat clichés.',
    flawedHighlight: 'to debate / instead of blindly repeat',
    correct: 'Use gerunds after both prepositions: "to debating ... instead of blindly repeating"',
    distractors: [
      'Change "look forward to" to "looking forward"',
      'Replace "instead of" with "rather to"',
      'Only change "repeat" to "to repeat"',
    ],
    explanationUk: 'І в сталій конструкції «look forward to», і після «instead of» слово перед формою дієслова є прийменником, тому далі обов’язково йде -ing (debating / repeating).',
    ruleUk: 'look forward to + V-ing · instead of + V-ing',
  },
  {
    id: 'es-10',
    categoryLabel: 'Present Perfect vs Past Simple',
    sentencePromptEn: 'I have moved to Norway in 2023, and since then I improved my fluency dramatically.',
    flawedHighlight: 'have moved ... in 2023 / since then I improved',
    correct: 'Swap tenses: "I moved to Norway in 2023, and since then I have improved..."',
    distractors: [
      'Keep "have moved" and change "since then" to "in 2023"',
      'Change both verbs to Past Continuous',
      'Remove "in" before "2023"',
    ],
    explanationUk: 'З точною датою в минулому («in 2023») вживаємо Past Simple («moved»), а з маркером «since then» (дія до тепер) — Present Perfect («have improved»).',
    ruleUk: 'in 2023 → Past Simple · since then → Present Perfect',
  },
  {
    id: 'es-11',
    categoryLabel: 'Артиклі та географія',
    sentencePromptEn: 'Studying the journalism in the France gave her a useful advice on concise storytelling.',
    flawedHighlight: 'the journalism / the France / a useful advice',
    correct: 'Remove all three articles: "Studying journalism in France gave her useful advice..."',
    distractors: [
      'Only remove "the" before "France" and keep "a useful advice"',
      'Change "a useful advice" to "useful advices"',
      'Keep "the journalism" because it is specific',
    ],
    explanationUk: 'Сфери загалом (journalism), більшість країн (France) і незлічуваний іменник advice уживаються без артикля a/an/the.',
    ruleUk: 'Ø academic field · Ø country · Ø advice',
  },
  {
    id: 'es-12',
    categoryLabel: 'Означальні речення (Relative Clauses)',
    sentencePromptEn: 'That is the subtle blind spot that many experienced debaters still overlook it.',
    flawedHighlight: 'still overlook it',
    correct: 'Drop the redundant pronoun "it": "...still overlook."',
    distractors: [
      'Replace "that" with "what"',
      'Add a comma before "that"',
      'Change "overlook" to "overlooking"',
    ],
    explanationUk: 'Займенник «that» уже виконує роль об’єкта у підрядному реченні, тому повторне «it» у кінці зайве.',
    ruleUk: 'Never repeat "it/them" at the end of a relative clause',
  },
];

export function buildErrorSpottingQuestions(
  tutorFeedback?: TutorFeedbackItem | null,
  userMistakes: Array<{
    id: number;
    originalText: string;
    userFragment: string;
    correction: string;
    explanationUk: string;
    ruleUk: string;
    resolved?: boolean;
  }> = [],
  allWords: WordItem[] = []
): ErrorSpotQuestion[] {
  const list: ErrorSpotQuestion[] = [];
  const seen = new Set<string>();

  const findWordId = (text: string) => {
    const clean = canonicalWordKey(text);
    const hit = allWords.find((w) => {
      const wc = canonicalWordKey(w.en);
      return clean.includes(wc) || wc.includes(clean);
    });
    return hit?.id ?? 0;
  };

  // 1) Tutor feedback rules packaged as real Error Spotting options WITHOUT upfront spoilers
  if (tutorFeedback?.rulesJson?.length) {
    tutorFeedback.rulesJson.forEach((rule, idx) => {
      if (!rule.wrongEn || rule.wrongEn === '—' || !rule.betterEn || rule.betterEn === '—') return;
      const betterClean = rule.betterEn.split('/')[0]?.trim() || rule.betterEn.trim();
      const wrongClean = rule.wrongEn.trim();
      const key = `${wrongClean.toLowerCase()}->${betterClean.toLowerCase()}`;
      if (seen.has(key)) return;
      seen.add(key);

      const sentencePromptEn = rule.drillEn
        ? `Check this tutor-note phrasing carefully: "${wrongClean}" — which correction sounds natural and accurate?`
        : `Which rewrite fixes the error in "${wrongClean}"?`;
      const correct = betterClean;
      const distractors = deterministicPick(
        [
          wrongClean,
          `${wrongClean} (leave unchanged)`,
          betterClean.includes('to ') ? betterClean.replace(/\bto\b/g, 'for') : `${betterClean} of it`,
        ].filter((d) => d.toLowerCase() !== correct.toLowerCase()),
        `es-tf:${idx}:${correct}`,
        3
      );

      list.push({
        id: `es-tf-${idx}`,
        wordId: findWordId(betterClean),
        targetEn: betterClean,
        targetUk: '',
        categoryLabel: 'Корекція з фідбеку репетитора',
        sentencePromptEn,
        flawedHighlight: wrongClean,
        correct,
        options: deterministicPick([correct, ...distractors], `es-tf-opt:${idx}`, 4),
        explanationUk: `${rule.ruleUk}${rule.drillEn ? ` · Приклад: "${rule.drillEn}"` : ''}`,
        ruleUk: rule.titleUk,
      });
    });
  }

  // 2) User's own unresolved mistakes
  for (const m of userMistakes.filter((x) => !x.resolved).slice(0, 6)) {
    if (!m.userFragment || !m.correction) continue;
    const key = `${m.userFragment.trim().toLowerCase()}->${m.correction.trim().toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);

    const distractors = deterministicPick(
      [
        m.userFragment.trim(),
        `${m.userFragment.trim()} (already accurate)`,
        'Despite of this factor, it depends from luck',
      ].filter((d) => d.toLowerCase() !== m.correction.trim().toLowerCase()),
      `es-um:${m.id}`,
      3
    );

    list.push({
      id: `es-um-${m.id}`,
      wordId: findWordId(m.correction),
      targetEn: m.correction,
      targetUk: '',
      categoryLabel: 'Твоя типова похибка',
      sentencePromptEn: m.originalText || `Find the accurate correction for: "${m.userFragment}"`,
      flawedHighlight: m.userFragment,
      correct: m.correction,
      options: deterministicPick([m.correction, ...distractors], `es-um-opt:${m.id}`, 4),
      explanationUk: m.explanationUk || 'Опрацюй правильну конструкцію, щоб закріпити автоматизм.',
      ruleUk: m.ruleUk || 'Персональна корекція',
    });
  }

  // Curated error spotting challenges
  for (const item of CURATED_ERROR_SPOTTING) {
    list.push({
      id: item.id,
      wordId: findWordId(item.flawedHighlight),
      targetEn: item.flawedHighlight,
      targetUk: '',
      categoryLabel: item.categoryLabel,
      sentencePromptEn: item.sentencePromptEn,
      flawedHighlight: item.flawedHighlight,
      correct: item.correct,
      options: deterministicPick([item.correct, ...item.distractors], `es-cur:${item.id}`, 4),
      explanationUk: item.explanationUk,
      ruleUk: item.ruleUk,
    });
  }

  return list;
}

// Exercise 9: Expanded High-Frequency Traps (NO upfront rule title or wrong example spoiler!)
const CURATED_COMMON_MISTAKES: Omit<CommonMistakeQuestion, 'options' | 'wordId' | 'source'>[] = [
  // Прийменники (9)
  {
    id: 'cm-prep-discuss',
    category: 'Прийменники',
    titleUk: 'discuss без прийменника about',
    promptUk: 'Обери граматично точне заповнення пропуску:',
    sentenceWithGapEn: 'We _____ the new grading policy thoroughly at the meeting.',
    wrongSampleEn: 'We discussed about the new policy.',
    correctOption: 'discussed',
    explanationUk: 'Дієслово discuss уже включає значення «про» (перехідне дієслово), тому «about» після нього зайве.',
    ruleUk: 'discuss + object (без about)',
  },
  {
    id: 'cm-prep-depend',
    category: 'Прийменники',
    titleUk: 'depend on (ніколи from!)',
    promptUk: 'Обери точний прийменник у контексті:',
    sentenceWithGapEn: 'Whether the policy works depends _____ consistent feedback.',
    wrongSampleEn: 'It depends from consistent feedback.',
    correctOption: 'on',
    explanationUk: 'Після depend і rely завжди стоїть «on» (або «upon»), ніколи не «from».',
    ruleUk: 'depend on / rely on (не from)',
  },
  {
    id: 'cm-prep-explain',
    category: 'Прийменники',
    titleUk: 'explain [something] TO [someone]',
    promptUk: 'Який варіант природний і грамотний у проханні?',
    sentenceWithGapEn: 'Could you _____ this subtle distinction once more?',
    wrongSampleEn: 'Could you explain me this distinction?',
    correctOption: 'explain to me',
    explanationUk: 'Після explain не можна ставити непрямий додаток одразу (*explain me* ✗). Правильно: explain [it] TO me.',
    ruleUk: 'explain [something] to [someone]',
  },
  {
    id: 'cm-prep-arrive',
    category: 'Прийменники',
    titleUk: 'arrive in / at (не to!)',
    promptUk: 'Обери правильний прийменник після arrive:',
    sentenceWithGapEn: 'We arrived _____ Oslo late in the evening.',
    wrongSampleEn: 'We arrived to Oslo.',
    correctOption: 'in',
    explanationUk: 'З містами та країнами вживаємо arrive IN, з конкретними точками (station, venue) — arrive AT, але ніколи не arrive TO.',
    ruleUk: 'arrive in (city/country) · arrive at (place)',
  },
  {
    id: 'cm-prep-enter',
    category: 'Прийменники',
    titleUk: 'enter (без into)',
    promptUk: 'Обери точний варіант руху всередину приміщення:',
    sentenceWithGapEn: 'The room went silent the moment the director _____ the hall.',
    wrongSampleEn: 'entered into the hall',
    correctOption: 'entered',
    explanationUk: 'Коли «enter» означає фізично зайти в простір, прийменник не ставиться: enter the hall. («enter into» можливе лише для угод/переговорів: enter into an agreement).',
    ruleUk: 'enter a room (без into)',
  },
  {
    id: 'cm-prep-join',
    category: 'Прийменники',
    titleUk: 'join [organization] (без to)',
    promptUk: 'Обери правильне поєднання після join:',
    sentenceWithGapEn: 'She joined _____ the debate society during her second year.',
    wrongSampleEn: 'joined to the debate society',
    correctOption: 'Ø (без прийменника)',
    explanationUk: 'Дієслово join («приєднатися до групи/події») є перехідним і не вимагає «to».',
    ruleUk: 'join + group/event (без to)',
  },
  {
    id: 'cm-prep-marry',
    category: 'Прийменники',
    titleUk: 'marry someone (без with)',
    promptUk: 'Як грамотно сказати про шлюб без кальки?',
    sentenceWithGapEn: 'In the story, she refused to _____ him solely for money.',
    wrongSampleEn: 'marry with him',
    correctOption: 'marry',
    explanationUk: 'Дієслово marry напряму бере об’єкт (marry someone). Прийменник «to» з’являється лише з прикметником: be married TO someone.',
    ruleUk: 'marry someone · be married to someone',
  },
  {
    id: 'cm-prep-good-at',
    category: 'Прийменники',
    titleUk: 'good at / skilled at',
    promptUk: 'Обери точний прийменник для навички:',
    sentenceWithGapEn: 'She is remarkably good _____ spotting logical gaps in an argument.',
    wrongSampleEn: 'good in spotting',
    correctOption: 'at',
    explanationUk: 'Для вмінь і здібностей завжди вживаємо good AT / bad AT + іменник або -ing (ніколи не good in).',
    ruleUk: 'good at + noun / V-ing',
  },
  {
    id: 'cm-prep-prone',
    category: 'Прийменники',
    titleUk: 'prone to (схильний до)',
    promptUk: 'Обери правильне керування прикметника prone:',
    sentenceWithGapEn: 'Rushed drafts are often prone _____ factual slips.',
    wrongSampleEn: 'prone for factual slips',
    correctOption: 'to',
    explanationUk: 'Прикметник prone завжди вимагає прийменника «to» (prone to errors / prone to exaggeration).',
    ruleUk: 'be prone to + noun / V-ing',
  },

  // Дієслова (9)
  {
    id: 'cm-verb-suggest',
    category: 'Дієслова',
    titleUk: 'suggest + V-ing (не to + V)',
    promptUk: 'Обери точну форму після suggest:',
    sentenceWithGapEn: 'The mentor suggested _____ the opening scene before filming.',
    wrongSampleEn: 'suggested to rewrite',
    correctOption: 'rewriting',
    explanationUk: 'Після suggest ніколи не йде to + інфінітив. Правильні схеми: suggest V-ing або suggest that + subject + verb.',
    ruleUk: 'suggest + V-ing / suggest that + clause',
  },
  {
    id: 'cm-verb-look-forward',
    category: 'Дієслова',
    titleUk: 'look forward to + V-ing',
    promptUk: 'Яка форма дієслова точна в цій конструкції?',
    sentenceWithGapEn: 'I look forward to _____ your perspective during the debate.',
    wrongSampleEn: 'look forward to hear',
    correctOption: 'hearing',
    explanationUk: 'У фразі «look forward to» слово «to» — прийменник, тому після нього потрібен герундій (-ing) або іменник.',
    ruleUk: 'look forward to + V-ing / noun',
  },
  {
    id: 'cm-verb-say-tell',
    category: 'Дієслова',
    titleUk: 'say vs tell (із адресатом)',
    promptUk: 'Обери дієслово, яке вимагає вказаного слухача (us):',
    sentenceWithGapEn: 'He _____ us that the trial period had been extended.',
    wrongSampleEn: 'He said us that...',
    correctOption: 'told',
    explanationUk: '«Tell» обов’язково бере адресата (tell us/me), а «say» передає слова без особи (said that...) або через «to» (said to us).',
    ruleUk: 'tell + someone · say (something) to someone',
  },
  {
    id: 'cm-verb-used-to',
    category: 'Дієслова',
    titleUk: 'be used to + V-ing (звичка зараз)',
    promptUk: 'Обери форму для теперішньої звички («звикла прокидатись»):',
    sentenceWithGapEn: 'After six months on set, she is used to _____ at dawn.',
    wrongSampleEn: 'is used to wake up',
    correctOption: 'waking up',
    explanationUk: 'Конструкція be/get used to + V-ing описує те, що вже стало звичним. «Used to + verb» (без am/is/are) описує колишні звички.',
    ruleUk: 'be/get used to + V-ing (тепер) vs used to + V (раніше)',
  },
  {
    id: 'cm-verb-ensure-assure',
    category: 'Дієслова',
    titleUk: 'ensure vs assure (когось vs факт)',
    promptUk: 'Обери правильне дієслово для «переконатися, що щось зроблено»:',
    sentenceWithGapEn: 'Strict oversight helps _____ accuracy before publication.',
    wrongSampleEn: 'helps assure accuracy',
    correctOption: 'ensure',
    explanationUk: '«Ensure» = гарантувати/подбати про факт або якість (ensure accuracy); «assure someone» = запевнити людину.',
    ruleUk: 'ensure [a result] · assure [someone]',
  },
  {
    id: 'cm-verb-avoid',
    category: 'Дієслова',
    titleUk: 'avoid + V-ing',
    promptUk: 'Яка форма потрібна після дієслова avoid?',
    sentenceWithGapEn: 'Experienced writers avoid _____ generic clichés in dialogue.',
    wrongSampleEn: 'avoid to use',
    correctOption: 'using',
    explanationUk: 'Дієслово avoid вживається виключно з герундієм (-ing), ніколи з інфінітивом із «to».',
    ruleUk: 'avoid + V-ing / noun',
  },
  {
    id: 'cm-verb-make-do',
    category: 'Дієслова',
    titleUk: 'make progress / mistakes vs do research',
    promptUk: 'Обери природне дієслово для колокації з progress:',
    sentenceWithGapEn: 'Even twenty minutes of focused speaking helps you _____ real progress.',
    wrongSampleEn: 'do real progress',
    correctOption: 'make',
    explanationUk: 'З іменниками progress, mistake, decision, effort поєднується «make», а з research, task, favor — «do».',
    ruleUk: 'make progress/mistakes · do research/tasks',
  },
  {
    id: 'cm-verb-would-rather',
    category: 'Дієслова',
    titleUk: 'I’d rather + you + Past Simple',
    promptUk: 'Як увічливо сказати «Я б воліла, щоб ти не перебивав мене зараз»?',
    sentenceWithGapEn: 'I’d rather you _____ my point until I finish the example.',
    wrongSampleEn: "I'd rather you don't interrupt",
    correctOption: "didn't interrupt",
    explanationUk: 'Коли після «would rather» стоїть інша людина (you/he/they), для теперішнього/майбутнього побажання ставимо Past Simple (didn’t interrupt).',
    ruleUk: "I'd rather + [someone] + Past Simple",
  },
  {
    id: 'cm-verb-neednt-have',
    category: 'Дієслова',
    titleUk: "needn't have V3 (даремна дія в минулому)",
    promptUk: 'Вона підготувала запасні слайди, хоча цього, як виявилось, не знадобилось. Обери точну форму:',
    sentenceWithGapEn: 'She _____ extra slides; the moderator cancelled the screen share anyway.',
    wrongSampleEn: "didn't need preparing",
    correctOption: "needn't have prepared",
    explanationUk: '«Needn’t have + V3» означає, що людина зробила дію в минулому, яка виявилася зайвою. «Didn’t need to» частіше означає, що вона й не робила цього, бо знала наперед.',
    ruleUk: "needn't have + V3 (зробив даремно)",
  },

  // Граматика (9)
  {
    id: 'cm-gram-advice',
    category: 'Граматика',
    titleUk: 'advice / feedback — незлічувані іменники',
    promptUk: 'Обери граматично точне формулювання:',
    sentenceWithGapEn: 'The script doctor offered _____ that transformed the third act.',
    wrongSampleEn: 'a great advice',
    correctOption: 'a sharp piece of advice',
    explanationUk: 'Слова advice, feedback, information і news в англійській не мають множини (-s) і не беруть артикля «a» напряму.',
    ruleUk: 'some advice / a piece of advice (ніколи an advice)',
  },
  {
    id: 'cm-gram-fewer-less',
    category: 'Граматика',
    titleUk: 'fewer (злічувані) vs less (незлічувані)',
    promptUk: 'Обери правильний квантифікатор перед plural countable:',
    sentenceWithGapEn: 'With clearer prompts, the draft had _____ awkward repetitions.',
    wrongSampleEn: 'less awkward repetitions',
    correctOption: 'fewer',
    explanationUk: 'Для злічуваної множини (repetitions, errors, grades) уживаємо «fewer»; для незлічуваних (stress, time) — «less».',
    ruleUk: 'fewer + plural noun · less + uncountable',
  },
  {
    id: 'cm-gram-despite',
    category: 'Граматика',
    titleUk: 'despite (без of) vs although (+ clause)',
    promptUk: 'Обери правильний сполучник перед V-ing:',
    sentenceWithGapEn: '_____ feeling exhausted after the night shift, she nailed the presentation.',
    wrongSampleEn: 'Despite of feeling exhausted',
    correctOption: 'Despite',
    explanationUk: 'Після «despite» НІКОЛИ не ставимо «of»! Кажемо «Despite + noun/-ing» або «In spite of + noun/-ing». «Although» вимагає повного речення з підметом і дієсловом.',
    ruleUk: 'Despite + noun/-ing (без of) · Although + S + V',
  },
  {
    id: 'cm-gram-news',
    category: 'Граматика',
    titleUk: 'news / data / information + дієслово в однині',
    promptUk: 'Обери правильне узгодження підмета й присудка:',
    sentenceWithGapEn: 'The news about the scholarship results _____ surprisingly encouraging.',
    wrongSampleEn: 'The news are encouraging',
    correctOption: 'is',
    explanationUk: 'Попри літеру -s наприкінці, «news» (так само як economics, politics) узгоджується з дієсловом в однині (is / was).',
    ruleUk: 'The news is... (always singular)',
  },
  {
    id: 'cm-gram-inversion-never',
    category: 'Граматика',
    titleUk: 'Інверсія після Never / Seldom / Little',
    promptUk: 'Обери правильний порядок слів після «Rarely» на старті речення:',
    sentenceWithGapEn: 'Rarely _____ such an honest concession in a heated public debate.',
    wrongSampleEn: 'Rarely we hear such a concession',
    correctOption: 'do we hear',
    explanationUk: 'Коли речення починається з обмежувального прислівника (Rarely, Seldom, Never, Little), обов’язкова інверсія: допоміжне дієслово перед підметом.',
    ruleUk: 'Rarely / Never + aux + subject + verb',
  },
  {
    id: 'cm-gram-high-time',
    category: 'Граматика',
    titleUk: "It's high time + Past Simple",
    promptUk: 'Обери правильну форму після «It’s high time»:',
    sentenceWithGapEn: "It's high time schools _____ relying solely on letter grades.",
    wrongSampleEn: "It's high time schools stop...",
    correctOption: 'stopped',
    explanationUk: 'Конструкція «It’s (high) time + someone + Past Simple» виражає, що дію давно пора зробити вже зараз.',
    ruleUk: "It's high time + subject + Past Simple",
  },
  {
    id: 'cm-gram-subject-agreement',
    category: 'Граматика',
    titleUk: 'Everyone / Nobody / Each + однина',
    promptUk: 'Обери точне узгодження у складному підметі:',
    sentenceWithGapEn: 'Each of the final proposals _____ strong empirical backing.',
    wrongSampleEn: 'Each of the proposals require',
    correctOption: 'requires',
    explanationUk: 'Головне слово підмета — «Each» (кожен окремо), тому дієслово стоїть в однині (requires), навіть якщо далі йде множина «proposals».',
    ruleUk: 'Each / Every one / Neither of + plural noun + singular verb',
  },
  {
    id: 'cm-gram-cleft-what',
    category: 'Граматика',
    titleUk: 'Cleft-речення: What matters is (без "That what")',
    promptUk: 'Обери природний початок аргументу:',
    sentenceWithGapEn: '_____ really shapes long-term mastery is daily reflection, not cramming.',
    wrongSampleEn: 'That what really shapes...',
    correctOption: 'What',
    explanationUk: 'Українське «Те, що...» на початку розщепленого речення англійською передається одним словом «What...» (ніколи не *That what...*).',
    ruleUk: 'What + verb... is... (без "that what")',
  },
  {
    id: 'cm-gram-had-i-known',
    category: 'Граматика',
    titleUk: 'Безсполучникова умова: Had I known...',
    promptUk: 'Обери природний початок умовного речення 3-го типу без "If":',
    sentenceWithGapEn: '_____ the constraints earlier, we would have restructured the pitch.',
    wrongSampleEn: 'If I would have known...',
    correctOption: 'Had we known',
    explanationUk: 'В інвертованій умові без «if» переносимо «Had» (або «Were» для 2-го типу) на перше місце: Had we known = If we had known.',
    ruleUk: 'Had + S + V3 = If + S + had + V3',
  },

  // Лексика й фальшиві друзі (9)
  {
    id: 'cm-lex-actually',
    category: 'Лексика й фальшиві друзі',
    titleUk: 'actually vs currently',
    promptUk: 'Обери слово зі значенням «зараз, на даний момент»:',
    sentenceWithGapEn: 'She is _____ revising the second act of her screenplay.',
    wrongSampleEn: 'She is actually revising (у значенні «зараз»).',
    correctOption: 'currently',
    explanationUk: '«Actually» — це «насправді / власне кажучи», а значення «наразі, поточно» передає «currently».',
    ruleUk: 'actually = насправді · currently = зараз/наразі',
  },
  {
    id: 'cm-lex-fabric',
    category: 'Лексика й фальшиві друзі',
    titleUk: 'fabric (тканина) vs factory (завод)',
    promptUk: 'Обери точне слово для опису матеріалу:',
    sentenceWithGapEn: 'Her costume design stood out thanks to the textured wool _____.',
    wrongSampleEn: 'work at a fabric',
    correctOption: 'fabric',
    explanationUk: '«Fabric» означає тканину або структуру («social fabric»), тоді як завод або фабрика — це «factory» чи «plant».',
    ruleUk: 'fabric = тканина · factory = фабрика',
  },
  {
    id: 'cm-lex-sympathetic',
    category: 'Лексика й фальшиві друзі',
    titleUk: 'sympathetic (співчутливий) vs charming',
    promptUk: 'Як описати аудиторію, яка щиро співчуває герою?',
    sentenceWithGapEn: 'Even skeptical critics were unexpectedly _____ toward the whistleblower.',
    wrongSampleEn: 'a sympathetic face (у значенні «красиве»)',
    correctOption: 'sympathetic',
    explanationUk: '«Sympathetic» = співчутливий, доброзичливо налаштований; зовнішню чи особисту привабливість передають «charming», «likeable», «attractive».',
    ruleUk: 'sympathetic = співчутливий · likeable = симпатичний',
  },
  {
    id: 'cm-lex-criteria',
    category: 'Лексика й фальшиві друзі',
    titleUk: 'criterion (1) vs criteria (багато)',
    promptUk: 'Обери правильну форму множини:',
    sentenceWithGapEn: 'Universities should publish transparent _____ alongside test scores.',
    wrongSampleEn: 'transparent criterias',
    correctOption: 'criteria',
    explanationUk: 'Слово «criterion» утворює множину «criteria» без закінчення -s. Форми *criterias* не існує.',
    ruleUk: '1 criterion → several criteria',
  },
  {
    id: 'cm-lex-abolish-eradicate',
    category: 'Лексика й фальшиві друзі',
    titleUk: 'abolish (систему) vs eradicate (хворобу/лихо)',
    promptUk: 'Обери точне дієслово для офіційної системи:',
    sentenceWithGapEn: 'Several Nordic schools chose to _____ formal rankings for younger kids.',
    wrongSampleEn: 'eradicate formal rankings',
    correctOption: 'abolish',
    explanationUk: 'Закони, правила й оцінки скасовують словом «abolish» (або phase out), а «eradicate» вживається щодо хвороб, бідності чи насильства.',
    ruleUk: 'abolish rules/grades · eradicate disease/poverty',
  },
  {
    id: 'cm-lex-affect-effect',
    category: 'Лексика й фальшиві друзі',
    titleUk: 'affect (дієслово) vs effect (іменник)',
    promptUk: 'Обери слово у ролі дієслова («впливати на»):',
    sentenceWithGapEn: 'Chronic sleep loss can severely _____ both memory and tone control.',
    wrongSampleEn: 'can severely effect memory',
    correctOption: 'affect',
    explanationUk: '«Affect» — дієслово («впливати»), тоді як «effect» майже завжди іменник («наслідок, ефект»: have an effect on).',
    ruleUk: 'affect = verb · effect = noun',
  },
  {
    id: 'cm-lex-upgrade-improve',
    category: 'Лексика й фальшиві друзі',
    titleUk: 'improve (навички) vs upgrade (техніку)',
    promptUk: 'Обери природне дієслово для навичок:',
    sentenceWithGapEn: 'Structured feedback helps learners _____ their phrasing far faster.',
    wrongSampleEn: 'upgrade their phrasing',
    correctOption: 'improve',
    explanationUk: 'Навички, мовлення, стиль ми «improve / sharpen / refine», а «upgrade» застосовуємо до техніки, софту, тарифу чи місця в літаку.',
    ruleUk: 'improve skills · upgrade gear/software',
  },
  {
    id: 'cm-lex-rely-relay',
    category: 'Лексика й фальшиві друзі',
    titleUk: 'rely on (покладатися) vs relay (передавати)',
    promptUk: 'Обери точне дієслово для «покладатися на дані»:',
    sentenceWithGapEn: 'Sound arguments _____ verifiable evidence rather than guesswork.',
    wrongSampleEn: 'relay on verifiable evidence',
    correctOption: 'rely on',
    explanationUk: '«Rely on» означає покладатися; «relay» — передавати сигнал чи естафету (без on!).',
    ruleUk: 'rely on = depend on · relay = pass along',
  },
  {
    id: 'cm-lex-economic-economical',
    category: 'Лексика й фальшиві друзі',
    titleUk: 'economic (економічний) vs economical (ощадливий)',
    promptUk: 'Обери слово зі значенням «вигідний, ощадливий у витратах»:',
    sentenceWithGapEn: 'Sharing an editor between two teams proved far more _____.',
    wrongSampleEn: 'far more economic (у значенні «вигідніше по грошах»)',
    correctOption: 'economical',
    explanationUk: '«Economic» стосується економіки країни чи кризи (economic policy), а «economical» — ощадливий, вигідний за ресурсами (cost-effective).',
    ruleUk: 'economic = про економіку · economical = ощадливий',
  },
];

const MISTAKE_DISTRACTORS_BY_CAT: Record<Exclude<CommonMistakeCategory, 'Усі'>, string[]> = {
  Прийменники: ['about', 'from', 'to', 'with', 'into', 'in', 'of', 'for'],
  Дієслова: ['to do', 'to rewrite', 'said', 'does', 'wake up', "don't interrupt", 'using', 'assure'],
  Граматика: ['are', 'less', 'Despite of', 'an advice', 'we hear', 'stop', 'require', 'That what'],
  'Лексика й фальшиві друзі': ['actually', 'factory', 'criterias', 'eradicate', 'effect', 'upgrade', 'relay on', 'economic'],
};

export function buildCommonMistakeQuestions(
  tutorFeedback?: TutorFeedbackItem | null,
  userMistakes: Array<{
    id: number;
    originalText: string;
    userFragment: string;
    correction: string;
    explanationUk: string;
    ruleUk: string;
    resolved?: boolean;
  }> = [],
  allWords: WordItem[] = []
): CommonMistakeQuestion[] {
  const list: CommonMistakeQuestion[] = [];
  const seen = new Set<string>();

  const findWordId = (text: string) => {
    const clean = canonicalWordKey(text);
    const hit = allWords.find(
      (w) => clean.includes(canonicalWordKey(w.en)) || canonicalWordKey(w.en).includes(clean)
    );
    return hit?.id ?? 0;
  };

  // 1) Dynamic traps from user's unresolved mistakes log
  for (const m of userMistakes.filter((x) => !x.resolved).slice(0, 8)) {
    if (!m.userFragment || !m.correction) continue;
    const key = `${m.userFragment.trim().toLowerCase()}->${m.correction.trim().toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);

    const distractors = deterministicPick(
      [
        m.userFragment,
        'despite of this point',
        'depends from the situation',
        'explain me this idea',
      ].filter((d) => d.trim().toLowerCase() !== m.correction.trim().toLowerCase()),
      `um:${m.id}:${m.correction}`,
      3
    );

    list.push({
      id: `um-${m.id}`,
      category: 'Граматика',
      titleUk: m.ruleUk || 'Помилка з твоєї практики',
      promptUk: 'Обери граматично точну корекцію речення:',
      sentenceWithGapEn: m.originalText || `Choose the accurate form instead of "${m.userFragment}".`,
      wrongSampleEn: m.userFragment,
      correctOption: m.correction,
      options: deterministicPick([m.correction, ...distractors], `um-opt:${m.id}`, 4),
      explanationUk: m.explanationUk || 'Опрацюй правильну форму, щоб уникнути повтору помилки.',
      ruleUk: m.ruleUk || 'Персональна корекція',
      wordId: findWordId(m.correction),
      source: 'user_mistake',
    });
  }

  // 2) Rules from tutor feedback
  if (tutorFeedback?.rulesJson?.length) {
    for (let i = 0; i < tutorFeedback.rulesJson.length; i += 1) {
      const rule = tutorFeedback.rulesJson[i];
      if (!rule.wrongEn || rule.wrongEn === '—' || !rule.betterEn || rule.betterEn === '—') continue;
      const better = rule.betterEn.split('/')[0]?.trim() || rule.betterEn.trim();
      const key = `${rule.wrongEn.trim().toLowerCase()}->${better.toLowerCase()}`;
      if (seen.has(key)) continue;
      seen.add(key);

      const distractors = deterministicPick(
        [
          rule.wrongEn.trim(),
          'it depends from context',
          'she suggested to wait',
          'discuss about it later',
        ].filter((d) => d.trim().toLowerCase() !== better.toLowerCase()),
        `tf:${i}:${better}`,
        3
      );

      list.push({
        id: `tf-cm-${i}`,
        category: rule.titleUk.toLowerCase().includes('приймен') ? 'Прийменники' : 'Граматика',
        titleUk: rule.titleUk,
        promptUk: 'Обери природний і точний варіант:',
        sentenceWithGapEn: rule.drillEn || 'Which option sounds accurate and natural?',
        wrongSampleEn: rule.wrongEn.trim(),
        correctOption: better,
        options: deterministicPick([better, ...distractors], `tf-opt:${i}:${better}`, 4),
        explanationUk: rule.ruleUk,
        ruleUk: rule.titleUk,
        wordId: findWordId(better),
        source: 'tutor',
      });
    }
  }

  // 3) Curated high-frequency common mistakes
  for (const item of CURATED_COMMON_MISTAKES) {
    const distractors = deterministicPick(
      [
        ...MISTAKE_DISTRACTORS_BY_CAT[item.category],
        'discussed about',
        'explain me',
        'arrive to',
        'suggested to go',
        'a great advise',
      ].filter((d) => d.trim().toLowerCase() !== item.correctOption.trim().toLowerCase()),
      item.id,
      3
    );

    list.push({
      ...item,
      options: deterministicPick([item.correctOption, ...distractors], `opt-${item.id}`, 4),
      wordId: findWordId(item.correctOption),
      source: 'curated',
    });
  }

  return list;
}

export function checkTypedWordMatch(
  userInput: string,
  expectedEn: string
): { ok: boolean; exact: boolean; normalizedExpected: string } {
  const clean = (s: string) =>
    s
      .trim()
      .toLowerCase()
      .replace(/[’`]/g, "'")
      .replace(/[.?!,;:"()]+$/g, '')
      .replace(/\s+/g, ' ');

  const actual = clean(userInput);
  const expected = clean(expectedEn);
  const expectedNoTo = clean(expectedEn.replace(/^to\s+/i, ''));
  if (!actual) {
    return { ok: false, exact: false, normalizedExpected: expectedEn.trim() };
  }
  const exact = actual === expected || actual === expectedNoTo;
  return {
    ok: exact,
    exact,
    normalizedExpected: expectedEn.trim(),
  };
}
