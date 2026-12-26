"use client";

import Link from "next/link";
import { useState } from "react";
import { ClipboardCheck,Download,ShieldCheck } from "lucide-react";
import { handoffLines,readinessItems,readinessSummary,type ReviewStatus } from "../lib/readiness";
import { type Profile } from "../lib/finance";
import { Check,Head,Pair } from "./ui";
import { download,useWorkspace } from "./workspace";

export function Readiness({profile}:{profile:Profile}) {
  const {state,patch}=useWorkspace();
  const [includeBridge,include]=useState(false);
  const [prepared,setPrepared]=useState(false);
  const items=readinessItems(profile);
  const review=state.review;
  const {verified,pending}=readinessSummary(items,review);
  const setStatus=(id:(typeof items)[number]["id"],status:ReviewStatus)=>{
    patch({review:{...review,[id]:status}});
    setPrepared(false);
  };
  const bridge=state.bridgeHandoff;
  function exportHandoff() {
    download("lifebackup-family-handoff.txt",handoffLines(items,review,includeBridge?bridge:null).join("\r\n"));
    setPrepared(true);
  }

  return <>
    <Head tag="FAMILY READINESS DRILL" title="Could someone else follow your plan?" description="Rehearse the first steps with a trusted person. Mark a step verified only after you have checked the source or practiced it together."/>
    <div className="grid map-grid">
      <div className="stack">
        {items.map((item,index)=><section key={item.id} className="panel readiness-task">
          <div className="row between"><span className="eyebrow">CHECK {index+1}</span><span className={"pill "+(review[item.id]==="verified"?"verified":"")}>{review[item.id]==="verified"?"Verified by you":review[item.id]==="follow-up"?"Needs follow-up":"Not reviewed"}</span></div>
          <h2 className="bridge-heading">{item.title}</h2>
          <p>{item.check}</p>
          <fieldset className="readiness-options">
            <legend className="sr-only">{item.title}</legend>
            <label><input type="radio" name={"review-"+item.id} checked={review[item.id]==="verified"} onChange={()=>setStatus(item.id,"verified")}/> Verified</label>
            <label><input type="radio" name={"review-"+item.id} checked={review[item.id]==="follow-up"} onChange={()=>setStatus(item.id,"follow-up")}/> Needs follow-up</label>
          </fieldset>
          {item.href&&<Link className="linkbtn" href={item.href}>Open supporting tool</Link>}
        </section>)}
      </div>
      <aside className="panel readiness-summary">
        <div className="eyebrow"><ShieldCheck size={17}/> HOUSEHOLD HANDOFF</div>
        <h2 className="bridge-heading">Your review summary</h2>
        <div aria-live="polite"><Pair label="Checks verified by you" value={verified.length+" of "+items.length}/></div>
        <p className="subtle">These are your own confirmations. Editing the financial profile resets this review. Confirm policy eligibility and account access through official sources.</p>
        <h3>Actions still open</h3>
        {pending.length?<ul>{pending.map(item=><li key={item.id}>{item.next}</li>)}</ul>:<p>All steps on this checklist were marked verified.</p>}
        <p className="subtle">The handoff file omits profiles, policy references, contact details and account information.</p>
        {bridge?<Check label="Include the captured hypothetical Cash Bridge estimate" checked={includeBridge} onChange={include}/>:<p className="subtle">You can attach a Cash Bridge estimate from the simulator.</p>}
        <div className="row">
          <button className="btn" onClick={exportHandoff}><Download size={17}/> Download household handoff</button>
          <button className="btn secondary" disabled={!Object.keys(review).length} onClick={()=>{patch({review:{}});setPrepared(false);}}>Reset review</button>
        </div>
        {prepared&&<p role="status">Handoff downloaded.</p>}
      </aside>
    </div>
    <Link href="/pilot" className="panel tile readiness-pilot"><span className="tile-icon"><ClipboardCheck size={21}/></span><h3>Run a facilitated pilot</h3><p>Use fictional examples and a before-and-after comprehension check. Export aggregate results after consent.</p></Link>
  </>;
}