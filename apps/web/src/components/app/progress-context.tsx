import { createContext, useContext, useState, type ReactNode } from 'react';
import { clampProgress } from '@/lib/progress-rules';

interface ProgressState {
  values: Record<string, number>;
  history: Record<string, boolean>;
  save: (key: string, mediaId: string, value: number, total: number) => void;
}
const ProgressContext = createContext<ProgressState | null>(null);
export const DUNA_PROGRESS_KEY = 'sci-fi-after-dark/duna';
export function ProgressProvider({ children }: { children: ReactNode }) {
  const [values, setValues] = useState<Record<string, number>>({
    [DUNA_PROGRESS_KEY]: 8,
  });
  const [history, setHistory] = useState<Record<string, boolean>>({});
  const save: ProgressState['save'] = (key, mediaId, value, total) => {
    const next = clampProgress(value, total);
    setValues((prev) => ({ ...prev, [key]: next }));
    if (next === total) setHistory((prev) => ({ ...prev, [mediaId]: true }));
  };
  return (
    <ProgressContext.Provider value={{ values, history, save }}>
      {children}
    </ProgressContext.Provider>
  );
}
export function useProgress() {
  const context = useContext(ProgressContext);
  if (!context) throw new Error('ProgressProvider required');
  return context;
}
