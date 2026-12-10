export type Kind = 'word' | 'phrase' | 'sentence' | 'synonym';
export type Mode = 'spell' | 'meaning' | 'pos';
export type Sense = { pos: string; meaning: string };
export type Entry = { id: string; kind: Kind; term: string; senses: Sense[]; phonetic: string; synonyms: string; example: string; source: string; note: string; created_at: string; updated_at: string };
export type Progress = { entry_id: string; mode: Mode; sense_index: number; repetitions: number; interval_days: number; ease: number; lapses: number; due_at: string; reviewed_at: string };
export type ReviewLog = { id: string; entry_id: string; mode: Mode; sense_index: number; grade: number; reviewed_at: string };
export type Snapshot = { entries: Entry[]; progress: Progress[]; logs: ReviewLog[] };
export type EntryInput = Omit<Entry, 'id' | 'created_at' | 'updated_at'>;

export const kindLabels: Record<Kind, string> = { word: '单词', phrase: '短语', sentence: '句子', synonym: '同义替换' };
export const modeLabels: Record<Mode, string> = { spell: '中译英拼写', meaning: '英译汉回忆', pos: '词性选择' };
