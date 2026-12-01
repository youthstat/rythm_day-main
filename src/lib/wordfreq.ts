// NGSL 1.2 + Spoken Daily English Zipf frequency lookup
// Zipf scale thresholds:
// >= 5.0 -> Дуже часто (щоденне мовлення)
// 4.0 - 4.9 -> Часто (поширені слова й вирази)
// 3.0 - 3.9 -> Інколи (B2–C1 точність)
// < 3.0 -> Рідко (рідкісна / книжна лексика)

const ZIPF_LEXICON: Record<string, number> = {
  the: 7.73, be: 7.1, and: 7.42, of: 7.38, a: 7.32, in: 7.21, to: 7.38, have: 6.72,
  it: 6.95, i: 7.12, that: 7.01, for: 6.91, you: 6.98, he: 6.65, with: 6.78, on: 6.82,
  do: 6.6, say: 6.32, this: 6.68, they: 6.51, at: 6.64, but: 6.6, we: 6.55, his: 6.42,
  from: 6.56, not: 6.62, by: 6.54, she: 6.38, or: 6.5, as: 6.58, what: 6.45, go: 6.28,
  their: 6.34, can: 6.44, who: 6.29, get: 6.35, if: 6.4, would: 6.31, her: 6.27, all: 6.4,
  my: 6.32, make: 6.18, about: 6.3, know: 6.22, will: 6.31, up: 6.25, one: 6.36, time: 6.15,
  there: 6.22, year: 6.02, so: 6.34, think: 6.08, when: 6.24, which: 6.19, them: 6.12,
  some: 6.14, me: 6.22, people: 6.09, take: 6.05, out: 6.19, into: 6.06, just: 6.24,
  see: 6.07, him: 6.01, your: 6.18, come: 6.04, could: 6.03, now: 6.15, than: 6.02,
  like: 6.26, other: 6.05, how: 6.11, then: 6.0, its: 5.99, our: 6.01, two: 5.98,
  more: 6.21, these: 5.95, want: 5.97, way: 5.93, look: 5.94, first: 5.99, also: 5.98,
  new: 6.04, because: 6.01, day: 5.91, use: 5.92, no: 6.12, man: 5.84, find: 5.89,
  here: 5.94, thing: 5.82, give: 5.83, many: 5.86, well: 6.03, only: 6.02, those: 5.81,
  tell: 5.79, very: 5.91, even: 5.93, back: 5.89, any: 5.88, good: 6.01, woman: 5.62,
  through: 5.86, life: 5.84, child: 5.56, work: 5.94, down: 5.83, may: 5.82, after: 5.88,
  should: 5.84, call: 5.78, world: 5.79, over: 5.89, school: 5.72, still: 5.82, try: 5.74,
  last: 5.79, ask: 5.71, need: 5.86, too: 5.88, feel: 5.77, three: 5.71, state: 5.68,
  never: 5.82, become: 5.64, between: 5.69, high: 5.68, really: 5.91, something: 5.84,
  most: 5.83, another: 5.74, much: 5.81, family: 5.69, own: 5.7, leave: 5.64, put: 5.72,
  old: 5.69, while: 5.73, mean: 5.71, keep: 5.72, student: 5.42, why: 5.79, let: 5.74,
  great: 5.84, same: 5.75, big: 5.71, group: 5.62, begin: 5.49, seem: 5.56, country: 5.61,
  help: 5.76, talk: 5.69, where: 5.82, turn: 5.62, problem: 5.58, every: 5.74, start: 5.71,
  hand: 5.6, might: 5.68, show: 5.72, part: 5.69, against: 5.61, place: 5.68, such: 5.67,
  again: 5.73, few: 5.62, case: 5.59, week: 5.65, company: 5.58, system: 5.54, each: 5.67,
  right: 5.88, program: 5.51, hear: 5.62, question: 5.58, during: 5.59, play: 5.65,
  run: 5.61, small: 5.58, number: 5.6, off: 5.76, always: 5.74, move: 5.57, night: 5.63,
  live: 5.64, point: 5.62, believe: 5.58, hold: 5.54, today: 5.68, bring: 5.52, happen: 5.54,
  next: 5.69, without: 5.66, before: 5.75, large: 5.52, million: 5.51, must: 5.63,
  home: 5.72, under: 5.61, water: 5.56, room: 5.54, write: 5.53, mother: 5.49, area: 5.48,
  money: 5.63, story: 5.49, young: 5.51, fact: 5.53, month: 5.5, different: 5.59, lot: 5.67,
  study: 5.41, book: 5.53, eye: 5.44, job: 5.55, word: 5.48, though: 5.65, business: 5.54,
  issue: 5.45, side: 5.51, kind: 5.57, four: 5.49, head: 5.54, far: 5.56, black: 5.48,
  long: 5.69, both: 5.61, little: 5.69, house: 5.61, yes: 5.72, since: 5.62, provide: 5.44,
  service: 5.47, around: 5.66, friend: 5.51, important: 5.56, father: 5.42, sit: 5.38,
  away: 5.61, until: 5.56, power: 5.48, hour: 5.46, game: 5.57, often: 5.48, yet: 5.56,
  line: 5.49, end: 5.6, among: 5.42, ever: 5.58, stand: 5.43, bad: 5.54, lose: 5.41,
  however: 5.55, member: 5.38, pay: 5.48, law: 5.43, meet: 5.46, car: 5.51, city: 5.52,
  almost: 5.52, include: 5.39, continue: 5.38, set: 5.56, later: 5.54, community: 5.37,
  name: 5.58, five: 5.42, once: 5.54, white: 5.45, least: 5.46, president: 5.41,
  learn: 5.46, real: 5.55, change: 5.57, team: 5.52, minute: 5.37, best: 5.64,
  several: 5.41, idea: 5.48, kid: 5.44, body: 5.42, information: 5.43, nothing: 5.55,
  ago: 5.49, lead: 5.41, social: 5.43, understand: 5.45, whether: 5.42, watch: 5.47,
  together: 5.49, follow: 5.41, parent: 5.31, stop: 5.52, face: 5.47, anything: 5.55,
  create: 5.35, public: 5.43, already: 5.54, speak: 5.36, others: 5.41, read: 5.49,
  level: 5.41, allow: 5.35, add: 5.43, office: 5.37, spend: 5.36, door: 5.38,
  health: 5.39, person: 5.45, art: 5.36, sure: 5.63, war: 5.42, history: 5.37,
  party: 5.41, within: 5.42, grow: 5.34, result: 5.39, open: 5.51, morning: 5.42,
  walk: 5.38, reason: 5.44, low: 5.35, win: 5.41, research: 5.36, girl: 5.42,
  guy: 5.48, early: 5.41, food: 5.43, moment: 5.44, air: 5.38, teacher: 5.23,
  force: 5.33, offer: 5.34, enough: 5.54, education: 5.26, across: 5.44, although: 5.38,
  remember: 5.45, foot: 5.24, second: 5.46, boy: 5.35, maybe: 5.52, toward: 5.31,
  able: 5.43, age: 5.36, policy: 5.29, everything: 5.49, love: 5.69, process: 5.32,
  music: 5.37, including: 5.39, consider: 5.29, appear: 5.28, actually: 5.53, buy: 5.39,
  probably: 5.48, human: 5.34, wait: 5.44, serve: 5.26, market: 5.33, die: 5.32,
  send: 5.35, expect: 5.31, sense: 5.36, build: 5.33, stay: 5.41, fall: 5.34,
  plan: 5.41, cut: 5.38, college: 5.27, interest: 5.36, death: 5.34, course: 5.41,
  someone: 5.47, experience: 5.38, behind: 5.37, reach: 5.27, local: 5.34, kill: 5.32,
  remain: 5.28, effect: 5.31, affect: 4.82, suggest: 5.24, class: 5.34, control: 5.35,
  raise: 5.24, care: 5.43, perhaps: 5.34, late: 5.38, hard: 5.49, field: 5.29,
  else: 5.44, pass: 5.32, sell: 5.27, major: 5.29, sometimes: 5.36, require: 5.23,
  along: 5.38, development: 5.25, report: 5.33, role: 5.27, better: 5.58,
  effort: 5.25, decide: 5.31, rate: 5.26, strong: 5.33, possible: 5.38, heart: 5.34,
  light: 5.37, voice: 5.28, whole: 5.37, mind: 5.41, finally: 5.35, pull: 5.26,
  return: 5.29, free: 5.44, price: 5.28, less: 5.41, decision: 5.26, explain: 5.25,
  hope: 5.43, develop: 5.18, view: 5.31, relationship: 5.22, carry: 5.21, road: 5.26,
  drive: 5.31, true: 5.39, break: 5.32, difference: 5.23, thank: 5.46, receive: 5.24,
  value: 5.27, action: 5.31, full: 5.38, model: 5.24, join: 5.24, season: 5.27,
  society: 5.19, position: 5.26, agree: 5.26, especially: 5.32, record: 5.27,
  pick: 5.31, wear: 5.21, paper: 5.25, special: 5.31, space: 5.29, ground: 5.23,
  form: 5.31, support: 5.34, event: 5.23, matter: 5.37, everyone: 5.45, couple: 5.29,
  project: 5.27, hit: 5.32, activity: 5.15, table: 5.24, produce: 5.16, eat: 5.31,
  teach: 5.15, half: 5.33, situation: 5.23, easy: 5.34, cost: 5.26, figure: 5.24,
  image: 5.21, phone: 5.31, either: 5.33, data: 5.24, cover: 5.25, quite: 5.35,
  picture: 5.26, clear: 5.31, practice: 5.21, piece: 5.24, recent: 5.18, describe: 5.16,
  product: 5.22, news: 5.31, test: 5.26, movie: 5.29, certain: 5.25, personal: 5.24,
  simply: 5.28, catch: 5.23, step: 5.24, attention: 5.23, draw: 5.16, film: 5.24,
  choose: 5.19, cause: 5.22, culture: 5.17, chance: 5.27, energy: 5.19, period: 5.18,
  realize: 5.19, available: 5.23, likely: 5.25, opportunity: 5.16, short: 5.27,
  condition: 5.13, choice: 5.21, single: 5.24, rule: 5.21, close: 5.34, risk: 5.18,
  current: 5.18, future: 5.25, wrong: 5.34, involve: 5.12, increase: 5.16,
  certainly: 5.23, behavior: 5.09, deal: 5.28, performance: 5.14, fight: 5.22,
  throw: 5.14, top: 5.32, quickly: 5.19, past: 5.26, goal: 5.17, order: 5.28,
  fill: 5.14, represent: 5.09, focus: 5.18, drop: 5.17, store: 5.18, reduce: 5.09,
  sound: 5.26, note: 5.19, fine: 5.31, near: 5.21, share: 5.24, common: 5.19,
  poor: 5.17, natural: 5.16, concern: 5.14, significant: 5.11, similar: 5.15,
  language: 5.16, usually: 5.21, response: 5.14, rise: 5.13, save: 5.22,
  scene: 5.13, career: 5.13, despite: 5.16, beyond: 5.16, happy: 5.33,
  // B1-C1 common academic / spoken / debate / daily expressions
  improve: 4.92, discuss: 4.86, debate: 4.78, argue: 4.81, argument: 4.84,
  depend: 4.91, rely: 4.58, evaluate: 4.35, assess: 4.32, memorize: 3.74,
  incentive: 4.22, criteria: 4.38, criterion: 3.65, upgrade: 4.34, abolish: 3.78,
  eradicate: 3.55, mistake: 4.95, advice: 4.92, advise: 4.41, habit: 4.66,
  honestly: 5.18, basically: 5.12, eventually: 4.94, obviously: 5.08,
  apparently: 4.89, definitely: 5.14, literally: 5.02, seriously: 5.06,
  instead: 5.28, otherwise: 4.88, meanwhile: 4.75, therefore: 4.85,
  moreover: 4.12, furthermore: 3.96, nevertheless: 4.18, nonetheless: 3.98,
  glad: 4.78, pleased: 4.35, joyful: 3.12, grateful: 4.18, anxious: 4.02,
  confident: 4.15, curious: 4.19, overwhelmed: 3.74, resilient: 3.41,
  deliberate: 3.85, subtle: 3.92, vivid: 3.78, compelling: 3.88, reluctant: 3.82,
  procrastinate: 2.85, serendipity: 2.62, ephemeral: 2.78, ubiquitous: 3.14,
  pragmatic: 3.31, nuance: 3.48, obstacle: 4.05, conflict: 4.62, subtext: 2.95,
  pacing: 3.55, epiphany: 2.92, eloquent: 3.38, meticulous: 3.35, ambiguous: 3.54,
  persuasive: 3.95, consistent: 4.46, coherent: 3.64, crucial: 4.58,
  inevitable: 4.28, substantial: 4.21, mitigate: 3.44, scrutinize: 3.22,
  disrupt: 3.86, proliferate: 2.98, undermine: 4.08, foster: 3.89,
  imply: 4.36, acknowledge: 4.48, allocate: 3.68, clarify: 4.14,
  fluctuate: 3.28, prevalent: 3.56, tangible: 3.71, viable: 3.96, vulnerable: 4.42,
  // Common spoken phrases & phrasal verbs
  'at the end of the day': 5.15,
  'in the long run': 4.82,
  'on the other hand': 5.05,
  'as a matter of fact': 4.72,
  'by the way': 5.38,
  'in fact': 5.44,
  'for example': 5.41,
  'of course': 5.62,
  'kind of': 5.68,
  'sort of': 5.42,
  'make sense': 5.18,
  'figure out': 5.16,
  'find out': 5.34,
  'get rid of': 4.92,
  'look forward to': 4.88,
  'rely on': 4.78,
  'depend on': 5.02,
  'deal with': 5.21,
  'point out': 4.95,
  'turn down': 4.76,
  'put off': 4.65,
  'bring up': 4.91,
  'come across': 4.72,
  'carry out': 4.68,
  'take into account': 4.45,
  'keep in mind': 4.79,
  'get used to': 4.86,
  'be used to': 4.94,
  'give up': 5.14,
  'end up': 5.24,
  'work out': 5.12,
  'hang out': 4.96,
  'catch up': 4.88,
  'pay attention': 4.94,
  'make a decision': 4.88,
  'make a mistake': 4.92,
  'do homework': 4.85,
  'fewer': 4.62,
  'borrow': 4.42,
  'lend': 4.31,
  'remind': 4.68,
};

export function getFrequencyInfo(en: string, aiZipf?: number): {
  zipfScore: number;
  frequencyLabel: 'Дуже часто' | 'Часто' | 'Інколи' | 'Рідко';
  isNgsl: boolean;
  spokenUsage: 'щодня' | 'інколи' | 'рідше';
  isMultiWord: boolean;
} {
  const clean = en
    .trim()
    .toLowerCase()
    .replace(/[’']/g, "'")
    .replace(/^to\s+/, '')
    .replace(/\s+/g, ' ');
  const isMultiWord = clean.includes(' ');
  let zipf = 3.5;

  if (ZIPF_LEXICON[clean] !== undefined) {
    zipf = ZIPF_LEXICON[clean];
  } else if (typeof aiZipf === 'number' && !Number.isNaN(aiZipf) && aiZipf > 0) {
    zipf = Math.max(1.0, Math.min(7.5, Number(aiZipf.toFixed(2))));
  } else if (isMultiWord) {
    const tokens = clean
      .replace(/[^a-z\s']/g, ' ')
      .split(/\s+/)
      .filter((t) => t.length > 0 && !['a', 'an', 'the', 'to', 'of', 'in', 'on', 'at', 'with', 'for'].includes(t));
    if (tokens.length > 0) {
      const scores = tokens.map((t) => {
        if (ZIPF_LEXICON[t] !== undefined) return ZIPF_LEXICON[t];
        return t.length <= 5 ? 4.15 : t.length <= 8 ? 3.55 : 2.95;
      });
      const minScore = Math.min(...scores);
      const avgScore = scores.reduce((a, b) => a + b, 0) / scores.length;
      // Expressions inherit closer to their core content words
      zipf = Number((minScore * 0.65 + avgScore * 0.35 - 0.15).toFixed(2));
      zipf = Math.max(2.1, Math.min(5.6, zipf));
    }
  } else {
    const baseWord = clean.replace(/(ing|ed|es|s|ly)$/, '');
    if (baseWord.length >= 3 && ZIPF_LEXICON[baseWord] !== undefined) {
      zipf = Number(Math.max(2.4, ZIPF_LEXICON[baseWord] - 0.25).toFixed(2));
    } else {
      zipf = clean.length <= 5 ? 4.15 : clean.length <= 8 ? 3.55 : clean.length <= 11 ? 3.05 : 2.65;
    }
  }

  let frequencyLabel: 'Дуже часто' | 'Часто' | 'Інколи' | 'Рідко' = 'Інколи';
  if (zipf >= 5.0) frequencyLabel = 'Дуже часто';
  else if (zipf >= 4.0) frequencyLabel = 'Часто';
  else if (zipf >= 3.0) frequencyLabel = 'Інколи';
  else frequencyLabel = 'Рідко';

  const spokenUsage: 'щодня' | 'інколи' | 'рідше' =
    zipf >= 4.4 ? 'щодня' : zipf >= 3.3 ? 'інколи' : 'рідше';

  const isNgsl = !isMultiWord && ZIPF_LEXICON[clean] !== undefined && zipf >= 4.5;

  return {
    zipfScore: zipf,
    frequencyLabel,
    isNgsl,
    spokenUsage,
    isMultiWord,
  };
}
