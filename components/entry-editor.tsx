'use client';
import { useEffect, useRef, useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import type { Entry, EntryInput, Kind, Sense } from '../lib/types';
import { kindLabels } from '../lib/types';

const blank = (): EntryInput => ({kind:'word', term:'', senses:[{pos:'', meaning:''}], phonetic:'', synonyms:'', example:'', source:'', note:''});
export default function EntryEditor({entry, onClose, onSave}: {entry?: Entry; onClose:()=>void; onSave:(value:EntryInput)=>Promise<void>}) {
  const [form, setForm] = useState<EntryInput>(() => entry ? {...entry, senses: entry.senses.map(s => ({...s}))} : blank());
  const [busy,setBusy] = useState(false); const [error,setError] = useState('');
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(()=>{ ref.current?.showModal(); },[]);
  function sense(index:number, key:keyof Sense, value:string) { setForm(prev=>({...prev,senses:prev.senses.map((s,i)=>i===index?{...s,[key]:value}:s)})); }
  async function submit(event:React.FormEvent) {
    event.preventDefault(); setError('');
    if (!form.term.trim() || !form.senses.some(s=>s.meaning.trim())) {setError('请填写英文内容和至少一条中文释义。');return;}
    setBusy(true); try { await onSave(form); onClose(); } catch (e) {setError(e instanceof Error?e.message:'保存失败，请重试。');} finally {setBusy(false);}
  }
  return <dialog ref={ref} onCancel={(e)=>{e.preventDefault();onClose();}} className="editor-dialog">
    <div className="dialog-heading"><div><span className="eyebrow">YOUR WORD BOOK</span><h2>{entry?'编辑记录':'收录新记录'}</h2><p>每一种词性都可以单独写下对应释义。</p></div><button type="button" className="icon-button" onClick={onClose} aria-label="关闭"><X size={20}/></button></div>
    <form onSubmit={submit}>
      <div className="form-grid"><label>分类<select value={form.kind} onChange={e=>setForm({...form,kind:e.target.value as Kind})}>{Object.entries(kindLabels).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>
      <label>英文内容 <span className="required">*</span><input autoFocus value={form.term} onChange={e=>setForm({...form,term:e.target.value})} placeholder="例如：sustain" maxLength={1000}/></label></div>
      <div className="sense-label"><strong>词性与中文释义 <span className="required">*</span></strong><button type="button" className="text-button" onClick={()=>setForm({...form,senses:[...form.senses,{pos:'',meaning:''}]})}><Plus size={16}/> 添加释义</button></div>
      {form.senses.map((s,i)=><div className="sense-row" key={i}><label className="sr-only" htmlFor={'pos-'+i}>词性 {i+1}</label><input id={'pos-'+i} value={s.pos} placeholder="词性，如 n." onChange={e=>sense(i,'pos',e.target.value)} maxLength={40}/><label className="sr-only" htmlFor={'meaning-'+i}>中文释义 {i+1}</label><input id={'meaning-'+i} value={s.meaning} placeholder="填写这项词性的中文释义" onChange={e=>sense(i,'meaning',e.target.value)} maxLength={1000}/><button type="button" className="icon-button small" disabled={form.senses.length===1} aria-label="删除这条释义" onClick={()=>setForm({...form,senses:form.senses.filter((_,n)=>n!==i)})}><Trash2 size={17}/></button></div>)}
      <p className="form-hint">词性题支持 n.、v.、adj.、adv.、prep. 等常见缩写；短语和句子可留空。</p>
      <div className="form-grid"><label>音标 <span>可选</span><input value={form.phonetic} onChange={e=>setForm({...form,phonetic:e.target.value})} placeholder="/səˈsteɪn/"/></label><label>同义替换 <span>可选</span><input value={form.synonyms} onChange={e=>setForm({...form,synonyms:e.target.value})} placeholder="keep, maintain"/></label></div>
      <label>例句 / 上下文 <span>可选</span><textarea rows={2} value={form.example} onChange={e=>setForm({...form,example:e.target.value})} placeholder="记录你遇到它的原句"/></label>
      <div className="form-grid"><label>来源 <span>可选</span><input value={form.source} onChange={e=>setForm({...form,source:e.target.value})} placeholder="例如：2024.12 真题"/></label><label>备注 <span>可选</span><input value={form.note} onChange={e=>setForm({...form,note:e.target.value})} placeholder="搭配、辨析或其他想法"/></label></div>
      {error&&<p className="error" role="alert">{error}</p>}
      <div className="dialog-actions"><button type="button" className="btn secondary" onClick={onClose}>取消</button><button className="btn primary" disabled={busy}>{busy?'保存中…':'保存到词库'}</button></div>
    </form>
  </dialog>;
}
