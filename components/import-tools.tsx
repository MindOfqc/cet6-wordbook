'use client';
import { useState } from 'react';
import { Camera, Check, FileUp, LoaderCircle, Plus, Sparkles, Trash2, UploadCloud, X } from 'lucide-react';
import type { EntryInput, Kind, Sense } from '../lib/types';
import { kindLabels } from '../lib/types';

type Draft = EntryInput & { selected:boolean };
const empty:EntryInput={kind:'word',term:'',senses:[{pos:'',meaning:''}],phonetic:'',synonyms:'',example:'',source:'',note:''};
const kindSet=new Set(['word','phrase','sentence','synonym']);
function safe(value:unknown) {return typeof value==='string'?value:'';}
function toDraft(raw:unknown):Draft {
  const x=(raw&&typeof raw==='object'?raw:{}) as Record<string,unknown>;
  const rawSenses=Array.isArray(x.senses)?x.senses:[];
  const senses:Sense[]=rawSenses.map(v=>{const o=(v&&typeof v==='object'?v:{}) as Record<string,unknown>;return {pos:safe(o.pos),meaning:safe(o.meaning)};});
  return {...empty,kind:(kindSet.has(safe(x.kind))?x.kind:'word') as Kind,term:safe(x.term),senses:senses.length?senses:[{pos:'',meaning:''}],phonetic:safe(x.phonetic),synonyms:safe(x.synonyms),example:safe(x.example),source:safe(x.source),note:safe(x.note),selected:true};
}
async function imageData(file:File):Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('请选择图片文件');
  if (file.size>20*1024*1024) throw new Error('单张原图请控制在 20 MB 以内');
  const url=URL.createObjectURL(file);
  try {
    const image=new Image();image.src=url;await image.decode();
    const scale=Math.min(1,2200/Math.max(image.width,image.height));
    const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(image.width*scale));canvas.height=Math.max(1,Math.round(image.height*scale));
    const ctx=canvas.getContext('2d');if(!ctx)throw new Error('无法处理图片');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0,canvas.width,canvas.height);
    const data=canvas.toDataURL('image/jpeg',0.82);if(data.length>3_500_000)throw new Error('图片内容过大，请尝试裁剪后上传');return data;
  } finally {URL.revokeObjectURL(url);}
}

export default function ImportTools({onImport}: {onImport:(entries:EntryInput[])=>Promise<void>}) {
  const [tab,setTab]=useState<'image'|'text'>('image');const [images,setImages]=useState<{name:string;data:string}[]>([]);
  const [drafts,setDrafts]=useState<Draft[]>([]); const [warnings,setWarnings]=useState<string[]>([]);const [busy,setBusy]=useState(false);const [error,setError]=useState('');const [text,setText]=useState('');const [notice,setNotice]=useState('');
  async function files(list:FileList|null) {if(!list)return;setError('');const arr=Array.from(list);if(arr.length+images.length>4){setError('一次最多识别 4 张图片。');return;}try {const result:{name:string;data:string}[]=[];for(const file of arr) result.push({name:file.name,data:await imageData(file)});setImages(old=>[...old,...result]);}catch(e){setError(e instanceof Error?e.message:'无法读取图片');}}
  async function recognize(){setBusy(true);setError('');setNotice('');try {const response=await fetch('/api/recognize',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({images:images.map(x=>x.data)})});const data=await response.json() as {error?:string;entries?:unknown[];warnings?:unknown[]};if(!response.ok)throw new Error(data.error||'识别失败');setDrafts((data.entries||[]).map(toDraft));setWarnings((data.warnings||[]).map(String));if(!data.entries?.length)setNotice('没有识别到可收录的内容，请换一张清晰图片再试。');}catch(e){setError(e instanceof Error?e.message:'识别失败');}finally{setBusy(false);}}
  function parseText(){setError('');setNotice('');try {const t=text.trim();if(!t)throw new Error('请先粘贴内容或选择文本文件。');let rows:Draft[];if(t.startsWith('[')||t.startsWith('{')){const parsed=JSON.parse(t);rows=(Array.isArray(parsed)?parsed:parsed.entries||[]).map(toDraft);}else{rows=t.split(/\r?\n/).filter(s=>s.trim()).map((line,index)=>{const parts=line.includes('\t')?line.split('\t'):line.split('|');if(parts.length<3)throw new Error(`第 ${index+1} 行格式不正确，请使用英文 | 词性 | 中文释义。`);return toDraft({term:parts[0].trim(),senses:[{pos:parts[1].trim(),meaning:parts[2].trim()}],synonyms:(parts[3]||'').trim(),source:(parts[4]||'').trim()});});}if(!rows.length||rows.length>200)throw new Error('每次请整理 1 至 200 条记录。');setDrafts(rows);setWarnings([]);}catch(e){setError(e instanceof Error?e.message:'内容格式不正确');}}
  function change(index:number,key:keyof Draft,value:unknown){setDrafts(old=>old.map((d,i)=>i===index?{...d,[key]:value}:d));}
  function changeSense(index:number,si:number,key:keyof Sense,value:string){setDrafts(old=>old.map((d,i)=>i===index?{...d,senses:d.senses.map((s,j)=>j===si?{...s,[key]:value}:s)}:d));}
  async function save(){const chosen=drafts.filter(d=>d.selected);if(!chosen.length){setError('请至少勾选一条记录。');return;}if(chosen.some(d=>!d.term.trim()||!d.senses.some(s=>s.meaning.trim()))){setError('选中的记录需要填写英文内容及至少一条中文释义。');return;}setBusy(true);setError('');try{await onImport(chosen.map(({selected,...entry})=>entry));setNotice(`已保存 ${chosen.length} 条记录到词库。`);setDrafts([]);setImages([]);setWarnings([]);setText('');}catch(e){setError(e instanceof Error?e.message:'保存失败，请重试');}finally{setBusy(false);}}
  return <div className="stack-lg">
    <div className="section-heading"><div><span className="eyebrow">COLLECT YOUR NOTES</span><h2>把笔记变成词库</h2><p>拍照、识别、核对，让零散的收获有处可寻。</p></div></div>
    <div className="tabs"><button className={tab==='image'?'active':''} onClick={()=>{setTab('image');setDrafts([]);setError('');}}><Camera size={17}/> 图片识别</button><button className={tab==='text'?'active':''} onClick={()=>{setTab('text');setDrafts([]);setError('');}}><FileUp size={17}/> 文本导入</button></div>
    {tab==='image'?<div className="panel upload-panel"><div className="upload-intro"><span className="icon-tile peach"><Camera/></span><div><h3>上传你的笔记照片</h3><p>支持手写笔记、练习截图或打印资料，一次最多 4 张。</p></div></div><label className="dropzone"><UploadCloud size={28}/><strong>选择图片或拍照</strong><span>清晰、文字完整的图片识别效果更好</span><input type="file" accept="image/*" multiple onChange={e=>{void files(e.target.files);e.currentTarget.value='';}}/></label>
      {images.length>0&&<div className="image-list">{images.map((im,i)=><div className="image-preview" key={i}><img src={im.data} alt={im.name}/><button onClick={()=>setImages(images.filter((_,j)=>j!==i))} aria-label={`移除${im.name}`}><X size={15}/></button><span>{im.name}</span></div>)}</div>}
      <div className="upload-actions"><p>图片会发送至阿里云百炼模型进行识别，图片本身不会保存到词库。调用可能消耗模型额度。</p><button className="btn primary" disabled={!images.length||busy} onClick={recognize}>{busy?<LoaderCircle className="spin" size={18}/>:<Sparkles size={18}/>} {busy?'正在识别…':'开始识别'}</button></div></div>:
      <div className="panel text-import"><h3>粘贴或上传文本</h3><p>每行一条，按「英文 | 词性 | 中文释义 | 同义替换 | 来源」排列；也支持本网站导出的 JSON。</p><textarea rows={7} value={text} onChange={e=>setText(e.target.value)} placeholder={'sustain | v. | 维持；支撑 | maintain | 真题阅读\n'} /><div className="text-actions"><label className="btn secondary"><FileUp size={17}/> 选择文本文件<input className="sr-only" type="file" accept=".txt,.tsv,.json,text/plain,application/json" onChange={async e=>{const file=e.target.files?.[0];if(file){if(file.size>2_000_000){setError('文件请小于 2 MB');return;}setText(await file.text());}e.currentTarget.value='';}}/></label><button className="btn primary" onClick={parseText}>整理内容</button></div></div>}
    {error&&<p className="error" role="alert">{error}</p>}{notice&&<p className="notice" role="status"><Check size={18}/> {notice}</p>}
    {warnings.length>0&&<div className="warning"><strong>识别提示</strong>{warnings.map((w,i)=><p key={i}>{w}</p>)}</div>}
    {drafts.length>0&&<section className="stack-md"><div className="section-heading"><div><h2>核对识别结果</h2><p>已整理 {drafts.length} 条；请检查拼写、词性和中文后再保存。</p></div><button className="btn primary" disabled={busy} onClick={save}>{busy?'保存中…':`保存已勾选（${drafts.filter(d=>d.selected).length}）`}</button></div>
      {drafts.map((d,i)=><article className={'panel draft-card '+(!d.selected?'draft-muted':'')} key={i}><div className="draft-top"><label className="check-label"><input type="checkbox" checked={d.selected} onChange={e=>change(i,'selected',e.target.checked)}/> 收录这条</label><button className="icon-button small" onClick={()=>setDrafts(drafts.filter((_,j)=>j!==i))} aria-label="移除此条"><Trash2 size={17}/></button></div><div className="form-grid"><label>分类<select value={d.kind} onChange={e=>change(i,'kind',e.target.value)}>{Object.entries(kindLabels).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label><label>英文内容<input value={d.term} onChange={e=>change(i,'term',e.target.value)}/></label></div>
        <div className="sense-label"><strong>词性与释义</strong><button className="text-button" onClick={()=>change(i,'senses',[...d.senses,{pos:'',meaning:''}])}><Plus size={15}/> 添加释义</button></div>{d.senses.map((s,j)=><div className="sense-row" key={j}><input aria-label="词性" placeholder="词性" value={s.pos} onChange={e=>changeSense(i,j,'pos',e.target.value)}/><input aria-label="中文释义" placeholder="中文释义" value={s.meaning} onChange={e=>changeSense(i,j,'meaning',e.target.value)}/><button className="icon-button small" aria-label="删除释义" disabled={d.senses.length===1} onClick={()=>change(i,'senses',d.senses.filter((_,n)=>n!==j))}><Trash2 size={16}/></button></div>)}
        <div className="form-grid"><label>同义替换<input value={d.synonyms} onChange={e=>change(i,'synonyms',e.target.value)}/></label><label>音标<input value={d.phonetic} onChange={e=>change(i,'phonetic',e.target.value)}/></label></div><label>例句或上下文<textarea rows={2} value={d.example} onChange={e=>change(i,'example',e.target.value)}/></label><div className="form-grid"><label>来源<input value={d.source} onChange={e=>change(i,'source',e.target.value)}/></label><label>备注<input value={d.note} onChange={e=>change(i,'note',e.target.value)}/></label></div>
      </article>)}<button className="btn primary align-end" disabled={busy} onClick={save}>保存已勾选的记录</button></section>}
  </div>;
}
