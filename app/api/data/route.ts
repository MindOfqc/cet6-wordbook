import { env } from 'cloudflare:workers';
import { getChatGPTUser } from '../../chatgpt-auth';
import { schedule } from '../../../lib/scheduler';
import type { EntryInput, Progress, Sense } from '../../../lib/types';

export const dynamic = 'force-dynamic';
const kinds = new Set(['word', 'phrase', 'sentence', 'synonym']);
const modes = new Set(['spell', 'meaning', 'pos']);
const str = (value: unknown, max = 4000) => typeof value === 'string' ? value.trim().slice(0, max) : '';

function clean(raw: unknown): EntryInput {
  if (!raw || typeof raw !== 'object') throw new Error('记录格式不正确');
  const e = raw as Record<string, unknown>;
  const kind = str(e.kind, 20);
  const term = str(e.term, 1000);
  if (!kinds.has(kind) || !term) throw new Error('请填写英文内容并选择分类');
  const senses = Array.isArray(e.senses) ? e.senses.slice(0, 20).map((s: Record<string, unknown>) => ({pos: str(s?.pos, 40), meaning: str(s?.meaning, 1000)})).filter((s: Sense) => s.meaning) : [];
  if (!senses.length) throw new Error('请至少填写一条中文释义');
  return { kind: kind as EntryInput['kind'], term, senses, phonetic: str(e.phonetic, 200), synonyms: str(e.synonyms, 2000), example: str(e.example), source: str(e.source, 500), note: str(e.note) };
}

function values(e: EntryInput) {
  return [e.kind, e.term, JSON.stringify(e.senses), e.phonetic, e.synonyms, e.example, e.source, e.note];
}

export async function GET() {
  const user = await getChatGPTUser();
  if (!user) return Response.json({error: '请先登录'}, {status: 401});
  try {
    const [entries, progress, logs] = await env.DB.batch([
      env.DB.prepare('SELECT id, kind, term, senses, phonetic, synonyms, example, source, note, created_at, updated_at FROM entries WHERE owner = ? ORDER BY created_at DESC').bind(user.userId),
      env.DB.prepare('SELECT entry_id, mode, sense_index, repetitions, interval_days, ease, lapses, due_at, reviewed_at FROM progress WHERE owner = ?').bind(user.userId),
      env.DB.prepare('SELECT id, entry_id, mode, sense_index, grade, reviewed_at FROM review_log WHERE owner = ? ORDER BY reviewed_at DESC').bind(user.userId),
    ]);
    return Response.json({entries: entries.results.map((value: unknown) => {const row=value as Record<string, unknown>;return {...row, senses: JSON.parse(String(row.senses))};}), progress: progress.results, logs: logs.results}, {headers: {'Cache-Control': 'private, no-store'}});
  } catch (err) {
    console.error('Data read failed', err);
    return Response.json({error: '数据暂时无法读取，请稍后重试'}, {status: 500});
  }
}

export async function POST(request: Request) {
  const user = await getChatGPTUser();
  if (!user) return Response.json({error: '请先登录'}, {status: 401});
  let body: Record<string, unknown>;
  try { body = await request.json() as Record<string, unknown>; }
  catch { return Response.json({error: '请求格式不正确'}, {status: 400}); }
  const owner = user.userId;
  const now = new Date().toISOString();
  try {
    if (body.action === 'create' || body.action === 'import') {
      const input = body.action === 'create' ? [body.entry] : body.entries;
      if (!Array.isArray(input) || !input.length || input.length > 300) throw new Error('每次请导入 1 至 300 条记录');
      const entries = input.map(clean);
      await env.DB.batch(entries.map((entry) => env.DB.prepare('INSERT INTO entries (id, owner, kind, term, senses, phonetic, synonyms, example, source, note, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').bind(crypto.randomUUID(), owner, ...values(entry), now, now)));
      return Response.json({ok: true, count: entries.length});
    }
    const id = str(body.id, 100);
    if (!id) throw new Error('缺少记录编号');
    const found = await env.DB.prepare('SELECT id, senses FROM entries WHERE id = ? AND owner = ?').bind(id, owner).first<{id:string;senses:string}>();
    if (!found) return Response.json({error: '记录不存在'}, {status: 404});
    if (body.action === 'update') {
      const entry = clean(body.entry);
      const update = env.DB.prepare('UPDATE entries SET kind=?, term=?, senses=?, phonetic=?, synonyms=?, example=?, source=?, note=?, updated_at=? WHERE id=? AND owner=?').bind(...values(entry), now, id, owner);
      if (found.senses !== JSON.stringify(entry.senses)) await env.DB.batch([update, env.DB.prepare("DELETE FROM progress WHERE owner=? AND entry_id=? AND mode='pos'").bind(owner, id)]);
      else await update.run();
      return Response.json({ok: true});
    }
    if (body.action === 'delete') {
      await env.DB.batch([
        env.DB.prepare('DELETE FROM progress WHERE entry_id=? AND owner=?').bind(id, owner),
        env.DB.prepare('DELETE FROM review_log WHERE entry_id=? AND owner=?').bind(id, owner),
        env.DB.prepare('DELETE FROM entries WHERE id=? AND owner=?').bind(id, owner),
      ]);
      return Response.json({ok: true});
    }
    if (body.action === 'review') {
      const mode = str(body.mode, 20);
      const grade = Number(body.grade);
      const senseIndex = mode === 'pos' ? Number(body.senseIndex) : 0;
      const senses=JSON.parse(found.senses) as Sense[];
      if (!modes.has(mode) || ![0, 3, 4, 5].includes(grade) || !Number.isInteger(senseIndex) || senseIndex<0 || senseIndex>=senses.length) throw new Error('复习结果不正确');
      const previous = await env.DB.prepare('SELECT repetitions, interval_days, ease, lapses FROM progress WHERE owner=? AND entry_id=? AND mode=? AND sense_index=?').bind(owner, id, mode, senseIndex).first<Progress>();
      const next = schedule(previous, grade as 0 | 3 | 4 | 5, new Date());
      await env.DB.batch([
        env.DB.prepare('INSERT INTO progress (owner, entry_id, mode, sense_index, repetitions, interval_days, ease, lapses, due_at, reviewed_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(owner, entry_id, mode, sense_index) DO UPDATE SET repetitions=excluded.repetitions, interval_days=excluded.interval_days, ease=excluded.ease, lapses=excluded.lapses, due_at=excluded.due_at, reviewed_at=excluded.reviewed_at').bind(owner, id, mode, senseIndex, next.repetitions, next.interval_days, next.ease, next.lapses, next.due_at, next.reviewed_at),
        env.DB.prepare('INSERT INTO review_log (id, owner, entry_id, mode, sense_index, grade, reviewed_at) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(crypto.randomUUID(), owner, id, mode, senseIndex, grade, next.reviewed_at),
      ]);
      return Response.json({ok: true, next});
    }
    throw new Error('不支持的操作');
  } catch (err) {
    const message = err instanceof Error ? err.message : '';
    if (['记录格式不正确','请填写英文内容并选择分类','请至少填写一条中文释义','每次请导入 1 至 300 条记录','缺少记录编号','复习结果不正确','不支持的操作'].includes(message)) return Response.json({error: message}, {status: 400});
    console.error('Data write failed', err);
    return Response.json({error: '保存失败，请检查网络后重试'}, {status: 500});
  }
}
