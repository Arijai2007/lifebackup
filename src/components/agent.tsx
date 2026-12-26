"use client";
import { useState } from "react";
import Link from "next/link";
import { Send,Sparkles } from "lucide-react";
import { Head,Check,Pair } from "./ui";
import { useWorkspace } from "./workspace";
import { draftNeedsClarification,extract,guided } from "../lib/agent";
import { calculate,inr } from "../lib/finance";
const suggestions=["Explain my protection gap","What happens if I leave my job?","How long could my parents be supported?","How do I check my existing insurance?","What happens if I take a home loan?"];
export function Agent(){
  const {state,patch,finishReply}=useWorkspace();
  const [input,setInput]=useState(""),[busy,setBusy]=useState(false),[live,optIn]=useState(false),[mode,setMode]=useState("Guided Demo Mode"),[link,setLink]=useState({link:"/onboarding",label:"Open guided onboarding"});
  const draft=state.draft,r=draft?calculate(draft):null;
  async function send(question:string){
    const trimmed=question.trim();if(!trimmed||busy)return;
    setInput("");setBusy(true);
    const history=[...state.messages,{who:"You",text:trimmed}];
    patch({messages:history});
    const extracted=extract(trimmed,draft??state.profile??undefined);
    if(extracted)patch({draft:extracted});
    const result=guided(trimmed,state.profile,state.scenario);
    setLink(extracted?{link:"/onboarding",label:"Review draft in onboarding"}:result);
    let text=extracted?(extracted.responsibilities.some(r=>r.years===0)?"I’ve drafted the amounts. How many years do you expect the support to continue?":"I’ve updated your draft. Confirm the remaining details in onboarding before calculating a personalized assessment."):draftNeedsClarification(trimmed)&&/\d/.test(trimmed)?"I couldn’t safely interpret those amounts. Please enter one non-negative confirmed amount per field in onboarding. Your existing information is unchanged.":result.text;
    setMode("Guided Demo Mode");
    if(live&&!extracted&&!process.env.NEXT_PUBLIC_STATIC){
      try{
        const q=trimmed.toLowerCase();
        const topic=/job|leave/.test(q)?"job":/policy/.test(q)?"policy":/support|long/.test(q)?"support":/gap|coverage/.test(q)?"coverage":"general";
        const response=await fetch("/api/aira",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({topic}),signal:AbortSignal.timeout(8500)});
        const data=await response.json();if(data.mode==="live"&&typeof data.guidance==="string"){text+="\n\nAI-selected educational note: "+data.guidance;setMode("AI assistance enabled");}
      }catch{}
    }
    finishReply(history,{who:"Aira",text});setBusy(false);
  }
  return <><Head tag="AI PROTECTION AGENT" title="Ask Aira" description="Explore your protection estimate, get help with financial terms or prepare an assessment draft."/><div className="grid map-grid"><section className="panel chat"><div className="row between"><h3 className="row"><Sparkles size={19}/> Aira</h3><span className="pill">{mode}</span></div><div className="chatlog" aria-live="polite"><div className="message"><strong>Aira</strong><p>{state.scenario?"I can explain the scenario you just explored. Ask what happens if you leave your job.":"Tell me about your financial responsibilities or choose a question below."}</p></div>{state.messages.map((m,i)=><div key={i} className={"message "+(m.who==="You"?"you":"")}><strong>{m.who}</strong><p>{m.text}</p></div>)}{busy&&<p role="status">Checking your inputs…</p>}</div><div className="row">{suggestions.map(s=><button className="btn secondary btn-sm" key={s} disabled={busy} onClick={()=>void send(s)}>{s}</button>)}</div><form className="row chat-form" onSubmit={e=>{e.preventDefault();void send(input);}}><input aria-label="Message Aira" value={input} maxLength={1500} onChange={e=>setInput(e.target.value)} placeholder="Ask about your protection…"/><button className="btn" disabled={!input.trim()||busy} aria-label="Send message"><Send size={17}/></button></form>{!process.env.NEXT_PUBLIC_STATIC&&<Check label="Allow Aira to send an educational topic category to the configured AI provider" checked={live} onChange={optIn}/>}</section><aside className="panel"><h3>{draft?"Draft summary":"Explore further"}</h3>{draft&&r&&<><Pair label="Monthly earnings" value={inr(draft.income)}/><Pair label="Monthly family support" value={inr(r.monthly)}/><Pair label="Listed commitments" value={String(draft.responsibilities.length)}/><Pair label="Employer cover" value={draft.employer===null?"Unknown":inr(draft.employer)}/><p className="subtle">Review each estimate and confirm your name, age and assumptions in onboarding.</p></>}<Link className="btn secondary" href={draft?"/onboarding":link.link}>{draft?"Review draft":link.label}</Link></aside></div></>;
}