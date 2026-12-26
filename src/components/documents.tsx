"use client";
import { useState } from "react";
import { FileUp,ShieldCheck } from "lucide-react";
import { Head,Text,Num,Check,Pair } from "./ui";
import { useWorkspace,pdf } from "./workspace";
import { parsePolicy,sample,PolicyRow } from "../lib/policy";
import { amount } from "../lib/agent";
export function PolicyDecoder(){
  const {state,patch}=useWorkspace();
  const [sampleOnly,setSampleOnly]=useState(false);
  const [rows,setRows]=useState<PolicyRow[]|null>(null),[file,setFile]=useState(""),[busy,setBusy]=useState(false),[error,setError]=useState(""),[agreed,agree]=useState(false),[value,setValue]=useState(0),[applied,setApplied]=useState(false);
  function load(source:string,pages:string[]){const result=parsePolicy(pages);setSampleOnly(source==="Fictional sample policy"||pages.some(page=>/example life \(fictional\)|fictional sample policy/i.test(page)));setFile(source);setRows(result);setApplied(false);agree(false);setValue(amount(result.find(r=>r.field==="Death benefit")?.value??"")??0);}
  async function read(item:File|null|undefined){
    if(!item||busy)return;
    setError("");
    if(!/\.pdf$/i.test(item.name)||item.size>10*1024*1024){setError("Select a PDF under 10 MB.");return;}
    setBusy(true);
    setRows(null);
    setFile("");
    agree(false);
    setApplied(false);
    try{
      const engine=await import("pdfjs-dist");
      engine.GlobalWorkerOptions.workerSrc=new URL("pdfjs-dist/build/pdf.worker.min.mjs",import.meta.url).toString();
      const data=await item.arrayBuffer();
      if(!new TextDecoder().decode(data.slice(0,5)).startsWith("%PDF-"))throw new Error("Invalid PDF signature");
      const doc=await engine.getDocument({data,isEvalSupported:false}).promise;
      try{
        const pages:string[]=[];
        for(let i=1;i<=Math.min(doc.numPages,100);i++){const page=await doc.getPage(i),content=await page.getTextContent();pages.push(content.items.flatMap(item=>"str" in item?[item.str+(item.hasEOL?"\n":" ")]:[]).join("")); }
        load(item.name,pages);
        if(!pages.join("").trim())setError("This PDF appears to be scanned. Enter the details manually from the policy.");
        else if(doc.numPages>100)setError("Only the first 100 pages were processed.");
      }finally{await doc.destroy();}
    }catch{setError("This PDF could not be read. Try an unlocked text PDF or enter details manually.");}
    finally{setBusy(false);}
  }
  return <><Head tag="POLICY DECODER" title="Understand your policy" description="Review extracted details with page numbers and source excerpts."/><section className="panel"><div className="upload" onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();void read(e.dataTransfer.files[0]);}}><FileUp size={30}/><h3>Drop a life insurance PDF here</h3><p>PDF up to 10 MB. Processing stays in this browser. Redact sensitive identification information first.</p><label className="field upload-label">Choose a PDF<input type="file" accept=".pdf,application/pdf" disabled={busy} onChange={e=>{void read(e.target.files?.[0]);e.target.value="";}}/></label></div><div className="row form-footer"><button className="btn secondary" disabled={busy} onClick={()=>{setError("");load("Fictional sample policy",[sample]);}}>Decode fictional sample</button><button className="btn secondary" disabled={busy} onClick={()=>void pdf("fictional-policy","Fictional sample policy",sample.split("\n"))}>Download sample PDF</button><button className="btn secondary" disabled={busy} onClick={()=>{setError("");load("Manual entry",[]);}}>Enter details manually</button></div>{busy&&<p role="status">Reading PDF text…</p>}{error&&<p role="alert" className="notice">{error}</p>}</section>
  {rows&&<section className="panel"><div className="row between"><h3>{file}</h3><button className="btn secondary" onClick={()=>{setRows(null);setFile("");setValue(0);setError("");setApplied(false);agree(false);}}>Delete uploaded document</button></div><div className="grid two">{rows.map((row,i)=><div className="record" key={row.field}><Text label={row.field} value={row.value} onChange={value=>{setRows(rows.map((item,j)=>i===j?{...item,value,status:"Needs confirmation"}:item));if(row.field==="Death benefit")setValue(amount(value)??0);agree(false);setApplied(false);}}/><p className="subtle">{row.status}{row.page?" · Page "+row.page:""}</p>{row.excerpt&&<blockquote>{row.excerpt}</blockquote>}</div>)}</div><div className="form-footer"><p>Review the current personal total before replacing it. Importing the same PDF twice cannot add its benefit again.</p>{state.profile&&<Pair label="Current personal death benefit (₹)" value={String(state.profile.personal)}/>}<Num label="New total verified personal death benefit (₹)" value={value} onChange={v=>{setValue(v);agree(false);setApplied(false);}}/><Check label="I verified this is the total personal death benefit, excluding employer cover and any benefits already counted elsewhere." checked={agreed} onChange={agree}/><button className="btn" disabled={!state.profile||!agreed||applied||sampleOnly} onClick={()=>{if(state.profile){patch({profile:{...state.profile,personal:value}});setApplied(true);}}}>Replace personal cover total</button>{!state.profile&&<p>Create a financial profile before adding coverage.</p>}{sampleOnly&&<p className="subtle">Fictional sample values are for demonstration.</p>}{applied&&<p role="status">Personal cover total updated.</p>}</div></section>}</>;
}
const cardFields=["Preferred name","Insurance provider","Masked policy reference","Policy document location","Trusted person or relationship","Official claim assistance website","Official insurer contact","Nomination review status","Last review date","Personal instructions"];
const cardNote="This card helps locate insurance information. It is not an insurance contract and does not establish entitlement to a claim.";
export function CardPreview({data}:{data:Record<string,string>}){
  return <article className="backup-card"><div className="row"><ShieldCheck size={25}/> <strong>LifeBackup</strong></div><h2>Family Backup Card</h2>{cardFields.map(key=>data[key]?<Pair key={key} label={key} value={data[key]}/>:null)}<p>{cardNote}</p></article>;
}
export function FamilyCard(){
  const {state,patch}=useWorkspace();const [hide,setHide]=useState(false),[status,setStatus]=useState("");
  const data:Record<string,string>={"Preferred name":state.profile?.name??"",...state.card},visible={...data};
  if(hide)for(const key of ["Masked policy reference","Trusted person or relationship","Personal instructions","Policy document location","Official insurer contact"])delete visible[key];
  const lines=Object.entries(visible).filter(([,v])=>v).map(([k,v])=>k+": "+v);
  return <><Head tag="FAMILY BACKUP CARD" title="Make important documents easier to find" description="Create a private, printable guide for a trusted person. Use only a masked reference."/><div className="grid two"><section className="panel">{cardFields.map(k=><Text key={k} label={k} value={data[k]??""} onChange={v=>patch({card:{...state.card,[k]:v}})}/>)}<p className="subtle">Keep passwords, PINs and government identification numbers out of this card.</p></section><section className="panel print-area"><CardPreview data={visible}/><Check label="Hide sensitive fields in preview and exports" checked={hide} onChange={setHide}/><div className="row form-footer"><button className="btn" onClick={()=>void pdf("family-backup-card","Family Backup Card",[...lines,cardNote])}>Download PDF</button><button className="btn secondary" onClick={()=>window.print()}>Print</button>{typeof navigator!=="undefined"&&typeof navigator.share==="function"&&<button className="btn secondary" onClick={()=>{void navigator.share({title:"Family Backup Card",text:[...lines,cardNote].join("\n")}).catch(()=>setStatus("Sharing was closed."));}}>Share card</button>}</div>{status&&<p role="status">{status}</p>}</section></div></>;
}