import React, { useEffect, useMemo, useRef, useState } from 'react';
import { apiFetch, speakEnglishWord } from '../lib/api.ts';
import {
  getAllAntonymsForWord,
  getAllSynonymsForWord,
  getWordAttemptStats,
  getWordErrorPriorityScore,
  getWordPracticeCategories,
  getWordPracticeCount,
  sortWordsByFrequency,
  type PracticeCategoryFilter,
} from '../lib/wordPracticeHelpers.ts';
import { getWordBaseStatus, saveCurrentWordsAsFirebaseBase } from '../lib/localStore.ts';
import type { SynonymItem, WordItem } from '../types/app.ts';
import {
  AlertTriangle,
  Check,
  Cloud,
  Download,
  Edit3,
  FileUp,
  Filter,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  Upload,
  Volume2,
  X,
} from 'lucide-react';

interface DictionaryViewProps {
  accent: 'US' | 'UK';
  onWordsChanged?: () => void;
}

interface PreviewResponse {
  duplicate: WordItem | null;
  preview: {
    enNormalized: string;
    spellingWarning: string | null;
    translationMatch: boolean;
    suggestedTranslationUk: string | null;
    ipa: string;
    audioUrl: string;
    isIpaAiGenerated: boolean;
    partOfSpeech: string;
    examples: Array<{ en: string; uk: string }>;
    collocations: string[];
    similarMistakes: string[];
    zipfScore: number;
    frequencyLabel: string;
    isNgsl: boolean;
    spokenUsage: string;
    isAiEstimated: boolean;
    register: string;
    dataSource: string;
    suggestedCategories: Array<{ name: string; type: 'тема' | 'тип' | 'рівень' | 'ситуація' }>;
    synonyms: SynonymItem[];
    antonyms?: string[];
  };
}

const TOPICS = [
  'дім', 'їжа', 'покупки', 'робота', 'подорожі', 'здоров’я',
  'емоції', 'стосунки', 'навчання', 'кіно та сценарії', 'йога',
];
const TYPES = ['слово', 'фразове дієслово', 'ідіома', 'сталий вираз', 'розмовна фраза'];
const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1'];
const SITUATIONS = ['привітання', 'прохання', 'згода й незгода', 'телефонна розмова'];
const STATUSES = ['нове', 'не знаю', 'вчу', 'повторюю', 'вивчила', 'знаю'];
const REGISTERS = ['нейтральне', 'розмовне', 'офіційне', 'сленг', 'грубе', 'застаріле'];

const PRACTICE_CATEGORY_CHIPS: Array<{ id: PracticeCategoryFilter; label: string }> = [
  { id: 'all', label: 'Усі категорії' },
  { id: 'phrases', label: 'Фрази й вирази' },
  { id: 'phrasal_verbs', label: 'Фразові дієслова' },
  { id: 'verbs', label: 'Дієслова' },
  { id: 'nouns', label: 'Іменники' },
  { id: 'adjectives', label: 'Прикметники' },
  { id: 'frequent', label: 'Часто вживані' },
];

export const DictionaryView: React.FC<DictionaryViewProps> = ({ accent, onWordsChanged }) => {
  const [wordsList, setWordsList] = useState<WordItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('усі');
  const [topicFilter, setTopicFilter] = useState<string>('усі');
  const [freqFilter, setFreqFilter] = useState<string>('усі');
  const [sortMode, setSortMode] = useState<'default' | 'freq_desc' | 'freq_asc' | 'errors_first' | 'alpha'>('freq_desc');
  const [categoryFilter, setCategoryFilter] = useState<PracticeCategoryFilter>('all');
  const [selectedWord, setSelectedWord] = useState<WordItem | null>(null);
  const [aiAvailable, setAiAvailable] = useState<boolean>(false);
  const [enrichingBatch, setEnrichingBatch] = useState(false);

  // Bulk selection & deletion (immediate, no confirmation prompts)
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [deletingBulk, setDeletingBulk] = useState(false);
  const [clearingAll, setClearingAll] = useState(false);
  const [savingBase, setSavingBase] = useState(false);
  const [baseStatus, setBaseStatus] = useState(() => getWordBaseStatus());
  const autoTranslatedOnceRef = useRef(false);

  // Add / Preview state
  const [showAddModal, setShowAddModal] = useState(false);
  const [enInput, setEnInput] = useState('');
  const [ukInput, setUkInput] = useState('');
  const [whereFound, setWhereFound] = useState('');
  const [previewLoading, setPreviewLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [previewData, setPreviewData] = useState<PreviewResponse | null>(null);
  const [editIpa, setEditIpa] = useState('');
  const [editPartOfSpeech, setEditPartOfSpeech] = useState('');
  const [editRegister, setEditRegister] = useState('нейтральне');
  const [editCats, setEditCats] = useState<Array<{ name: string; type: 'тема' | 'тип' | 'рівень' | 'ситуація' }>>([]);
  const [formError, setFormError] = useState<string | null>(null);

  // Edit existing word modal
  const [editingWord, setEditingWord] = useState<WordItem | null>(null);
  const [editWordEn, setEditWordEn] = useState('');
  const [editWordUk, setEditWordUk] = useState('');
  const [editWordIpa, setEditWordIpa] = useState('');
  const [editWordPos, setEditWordPos] = useState('');
  const [editWordWhere, setEditWordWhere] = useState('');
  const [editWordStatus, setEditWordStatus] = useState('вчу');
  const [editWordRegister, setEditWordRegister] = useState('нейтральне');
  const [editWordCollocations, setEditWordCollocations] = useState('');
  const [editWordAntonyms, setEditWordAntonyms] = useState('');
  const [editWordMistakes, setEditWordMistakes] = useState('');
  const [editWordExampleEn, setEditWordExampleEn] = useState('');
  const [editWordExampleUk, setEditWordExampleUk] = useState('');
  const [editWordCats, setEditWordCats] = useState<Array<{ name: string; type: 'тема' | 'тип' | 'рівень' | 'ситуація' }>>([]);
  const [savingEdit, setSavingEdit] = useState(false);
  const [enrichingEditWord, setEnrichingEditWord] = useState(false);

  // CSV Import modal & MD/TXT upload
  const [showCsvModal, setShowCsvModal] = useState(false);
  const [csvText, setCsvText] = useState('');
  const [csvFeedback, setCsvFeedback] = useState<string | null>(null);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);
  const [importingMd, setImportingMd] = useState(false);
  const [expandingWordId, setExpandingWordId] = useState<number | null>(null);

  // Spoken-English Vocabulary Audit modal
  const [auditOpen, setAuditOpen] = useState(false);
  const [auditLoading, setAuditLoading] = useState(false);
  const [auditApplying, setAuditApplying] = useState(false);
  const [auditItems, setAuditItems] = useState<
    Array<{
      wordId: number;
      en: string;
      uk: string;
      action: 'remove' | 'replace';
      replacementEn?: string;
      replacementUk?: string;
      reasonUk: string;
      source: 'curated' | 'ai' | 'heuristic';
    }>
  >([]);
  const [auditSelectedIds, setAuditSelectedIds] = useState<number[]>([]);
  const [auditMeta, setAuditMeta] = useState<{ totalWords: number; usedAi: boolean } | null>(null);
  const [auditResult, setAuditResult] = useState<{
    removedCount: number;
    replacedCount: number;
    remainingCount: number;
    cleanList: Array<{ id: number; en: string; uk: string }>;
  } | null>(null);

  const loadWords = async () => {
    setLoading(true);
    try {
      const data = await apiFetch<WordItem[]>('/api/words');
      setWordsList(data);
      setSelectedIds((prev) => prev.filter((id) => data.some((w) => w.id === id)));
      setSelectedWord((prev) =>
        prev ? data.find((w) => w.id === prev.id) || null : data[0] || null
      );
      if (
        !autoTranslatedOnceRef.current &&
        data.some((w) => !w.uk || w.uk.trim().toLowerCase() === 'уточнити переклад')
      ) {
        autoTranslatedOnceRef.current = true;
        try {
          const res = await apiFetch<{ updatedCount: number }>('/api/words/auto-translate-missing', {
            method: 'POST',
          });
          if (res.updatedCount > 0) {
            const refreshed = await apiFetch<WordItem[]>('/api/words');
            setWordsList(refreshed);
            setSelectedWord((prev) =>
              prev ? refreshed.find((w) => w.id === prev.id) || null : refreshed[0] || null
            );
            onWordsChanged?.();
          }
        } catch {
          // ignore offline auto-translate failures
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setBaseStatus(getWordBaseStatus());
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadWords();
    apiFetch<{ aiConfigured?: boolean }>('/api/ai/status')
      .then((res) => setAiAvailable(Boolean(res?.aiConfigured)))
      .catch(() => setAiAvailable(false));
  }, []);

  const openEditModal = (word: WordItem) => {
    setEditingWord(word);
    setEditWordEn(word.en);
    setEditWordUk(word.uk);
    setEditWordIpa(word.ipa || '');
    setEditWordPos(word.partOfSpeech || '');
    setEditWordWhere(word.whereFound || '');
    setEditWordStatus(word.status || 'вчу');
    setEditWordRegister(word.register || 'нейтральне');
    setEditWordCollocations((word.collocationsJson || []).join(', '));
    setEditWordAntonyms((word.antonymsJson || []).join(', '));
    setEditWordMistakes((word.similarMistakesJson || []).join('; '));
    setEditWordExampleEn(word.examplesJson?.[0]?.en || '');
    setEditWordExampleUk(word.examplesJson?.[0]?.uk || '');
    setEditWordCats(
      (word.categories || []).map((c) => ({ name: c.name, type: c.type }))
    );
  };

  const handlePreview = async () => {
    if (!enInput.trim()) {
      setFormError('Введіть слово або вираз англійською.');
      return;
    }
    setFormError(null);
    setPreviewLoading(true);
    try {
      const res = await apiFetch<PreviewResponse>('/api/words/preview', {
        method: 'POST',
        body: JSON.stringify({ en: enInput.trim(), uk: ukInput.trim() }),
      });
      setPreviewData(res);
      if (!ukInput.trim() && res.preview.suggestedTranslationUk) {
        setUkInput(res.preview.suggestedTranslationUk);
      }
      setEditIpa(res.preview.ipa || '');
      setEditPartOfSpeech(res.preview.partOfSpeech || '');
      setEditRegister(res.preview.register || 'нейтральне');
      setEditCats(res.preview.suggestedCategories || []);
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'Помилка перевірки');
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleSaveWord = async (allowAppendMeaning = false) => {
    if (!enInput.trim()) {
      setFormError('Введіть слово або вираз англійською.');
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      const p = previewData?.preview;
      await apiFetch('/api/words', {
        method: 'POST',
        body: JSON.stringify({
          en: enInput.trim(),
          uk: ukInput.trim(),
          whereFound: whereFound.trim(),
          ipa: editIpa || p?.ipa || '',
          audioUrl: p?.audioUrl || '',
          partOfSpeech: editPartOfSpeech || p?.partOfSpeech || '',
          examples: p?.examples || [],
          collocations: p?.collocations || [],
          similarMistakes: p?.similarMistakes || [],
          zipfScore: p?.zipfScore ?? null,
          frequencyLabel: p?.frequencyLabel || 'Інколи',
          isNgsl: p?.isNgsl || false,
          spokenUsage: p?.spokenUsage || 'інколи',
          isAiEstimated: p?.isAiEstimated || false,
          isIpaAiGenerated: p?.isIpaAiGenerated || false,
          register: editRegister,
          dataSource: p?.dataSource || 'manual',
          categories: editCats,
          synonyms: p?.synonyms || [],
          antonyms: p?.antonyms || [],
          allowAppendMeaning,
        }),
      });
      setShowAddModal(false);
      setEnInput('');
      setUkInput('');
      setWhereFound('');
      setEditIpa('');
      setEditPartOfSpeech('');
      setPreviewData(null);
      await loadWords();
      onWordsChanged?.();
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'Не вдалося зберегти');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickAddSynonym = async (syn: SynonymItem) => {
    setActionFeedback(null);
    try {
      const prev = await apiFetch<PreviewResponse>('/api/words/preview', {
        method: 'POST',
        body: JSON.stringify({ en: syn.synonymEn, uk: syn.translationUk }),
      });
      await apiFetch('/api/words', {
        method: 'POST',
        body: JSON.stringify({
          en: syn.synonymEn,
          uk: syn.translationUk,
          whereFound: 'Додано із синонімів',
          ...prev.preview,
          categories: prev.preview.suggestedCategories,
        }),
      });
      setActionFeedback(`Слово «${syn.synonymEn}» додано до словника.`);
      await loadWords();
      onWordsChanged?.();
    } catch (err: unknown) {
      setActionFeedback(err instanceof Error ? err.message : 'Помилка додавання синоніма');
    }
  };

  const handleSaveEdit = async () => {
    if (!editingWord || !editWordEn.trim() || !editWordUk.trim()) return;
    setSavingEdit(true);
    try {
      const parsedAntonyms = editWordAntonyms
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const parsedCollocations = editWordCollocations
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const parsedMistakes = editWordMistakes
        .split(';')
        .map((s) => s.trim())
        .filter(Boolean);
      const restExamples = (editingWord.examplesJson || []).slice(1);
      const nextExamples =
        editWordExampleEn.trim()
          ? [{ en: editWordExampleEn.trim(), uk: editWordExampleUk.trim() || editWordUk.trim() }, ...restExamples]
          : editingWord.examplesJson || [];

      await apiFetch(`/api/words/${editingWord.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          en: editWordEn.trim(),
          uk: editWordUk.trim(),
          ipa: editWordIpa.trim(),
          partOfSpeech: editWordPos.trim(),
          whereFound: editWordWhere.trim(),
          status: editWordStatus,
          register: editWordRegister,
          collocationsJson: parsedCollocations,
          antonymsJson: parsedAntonyms,
          similarMistakesJson: parsedMistakes,
          examplesJson: nextExamples,
          categories: editWordCats,
        }),
      });
      setEditingWord(null);
      await loadWords();
      onWordsChanged?.();
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeleteWord = async (id: number) => {
    await apiFetch(`/api/words/${id}`, { method: 'DELETE' });
    setSelectedIds((prev) => prev.filter((itemId) => itemId !== id));
    if (selectedWord?.id === id) setSelectedWord(null);
    await loadWords();
    onWordsChanged?.();
  };

  const handleBulkDeleteSelected = async () => {
    if (selectedIds.length === 0) return;
    setDeletingBulk(true);
    const countToDelete = selectedIds.length;
    try {
      await apiFetch('/api/words/bulk-delete', {
        method: 'POST',
        body: JSON.stringify({ ids: selectedIds }),
      });
      if (selectedWord && selectedIds.includes(selectedWord.id)) {
        setSelectedWord(null);
      }
      setSelectedIds([]);
      setActionFeedback(`Видалено вибраних слів: ${countToDelete}.`);
      await loadWords();
      onWordsChanged?.();
    } finally {
      setDeletingBulk(false);
    }
  };

  const handleClearAllWords = async () => {
    setClearingAll(true);
    try {
      await apiFetch('/api/words/clear', { method: 'DELETE' });
      setSelectedIds([]);
      setSelectedWord(null);
      await loadWords();
      onWordsChanged?.();
    } finally {
      setClearingAll(false);
    }
  };

  const handleExportCsv = async () => {
    const header = 'en,uk,ipa,partOfSpeech,frequencyLabel,register,status,whereFound';
    const rows = wordsList.map((w) =>
      [w.en, w.uk, w.ipa || '', w.partOfSpeech || '', w.frequencyLabel, w.register, w.status, w.whereFound || '']
        .map((v) => `"${String(v).replace(/"/g, '""')}"`)
        .join(',')
    );
    const blob = new Blob([[header, ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'rytm-dnya-dictionary.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportCsv = async () => {
    setCsvFeedback(null);
    try {
      const res = await apiFetch<{ importedCount: number }>('/api/words/import-csv', {
        method: 'POST',
        body: JSON.stringify({ csv: csvText }),
      });
      setCsvFeedback(`Імпортовано слів: ${res.importedCount}`);
      setCsvText('');
      await loadWords();
      onWordsChanged?.();
    } catch (err: unknown) {
      setCsvFeedback(err instanceof Error ? err.message : 'Помилка імпорту');
    }
  };

  const handleImportMdFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportingMd(true);
    setActionFeedback(null);
    try {
      const text = await file.text();
      const res = await apiFetch<{
        foundCount?: number;
        processedCount?: number;
        skippedPreviousCount?: number;
        newProposalsCount?: number;
        allDuplicates?: boolean;
        rules?: Array<unknown>;
      }>('/api/tutor-feedback', {
        method: 'POST',
        body: JSON.stringify({ rawText: text, fileName: file.name }),
      });
      if (res.allDuplicates) {
        setActionFeedback(
          `Файл «${file.name}» уже опрацьовано раніше — усі слова та правила є у базі (дублікати проігноровано).`
        );
      } else {
        const added = res.processedCount ?? 0;
        const skipped = res.skippedPreviousCount ?? 0;
        const rulesCnt = res.rules?.length ?? 0;
        const propsCnt = res.newProposalsCount ?? 0;
        setActionFeedback(
          `Файл «${file.name}»: додано нових слів/виразів: ${added}${
            skipped > 0 ? ` · пропущено повторів: ${skipped}` : ''
          }${rulesCnt > 0 ? ` · правил для повторення: ${rulesCnt}` : ''}${
            propsCnt > 0 ? ` · ідей для нових вправ: ${propsCnt}` : ''
          }.`
        );
      }
      await loadWords();
      onWordsChanged?.();
    } catch (err: unknown) {
      setActionFeedback(
        err instanceof Error ? err.message : 'Не вдалося обробити файл фідбеку / слів.'
      );
    } finally {
      setImportingMd(false);
      e.target.value = '';
    }
  };

  const handleBatchEnrich = async () => {
    setEnrichingBatch(true);
    setActionFeedback(null);
    try {
      const targetIds = selectedIds.length > 0 ? selectedIds : undefined;
      const res = await apiFetch<{ updatedCount: number; usedAi: boolean; message: string }>(
        '/api/words/enrich-batch',
        {
          method: 'POST',
          body: JSON.stringify({ ids: targetIds, mode: 'auto' }),
        }
      );
      setActionFeedback(res.message);
      await loadWords();
      onWordsChanged?.();
    } catch (err: unknown) {
      setActionFeedback(
        err instanceof Error ? err.message : 'Не вдалося перевірити та оновити слова.'
      );
    } finally {
      setEnrichingBatch(false);
    }
  };

  const handleSaveAsFirebaseBase = async () => {
    setSavingBase(true);
    setActionFeedback(null);
    try {
      const res = await saveCurrentWordsAsFirebaseBase();
      setBaseStatus(getWordBaseStatus());
      setActionFeedback(
        `Базу збережено у Firebase: ${res.count} слів зафіксовано як основний словник ✓`
      );
      onWordsChanged?.();
    } catch (err: unknown) {
      setActionFeedback(
        err instanceof Error ? err.message : 'Не вдалося зберегти базу у Firebase.'
      );
    } finally {
      setSavingBase(false);
    }
  };

  const handleExpandWord = async (wordId: number) => {
    setExpandingWordId(wordId);
    setActionFeedback(null);
    try {
      const res = await apiFetch<{
        word: WordItem;
        usedAi: boolean;
        addedSummaryUk: string;
      }>(`/api/words/${wordId}/expand`, {
        method: 'POST',
      });
      if (res.word) {
        setWordsList((prev) => prev.map((w) => (w.id === wordId ? res.word : w)));
        setSelectedWord((prev) => (prev?.id === wordId ? res.word : prev));
        setActionFeedback(res.addedSummaryUk || `Картку «${res.word.en}» розширено.`);
        onWordsChanged?.();
      }
    } catch (err: unknown) {
      setActionFeedback(
        err instanceof Error ? err.message : 'Не вдалося розширити картку слова.'
      );
    } finally {
      setExpandingWordId(null);
    }
  };

  const handleOpenSpokenAudit = async () => {
    setAuditOpen(true);
    setAuditLoading(true);
    setAuditResult(null);
    try {
      const res = await apiFetch<{
        totalWords: number;
        usedAi: boolean;
        items: Array<{
          wordId: number;
          en: string;
          uk: string;
          action: 'remove' | 'replace';
          replacementEn?: string;
          replacementUk?: string;
          reasonUk: string;
          source: 'curated' | 'ai' | 'heuristic';
        }>;
      }>('/api/words/audit-spoken', {
        method: 'POST',
        body: JSON.stringify({ useAi: true }),
      });
      setAuditItems(res.items || []);
      setAuditSelectedIds((res.items || []).map((i) => i.wordId));
      setAuditMeta({ totalWords: res.totalWords, usedAi: res.usedAi });
    } catch (err: unknown) {
      setActionFeedback(
        err instanceof Error ? err.message : 'Не вдалося перевірити розмовність словника.'
      );
      setAuditOpen(false);
    } finally {
      setAuditLoading(false);
    }
  };

  const handleApplySpokenAudit = async () => {
    const selectedSet = new Set(auditSelectedIds);
    const chosen = auditItems.filter((item) => selectedSet.has(item.wordId));
    if (chosen.length === 0) return;

    setAuditApplying(true);
    try {
      const removals = chosen.filter((i) => i.action === 'remove').map((i) => i.wordId);
      const replacements = chosen
        .filter((i) => i.action === 'replace' && i.replacementEn)
        .map((i) => ({
          wordId: i.wordId,
          replacementEn: i.replacementEn!,
          replacementUk: i.replacementUk,
        }));

      const res = await apiFetch<{
        removedCount: number;
        replacedCount: number;
        remainingCount: number;
        words: Array<{ id: number; en: string; uk: string }>;
      }>('/api/words/apply-spoken-audit', {
        method: 'POST',
        body: JSON.stringify({ removals, replacements }),
      });

      setAuditResult({
        removedCount: res.removedCount,
        replacedCount: res.replacedCount,
        remainingCount: res.remainingCount,
        cleanList: res.words || [],
      });
      setActionFeedback(
        `Розмовне очищення застосовано: видалено ${res.removedCount}, замінено на розмовні вирази ${res.replacedCount}. Залишилось у словнику: ${res.remainingCount}.`
      );
      await loadWords();
      onWordsChanged?.();
    } catch (err: unknown) {
      setActionFeedback(
        err instanceof Error ? err.message : 'Не вдалося застосувати розмовне очищення.'
      );
    } finally {
      setAuditApplying(false);
    }
  };

  const handleEnrichSingleEdit = async () => {
    if (!editWordEn.trim()) return;
    setEnrichingEditWord(true);
    try {
      const res = await apiFetch<PreviewResponse>('/api/words/preview', {
        method: 'POST',
        body: JSON.stringify({ en: editWordEn.trim(), uk: editWordUk.trim() }),
      });
      const p = res.preview;
      if (p.ipa) setEditWordIpa(p.ipa);
      if (p.partOfSpeech) setEditWordPos(p.partOfSpeech);
      if (p.register) setEditWordRegister(p.register);
      if (!editWordUk.trim() && p.suggestedTranslationUk) {
        setEditWordUk(p.suggestedTranslationUk);
      }
      if (p.collocations.length > 0 && !editWordCollocations.trim()) {
        setEditWordCollocations(p.collocations.join(', '));
      }
      if (p.antonyms && p.antonyms.length > 0 && !editWordAntonyms.trim()) {
        setEditWordAntonyms(p.antonyms.join(', '));
      }
      if (p.similarMistakes.length > 0 && !editWordMistakes.trim()) {
        setEditWordMistakes(p.similarMistakes.join('; '));
      }
      if (p.examples[0] && !editWordExampleEn.trim()) {
        setEditWordExampleEn(p.examples[0].en);
        setEditWordExampleUk(p.examples[0].uk || editWordUk.trim());
      }
      if (p.suggestedCategories?.length) {
        setEditWordCats(p.suggestedCategories);
      }
    } finally {
      setEnrichingEditWord(false);
    }
  };

  const filtered = useMemo(() => {
    const base = wordsList.filter((w) => {
      const q = search.trim().toLowerCase();
      const matchQuery =
        !q ||
        w.en.toLowerCase().includes(q) ||
        w.uk.toLowerCase().includes(q) ||
        (w.whereFound || '').toLowerCase().includes(q);
      const matchStatus =
        statusFilter === 'усі' ||
        (statusFilter === 'перевірити' ? w.needsReview : w.status === statusFilter);
      const matchTopic =
        topicFilter === 'усі' ||
        (w.categories || []).some((c) => c.name === topicFilter);
      const matchFreq =
        freqFilter === 'усі' || w.frequencyLabel === freqFilter;
      const matchPracticeCat =
        categoryFilter === 'all' ||
        getWordPracticeCategories(w).includes(categoryFilter);
      return matchQuery && matchStatus && matchTopic && matchFreq && matchPracticeCat;
    });

    if (sortMode === 'freq_desc') return sortWordsByFrequency(base, 'desc');
    if (sortMode === 'freq_asc') return sortWordsByFrequency(base, 'asc');
    if (sortMode === 'errors_first') {
      return [...base].sort((a, b) => getWordErrorPriorityScore(b) - getWordErrorPriorityScore(a));
    }
    if (sortMode === 'alpha') {
      return [...base].sort((a, b) => a.en.localeCompare(b.en));
    }
    return base;
  }, [wordsList, search, statusFilter, topicFilter, freqFilter, categoryFilter, sortMode]);

  const selectedIdSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const allFilteredSelected =
    filtered.length > 0 && filtered.every((w) => selectedIdSet.has(w.id));

  const toggleSelectWordId = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAllFiltered = () => {
    if (filtered.length === 0) return;
    const filteredIds = filtered.map((w) => w.id);
    if (allFilteredSelected) {
      const filteredSet = new Set(filteredIds);
      setSelectedIds((prev) => prev.filter((id) => !filteredSet.has(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...filteredIds])));
    }
  };

  const toggleCat = (
    list: Array<{ name: string; type: 'тема' | 'тип' | 'рівень' | 'ситуація' }>,
    setter: (next: Array<{ name: string; type: 'тема' | 'тип' | 'рівень' | 'ситуація' }>) => void,
    name: string,
    type: 'тема' | 'тип' | 'рівень' | 'ситуація'
  ) => {
    const exists = list.some((c) => c.name === name && c.type === type);
    if (exists) {
      setter(list.filter((c) => !(c.name === name && c.type === type)));
    } else {
      setter([...list, { name, type }]);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Toolbar */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5 space-y-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-50">Словник</h1>
            <p className="mt-1 text-sm text-slate-400 tabular-nums">
              Усього слів і виразів: {wordsList.length} · Показано: {filtered.length} · Вимова: {accent} (англійська IPA)
              {baseStatus.baseLockedAt && baseStatus.baseWordsCount === wordsList.length
                ? ' · База зафіксована у Firebase ✓'
                : ''}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={savingBase || wordsList.length === 0}
              onClick={() => void handleSaveAsFirebaseBase()}
              title="Зафіксувати поточний список слів у Firebase як основну базу без повернення видалених слів"
              className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-emerald-600/80 bg-emerald-950/50 px-3.5 py-2 text-xs font-semibold text-emerald-200 transition-colors hover:bg-emerald-900/60 disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <Cloud className="h-4 w-4" />
              {savingBase
                ? 'Збереження бази...'
                : `Зберегти як базу (${wordsList.length})`}
            </button>
            <button
              onClick={() => setShowAddModal(true)}
              className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-600 whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4" />
              Додати слово / вираз
            </button>
            <label className="min-h-[44px] inline-flex cursor-pointer items-center gap-2 rounded-xl border border-emerald-700/70 bg-emerald-950/30 px-3.5 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-950/60 whitespace-nowrap shrink-0">
              <FileUp className="h-4 w-4" />
              {importingMd ? 'Обробка файлу...' : 'Завантажити .md / .txt'}
              <input
                type="file"
                accept=".md,.txt,text/markdown,text/plain"
                disabled={importingMd}
                onChange={handleImportMdFile}
                className="sr-only"
              />
            </label>
            <button
              type="button"
              onClick={handleBatchEnrich}
              disabled={enrichingBatch || wordsList.length === 0}
              title={
                aiAvailable
                  ? 'ШІ Gemini перевірить правопис, згрупує за темами, визначить частотність, додасть синоніми, антоніми й IPA'
                  : 'Оновити частотність щоденної мови, групи, синоніми та словникову IPA'
              }
              className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-emerald-700/70 bg-emerald-950/30 px-3.5 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-950/60 disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <Sparkles className="h-4 w-4" />
              {enrichingBatch
                ? 'Перевіряю й групую...'
                : selectedIds.length > 0
                  ? `Перевірити й згрупувати (${selectedIds.length})`
                  : aiAvailable
                    ? 'Перевірити й згрупувати (ШІ)'
                    : 'Групувати + IPA й частота'}
            </button>
            <button
              type="button"
              onClick={() => void handleOpenSpokenAudit()}
              disabled={wordsList.length === 0}
              title="Знайти рідковживані, казкові або книжні слова та замінити на розмовні відповідники"
              className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-amber-700/70 bg-amber-950/30 px-3.5 py-2 text-xs font-semibold text-amber-200 hover:bg-amber-950/60 disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <Filter className="h-4 w-4" />
              Розмовна перевірка
            </button>
            <button
              onClick={handleExportCsv}
              className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <Download className="h-4 w-4" />
              Експорт CSV
            </button>
            <button
              onClick={() => setShowCsvModal(true)}
              className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <Upload className="h-4 w-4" />
              Імпорт CSV
            </button>
            {selectedIds.length > 0 && (
              <button
                type="button"
                disabled={deletingBulk}
                onClick={handleBulkDeleteSelected}
                className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-rose-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-600 disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                <Trash2 className="h-4 w-4" />
                {deletingBulk ? 'Видалення...' : `Видалити вибрані (${selectedIds.length})`}
              </button>
            )}
            {wordsList.length > 0 && (
              <button
                type="button"
                disabled={clearingAll}
                onClick={handleClearAllWords}
                className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-rose-900/70 px-3.5 py-2 text-xs font-medium text-rose-400 hover:bg-rose-950/40 disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                <Trash2 className="h-4 w-4" />
                {clearingAll ? 'Очищення...' : 'Очистити словник'}
              </button>
            )}
          </div>
        </div>

        {actionFeedback && (
          <div className="rounded-xl border border-emerald-900 bg-emerald-950/40 px-4 py-2.5 text-xs font-medium text-emerald-300">
            {actionFeedback}
          </div>
        )}

        {/* Search & Status Filters */}
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Пошук за словом, фразою, перекладом або джерелом..."
              className="min-h-[44px] w-full rounded-xl border border-slate-700 bg-slate-950 pl-10 pr-4 text-sm text-slate-100 placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-slate-800/80 p-1">
            {['усі', ...STATUSES, 'перевірити'].map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-medium capitalize transition-colors whitespace-nowrap shrink-0 ${
                  statusFilter === st
                    ? 'bg-slate-900 text-slate-100'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <select
            value={sortMode}
            onChange={(e) =>
              setSortMode(e.target.value as 'default' | 'freq_desc' | 'freq_asc' | 'errors_first' | 'alpha')
            }
            aria-label="Сортування слів"
            className="min-h-[44px] rounded-xl border border-slate-700 bg-slate-950 px-3 text-xs sm:text-sm text-slate-200"
          >
            <option value="freq_desc">Від найчастіших у мові → найрідкісніших</option>
            <option value="freq_asc">Від найрідкісніших → найчастіших</option>
            <option value="errors_first">Спочатку проблемні / з помилками</option>
            <option value="default">За датою додавання</option>
            <option value="alpha">За алфавітом (A → Z)</option>
          </select>

          <select
            value={freqFilter}
            onChange={(e) => setFreqFilter(e.target.value)}
            aria-label="Фільтр за частотністю"
            className="min-h-[44px] rounded-xl border border-slate-700 bg-slate-950 px-3 text-xs sm:text-sm text-slate-200"
          >
            <option value="усі">Уся частотність</option>
            <option value="Дуже часто">Дуже часто (щоденна мова)</option>
            <option value="Часто">Часто</option>
            <option value="Інколи">Інколи</option>
            <option value="Рідко">Рідко (книжні / специфічні)</option>
          </select>

          <select
            value={topicFilter}
            onChange={(e) => setTopicFilter(e.target.value)}
            className="min-h-[44px] rounded-xl border border-slate-700 bg-slate-950 px-3 text-xs sm:text-sm text-slate-200"
          >
            <option value="усі">Усі теми / теги</option>
            {TOPICS.map((t) => (
              <option key={t} value={t}>
                Тема: {t}
              </option>
            ))}
            {TYPES.map((t) => (
              <option key={t} value={t}>
                Тип: {t}
              </option>
            ))}
            {LEVELS.map((l) => (
              <option key={l} value={l}>
                Рівень: {l}
              </option>
            ))}
          </select>
        </div>

        {/* Category Filter Strip (Phrases, Phrasal Verbs, Verbs, Nouns, Adjectives, Frequent) */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          {PRACTICE_CATEGORY_CHIPS.map((chip) => {
            const count =
              chip.id === 'all'
                ? wordsList.length
                : wordsList.filter((w) => getWordPracticeCategories(w).includes(chip.id)).length;
            return (
              <button
                key={chip.id}
                type="button"
                onClick={() => setCategoryFilter(chip.id)}
                className={`min-h-[34px] rounded-xl px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                  categoryFilter === chip.id
                    ? 'bg-emerald-700 text-white'
                    : 'border border-slate-800 bg-slate-950/60 text-slate-300 hover:bg-slate-800'
                }`}
              >
                {chip.label} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Split: Word List + Word Detail */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-6 rounded-2xl border border-slate-800 bg-slate-900 overflow-hidden">
          {loading ? (
            <div className="p-8 text-center text-sm text-slate-400">Завантаження словника...</div>
          ) : filtered.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-400">
              Немає слів за вибраними фільтрами. Натисніть «Додати слово / вираз» або завантажте фідбек репетитора.
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-950/70 px-4 sm:px-5 py-3">
                <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={allFilteredSelected}
                    onChange={toggleSelectAllFiltered}
                    className="h-4 w-4 rounded border-slate-600 bg-slate-900 text-rose-600 focus:ring-rose-500 cursor-pointer"
                  />
                  <span className="text-xs font-semibold text-slate-200">
                    {allFilteredSelected
                      ? `Зняти вибір (${filtered.length})`
                      : `Вибрати всі (${filtered.length})`}
                  </span>
                </label>

                {selectedIds.length > 0 ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={deletingBulk}
                      onClick={handleBulkDeleteSelected}
                      className="min-h-[34px] inline-flex items-center gap-1.5 rounded-lg bg-rose-700 px-3 py-1 text-xs font-semibold text-white hover:bg-rose-600 disabled:opacity-60"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      {deletingBulk
                        ? 'Видалення...'
                        : `Видалити вибрані (${selectedIds.length})`}
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedIds([])}
                      className="min-h-[34px] rounded-lg border border-slate-700 px-2.5 py-1 text-xs text-slate-300 hover:bg-slate-800"
                    >
                      Скинути
                    </button>
                  </div>
                ) : (
                  <span className="text-xs text-slate-400">
                    Познач галочками кілька слів для масового видалення
                  </span>
                )}
              </div>

              <ul className="divide-y divide-slate-800">
                {filtered.map((w) => {
                  const isChecked = selectedIdSet.has(w.id);
                  return (
                    <li
                      key={w.id}
                      className={`px-4 sm:px-5 py-4 transition-colors hover:bg-slate-800/50 ${
                        isChecked
                          ? 'bg-rose-950/25 ring-1 ring-inset ring-rose-500/40'
                          : selectedWord?.id === w.id
                            ? 'bg-slate-800/70'
                            : ''
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <label
                          onClick={(e) => e.stopPropagation()}
                          className="min-h-[36px] min-w-[28px] flex items-start justify-center pt-1 cursor-pointer shrink-0"
                          title="Вибрати слово для видалення"
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => toggleSelectWordId(w.id)}
                            aria-label={`Вибрати ${w.en} для видалення`}
                            className="h-4 w-4 rounded border-slate-600 bg-slate-950 text-rose-600 focus:ring-rose-500 cursor-pointer"
                          />
                        </label>

                        <button
                          type="button"
                          onClick={() => setSelectedWord(w)}
                          className="min-w-0 flex-1 text-left"
                        >
                          <div className="space-y-1">
                            <p className="text-base font-semibold text-slate-100 leading-snug break-words">
                              {w.en}
                            </p>
                            {w.ipa && (
                              <p className="font-mono-script text-xs text-emerald-400">
                                {w.ipa}
                              </p>
                            )}
                          </div>
                          <p className="mt-1.5 text-sm text-slate-300 leading-snug break-words">
                            {w.uk}
                          </p>
                          <p className="mt-1 text-xs text-slate-400 tabular-nums">
                            {w.partOfSpeech ? `${w.partOfSpeech} · ` : ''}
                            {w.frequencyLabel}
                            {typeof w.zipfScore === 'number' ? ` (${w.zipfScore.toFixed(1)})` : ''}
                            {' · '}
                            {w.register} · {w.status}
                            {(() => {
                              const reps = getWordPracticeCount(w);
                              const st = getWordAttemptStats(w);
                              return (
                                <>
                                  {' · '}
                                  <span className={reps === 0 ? 'text-amber-300 font-medium' : 'text-slate-300'}>
                                    {reps === 0 ? '0 повторень' : `Повторень: ${reps}×`}
                                  </span>
                                  {st.correctCount + st.wrongCount > 0
                                    ? ` (✓${st.correctCount} ✗${st.wrongCount})`
                                    : ''}
                                </>
                              );
                            })()}
                            {w.needsReview ? ' · перевірити переклад' : ''}
                          </p>
                        </button>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => speakEnglishWord(w.en, accent, w.audioUrl)}
                            className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl text-slate-400 hover:bg-slate-700 hover:text-slate-100"
                            aria-label={`Озвучити ${w.en}`}
                            title="Озвучити"
                          >
                            <Volume2 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(w)}
                            className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl text-slate-300 hover:bg-slate-700 hover:text-emerald-300"
                            aria-label={`Редагувати ${w.en}`}
                            title="Редагувати"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteWord(w.id)}
                            className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl text-rose-400 hover:bg-rose-950/60"
                            aria-label={`Видалити ${w.en}`}
                            title="Видалити"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </div>

        {/* Selected Word Full Card */}
        <div className="lg:col-span-6">
          {selectedWord ? (
            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-6 space-y-5">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-3 flex-wrap">
                    <h2 className="text-2xl font-bold text-slate-50 break-words">
                      {selectedWord.en}
                    </h2>
                    <button
                      onClick={() =>
                        speakEnglishWord(selectedWord.en, accent, selectedWord.audioUrl)
                      }
                      className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl border border-slate-700 text-slate-200 hover:bg-slate-800"
                      aria-label="Прослухати вимову"
                    >
                      <Volume2 className="h-4 w-4" />
                    </button>
                  </div>
                  <p className="mt-1.5 font-mono-script text-sm text-emerald-400">
                    {selectedWord.ipa || 'IPA не вказано'}
                    {selectedWord.isIpaAiGenerated && ' (згенеровано, перевірте)'}
                    {selectedWord.partOfSpeech && (
                      <span className="font-sans text-xs text-slate-400">
                        {' '}· {selectedWord.partOfSpeech}
                      </span>
                    )}
                  </p>
                  <p className="mt-2.5 text-lg font-medium text-slate-100 leading-snug">
                    {selectedWord.uk}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={expandingWordId === selectedWord.id}
                    onClick={() => void handleExpandWord(selectedWord.id)}
                    title="Знайти більше синонімів, антонімів, прикладів, словосполучень і транскрипцію IPA"
                    className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-emerald-700/70 bg-emerald-950/30 px-3 text-xs font-semibold text-emerald-300 hover:bg-emerald-950/60 disabled:opacity-50"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    {expandingWordId === selectedWord.id ? 'Розширюю...' : 'Розширити картку'}
                  </button>
                  <button
                    onClick={() => openEditModal(selectedWord)}
                    className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-slate-700 px-3 text-xs font-medium text-slate-200 hover:bg-slate-800"
                    aria-label="Редагувати"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    Редагувати
                  </button>
                  <button
                    onClick={() => handleDeleteWord(selectedWord.id)}
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-slate-700 text-rose-400 hover:bg-rose-950/50"
                    aria-label="Видалити"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Frequency & Register Metadata */}
              <div className="border-t border-slate-800 pt-4 text-xs leading-relaxed text-slate-300 space-y-1">
                <p>
                  Частотність: <strong className="text-slate-100">{selectedWord.frequencyLabel}</strong>
                  {selectedWord.zipfScore ? ` (Zipf ${selectedWord.zipfScore})` : ''}
                  {selectedWord.isAiEstimated && ' · орієнтовно'}
                  {selectedWord.isNgsl && ' · базове слово (NGSL 1.2)'}
                </p>
                <p>
                  У розмові: <strong className="text-slate-100">{selectedWord.spokenUsage}</strong> · Регістр:{' '}
                  <strong className="text-slate-100">{selectedWord.register}</strong> · Стан:{' '}
                  <strong className="text-slate-100">{selectedWord.status}</strong>
                </p>
                {(() => {
                  const reps = getWordPracticeCount(selectedWord);
                  const st = getWordAttemptStats(selectedWord);
                  return (
                    <p className="tabular-nums">
                      Повторень:{' '}
                      <strong className={reps === 0 ? 'text-amber-300' : 'text-slate-100'}>
                        {reps === 0 ? '0 (у пріоритеті на вправи)' : `${reps}×`}
                      </strong>
                      {' · '}
                      <strong className="text-emerald-400">✓ {st.correctCount} правильно</strong> ·{' '}
                      <strong className="text-rose-400">✗ {st.wrongCount} помилок</strong>
                      {st.lastOk !== null &&
                        ` · Остання відповідь: ${st.lastOk ? 'правильно' : 'помилка'}`}
                    </p>
                  );
                })()}
                {selectedWord.whereFound && <p>Де зустріла: {selectedWord.whereFound}</p>}
                {selectedWord.categories && selectedWord.categories.length > 0 && (
                  <p>
                    Категорії:{' '}
                    {selectedWord.categories.map((c) => `${c.name} (${c.type})`).join(' · ')}
                  </p>
                )}
              </div>

              {/* Examples */}
              {selectedWord.examplesJson && selectedWord.examplesJson.length > 0 && (
                <div className="border-t border-slate-800 pt-4">
                  <h3 className="text-xs font-semibold text-slate-400">Приклади вживання</h3>
                  <ul className="mt-2.5 space-y-2.5">
                    {selectedWord.examplesJson.map((ex, i) => (
                      <li key={i} className="text-sm">
                        <p className="font-medium text-slate-100">{ex.en}</p>
                        <p className="text-slate-400">{ex.uk}</p>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Collocations, Antonyms & Similar Mistakes */}
              {(() => {
                const mergedAntonyms = getAllAntonymsForWord(selectedWord);
                const hasAnyMeta =
                  (selectedWord.collocationsJson?.length ?? 0) > 0 ||
                  mergedAntonyms.length > 0 ||
                  (selectedWord.similarMistakesJson?.length ?? 0) > 0;
                if (!hasAnyMeta) return null;
                return (
                  <div className="border-t border-slate-800 pt-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                    {selectedWord.collocationsJson && selectedWord.collocationsJson.length > 0 && (
                      <div>
                        <h3 className="text-xs font-semibold text-slate-400">Типові словосполучення</h3>
                        <p className="mt-1.5 text-slate-300">
                          {selectedWord.collocationsJson.join(' · ')}
                        </p>
                      </div>
                    )}
                    {mergedAntonyms.length > 0 && (
                      <div>
                        <h3 className="text-xs font-semibold text-slate-400">
                          Антоніми ({mergedAntonyms.length})
                        </h3>
                        <p className="mt-1.5 text-slate-300">
                          {mergedAntonyms.join(' · ')}
                        </p>
                      </div>
                    )}
                    {selectedWord.similarMistakesJson && selectedWord.similarMistakesJson.length > 0 && (
                      <div className="sm:col-span-2">
                        <h3 className="text-xs font-semibold text-slate-400">Схожі помилки / плутанина</h3>
                        <p className="mt-1.5 text-slate-300">
                          {selectedWord.similarMistakesJson.join(' · ')}
                        </p>
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Synonyms Table */}
              {(() => {
                const mergedSynonyms = getAllSynonymsForWord(selectedWord);
                return (
                  <div className="border-t border-slate-800 pt-4">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xs font-semibold text-slate-400">
                        Синоніми та відтінки значення ({mergedSynonyms.length})
                      </h3>
                      {mergedSynonyms.length < 3 && (
                        <button
                          type="button"
                          disabled={expandingWordId === selectedWord.id}
                          onClick={() => void handleExpandWord(selectedWord.id)}
                          className="text-xs font-semibold text-emerald-400 hover:underline disabled:opacity-50"
                        >
                          {expandingWordId === selectedWord.id ? 'Шукаю...' : '+ Знайти більше синонімів і прикладів'}
                        </button>
                      )}
                    </div>
                    {mergedSynonyms.length > 0 ? (
                      <div className="mt-2.5 overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead>
                            <tr className="border-b border-slate-800 text-slate-400">
                              <th className="py-2 pr-3 font-medium">Синонім</th>
                              <th className="py-2 pr-3 font-medium">Переклад</th>
                              <th className="py-2 pr-3 font-medium">Як часто</th>
                              <th className="py-2 pr-3 font-medium">Коли вживати</th>
                              <th className="py-2 font-medium">Дія</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-800">
                            {mergedSynonyms.map((s, idx) => (
                              <tr key={idx}>
                                <td className="py-2.5 pr-3 font-semibold text-slate-100">{s.synonymEn}</td>
                                <td className="py-2.5 pr-3 text-slate-300">{s.translationUk || '—'}</td>
                                <td className="py-2.5 pr-3 text-slate-400">{s.frequencyLabel || 'Часто'}</td>
                                <td className="py-2.5 pr-3 text-slate-400">{s.nuanceUk || 'Синонім у контексті'}</td>
                                <td className="py-2.5">
                                  <button
                                    onClick={() => handleQuickAddSynonym(s)}
                                    className="min-h-[34px] rounded-lg border border-slate-700 px-2.5 py-1 text-xs font-medium text-emerald-400 hover:bg-emerald-950/40 whitespace-nowrap"
                                  >
                                    + Вчити
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <p className="mt-2 text-xs text-slate-400">
                        Натисни «Розширити картку», щоб автоматично підібрати синоніми, антоніми, IPA й приклади.
                      </p>
                    )}
                    {actionFeedback && (
                      <p className="mt-2.5 text-xs font-medium text-emerald-400">{actionFeedback}</p>
                    )}
                  </div>
                );
              })()}
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-8 text-center text-sm text-slate-400">
              Виберіть слово чи вираз ліворуч, щоб побачити англійську IPA-транскрипцію, частотність, приклади та синоніми.
            </div>
          )}
        </div>
      </div>

      {/* Add Word Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 p-0 sm:p-4 backdrop-blur-sm">
          <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl sm:rounded-2xl border border-slate-800 bg-slate-900 p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-slate-50">Додати слово чи вираз</h2>
              <button
                onClick={() => setShowAddModal(false)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-300">Англійською *</label>
                <input
                  type="text"
                  value={enInput}
                  onChange={(e) => setEnInput(e.target.value)}
                  placeholder="Напр.: get rid of"
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 text-sm text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300">
                  Українською (знайдеться автоматично, якщо порожньо)
                </label>
                <input
                  type="text"
                  value={ukInput}
                  onChange={(e) => setUkInput(e.target.value)}
                  placeholder="Напр.: позбутися чогось"
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 text-sm text-slate-100"
                />
              </div>
            </div>

            <div className="mt-4">
              <label className="block text-xs font-medium text-slate-300">
                Де зустріла (за бажанням)
              </label>
              <input
                type="text"
                value={whereFound}
                onChange={(e) => setWhereFound(e.target.value)}
                placeholder="Книга, фільм, подкаст, урок з репетитором..."
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 text-sm text-slate-100"
              />
            </div>

            {formError && (
              <p className="mt-4 rounded-xl border border-rose-900 bg-rose-950/60 px-4 py-2.5 text-xs text-rose-200">
                {formError}
              </p>
            )}

            <div className="mt-5 flex flex-wrap gap-3">
              <button
                onClick={handlePreview}
                disabled={previewLoading}
                className="min-h-[44px] rounded-xl bg-slate-100 px-5 py-2.5 text-sm font-medium text-slate-900 hover:bg-slate-200 disabled:opacity-60"
              >
                {previewLoading ? 'Аналізую...' : 'Перевірити та заповнити IPA / приклади'}
              </button>
              <button
                onClick={() => handleSaveWord(false)}
                disabled={saving}
                className="min-h-[44px] rounded-xl border border-slate-700 px-4 py-2.5 text-sm font-medium text-slate-200 hover:bg-slate-800"
              >
                Зберегти вручну одразу
              </button>
            </div>

            {previewData && (
              <div className="mt-6 space-y-4 border-t border-slate-800 pt-5">
                {previewData.duplicate && (
                  <div className="rounded-xl border border-amber-800 bg-amber-950/50 p-4 text-xs text-amber-100">
                    <p className="font-semibold flex items-center gap-2">
                      <AlertTriangle className="h-4 w-4" />
                      Слово «{previewData.duplicate.en}» вже є у словнику ({previewData.duplicate.uk}).
                    </p>
                    <button
                      onClick={() => handleSaveWord(true)}
                      className="mt-2 min-h-[36px] rounded-lg bg-amber-700 px-3 py-1 text-xs font-medium text-white"
                    >
                      Додати як нове значення до наявного
                    </button>
                  </div>
                )}

                {previewData.preview.spellingWarning && (
                  <div className="rounded-xl border border-amber-800 bg-amber-950/50 p-3 text-xs text-amber-100">
                    Правопис: {previewData.preview.spellingWarning} · Можливий варіант:{' '}
                    <button
                      onClick={() => setEnInput(previewData.preview.enNormalized)}
                      className="underline font-semibold"
                    >
                      {previewData.preview.enNormalized}
                    </button>
                  </div>
                )}

                {!previewData.preview.translationMatch &&
                  previewData.preview.suggestedTranslationUk && (
                    <div className="rounded-xl border border-amber-800 bg-amber-950/50 p-3 text-xs text-amber-100">
                      Сумнівний переклад — пропонований варіант:{' '}
                      <strong>{previewData.preview.suggestedTranslationUk}</strong>{' '}
                      <button
                        onClick={() => setUkInput(previewData.preview.suggestedTranslationUk || ukInput)}
                        className="ml-2 underline font-semibold"
                      >
                        Прийняти варіант
                      </button>
                    </div>
                  )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs text-slate-400">
                      Англійська IPA {previewData.preview.isIpaAiGenerated ? '(авто)' : ''}
                    </label>
                    <input
                      type="text"
                      value={editIpa}
                      onChange={(e) => setEditIpa(e.target.value)}
                      className="mt-1 min-h-[40px] w-full rounded-xl border border-slate-700 bg-slate-950 px-3 font-mono-script text-xs text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400">Частина мови</label>
                    <input
                      type="text"
                      value={editPartOfSpeech}
                      onChange={(e) => setEditPartOfSpeech(e.target.value)}
                      className="mt-1 min-h-[40px] w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-xs text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400">Регістр</label>
                    <select
                      value={editRegister}
                      onChange={(e) => setEditRegister(e.target.value)}
                      className="mt-1 min-h-[40px] w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-xs text-slate-100"
                    >
                      {REGISTERS.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="text-xs text-slate-300">
                  Частотність: <strong>{previewData.preview.frequencyLabel}</strong> (Zipf{' '}
                  {previewData.preview.zipfScore}
                  {previewData.preview.isAiEstimated ? ', орієнтовно' : ''})
                  {previewData.preview.isNgsl ? ' · базове слово (NGSL 1.2)' : ''} · У розмові:{' '}
                  <strong>{previewData.preview.spokenUsage}</strong>
                </div>

                {/* Editable Categories */}
                <div>
                  <p className="text-xs font-medium text-slate-400 mb-2">
                    Категорії (можна виправити перед збереженням):
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {TOPICS.map((t) => {
                      const active = editCats.some((c) => c.name === t && c.type === 'тема');
                      return (
                        <button
                          key={t}
                          type="button"
                          onClick={() => toggleCat(editCats, setEditCats, t, 'тема')}
                          className={`min-h-[32px] rounded-lg px-2.5 py-1 text-xs transition-colors ${
                            active
                              ? 'bg-emerald-700 text-white'
                              : 'bg-slate-800 text-slate-300'
                          }`}
                        >
                          {t}
                        </button>
                      );
                    })}
                    {SITUATIONS.map((s) => {
                      const active = editCats.some((c) => c.name === s && c.type === 'ситуація');
                      return (
                        <button
                          key={s}
                          type="button"
                          onClick={() => toggleCat(editCats, setEditCats, s, 'ситуація')}
                          className={`min-h-[32px] rounded-lg px-2.5 py-1 text-xs transition-colors ${
                            active
                              ? 'bg-slate-100 text-slate-900'
                              : 'bg-slate-800 text-slate-300'
                          }`}
                        >
                          {s}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <button
                  onClick={() => handleSaveWord(false)}
                  disabled={saving || Boolean(previewData.duplicate)}
                  className="w-full min-h-[48px] rounded-xl bg-emerald-700 py-3 text-sm font-semibold text-white hover:bg-emerald-600 disabled:opacity-50"
                >
                  {saving ? 'Збереження...' : 'Зберегти у словник'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Edit Existing Word Modal */}
      {editingWord && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 p-0 sm:p-4 backdrop-blur-sm">
          <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-t-3xl sm:rounded-2xl border border-slate-800 bg-slate-900 p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-slate-50">Редагувати слово або вираз</h2>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={enrichingEditWord}
                  onClick={handleEnrichSingleEdit}
                  className="min-h-[36px] inline-flex items-center gap-1.5 rounded-xl border border-emerald-700/70 bg-emerald-950/30 px-3 text-xs font-semibold text-emerald-300 hover:bg-emerald-950/60 disabled:opacity-50"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {enrichingEditWord ? 'Оновлення...' : 'Перевірити IPA й групу'}
                </button>
                <button
                  onClick={() => setEditingWord(null)}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:bg-slate-800"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-slate-400">Англійською *</label>
                <input
                  value={editWordEn}
                  onChange={(e) => setEditWordEn(e.target.value)}
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-sm text-slate-100"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400">Українською *</label>
                <input
                  value={editWordUk}
                  onChange={(e) => setEditWordUk(e.target.value)}
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-sm text-slate-100"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="text-xs text-slate-400">Англійська IPA</label>
                <input
                  value={editWordIpa}
                  onChange={(e) => setEditWordIpa(e.target.value)}
                  placeholder="/.../"
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-700 bg-slate-950 px-3 font-mono-script text-xs text-emerald-300"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400">Частина мови / тип</label>
                <input
                  value={editWordPos}
                  onChange={(e) => setEditWordPos(e.target.value)}
                  placeholder="фразове дієслово, іменник..."
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-xs text-slate-100"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400">Стан</label>
                <select
                  value={editWordStatus}
                  onChange={(e) => setEditWordStatus(e.target.value)}
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-xs text-slate-100"
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-slate-400">Регістр</label>
                <select
                  value={editWordRegister}
                  onChange={(e) => setEditWordRegister(e.target.value)}
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-xs text-slate-100"
                >
                  {REGISTERS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs text-slate-400">Де зустріла / джерело</label>
                <input
                  value={editWordWhere}
                  onChange={(e) => setEditWordWhere(e.target.value)}
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-xs text-slate-100"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-slate-400">Приклад речення (EN)</label>
                <input
                  value={editWordExampleEn}
                  onChange={(e) => setEditWordExampleEn(e.target.value)}
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-xs text-slate-100"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400">Переклад прикладу (UK)</label>
                <input
                  value={editWordExampleUk}
                  onChange={(e) => setEditWordExampleUk(e.target.value)}
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-xs text-slate-100"
                />
              </div>
            </div>

            <div>
              <label className="text-xs text-slate-400">Словосполучення (через кому)</label>
              <input
                value={editWordCollocations}
                onChange={(e) => setEditWordCollocations(e.target.value)}
                className="mt-1 min-h-[40px] w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-xs text-slate-100"
              />
            </div>

            <div>
              <label className="text-xs text-slate-400">Антоніми (через кому)</label>
              <input
                value={editWordAntonyms}
                onChange={(e) => setEditWordAntonyms(e.target.value)}
                placeholder="Напр.: fragile, temporary"
                className="mt-1 min-h-[40px] w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-xs text-slate-100"
              />
            </div>

            <div>
              <label className="text-xs text-slate-400">Типові помилки / пояснення (через ;)</label>
              <input
                value={editWordMistakes}
                onChange={(e) => setEditWordMistakes(e.target.value)}
                className="mt-1 min-h-[40px] w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-xs text-slate-100"
              />
            </div>

            <div>
              <p className="text-xs text-slate-400 mb-1.5">Категорії:</p>
              <div className="flex flex-wrap gap-1.5">
                {TYPES.map((t) => {
                  const active = editWordCats.some((c) => c.name === t && c.type === 'тип');
                  return (
                    <button
                      key={t}
                      type="button"
                      onClick={() => toggleCat(editWordCats, setEditWordCats, t, 'тип')}
                      className={`min-h-[30px] rounded-lg px-2.5 text-xs ${
                        active ? 'bg-emerald-700 text-white' : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {t}
                    </button>
                  );
                })}
                {TOPICS.map((t) => {
                  const active = editWordCats.some((c) => c.name === t && c.type === 'тема');
                  return (
                    <button
                      key={t}
                      type="button"
                      onClick={() => toggleCat(editWordCats, setEditWordCats, t, 'тема')}
                      className={`min-h-[30px] rounded-lg px-2.5 text-xs ${
                        active ? 'bg-slate-100 text-slate-900' : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {t}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                onClick={handleSaveEdit}
                disabled={savingEdit}
                className="flex-1 min-h-[44px] rounded-xl bg-emerald-700 text-sm font-semibold text-white hover:bg-emerald-600 disabled:opacity-60"
              >
                {savingEdit ? 'Збереження...' : 'Зберегти зміни'}
              </button>
              <button
                onClick={() => setEditingWord(null)}
                className="flex-1 min-h-[44px] rounded-xl border border-slate-700 text-sm text-slate-200 hover:bg-slate-800"
              >
                Скасувати
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CSV Import Modal */}
      {showCsvModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-slate-800 bg-slate-900 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-100">Імпорт зі списку CSV</h2>
              <button
                onClick={() => setShowCsvModal(false)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-400"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="text-xs text-slate-400">
              Формат: <code>en,uk,ipa,partOfSpeech,frequencyLabel,register,status,whereFound</code>
            </p>
            <textarea
              rows={6}
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              placeholder={'resilient,стійкий,/rɪˈzɪliənt/,прикметник,Інколи,нейтральне,вчу,книга'}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 font-mono-script text-xs text-slate-100"
            />
            {csvFeedback && <p className="text-xs font-medium text-emerald-400">{csvFeedback}</p>}
            <button
              onClick={handleImportCsv}
              className="w-full min-h-[44px] rounded-xl bg-emerald-700 text-sm font-semibold text-white hover:bg-emerald-600"
            >
              Імпортувати
            </button>
          </div>
        </div>
      )}

      {/* Spoken-English Vocabulary Audit Modal */}
      {auditOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-0 sm:p-4 backdrop-blur-sm">
          <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-t-3xl sm:rounded-2xl border border-slate-800 bg-slate-900 p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-50">
                  Розмовна перевірка словника
                </h2>
                <p className="mt-0.5 text-xs text-slate-400">
                  Шукаємо слова, які майже не вживаються у живій розмовній мові, або застарілі/книжні слова, які краще замінити на природний розмовний вираз.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAuditOpen(false)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:bg-slate-800"
                aria-label="Закрити"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {auditLoading ? (
              <div className="py-12 text-center space-y-2">
                <RefreshCw className="h-6 w-6 animate-spin mx-auto text-emerald-400" />
                <p className="text-sm text-slate-300">
                  Перевіряю кожне слово словника на вживаність у розмовній англійській...
                </p>
              </div>
            ) : auditResult ? (
              <div className="space-y-4">
                <div className="rounded-xl border border-emerald-800 bg-emerald-950/30 p-4 text-sm text-emerald-100 space-y-1">
                  <p className="font-bold">
                    ✓ Очищення завершено!
                  </p>
                  <p className="text-xs text-emerald-200 tabular-nums">
                    Видалено рідковживаних: {auditResult.removedCount} · Замінено на розмовні відповідники:{' '}
                    {auditResult.replacedCount} · Актуальний чистий словник: {auditResult.remainingCount} слів.
                  </p>
                </div>

                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                    Оновлений розмовний список ({auditResult.cleanList.length})
                  </h3>
                  <div className="max-h-72 overflow-y-auto rounded-xl border border-slate-800 bg-slate-950 divide-y divide-slate-800/80">
                    {auditResult.cleanList.map((w, idx) => (
                      <div key={w.id} className="px-3.5 py-2 flex items-center justify-between gap-3 text-xs">
                        <span className="font-semibold text-slate-100">
                          {idx + 1}. {w.en}
                        </span>
                        <span className="text-slate-400 truncate max-w-[55%] text-right">
                          {w.uk}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setAuditOpen(false)}
                  className="w-full min-h-[44px] rounded-xl bg-emerald-700 text-sm font-semibold text-white hover:bg-emerald-600"
                >
                  Готово
                </button>
              </div>
            ) : auditItems.length === 0 ? (
              <div className="rounded-xl border border-emerald-900 bg-emerald-950/20 p-6 text-center space-y-2">
                <Check className="h-7 w-7 mx-auto text-emerald-400" />
                <p className="text-sm font-semibold text-slate-100">
                  Твій словник уже чистий! Усі {auditMeta?.totalWords ?? wordsList.length} слів підходять для живої розмовної англійської.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
                  <span className="tabular-nums">
                    Перевірено: {auditMeta?.totalWords ?? wordsList.length} · Знайдено кандидатів: {auditItems.length}
                    {auditMeta?.usedAi ? ' (ШІ + словниковий фільтр)' : ' (словниковий фільтр)'}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setAuditSelectedIds(
                          auditSelectedIds.length === auditItems.length
                            ? []
                            : auditItems.map((i) => i.wordId)
                        )
                      }
                      className="rounded-lg border border-slate-700 px-2.5 py-1 text-xs font-medium text-slate-200 hover:bg-slate-800"
                    >
                      {auditSelectedIds.length === auditItems.length ? 'Зняти вибір' : 'Вибрати всі'}
                    </button>
                  </div>
                </div>

                <ul className="max-h-80 overflow-y-auto divide-y divide-slate-800 rounded-xl border border-slate-800 bg-slate-950/70">
                  {auditItems.map((item) => {
                    const checked = auditSelectedIds.includes(item.wordId);
                    return (
                      <li key={item.wordId} className="p-3.5 flex items-start gap-3">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setAuditSelectedIds((prev) =>
                              prev.includes(item.wordId)
                                ? prev.filter((id) => id !== item.wordId)
                                : [...prev, item.wordId]
                            )
                          }
                          className="mt-1 h-4 w-4 rounded border-slate-600 bg-slate-900 text-emerald-600 cursor-pointer"
                        />
                        <div className="min-w-0 flex-1 space-y-1 text-xs">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-bold text-slate-100">{item.en}</span>
                            <span className="text-slate-400">({item.uk})</span>
                            {item.action === 'remove' ? (
                              <span className="rounded-md bg-rose-950/80 border border-rose-800 px-2 py-0.5 text-[11px] font-semibold text-rose-300">
                                Видалити
                              </span>
                            ) : (
                              <span className="rounded-md bg-emerald-950/80 border border-emerald-700 px-2 py-0.5 text-[11px] font-semibold text-emerald-300">
                                Замінити → {item.replacementEn}
                                {item.replacementUk ? ` (${item.replacementUk})` : ''}
                              </span>
                            )}
                          </div>
                          <p className="text-slate-400 leading-relaxed">{item.reasonUk}</p>
                        </div>
                      </li>
                    );
                  })}
                </ul>

                <div className="flex flex-wrap gap-3 pt-1">
                  <button
                    type="button"
                    disabled={auditApplying || auditSelectedIds.length === 0}
                    onClick={() => void handleApplySpokenAudit()}
                    className="flex-1 min-h-[44px] rounded-xl bg-emerald-700 px-4 text-sm font-semibold text-white hover:bg-emerald-600 disabled:opacity-50"
                  >
                    {auditApplying
                      ? 'Застосовую зміни...'
                      : `Застосувати вибрані зміни (${auditSelectedIds.length})`}
                  </button>
                  <button
                    type="button"
                    onClick={() => setAuditOpen(false)}
                    className="min-h-[44px] rounded-xl border border-slate-700 px-4 text-sm text-slate-300 hover:bg-slate-800"
                  >
                    Скасувати
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
