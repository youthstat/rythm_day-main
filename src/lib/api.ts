import { handleLocalApiRequest } from './localStore.ts';

/**
 * AI-маршрути «/api/ai/...» звертаються до серверної частини Express (server.ts),
 * де використовується @google/genai та GEMINI_API_KEY без доступу з браузера.
 * Усі інші «/api/...» запити працюють локально + синхронізуються з Firebase Firestore.
 */
export async function apiFetch<T>(url: string, options: RequestInit = {}): Promise<T> {
  const path = url.split('?')[0].replace(/^https?:\/\/[^/]+/, '');
  if (path.startsWith('/api/ai/') || path.startsWith('/api/ted/')) {
    try {
      const res = await fetch(url, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          ...(options.headers || {}),
        },
      });
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        if (path === '/api/ai/status') {
          return { aiConfigured: false, model: null, voiceAnalysisSupported: false } as T;
        }
        throw new Error('Сервер ШІ недоступний у статичному режимі.');
      }
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || `Помилка AI-сервера (${res.status})`);
      }
      return data as T;
    } catch (err: unknown) {
      if (path === '/api/ai/status') {
        return { aiConfigured: false, model: null, voiceAnalysisSupported: false } as T;
      }
      throw err instanceof Error ? err : new Error('Не вдалося звʼязатися з AI-сервером.');
    }
  }
  return handleLocalApiRequest<T>(url, options);
}

export function speakEnglishWord(text: string, accent: 'US' | 'UK' = 'US', audioUrl?: string | null) {
  if (audioUrl) {
    try {
      const audio = new Audio(audioUrl);
      audio.play().catch(() => speakViaSpeechSynthesis(text, accent));
      return;
    } catch {
      // fallback
    }
  }
  speakViaSpeechSynthesis(text, accent);
}

function speakViaSpeechSynthesis(text: string, accent: 'US' | 'UK') {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = accent === 'UK' ? 'en-GB' : 'en-US';
  utter.rate = 0.92;
  window.speechSynthesis.speak(utter);
}
