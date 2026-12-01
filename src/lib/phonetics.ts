/**
 * Генерує зрозумілу практичну транскрипцію «Як читати англійську» українськими літерами з наголосом
 * та надійно формує IPA-транскрипцію для кожного слова і виразу (без пропусків).
 */

const COMMON_WORD_IPA: Record<string, string> = {
  // Function words, pronouns, prepositions, auxiliaries
  a: 'ə',
  an: 'ən',
  the: 'ðə',
  to: 'tə',
  of: 'əv',
  in: 'ɪn',
  on: 'ɒn',
  at: 'æt',
  for: 'fɔːr',
  from: 'frəm',
  with: 'wɪð',
  without: 'wɪˈðaʊt',
  about: 'əˈbaʊt',
  around: 'əˈraʊnd',
  through: 'θruː',
  between: 'bɪˈtwiːn',
  against: 'əˈɡenst',
  beyond: 'bɪˈjɒnd',
  behind: 'bɪˈhaɪnd',
  into: 'ˈɪntuː',
  onto: 'ˈɒntuː',
  up: 'ʌp',
  down: 'daʊn',
  out: 'aʊt',
  off: 'ɒf',
  over: 'ˈoʊvər',
  under: 'ˈʌndər',
  away: 'əˈweɪ',
  back: 'bæk',
  by: 'baɪ',
  as: 'æz',
  or: 'ɔːr',
  and: 'ənd',
  but: 'bʌt',
  not: 'nɒt',
  no: 'noʊ',
  so: 'soʊ',
  just: 'dʒʌst',
  only: 'ˈoʊnli',
  even: 'ˈiːvən',
  if: 'ɪf',
  when: 'wen',
  where: 'wer',
  why: 'waɪ',
  how: 'haʊ',
  what: 'wʌt',
  which: 'wɪtʃ',
  who: 'huː',
  whose: 'huːz',
  that: 'ðæt',
  this: 'ðɪs',
  these: 'ðiːz',
  those: 'ðoʊz',
  it: 'ɪt',
  its: 'ɪts',
  "it's": 'ɪts',
  i: 'aɪ',
  "i'm": 'aɪm',
  "i'll": 'aɪl',
  "i've": 'aɪv',
  me: 'miː',
  my: 'maɪ',
  you: 'juː',
  your: 'jʊr',
  yourself: 'jɔːrˈself',
  "you're": 'jʊr',
  he: 'hiː',
  his: 'hɪz',
  him: 'hɪm',
  she: 'ʃiː',
  her: 'hɜːr',
  we: 'wiː',
  our: 'ˈaʊər',
  "we're": 'wɪr',
  they: 'ðeɪ',
  their: 'ðer',
  them: 'ðem',
  "they're": 'ðer',
  someone: 'ˈsʌmwʌn',
  "someone's": 'ˈsʌmwʌnz',
  somebody: 'ˈsʌmbədi',
  something: 'ˈsʌmθɪŋ',
  anything: 'ˈeniθɪŋ',
  everything: 'ˈevriθɪŋ',
  nothing: 'ˈnʌθɪŋ',
  one: 'wʌn',
  two: 'tuː',
  all: 'ɔːl',
  some: 'sʌm',
  any: 'ˈeni',
  many: 'ˈmeni',
  much: 'mʌtʃ',
  more: 'mɔːr',
  most: 'moʊst',
  other: 'ˈʌðər',
  another: 'əˈnʌðər',
  own: 'oʊn',
  same: 'seɪm',
  such: 'sʌtʃ',
  be: 'biː',
  am: 'æm',
  is: 'ɪz',
  are: 'ɑːr',
  was: 'wɒz',
  were: 'wɜːr',
  been: 'bɪn',
  being: 'ˈbiːɪŋ',
  have: 'hæv',
  has: 'hæz',
  had: 'hæd',
  "haven't": 'ˈhævənt',
  do: 'duː',
  does: 'dʌz',
  did: 'dɪd',
  "don't": 'doʊnt',
  "doesn't": 'ˈdʌzənt',
  "didn't": 'ˈdɪdənt',
  can: 'kæn',
  "can't": 'kænt',
  could: 'kʊd',
  "couldn't": 'ˈkʊdənt',
  will: 'wɪl',
  would: 'wʊd',
  should: 'ʃʊd',
  must: 'mʌst',
  may: 'meɪ',
  might: 'maɪt',
  // High-frequency vocabulary & words from user word bank
  actually: 'ˈæktʃuəli',
  basically: 'ˈbeɪsɪkli',
  anyway: 'ˈeniweɪ',
  mean: 'miːn',
  honest: 'ˈɒnɪst',
  pretty: 'ˈprɪti',
  fair: 'fer',
  enough: 'ɪˈnʌf',
  makes: 'meɪks',
  make: 'meɪk',
  made: 'meɪd',
  sense: 'sens',
  exactly: 'ɪɡˈzæktli',
  totally: 'ˈtoʊtəli',
  think: 'θɪŋk',
  thought: 'θɔːt',
  second: 'ˈsekənd',
  put: 'pʊt',
  word: 'wɜːrd',
  words: 'wɜːrdz',
  tip: 'tɪp',
  tongue: 'tʌŋ',
  trying: 'ˈtraɪɪŋ',
  say: 'seɪ',
  said: 'sed',
  hold: 'hoʊld',
  hang: 'hæŋ',
  let: 'let',
  finish: 'ˈfɪnɪʃ',
  point: 'pɔɪnt',
  coming: 'ˈkʌmɪŋ',
  add: 'æd',
  beside: 'bɪˈsaɪd',
  missing: 'ˈmɪsɪŋ',
  evidence: 'ˈevɪdəns',
  black: 'blæk',
  white: 'waɪt',
  end: 'end',
  day: 'deɪ',
  play: 'pleɪ',
  "devil's": 'ˈdevəlz',
  advocate: 'ˈædvəkət',
  claim: 'kleɪm',
  mood: 'muːd',
  fed: 'fed',
  get: 'ɡet',
  gets: 'ɡets',
  nerves: 'nɜːrvz',
  wiped: 'waɪpt',
  social: 'ˈsoʊʃəl',
  battery: 'ˈbætəri',
  low: 'loʊ',
  long: 'lɒŋ',
  place: 'pleɪs',
  track: 'træk',
  fall: 'fɔːl',
  ball: 'bɔːl',
  rolling: 'ˈroʊlɪŋ',
  follow: 'ˈfɒloʊ',
  touch: 'tʌtʃ',
  base: 'beɪs',
  "heads-up": 'ˌhedz ˈʌp',
  launch: 'lɔːntʃ',
  feedback: 'ˈfiːdbæk',
  turn: 'tɜːrn',
  unannounced: 'ˌʌnəˈnaʊnst',
  drop: 'drɒp',
  find: 'faɪnd',
  fault: 'fɔːlt',
  nitpick: 'ˈnɪtpɪk',
  sore: 'sɔːr',
  spot: 'spɒt',
  push: 'pʊʃ',
  buttons: 'ˈbʌtənz',
  break: 'breɪk',
  pattern: 'ˈpætərn',
  flip: 'flɪp',
  script: 'skrɪpt',
  tables: 'ˈteɪbəlz',
  answer: 'ˈænsər',
  question: 'ˈkwestʃən',
  awkward: 'ˈɔːkwərd',
  silence: 'ˈsaɪləns',
  change: 'tʃeɪndʒ',
  subject: 'ˈsʌbdʒɪkt',
  steer: 'stɪr',
  conversation: 'ˌkɒnvərˈseɪʃən',
  dodge: 'dɑːdʒ',
  stand: 'stænd',
  ground: 'ɡraʊnd',
  keep: 'kiːp',
  cool: 'kuːl',
  open: 'ˈoʊpən',
  first: 'fɜːrst',
  neglect: 'nɪˈɡlekt',
  hierarchy: 'ˈhaɪərɑːrki',
  needs: 'niːdz',
  food: 'fuːd',
  drained: 'dreɪnd',
  set: 'set',
  boundaries: 'ˈbaʊndəriz',
  scratch: 'skrætʃ',
  nail: 'neɪl',
  deadline: 'ˈdedlaɪn',
  chase: 'tʃeɪs',
  reach: 'riːtʃ',
  proof: 'pruːf',
  money: 'ˈmʌni',
  pay: 'peɪ',
  come: 'kʌm',
  across: 'əˈkrɒs',
  intimidating: 'ɪnˈtɪmɪdeɪtɪŋ',
  unapproachable: 'ˌʌnəˈproʊtʃəbəl',
  look: 'lʊk',
  warm: 'wɔːrm',
  judge: 'dʒʌdʒ',
  book: 'bʊk',
  cover: 'ˈkʌvər',
  impressions: 'ɪmˈpreʃənz',
  deceiving: 'dɪˈsiːvɪŋ',
  need: 'niːd',
  space: 'speɪs',
  respect: 'rɪˈspekt',
  live: 'lɪv',
  pedestal: 'ˈpedɪstəl',
  glasses: 'ˈɡlæsɪz',
  blind: 'blaɪnd',
  eye: 'aɪ',
  red: 'red',
  flag: 'flæɡ',
  nod: 'nɒd',
  along: 'əˈlɒŋ',
  see: 'siː',
  true: 'truː',
  colours: 'ˈkʌlərz',
  colors: 'ˈkʌlərz',
  hindsight: 'ˈhaɪndsaɪt',
  concise: 'kənˈsaɪs',
  reserved: 'rɪˈzɜːrvd',
  read: 'riːd',
  lines: 'laɪnz',
  upbringing: 'ˈʌpbrɪŋɪŋ',
  nature: 'ˈneɪtʃər',
  nurture: 'ˈnɜːrtʃər',
  taboo: 'təˈbuː',
  hospitality: 'ˌhɒspɪˈtæləti',
  feel: 'fiːl',
  welcome: 'ˈwelkəm',
  declutter: 'diːˈklʌtər',
  soak: 'soʊk',
  atmosphere: 'ˈætməsfɪr',
  historic: 'hɪˈstɒrɪk',
  charm: 'tʃɑːrm',
  pricey: 'ˈpraɪsi',
  ghostwriter: 'ˈɡoʊstraɪtər',
  take: 'teɪk',
  credit: 'ˈkredɪt',
  mislead: 'ˌmɪsˈliːd',
  mouth: 'maʊθ',
  unforeseeable: 'ˌʌnfɔːrˈsiːəbəl',
  humor: 'ˈhjuːmər',
  lost: 'lɒst',
  translation: 'trænzˈleɪʃən',
  joke: 'dʒoʊk',
  bad: 'bæd',
  taste: 'teɪst',
  lean: 'liːn',
  towards: 'tɔːrdz',
  worn: 'wɔːrn',
  run: 'rʌn',
  empty: 'ˈempti',
  slump: 'slʌmp',
  barely: 'ˈberli',
  eyes: 'aɪz',
  coffee: 'ˈkɒfi',
  gone: 'ɡɒn',
  cold: 'koʊld',
  chance: 'tʃæns',
  recharge: 'ˌriːˈtʃɑːrdʒ',
  cheesy: 'ˈtʃiːzi',
  comfort: 'ˈkʌmfərt',
  movie: 'ˈmuːvi',
  guilty: 'ˈɡɪlti',
  pleasure: 'ˈpleʒər',
  rewatch: 'ˌriːˈwɒtʃ',
  pick: 'pɪk',
  sharp: 'ʃɑːrp',
  dialogue: 'ˈdaɪəlɒɡ',
  algorithm: 'ˈælɡərɪðəm',
  popping: 'ˈpɒpɪŋ',
  feed: 'fiːd',
  sign: 'saɪn',
  unwind: 'ˌʌnˈwaɪnd',
  steam: 'stiːm',
  use: 'juːz',
  context: 'ˈkɒntekst',
  swamped: 'swɒmpt',
  errands: 'ˈerəndz',
  small: 'smɔːl',
  tweaks: 'twiːks',
  finishing: 'ˈfɪnɪʃɪŋ',
  touches: 'ˈtʌtʃɪz',
  blast: 'blæst',
  windows: 'ˈwɪndoʊz',
  rattled: 'ˈrætəld',
  shaken: 'ˈʃeɪkən',
  night: 'naɪt',
  block: 'blɒk',
  go: 'ɡoʊ',
  numb: 'nʌm',
  cope: 'koʊp',
  nightmares: 'ˈnaɪtmerz',
  edge: 'edʒ',
  control: 'kənˈtroʊl',
  unpredictable: 'ˌʌnprɪˈdɪktəbəl',
  luck: 'lʌk',
  world: 'wɜːrld',
  ogre: 'ˈoʊɡər',
  knight: 'naɪt',
  shining: 'ˈʃaɪnɪŋ',
  armour: 'ˈɑːrmər',
  outcast: 'ˈaʊtkæst',
  fit: 'fɪt',
  left: 'left',
  backstory: 'ˈbækstɔːri',
  clicked: 'klɪkt',
  moved: 'muːvd',
  captivated: 'ˈkæptɪveɪtɪd',
  absorbed: 'əbˈzɔːrbd',
  hooked: 'hʊkt',
  goosebumps: 'ˈɡuːsbʌmps',
  give: 'ɡɪv',
  chills: 'tʃɪlz',
  strike: 'straɪk',
  chord: 'kɔːrd',
  ultimatum: 'ˌʌltɪˈmeɪtəm',
  vulnerability: 'ˌvʌlnərəˈbɪləti',
  defense: 'dɪˈfens',
  mechanism: 'ˈmekənɪzəm',
  hide: 'haɪd',
  present: 'prɪˈzent',
  scarred: 'skɑːrd',
  frightening: 'ˈfraɪtənɪŋ',
  freak: 'friːk',
  accepted: 'əkˈseptɪd',
  mentor: 'ˈmentɔːr',
  ungrateful: 'ʌnˈɡreɪtfəl',
  excuse: 'ɪkˈskjuːz',
  condone: 'kənˈdoʊn',
  illusions: 'ɪˈluːʒənz',
  chill: 'tʃɪl',
  notice: 'ˈnoʊtɪs',
  subtle: 'ˈsʌtəl',
  draw: 'drɔː',
  parallel: 'ˈpærəlel',
  villain: 'ˈvɪlən',
  arranged: 'əˈreɪndʒd',
  marriage: 'ˈmærɪdʒ',
  marry: 'ˈmæri',
  climb: 'klaɪm',
  ladder: 'ˈlædər',
  treat: 'triːt',
  property: 'ˈprɒpərti',
  lock: 'lɒk',
  broke: 'broʊk',
  valuable: 'ˈvæljuəbəl',
  jumbled: 'ˈdʒʌmbəld',
  survey: 'ˈsɜːrveɪ',
  poll: 'poʊl',
  qualifications: 'ˌkwɒlɪfɪˈkeɪʃənz',
  tuition: 'tjuːˈɪʃən',
  fees: 'fiːz',
  apply: 'əˈplaɪ',
  grant: 'ɡrænt',
  workaround: 'ˈwɜːrkəraʊnd',
  grid: 'ɡrɪd',
  barter: 'ˈbɑːrtər',
  plot: 'plɒt',
  land: 'lænd',
  seeds: 'siːdz',
  rat: 'ræt',
  race: 'reɪs',
  perfectionist: 'pərˈfekʃənɪst',
  oversimplified: 'ˌoʊvərˈsɪmplɪfaɪd',
  stuck: 'stʌk',
  loop: 'luːp',
  subsistence: 'səbˈsɪstəns',
  farming: 'ˈfɑːrmɪŋ',
  donations: 'doʊˈneɪʃənz',
  alms: 'ɑːmz',
  depend: 'dɪˈpend',
  dependent: 'dɪˈpendənt',
  external: 'ɪkˈstɜːrnəl',
  factors: 'ˈfæktərz',
  healthcare: 'ˈhelθker',
  traditional: 'trəˈdɪʃənəl',
  remedies: 'ˈremədiz',
  medical: 'ˈmedɪkəl',
  bill: 'bɪl',
  afford: 'əˈfɔːrd',
  rural: 'ˈrʊrəl',
  areas: 'ˈeriəz',
  developed: 'dɪˈveləpt',
  country: 'ˈkʌntri',
  respondents: 'rɪˈspɒndənts',
  safety: 'ˈseɪfti',
  net: 'net',
  hedge: 'hedʒ',
  loophole: 'ˈluːphoʊl',
  theory: 'ˈθɪri',
  practice: 'ˈpræktɪs',
  guaranteed: 'ˌɡærənˈtiːd',
  pieces: 'ˈpiːsɪz',
  together: 'təˈɡeðər',
  time: 'taɪm',
  face: 'feɪs',
  confront: 'kənˈfrʌnt',
  problem: 'ˈprɒbləm',
  win: 'wɪn',
  argument: 'ˈɑːrɡjumənt',
  repeat: 'rɪˈpiːt',
  objective: 'əbˈdʒektɪv',
  objectively: 'əbˈdʒektɪvli',
  objectivity: 'ˌɒbdʒekˈtɪvəti',
  subjective: 'səbˈdʒektɪv',
  bias: 'ˈbaɪəs',
  biased: 'ˈbaɪəst',
  unbiased: 'ʌnˈbaɪəst',
  impartial: 'ɪmˈpɑːrʃəl',
  perspective: 'pərˈspektɪv',
  assumption: 'əˈsʌmpʃən',
  gut: 'ɡʌt',
  feeling: 'ˈfiːlɪŋ',
  judgmental: 'dʒʌdʒˈmentəl',
  scrutinize: 'ˈskruːtɪnaɪz',
  holes: 'hoʊlz',
  story: 'ˈstɔːri',
  grill: 'ɡrɪl',
  vibe: 'vaɪb',
  dealbreaker: 'ˈdiːlbreɪkər',
  truth: 'truːθ',
  came: 'keɪm',
  exposed: 'ɪkˈspoʊzd',
  lie: 'laɪ',
  drift: 'drɪft',
  apart: 'əˈpɑːrt',
  outgrow: 'ˌaʊtˈɡroʊ',
  people: 'ˈpiːpəl',
  step: 'step',
  zone: 'zoʊn',
  stagnate: 'ˈstæɡneɪt',
  stagnation: 'stæɡˈneɪʃən',
  homebody: 'ˈhoʊmbɒdi',
  personal: 'ˈpɜːrsənəl',
  growth: 'ɡroʊθ',
  shoes: 'ʃuːz',
  figure: 'ˈfɪɡjər',
  proves: 'pruːvz',
  shape: 'ʃeɪp',
  future: 'ˈfjuːtʃər',
  mindset: 'ˈmaɪndset',
  gender: 'ˈdʒendər',
  equality: 'iːˈkwɒləti',
  equal: 'ˈiːkwəl',
  footing: 'ˈfʊtɪŋ',
  level: 'ˈlevəl',
  double: 'ˈdʌbəl',
  standards: 'ˈstændərdz',
  patriarchal: 'ˌpeɪtriˈɑːrkəl',
  glass: 'ɡlæs',
  ceiling: 'ˈsiːlɪŋ',
  written: 'ˈrɪtən',
  history: 'ˈhɪstəri',
  rewrite: 'ˌriːˈraɪt',
  wipe: 'waɪp',
  leave: 'liːv',
  mark: 'mɑːrk',
  analog: 'ˈænəlɒɡ',
  digital: 'ˈdɪdʒɪtəl',
  age: 'eɪdʒ',
  vinyl: 'ˈvaɪnəl',
  record: 'ˈrekərd',
  nostalgia: 'nɒˈstældʒə',
  nostalgic: 'nɒˈstældʒɪk',
  good: 'ɡʊd',
  old: 'oʊld',
  days: 'deɪz',
  romanticize: 'roʊˈmæntɪsaɪz',
  past: 'pæst',
  upside: 'ˈʌpsaɪd',
  downside: 'ˈdaʊnsaɪd',
  outshine: 'ˌaʊtˈʃaɪn',
  raise: 'reɪz',
  voice: 'vɔɪs',
  heard: 'hɜːrd',
  turns: 'tɜːrnz',
  slip: 'slɪp',
  hidden: 'ˈhɪdən',
  guess: 'ɡes',
  right: 'raɪt',
  wrong: 'rɒŋ',
  score: 'skɔːr',
  limit: 'ˈlɪmɪt',
  hint: 'hɪnt',
  random: 'ˈrændəm',
  spontaneous: 'spɒnˈteɪniəs',
  feet: 'fiːt',
  head: 'hed',
  throw: 'θroʊ',
  curveball: 'ˈkɜːrvbɔːl',
  matter: 'ˈmætər',
  free: 'friː',
  illusion: 'ɪˈluːʒən',
  shaped: 'ʃeɪpt',
  circumstances: 'ˈsɜːrkəmstænsɪz',
  constraints: 'kənˈstreɪnts',
  law: 'lɔː',
  fine: 'faɪn',
  mandatory: 'ˈmændətɔːri',
  compulsory: 'kəmˈpʌlsəri',
  comply: 'kəmˈplaɪ',
  authoritarian: 'ɔːˌθɒrɪˈteriən',
  regime: 'reɪˈʒiːm',
  crack: 'kræk',
  streets: 'striːts',
  thrown: 'θroʊn',
  prison: 'ˈprɪzən',
  obedient: 'əˈbiːdiənt',
  obedience: 'əˈbiːdiəns',
  surveillance: 'sərˈveɪləns',
  cost: 'kɒst',
  living: 'ˈlɪvɪŋ',
  ends: 'endz',
  meet: 'miːt',
  public: 'ˈpʌblɪk',
  services: 'ˈsɜːrvɪsɪz',
  taxpayers: 'ˈtækspeɪərz',
  trade: 'treɪd',
  interdependent: 'ˌɪntərdɪˈpendənt',
  vicious: 'ˈvɪʃəs',
  circle: 'ˈsɜːrkəl',
  visa: 'ˈviːzə',
  consular: 'ˈkɒnsjələr',
  fee: 'fiː',
  inner: 'ˈɪnər',
  freedom: 'ˈfriːdəm',
  peace: 'piːs',
  mind: 'maɪnd',
  degree: 'dɪˈɡriː',
  definition: 'ˌdefɪˈnɪʃən',
  define: 'dɪˈfaɪn',
  terms: 'tɜːrmz',
  talking: 'ˈtɔːkɪŋ',
  both: 'boʊθ',
  ways: 'weɪz',
  balance: 'ˈbæləns',
  outweigh: 'ˌaʊtˈweɪ',
  promote: 'prəˈmoʊt',
  business: 'ˈbɪznəs',
  platform: 'ˈplætfɔːrm',
  pros: 'proʊz',
  cons: 'kɒnz',
  strengths: 'streŋθs',
  weaknesses: 'ˈwiːknəsɪz',
  newcomer: 'ˈnjuːkʌmər',
  peer: 'pɪr',
  support: 'səˈpɔːrt',
  affordable: 'əˈfɔːrdəbəl',
  vent: 'vent',
  distance: 'ˈdɪstəns',
  influence: 'ˈɪnfluəns',
  ideas: 'aɪˈdɪəz',
  switch: 'swɪtʃ',
  variety: 'vəˈraɪəti',
  subscription: 'səbˈskrɪpʃən',
  screen: 'skriːn',
  critically: 'ˈkrɪtɪkli',
  addicted: 'əˈdɪktɪd',
  addictive: 'əˈdɪktɪv',
  older: 'ˈoʊldər',
  generation: 'ˌdʒenəˈreɪʃən',
  hypothesis: 'haɪˈpɒθəsɪs',
  correlation: 'ˌkɒrəˈleɪʃən',
  cause: 'kɔːz',
  effect: 'ɪˈfekt',
  concede: 'kənˈsiːd',
  counterargument: 'ˈkaʊntərˌɑːrɡjumənt',
  rebuttal: 'rɪˈbʌtəl',
  sword: 'sɔːrd',
  rest: 'rest',
  case: 'keɪs',
  analysis: 'əˈnæləsɪs',
  rely: 'rɪˈlaɪ',
  outsource: 'ˈaʊtsɔːrs',
  automate: 'ˈɔːtəmeɪt',
  routine: 'ruːˈtiːn',
  tasks: 'tæsks',
  draft: 'dræft',
  proofread: 'ˈpruːfriːd',
  oversight: 'ˈoʊvərsaɪt',
  accuracy: 'ˈækjərəsi',
  prone: 'proʊn',
  errors: 'ˈerərz',
  prompt: 'prɒmpt',
  roll: 'roʊl',
  lay: 'leɪ',
  staff: 'stæf',
  voluntary: 'ˈvɒləntəri',
  buyout: 'ˈbaɪaʊt',
  system: 'ˈsɪstəm',
  outage: 'ˈaʊtɪdʒ',
  standstill: 'ˈstændstɪl',
  hire: 'ˈhaɪər',
  save: 'seɪv',
  critical: 'ˈkrɪtɪkəl',
  thinking: 'ˈθɪŋkɪŋ',
  originality: 'əˌrɪdʒəˈnæləti',
  generic: 'dʒəˈnerɪk',
  marketer: 'ˈmɑːrkɪtər',
  roaming: 'ˈroʊmɪŋ',
  vocabulary: 'vəˈkæbjəleri',
  range: 'reɪndʒ',
  skill: 'skɪl',
  gap: 'ɡæp',
  motion: 'ˈmoʊʃən',
  stay: 'steɪ',
  topic: 'ˈtɒpɪk',
  brush: 'brʌʃ',
  aside: 'əˈsaɪd',
  source: 'sɔːrs',
  contradict: 'ˌkɒntrəˈdɪkt',
  anonymity: 'ˌænəˈnɪməti',
  accountability: 'əˌkaʊntəˈbɪləti',
  reputation: 'ˌrepjuˈteɪʃən',
  harassment: 'ˈhærəsmənt',
  retaliation: 'rɪˌtæliˈeɪʃən',
  confidentiality: 'ˌkɒnfɪˌdenʃiˈæləti',
  anonymous: 'əˈnɒnɪməs',
  mediator: 'ˈmiːdieɪtər',
  breach: 'briːtʃ',
  fired: 'ˈfaɪərd',
  deter: 'dɪˈtɜːr',
  blow: 'bloʊ',
  handwriting: 'ˈhændraɪtɪŋ',
  verified: 'ˈverɪfaɪd',
  identity: 'aɪˈdentəti',
  moderation: 'ˌmɒdəˈreɪʃən',
  sharpen: 'ˈʃɑːrpən',
  devotion: 'dɪˈvoʊʃən',
  flourishing: 'ˈflɜːrɪʃɪŋ',
  prosperity: 'prɒˈsperəti',
  coercion: 'koʊˈɜːrʒən',
  line: 'laɪn',
  earn: 'ɜːrn',
  power: 'ˈpaʊər',
  secession: 'sɪˈseʃən',
  unquestioning: 'ʌnˈkwestʃənɪŋ',
  approach: 'əˈproʊtʃ',
  revise: 'rɪˈvaɪz',
  position: 'pəˈzɪʃən',
  intrigued: 'ɪnˈtriːɡd',
  motive: 'ˈmoʊtɪv',
  stepmother: 'ˈstepmʌðər',
  weak: 'wiːk',
  vulnerable: 'ˈvʌlnərəbəl',
  insecurity: 'ˌɪnsɪˈkjʊrəti',
  envy: 'ˈenvi',
  jealousy: 'ˈdʒeləsi',
  afraid: 'əˈfreɪd',
  losing: 'ˈluːzɪŋ',
  internalize: 'ɪnˈtɜːrnəlaɪz',
  comparison: 'kəmˈpærɪsən',
  interpretation: 'ɪnˌtɜːrprɪˈteɪʃən',
  starting: 'ˈstɑːrtɪŋ',
  financially: 'faɪˈnænʃəli',
  unpaid: 'ʌnˈpeɪd',
  care: 'ker',
  work: 'wɜːrk',
  generalize: 'ˈdʒenərəlaɪz',
  coup: 'kuː',
  seize: 'siːz',
  crown: 'kraʊn',
  oneself: 'wʌnˈself',
  conscription: 'kənˈskrɪpʃən',
  mixed: 'mɪkst',
  legacy: 'ˈleɡəsi',
  justify: 'ˈdʒʌstɪfaɪ',
  outmaneuver: 'ˌaʊtməˈnuːvər',
  exam: 'ɪɡˈzæm',
  abolish: 'əˈbɒlɪʃ',
  assessment: 'əˈsesmənt',
  label: 'ˈleɪbəl',
  single: 'ˈsɪŋɡəl',
  favouritism: 'ˈfeɪvərɪtɪzəm',
  favoritism: 'ˈfeɪvərɪtɪzəm',
  "teacher's": 'ˈtiːtʃərz',
  pet: 'pet',
  trial: 'ˈtraɪəl',
  period: 'ˈpɪriəd',
  admissions: 'ədˈmɪʃənz',
  committee: 'kəˈmɪti',
  passionate: 'ˈpæʃənət',
  link: 'lɪŋk',
  closed: 'kloʊzd',
  doors: 'dɔːrz',
  bust: 'bʌst',
  stereotype: 'ˈsteriətaɪp',
  scrap: 'skræp',
  metal: 'ˈmetəl',
  family: 'ˈfæməli',
  competitor: 'kəmˈpetɪtər',
  rival: 'ˈraɪvəl',
  born: 'bɔːrn',
  badly: 'ˈbædli',
  rid: 'rɪd',
  eradicate: 'ɪˈrædɪkeɪt',
  improve: 'ɪmˈpruːv',
  upgrade: 'ˈʌpɡreɪd',
  commission: 'kəˈmɪʃən',
  resilient: 'rɪˈzɪliənt',
  eloquent: 'ˈeləkwənt',
  meticulous: 'məˈtɪkjələs',
  ambiguous: 'æmˈbɪɡjuəs',
  mitigate: 'ˈmɪtɪɡeɪt',
  undermine: 'ˌʌndərˈmaɪn',
  worth: 'wɜːrθ',
  advice: 'ədˈvaɪs',
};

function approximateTokenIpa(rawToken: string): string {
  const clean = rawToken.toLowerCase().replace(/[^a-z']/g, '');
  if (!clean) return '';
  if (COMMON_WORD_IPA[clean]) return COMMON_WORD_IPA[clean];

  let s = clean;
  // Common prefixes & suffixes first
  s = s
    .replace(/^un(?=[a-z]{3})/, 'ʌn')
    .replace(/^re(?=[a-z]{3})/, 'riː')
    .replace(/^dis(?=[a-z]{3})/, 'dɪs')
    .replace(/^mis(?=[a-z]{3})/, 'mɪs')
    .replace(/^over(?=[a-z]{3})/, 'oʊvər')
    .replace(/tion$/g, 'ʃən')
    .replace(/sion$/g, 'ʒən')
    .replace(/ment$/g, 'mənt')
    .replace(/ness$/g, 'nəs')
    .replace(/less$/g, 'ləs')
    .replace(/ful$/g, 'fʊl')
    .replace(/able$/g, 'əbəl')
    .replace(/ible$/g, 'ɪbəl')
    .replace(/ous$/g, 'əs')
    .replace(/ing$/g, 'ɪŋ')
    .replace(/([^td])ed$/g, '$1d')
    .replace(/([a-z])e$/g, '$1')
    .replace(/igh/g, 'aɪ')
    .replace(/ough/g, 'ʌf')
    .replace(/eigh/g, 'eɪ')
    .replace(/sh/g, 'ʃ')
    .replace(/ch/g, 'tʃ')
    .replace(/th/g, 'θ')
    .replace(/ph/g, 'f')
    .replace(/qu/g, 'kw')
    .replace(/ng/g, 'ŋ')
    .replace(/ck/g, 'k')
    .replace(/ee|ea/g, 'iː')
    .replace(/oo/g, 'uː')
    .replace(/ai|ay/g, 'eɪ')
    .replace(/oi|oy/g, 'ɔɪ')
    .replace(/ou|ow/g, 'aʊ')
    .replace(/au|aw/g, 'ɔː')
    .replace(/ar/g, 'ɑːr')
    .replace(/or/g, 'ɔːr')
    .replace(/er|ir|ur/g, 'ɜːr')
    .replace(/dge|ge$/g, 'dʒ')
    .replace(/c(?=[eiy])/g, 's')
    .replace(/c/g, 'k')
    .replace(/g(?=[eiy])/g, 'dʒ')
    .replace(/j/g, 'dʒ')
    .replace(/x/g, 'ks')
    .replace(/y$/g, 'i')
    .replace(/y(?=[a-z])/g, 'j')
    .replace(/a/g, 'æ')
    .replace(/e/g, 'e')
    .replace(/i/g, 'ɪ')
    .replace(/o/g, 'ɒ')
    .replace(/u/g, 'ʌ')
    .replace(/g/g, 'ɡ')
    .replace(/r/g, 'r')
    .replace(/([a-z])\1+/g, '$1');

  return s || clean;
}

/**
 * Повертає точну або надійно відновлену IPA-транскрипцію у форматі `/.../`.
 * Гарантує, що жодне слово чи вираз не залишається без транскрипції.
 */
export function ensureWordIpa(en: string, existingIpa?: string | null): string {
  const existing = (existingIpa || '').trim();
  if (existing) {
    return existing.startsWith('/') ? existing : `/${existing}/`;
  }
  const cleanPhrase = en
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[!?.,:;"]/g, ' ')
    .replace(/\s*\/\s*/g, ' / ')
    .trim();
  if (!cleanPhrase) return '';

  const parts = cleanPhrase.split(/\s+/).filter(Boolean);
  const ipaTokens = parts.map((part) => {
    if (part === '/') return '/';
    if (part.includes('-')) {
      return part
        .split('-')
        .filter(Boolean)
        .map((sub) => approximateTokenIpa(sub))
        .join('');
    }
    return approximateTokenIpa(part);
  });

  const joined = ipaTokens.filter(Boolean).join(' ').replace(/\s+\/\s+/g, ' / ');
  return joined ? `/${joined}/` : '';
}

export function ipaOrWordToUkrainianReading(en: string, ipa?: string | null): string {
  const cleanIpa = (ipa || '').replace(/^\/+|\/+$/g, '').trim();
  if (cleanIpa) {
    const wordsIpa = cleanIpa.split(/\s+/).filter(Boolean);
    const converted = wordsIpa.map((token) => convertIpaTokenToUk(token));
    if (converted.every(Boolean)) {
      return converted.join(' ');
    }
  }
  return approximateEnglishSpellingToUk(en);
}

function convertIpaTokenToUk(ipaToken: string): string {
  const raw = ipaToken.replace(/[,]/g, '.');
  const mapSeq: Array<[RegExp, string]> = [
    [/tʃ/g, 'ч'],
    [/dʒ/g, 'дж'],
    [/eɪ/g, 'ей'],
    [/aɪ/g, 'ай'],
    [/ɔɪ/g, 'ой'],
    [/aʊ/g, 'ау'],
    [/oʊ|əʊ/g, 'оу'],
    [/ɪə/g, 'іа'],
    [/eə|ɛə/g, 'еа'],
    [/ʊə/g, 'уа'],
    [/ɜːr|ɜr|ɜː/g, 'ер'],
    [/ɑːr|ɑr/g, 'ар'],
    [/ɔːr|ɔr/g, 'ор'],
    [/iː/g, 'і'],
    [/uː/g, 'у'],
    [/ɑː|ɑ/g, 'а'],
    [/ɔː|ɒ|ɔ/g, 'о'],
    [/æ/g, 'е'],
    [/ʌ/g, 'а'],
    [/ə/g, 'е'],
    [/ɪ/g, 'і'],
    [/ɛ|e/g, 'е'],
    [/ʊ|u/g, 'у'],
    [/θ/g, 'с'],
    [/ð/g, 'з'],
    [/ʃ/g, 'ш'],
    [/ʒ/g, 'ж'],
    [/ŋ/g, 'нґ'],
    [/j/g, 'й'],
    [/w/g, 'в'],
    [/ɹ|r/g, 'р'],
    [/ɡ|g/g, 'ґ'],
    [/k/g, 'к'],
    [/p/g, 'п'],
    [/b/g, 'б'],
    [/t/g, 'т'],
    [/d/g, 'д'],
    [/f/g, 'ф'],
    [/v/g, 'в'],
    [/s/g, 'с'],
    [/z/g, 'з'],
    [/h/g, 'г'],
    [/m/g, 'м'],
    [/n/g, 'н'],
    [/l/g, 'л'],
    [/ː/g, ''],
    [/ˈ/g, 'ˈ'],
    [/ˌ/g, '.'],
  ];

  let out = raw;
  for (const [re, rep] of mapSeq) {
    out = out.replace(re, rep);
  }

  if (out.includes('ˈ')) {
    const parts = out
      .split('.')
      .filter(Boolean)
      .flatMap((part) => {
        if (!part.includes('ˈ')) return [part];
        const idx = part.indexOf('ˈ');
        const before = part.slice(0, idx);
        const after = part.slice(idx + 1);
        const res: string[] = [];
        if (before) res.push(before);
        if (after) res.push(after.toUpperCase());
        return res;
      });
    return parts.join('-').replace(/--+/g, '-');
  }

  return out.replace(/\./g, '-').replace(/--+/g, '-');
}

function approximateEnglishSpellingToUk(en: string): string {
  const words = en.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return words
    .map((w) => {
      let s = w;
      s = s
        .replace(/([a-z])e\b/g, '$1')
        .replace(/tion\b/g, 'шн')
        .replace(/sion\b/g, 'жн')
        .replace(/ous\b/g, 'ас')
        .replace(/igh/g, 'ай')
        .replace(/ough/g, 'аф')
        .replace(/sh/g, 'ш')
        .replace(/ch/g, 'ч')
        .replace(/th/g, 'з')
        .replace(/ph/g, 'ф')
        .replace(/qu/g, 'кв')
        .replace(/ee|ea/g, 'і')
        .replace(/oo/g, 'у')
        .replace(/ai|ay/g, 'ей')
        .replace(/ou|ow/g, 'ау')
        .replace(/oi|oy/g, 'ой')
        .replace(/c(?=[eiy])/g, 'с')
        .replace(/c/g, 'к')
        .replace(/dge/g, 'дж')
        .replace(/g(?=[eiy])/g, 'дж')
        .replace(/g/g, 'ґ')
        .replace(/j/g, 'дж')
        .replace(/w/g, 'в')
        .replace(/x/g, 'кс')
        .replace(/y\b/g, 'і')
        .replace(/y/g, 'й')
        .replace(/a/g, 'а')
        .replace(/e/g, 'е')
        .replace(/i/g, 'і')
        .replace(/o/g, 'о')
        .replace(/u/g, 'а')
        .replace(/b/g, 'б')
        .replace(/d/g, 'д')
        .replace(/f/g, 'ф')
        .replace(/h/g, 'г')
        .replace(/k/g, 'к')
        .replace(/l/g, 'л')
        .replace(/m/g, 'м')
        .replace(/n/g, 'н')
        .replace(/p/g, 'п')
        .replace(/r/g, 'р')
        .replace(/s/g, 'с')
        .replace(/t/g, 'т')
        .replace(/v/g, 'в')
        .replace(/z/g, 'з');
      return s || w;
    })
    .join(' ');
}
