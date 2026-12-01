import type { TutorFeedbackWordToAdd, TutorRuleItem } from '../types/app.ts';

export interface StructuredTutorFeedback {
  wordsToLearn: TutorFeedbackWordToAdd[];
  rules: TutorRuleItem[];
  grammarFocus: string[];
  recommendations: string[];
  hasExplicitWordsSection: boolean;
  isWordBank: boolean;
  titleHintUk: string | null;
}

const WORDS_SECTION_HEADER =
  /^(?:words\s+to\s+learn|new\s+words(?:\s+to\s+learn)?|vocabulary(?:\s+to\s+learn)?|key\s+vocabulary|english\s+word\s+bank|word\s+bank|нові\s+слова|слова\s+(?:для\s+вивчення|на\s+вивчення)|лексика(?:\s+дня)?)\s*:?\s*$/i;

const INCORRECT_SECTION_HEADER =
  /^(?:words\s+used\s+incorrectly|incorrect\s+words|common\s+mistakes|mistakes\s+to\s+fix|слова,\s*вжиті\s+неправильно|неправильно\s+вжиті\s+слова|помилки\s+у\s+словах)\s*:?\s*$/i;

const RECOMMENDATIONS_SECTION_HEADER =
  /^(?:recommendations(?:,\s*ranked\s+by\s+importance)?|key\s+recommendations|grammar\s+fixes|рекомендації(?:\s+за\s+важливістю)?)\s*:?\s*$/i;

const OTHER_IGNORE_SECTION_HEADER =
  /^(?:where\s+i\s+went\s+wrong|teacher'?s\s+notes|tutor'?s\s+notes|my\s+own\s+notes|what\s+i\s+missed)\s*:?\s*$/i;

const TABLE_COL_HEADER =
  /^(?:english|word|phrase|expression)\s*[\t| ]+(?:українською|ukrainian|translation|переклад)(?:\s*[\t| ]+(?:example|приклад|usage|context))?\s*$/i;

const SINGLE_CELL_WORDS_HEADER =
  /^(?:english|word|phrase|expression|українською|ukrainian|translation|переклад|example|приклад|usage|context)\s*:?\s*$/i;

const INCORRECT_COL_HEADER =
  /^(?:you\s+said|wrong|сказано)\s*[\t| ]+(?:better|correct|краще|правильно)(?:\s*[\t| ]+(?:why|note|rule|чому|пояснення))?\s*$/i;

const SINGLE_CELL_INCORRECT_HEADER =
  /^(?:you\s+said|wrong|сказано|better|correct|краще|правильно|why|note|rule|чому|пояснення)\s*:?\s*$/i;

const MD_TABLE_SEPARATOR = /^\|?(?:\s*:?-{2,}:?\s*\|)+\s*(?::?-{2,}:?)?\s*\|?$/;

function stripMarkdownFormatting(s: string): string {
  return s
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/__([^_]+)__/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

function stripHeadingAndListPrefix(line: string): string {
  return line
    .replace(/^#{1,6}\s+/, '')
    .replace(/^[-•*▪▫◦]\s+/, '')
    .trim();
}

export function normalizeWordLookupKey(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/’/g, "'")
    .replace(/\s+/g, ' ');
}

export function canonicalWordKey(raw: string): string {
  let s = normalizeWordLookupKey(raw)
    .replace(/^["“«']+/, '')
    .replace(/["”»']+$/, '')
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[.,…!?]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  // Normalize common UK/US & pronoun variants so near-identical entries collapse cleanly
  s = s
    .replace(/\bcentred\b/g, 'centered')
    .replace(/\bfavouritism\b/g, 'favoritism')
    .replace(/\bfavourite\b/g, 'favorite')
    .replace(/\barmour\b/g, 'armor')
    .replace(/\bhumour\b/g, 'humor')
    .replace(/\bcolours\b/g, 'colors')
    .replace(/\bcolour\b/g, 'color')
    .replace(/\bsummarise\b/g, 'summarize')
    .replace(/\bcancelled\b/g, 'canceled')
    .replace(/\bsomebody\b/g, 'someone')
    .replace(/\btoward\b/g, 'towards')
    .replace(/\b([a-z]{4,})ise\b/g, '$1ize');

  // Strip leading infinitive marker and articles
  s = s.replace(/^to\s+(?:be\s+)?/, (match) => (match === 'to be ' ? 'be ' : ''));
  s = s.replace(/^(?:a|an|the)\s+/, '');
  // For multi-word phrases, also strip internal articles ("dodge a question" == "dodge the question")
  if (s.includes(' ')) {
    s = s.replace(/\b(?:a|an|the)\b/g, ' ');
  }
  return s.replace(/\s+/g, ' ').trim();
}

function normalizeBaseVerbKey(raw: string): string {
  return canonicalWordKey(raw);
}

function hasCyrillic(s: string): boolean {
  return /[а-яіїєґА-ЯІЇЄҐ]/.test(s);
}

function hasLatin(s: string): boolean {
  return /[a-zA-Z]/.test(s);
}

function extractTrailingQuotedExample(ukRaw: string): { uk: string; exampleEn: string } {
  const trimmed = ukRaw.trim();
  const m = trimmed.match(/^(.+?)\s*\(\s*["“«]([^"”»]{4,})["”»]\s*\)\s*$/);
  if (m && hasLatin(m[2]) && !hasCyrillic(m[2])) {
    return { uk: m[1].trim(), exampleEn: m[2].trim() };
  }
  return { uk: trimmed, exampleEn: '' };
}

function parseWordBankOrListLine(
  line: string,
  sectionLabel?: string
): TutorFeedbackWordToAdd | null {
  if (MD_TABLE_SEPARATOR.test(line)) return null;
  if (/^#{1,6}\s+/.test(line)) return null;

  const cleaned = stripMarkdownFormatting(
    line
      .replace(/^[-•*▪▫◦]\s+/, '')
      .replace(/^\d+[.)]\s+/, '')
  );
  if (!cleaned || TABLE_COL_HEADER.test(cleaned)) return null;

  // Match explicit "en = uk" first (so colons inside parentheses like "(informal: ...)" don't interfere,
  // and mixed terms like "SMM-спеціаліст" on the right side work)
  const eqMatch = cleaned.match(/^([A-Za-z][^=]{0,110}?)\s*=\s*(.+)$/);
  if (eqMatch && hasLatin(eqMatch[1]) && hasCyrillic(eqMatch[2])) {
    const en = eqMatch[1].trim();
    const { uk, exampleEn } = extractTrailingQuotedExample(eqMatch[2]);
    if (en && uk) {
      return {
        en,
        uk,
        ipa: '',
        readingUk: '',
        isPhrase: en.includes(' '),
        reasonUk: sectionLabel ? `Словник: ${sectionLabel}` : 'Зі списку репетитора',
        ...(exampleEn ? { exampleEn } : {}),
      };
    }
  }

  // Match "en — uk", "en – uk", "en - uk", "en : uk"
  const eqOrDashMatch = cleaned.match(
    /^([A-Za-z][A-Za-z0-9\s'’/().,?!+&…-]{0,95}?)\s*(?:–|—|\s-\s|:\s)\s*([А-ЯІЇЄҐа-яіїєґ].+)$/
  );
  if (eqOrDashMatch) {
    const en = eqOrDashMatch[1].trim();
    const { uk, exampleEn } = extractTrailingQuotedExample(eqOrDashMatch[2]);
    if (!en || !uk) return null;
    return {
      en,
      uk,
      ipa: '',
      readingUk: '',
      isPhrase: en.includes(' '),
      reasonUk: sectionLabel ? `Словник: ${sectionLabel}` : 'Зі списку репетитора',
      ...(exampleEn ? { exampleEn } : {}),
    };
  }

  return null;
}

function parseWordsTableRow(line: string, sectionLabel?: string): TutorFeedbackWordToAdd | null {
  if (MD_TABLE_SEPARATOR.test(line)) return null;

  const cleaned = stripMarkdownFormatting(
    line
      .replace(/^[-•*▪▫◦]\s+/, '')
      .replace(/^\d+[.)]\s+/, '')
  );
  if (!cleaned || TABLE_COL_HEADER.test(cleaned)) return null;

  // 1. Tab or pipe separated: "| en | uk | example |" or "en \t uk \t example"
  if (cleaned.includes('\t') || cleaned.includes('|')) {
    const sep = cleaned.includes('\t') ? '\t' : '|';
    const parts = cleaned
      .split(sep)
      .map((p) => stripMarkdownFormatting(p))
      .filter(Boolean);
    if (parts.length >= 2 && hasLatin(parts[0])) {
      const en = parts[0];
      const uk = parts[1];
      const exampleEn = parts[2] || '';
      if (SINGLE_CELL_WORDS_HEADER.test(en) && SINGLE_CELL_WORDS_HEADER.test(uk)) return null;
      return {
        en,
        uk,
        ipa: '',
        readingUk: '',
        isPhrase: en.includes(' '),
        reasonUk: sectionLabel ? `Словник: ${sectionLabel}` : 'Зі списку репетитора (Words to learn)',
        ...(exampleEn ? { exampleEn } : {}),
      };
    }
  }

  // 2. Word-bank style `= / — / – / -`
  const bankLine = parseWordBankOrListLine(line, sectionLabel);
  if (bankLine) return bankLine;

  // 3. Space-separated table row: "EnglishPhrases  УкраїнськийПереклад  Optional English Example."
  const latinThenCyr = cleaned.match(
    /^([A-Za-z][A-Za-z0-9\s'’/().,?!-]{1,80}?)\s+([А-ЯІЇЄҐа-яіїєґ].+)$/
  );
  if (latinThenCyr) {
    const en = latinThenCyr[1].trim();
    const rest = latinThenCyr[2].trim();

    let uk = rest;
    let exampleEn = '';

    const trailingExample = rest.match(
      /^(.+?[а-яіїєґА-ЯІЇЄҐ)»"'’.,!?])\s+([A-Z"“][A-Za-z0-9'’",.;:!?()/\-–—\s]{6,})$/
    );
    if (trailingExample && !hasCyrillic(trailingExample[2])) {
      uk = trailingExample[1].trim();
      exampleEn = trailingExample[2].trim();
    }

    return {
      en,
      uk,
      ipa: '',
      readingUk: '',
      isPhrase: en.includes(' '),
      reasonUk: sectionLabel ? `Словник: ${sectionLabel}` : 'Зі списку репетитора (Words to learn)',
      ...(exampleEn ? { exampleEn } : {}),
    };
  }

  // 4. Bare English word/phrase inside explicit Words to learn section
  if (
    hasLatin(cleaned) &&
    !hasCyrillic(cleaned) &&
    cleaned.length <= 55 &&
    cleaned.split(/\s+/).length <= 6
  ) {
    return {
      en: cleaned,
      uk: '',
      ipa: '',
      readingUk: '',
      isPhrase: cleaned.includes(' '),
      reasonUk: 'Зі списку репетитора (Words to learn)',
    };
  }

  return null;
}

function parseArrowPair(line: string): { wrong: string; better: string; tail?: string } | null {
  const cleanedLine = stripMarkdownFormatting(line.replace(/^[-•*▪▫◦]\s+/, ''));
  const arrowMatch = cleanedLine.match(/^(.+?)\s*(?:→|->|=>)\s*(.+)$/);
  if (!arrowMatch) return null;

  const cleanSide = (s: string) =>
    stripMarkdownFormatting(s)
      .replace(/^["“«']+/, '')
      .replace(/["”»']+$/, '')
      .trim();

  let leftRaw = arrowMatch[1].trim();
  let leftNote = '';
  const leftParen = leftRaw.match(/^("[^"]+"|.+?)\s+\(([^)]+)\)$/);
  if (leftParen) {
    leftRaw = leftParen[1].trim();
    leftNote = leftParen[2].trim();
  }

  const wrong = cleanSide(leftRaw);
  let rightRaw = arrowMatch[2].trim();
  let tail: string | undefined = leftNote || undefined;

  const tailMatch = rightRaw.match(/^("[^"]+"|.+?)\s+\(([^)]{3,})\)$/);
  if (tailMatch) {
    rightRaw = tailMatch[1].trim();
    tail = tail ? `${tail}; ${tailMatch[2].trim()}` : tailMatch[2].trim();
  }

  const better = cleanSide(rightRaw);
  if (!wrong || !better) return null;
  return { wrong, better, tail };
}

export function extractStructuredTutorFeedback(rawText: string): StructuredTutorFeedback {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const wordsToLearn: TutorFeedbackWordToAdd[] = [];
  const seenWordKeys = new Set<string>();
  const seenBaseVerbKeys = new Set<string>();
  const rules: TutorRuleItem[] = [];
  const grammarFocus: string[] = [];
  const recommendations: string[] = [];

  const pendingBetterExpressions: Array<{ wrong: string; betterRaw: string; why: string }> = [];

  let section: 'intro' | 'recommendations' | 'words_to_learn' | 'words_incorrect' | 'other' = 'intro';
  let hasExplicitWordsSection = false;
  let isWordBankDocument = false;
  let titleHintUk: string | null = null;
  let currentSubSection = '';

  let currentRec: {
    title: string;
    pairs: Array<{ wrong: string; better: string; tail?: string }>;
    notes: string[];
    betterNotes: string[];
    saidNotes: string[];
    drill: string;
  } | null = null;

  const flushCurrentRec = () => {
    if (!currentRec) return;
    const title = stripMarkdownFormatting(currentRec.title.replace(/^\d+[.)]\s*/, ''));
    if (title) {
      grammarFocus.push(title);
      recommendations.push(currentRec.drill ? `${title} — Drill: ${currentRec.drill}` : title);
    }
    const wrongEn =
      currentRec.pairs
        .slice(0, 4)
        .map((p) => p.wrong)
        .join(' / ') ||
      currentRec.saidNotes.slice(0, 2).join(' / ');
    const betterEn =
      currentRec.pairs
        .slice(0, 4)
        .map((p) => p.better)
        .join(' / ') ||
      currentRec.betterNotes.slice(0, 2).join(' / ');
    const ruleUk = currentRec.notes.join(' ').trim() || title;

    if (title && (wrongEn || betterEn || currentRec.drill || ruleUk)) {
      rules.push({
        titleUk: title,
        wrongEn: wrongEn || '—',
        betterEn: betterEn || '—',
        ruleUk,
        drillEn: currentRec.drill,
      });
    }
    currentRec = null;
  };

  for (const l of lines.slice(0, 5)) {
    const cleanHeading = stripMarkdownFormatting(l.replace(/^#{1,6}\s+/, ''));
    const topicM = cleanHeading.match(/english\s+feedback\s*:\s*(.+)/i);
    if (topicM) {
      titleHintUk = `Відпрацювання після уроку: ${topicM[1].trim()}`;
      break;
    }
    if (/^(?:english\s+)?word\s+bank$/i.test(cleanHeading)) {
      titleHintUk = 'Словник репетитора (English word bank)';
      isWordBankDocument = true;
      break;
    }
  }

  const isJunkHeaderTerm = (raw: string) => {
    const lower = normalizeWordLookupKey(raw);
    return (
      !lower ||
      /^english\s+feedback\b/i.test(lower) ||
      /^english\s+word\s+bank\b/i.test(lower) ||
      /^recommendations\b/i.test(lower) ||
      /^words\s+to\s+learn\b/i.test(lower) ||
      /^words\s+used\s+incorrectly\b/i.test(lower) ||
      /^where\s+i\s+went\s+wrong\b/i.test(lower)
    );
  };

  const pushWord = (item: TutorFeedbackWordToAdd | null, skipBaseVerbDup = false) => {
    if (!item || !item.en) return;
    if (isJunkHeaderTerm(item.en)) return;
    const key = normalizeWordLookupKey(item.en);
    const baseKey = normalizeBaseVerbKey(item.en);
    if (!key || seenWordKeys.has(key)) return;
    if (baseKey && seenBaseVerbKeys.has(baseKey)) return;
    if (skipBaseVerbDup && baseKey && seenBaseVerbKeys.has(baseKey)) return;
    seenWordKeys.add(key);
    if (baseKey) seenBaseVerbKeys.add(baseKey);
    wordsToLearn.push(item);
  };

  const wordsSectionLines: Array<{ line: string; subSection: string }> = [];

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];
    const isHeadingLine = /^#{1,6}\s+/.test(rawLine);
    const isH1Title = /^#\s+/.test(rawLine);
    const headingClean = stripMarkdownFormatting(rawLine.replace(/^#{1,6}\s+/, ''));
    const lineClean = stripMarkdownFormatting(stripHeadingAndListPrefix(rawLine));

    if (RECOMMENDATIONS_SECTION_HEADER.test(headingClean)) {
      flushCurrentRec();
      section = 'recommendations';
      continue;
    }
    if (WORDS_SECTION_HEADER.test(headingClean)) {
      flushCurrentRec();
      if (isH1Title && /^(?:english\s+)?word\s+bank$/i.test(headingClean)) {
        isWordBankDocument = true;
        section = 'words_to_learn';
      } else {
        section = 'words_to_learn';
        hasExplicitWordsSection = true;
      }
      continue;
    }
    if (INCORRECT_SECTION_HEADER.test(headingClean)) {
      flushCurrentRec();
      section = 'words_incorrect';
      continue;
    }
    if (OTHER_IGNORE_SECTION_HEADER.test(headingClean)) {
      flushCurrentRec();
      section = 'other';
      continue;
    }

    if (isHeadingLine) {
      currentSubSection = headingClean;
    }

    if (section === 'other') {
      continue;
    }

    if (section === 'words_to_learn') {
      if (isHeadingLine) {
        // Inside an English word bank file, H2 (## Part 1/2) and H3 (### Topic) are category headers
        if (isWordBankDocument || /^###+/.test(rawLine) || /^part\s+\d+/i.test(headingClean)) {
          continue;
        }
        section = 'other';
        continue;
      }
      if (MD_TABLE_SEPARATOR.test(rawLine)) continue;
      if (TABLE_COL_HEADER.test(lineClean.replace(/\|/g, ' ').replace(/\s+/g, ' ').trim())) continue;
      if (wordsSectionLines.length < 3 && SINGLE_CELL_WORDS_HEADER.test(lineClean)) continue;
      wordsSectionLines.push({ line: rawLine, subSection: currentSubSection });
      continue;
    }

    if (section === 'words_incorrect') {
      if (isHeadingLine) {
        section = 'other';
        continue;
      }
      if (MD_TABLE_SEPARATOR.test(rawLine)) continue;
      const flatHeaderCheck = lineClean.replace(/\|/g, ' ').replace(/\s+/g, ' ').trim();
      if (INCORRECT_COL_HEADER.test(flatHeaderCheck) || SINGLE_CELL_INCORRECT_HEADER.test(lineClean)) {
        continue;
      }

      const stripQuotes = (s: string) =>
        stripMarkdownFormatting(s).replace(/^["“«']+|["”»']+$/g, '').trim();

      if (rawLine.includes('\t') || rawLine.includes('|')) {
        const sep = rawLine.includes('\t') ? '\t' : '|';
        const parts = rawLine
          .split(sep)
          .map((p) => stripQuotes(p))
          .filter(Boolean);
        if (parts.length >= 2) {
          const w0 = parts[0];
          const b1 = parts[1];
          if (SINGLE_CELL_INCORRECT_HEADER.test(w0) && SINGLE_CELL_INCORRECT_HEADER.test(b1)) continue;
          rules.push({
            titleUk: `Вибір слова: «${w0}» → «${b1}»`,
            wrongEn: w0,
            betterEn: b1,
            ruleUk: parts[2] || 'Зауваження репетитора щодо вживання слова',
            drillEn: b1,
          });
          pendingBetterExpressions.push({
            wrong: w0,
            betterRaw: b1,
            why: parts[2] || 'правильний варіант із розділу Words used incorrectly',
          });
          continue;
        }
      }

      const arrow = parseArrowPair(rawLine);
      if (arrow) {
        rules.push({
          titleUk: `Вибір слова: «${arrow.wrong}» → «${arrow.better}»`,
          wrongEn: arrow.wrong,
          betterEn: arrow.better,
          ruleUk: arrow.tail || 'Неправильно вжите слово з фідбеку репетитора',
          drillEn: arrow.better,
        });
        pendingBetterExpressions.push({
          wrong: arrow.wrong,
          betterRaw: arrow.better,
          why: arrow.tail || 'правильний варіант із фідбеку',
        });
        continue;
      }

      const mSpace = lineClean.match(
        /^([A-Za-z"“'’][A-Za-z0-9\s"“”'’.,!?/-]{1,45}?)\s{2,}([A-Za-z"“'’][A-Za-z0-9\s"“”'’.,!?/-]{1,45}?)\s{2,}(.+)$/
      );
      if (mSpace) {
        rules.push({
          titleUk: `Вибір слова: «${mSpace[1].trim()}» → «${mSpace[2].trim()}»`,
          wrongEn: mSpace[1].trim(),
          betterEn: mSpace[2].trim(),
          ruleUk: mSpace[3].trim(),
          drillEn: mSpace[2].trim(),
        });
        pendingBetterExpressions.push({
          wrong: mSpace[1].trim(),
          betterRaw: mSpace[2].trim(),
          why: mSpace[3].trim(),
        });
        continue;
      }

      const quoteStart = lineClean.match(
        /^([A-Za-z'’-]+(?:\s+[A-Za-z'’-]+)?)\s+([A-Za-z'’-]+(?:\s+[A-Za-z'’-]+)?)\s+([("“].+)$/
      );
      if (quoteStart) {
        rules.push({
          titleUk: `Вибір слова: «${quoteStart[1]}» → «${quoteStart[2]}»`,
          wrongEn: quoteStart[1],
          betterEn: quoteStart[2],
          ruleUk: quoteStart[3],
          drillEn: quoteStart[2],
        });
        pendingBetterExpressions.push({
          wrong: quoteStart[1],
          betterRaw: quoteStart[2],
          why: quoteStart[3],
        });
        continue;
      }
      continue;
    }

    const numberedRec = headingClean.match(/^(\d+)[.)]\s+(.+)$/);
    if (numberedRec) {
      flushCurrentRec();
      section = 'recommendations';
      currentRec = {
        title: numberedRec[2].trim(),
        pairs: [],
        notes: [],
        betterNotes: [],
        saidNotes: [],
        drill: '',
      };
      continue;
    }

    if (section === 'recommendations' && currentRec) {
      const bulletStripped = stripMarkdownFormatting(rawLine.replace(/^[-•*▪▫◦]\s+/, ''));
      if (/^drill\s*:/i.test(bulletStripped)) {
        currentRec.drill = bulletStripped.replace(/^drill\s*:\s*/i, '').trim();
        continue;
      }
      if (/^you\s+said\s*:/i.test(bulletStripped)) {
        const val = bulletStripped.replace(/^you\s+said\s*:\s*/i, '').trim();
        if (val) currentRec.saidNotes.push(val);
        currentRec.notes.push(bulletStripped);
        continue;
      }
      if (/^better\s*:/i.test(bulletStripped)) {
        const val = bulletStripped.replace(/^better\s*:\s*/i, '').trim();
        if (val) currentRec.betterNotes.push(val);
        currentRec.notes.push(bulletStripped);
        continue;
      }

      if (bulletStripped.includes(' / ') && (bulletStripped.includes('→') || bulletStripped.includes('->'))) {
        const subParts = bulletStripped.split(/\s+\/\s+/);
        let addedSub = false;
        for (const sp of subParts) {
          const arrow = parseArrowPair(sp);
          if (arrow) {
            currentRec.pairs.push(arrow);
            addedSub = true;
          }
        }
        if (addedSub) continue;
      }

      const arrow = parseArrowPair(rawLine);
      if (arrow) {
        currentRec.pairs.push(arrow);
        continue;
      }
      if (bulletStripped) {
        currentRec.notes.push(bulletStripped);
      }
      continue;
    }

    if (section === 'intro') {
      // Word-bank style lines inside intro/parts (e.g. "- **Actually** = насправді")
      const bankWord = parseWordBankOrListLine(rawLine, currentSubSection);
      if (bankWord) {
        pushWord(bankWord);
        continue;
      }

      const arrow = parseArrowPair(rawLine);
      if (arrow) {
        rules.push({
          titleUk: 'Виправлення від репетитора',
          wrongEn: arrow.wrong,
          betterEn: arrow.better,
          ruleUk: arrow.tail || 'Рекомендоване формулювання з фідбеку',
          drillEn: arrow.better,
        });
      }
    }
  }

  flushCurrentRec();

  // 1. Process explicit Words to learn FIRST (they carry full Ukrainian translations + examples)
  if (wordsSectionLines.length > 0) {
    const singleLineHits = wordsSectionLines.filter(
      (item) =>
        item.line.includes('\t') ||
        item.line.includes('|') ||
        (hasLatin(item.line) && hasCyrillic(item.line))
    ).length;

    if (singleLineHits >= Math.max(1, Math.floor(wordsSectionLines.length * 0.4))) {
      for (const item of wordsSectionLines) {
        pushWord(parseWordsTableRow(item.line, item.subSection));
      }
    } else {
      let idx = 0;
      while (idx < wordsSectionLines.length) {
        const cur = stripMarkdownFormatting(wordsSectionLines[idx].line.replace(/^[-•*]\s+/, ''));
        const next = wordsSectionLines[idx + 1]
          ? stripMarkdownFormatting(wordsSectionLines[idx + 1].line)
          : '';
        const third = wordsSectionLines[idx + 2]
          ? stripMarkdownFormatting(wordsSectionLines[idx + 2].line)
          : '';

        if (hasLatin(cur) && !hasCyrillic(cur) && next && hasCyrillic(next) && !hasLatin(next)) {
          let exampleEn = '';
          let step = 2;
          if (third && hasLatin(third) && !hasCyrillic(third) && third.split(/\s+/).length >= 4) {
            exampleEn = third;
            step = 3;
          }
          pushWord({
            en: cur.trim(),
            uk: next.trim(),
            ipa: '',
            readingUk: '',
            isPhrase: cur.trim().includes(' '),
            reasonUk: 'Зі списку репетитора (Words to learn)',
            ...(exampleEn ? { exampleEn } : {}),
          });
          idx += step;
          continue;
        }
        pushWord(parseWordsTableRow(wordsSectionLines[idx].line, wordsSectionLines[idx].subSection));
        idx += 1;
      }
    }
  } else if (wordsToLearn.length === 0) {
    // Fallback for plain lists without headers
    for (const line of lines) {
      if (/^#{1,6}\s+/.test(line)) continue;
      if (line.includes('→') || line.includes('->')) continue;
      const bankWord = parseWordBankOrListLine(line);
      if (bankWord && !isJunkHeaderTerm(bankWord.en)) {
        pushWord(bankWord);
      }
    }
  }

  // 2. Process "Better" expressions from Words used incorrectly (skipping duplicates of Words to learn)
  for (const entry of pendingBetterExpressions) {
    const candidates = entry.betterRaw
      .split(/\s+\/\s+|\s+or\s+/i)
      .map((c) => stripMarkdownFormatting(c).replace(/^["“«']+|["”»']+$/g, '').trim())
      .filter(
        (c) =>
          c &&
          hasLatin(c) &&
          !hasCyrillic(c) &&
          c.length >= 2 &&
          c.split(/\s+/).length <= 6
      );

    for (const candidate of candidates) {
      pushWord(
        {
          en: candidate,
          uk: '',
          ipa: '',
          readingUk: '',
          isPhrase: candidate.includes(' '),
          reasonUk: `Як краще говорити замість «${entry.wrong}» (${entry.why})`,
          exampleEn: candidate,
        },
        true
      );
    }
  }

  const isWordBank = wordsToLearn.length > 0 && rules.length === 0 && !hasExplicitWordsSection;

  return {
    wordsToLearn,
    rules,
    grammarFocus,
    recommendations,
    hasExplicitWordsSection,
    isWordBank,
    titleHintUk,
  };
}
