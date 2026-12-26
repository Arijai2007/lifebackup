"use client";

import { useEffect,useRef,useState } from "react";
import { useRouter } from "next/navigation";
import { cashBridge,bridgeDefaults } from "../lib/cash-bridge";
import { calculate,demos,inr } from "../lib/finance";
import { job } from "../lib/simulation";
import { comprehensionScore,emptyPilot,pilotCsv,post,pre,recordPilot,type Question } from "../lib/pilot";
import { Check,Head,Pair } from "./ui";
import { download,useWorkspace } from "./workspace";

type Step = "consent"|"before"|"practice"|"after"|"results";

function Questions({questions,complete}:{questions:readonly Question[];complete:(score:number)=>void}) {
  const [answers,answer]=useState<(number|undefined)[]>([]);
  const score=comprehensionScore(questions,answers);
  return <form onSubmit={e=>{e.preventDefault();if(score!==null)complete(score);}}>
    {questions.map((item,i)=><fieldset className="record pilot-question" key={item.question}>
      <legend>{item.question}</legend>
      {item.options.map((option,j)=><label key={option} className="check"><input type="radio" name={"pilot-question-"+i} checked={answers[i]===j} onChange={()=>answer(current=>{const next=[...current];next[i]=j;return next;})}/>{option}</label>)}
    </fieldset>)}
    <button className="btn" disabled={score===null}>Submit responses</button>
  </form>;
}

export function Pilot() {
  const router=useRouter();
  const {demo,state}=useWorkspace();
  const [stage,step]=useState<Step>("consent"),[consented,consent]=useState(false),[observed,observe]=useState(false),[before,setBefore]=useState(0),[after,setAfter]=useState(0);
  const [aggregate,setAggregate]=useState(emptyPilot),[recorded,record]=useState(false),[late,setLate]=useState(false),[noCover,setNoCover]=useState(false);
  const stageLabel=useRef<HTMLDivElement>(null);
  const previousStage=useRef(stage);
  useEffect(()=>{if(previousStage.current!==stage){previousStage.current=stage;stageLabel.current?.focus();}},[stage]);
  function restart(){step("consent");consent(false);observe(false);record(false);setLate(false);setNoCover(false);}
  const profile=demos.aarav,switched=job(profile,70000,0,false);
  const bridge=cashBridge(profile,{...bridgeDefaults(profile),payoutMonth:late?6:1,payoutPercent:noCover?0:100});
  const current=stage==="consent"?"Consent":stage==="before"?"Baseline":stage==="practice"?"Practice":stage==="after"?"Follow-up":"Results";
  return <>
    <Head tag="FACILITATOR PILOT" title="Test understanding before claiming impact" description="Run a short, voluntary session using only fictional examples. This tool captures answer counts in memory. It sends no responses to a server."/>
    <div className="grid map-grid">
      <section className="panel">
        <div className="eyebrow" ref={stageLabel} tabIndex={-1}>{current}</div>
        {stage==="consent"&&<><h2 className="bridge-heading">Start with participant consent</h2><p>Read aloud: “We’re testing the tool, not you. Use the fictional profile only. You may stop at any time. The facilitator can download anonymous totals after the session.”</p><Check label="The participant voluntarily agreed to this fictional exercise" checked={consented} onChange={consent}/><button className="btn" disabled={!consented} onClick={()=>step("before")}>Start baseline questions</button></>}
        {stage==="before"&&<><h2 className="bridge-heading">Baseline questions</h2><Questions key="before" questions={pre} complete={score=>{setBefore(score);step("practice");}}/></>}
        {stage==="practice"&&<><h2 className="bridge-heading">Rehearse with Aarav</h2><p>Aarav is fictional. Explore what changes, then explain both estimates in your own words.</p><Check label="Explore Aarav’s new job without replacement cover" checked={noCover} onChange={setNoCover}/><Pair label="Estimated protection gap in selected job" value={inr(calculate(noCover?switched:profile).gap)}/>{noCover?<p className="subtle">No employer payout is assumed for the selected job switch.</p>:<Check label="Move the illustrative payout from month one to month six" checked={late} onChange={setLate}/>}<Pair label="Peak cash needed in the selected example" value={inr(bridge.peak)}/><p className="subtle">The gap reflects commitments and available resources. The cash bridge tests timing. Ask the participant what they would check before relying on either figure.</p><Check label="Facilitator observed the participant independently name a concrete verification step" checked={observed} onChange={observe}/><button className="btn" onClick={()=>step("after")}>Continue to follow-up questions</button></>}
        {stage==="after"&&<><h2 className="bridge-heading">Follow-up questions</h2><Questions key="after" questions={post} complete={score=>{setAfter(score);step("results");}}/></>}
        {stage==="results"&&<><h2 className="bridge-heading">Session results</h2><Pair label="Baseline correct" value={before+" of 3"}/><Pair label="Follow-up correct" value={after+" of 3"}/><Pair label="Concrete next step observed" value={observed?"Yes":"No"}/><p className="subtle">Compare this participant’s answers with care. The questions test similar concepts and use different wording. This is a facilitated exercise without a control group.</p><div className="row"><button className="btn" disabled={recorded} onClick={()=>{setAggregate(value=>recordPilot(value,before,after,observed));record(true);}}>Add anonymous session to totals</button><button className="btn secondary" onClick={restart}>Start a new session</button></div>{!state.profile&&<button className="linkbtn" onClick={()=>{demo("aarav");router.push("/readiness");}}>Try the full family drill with Aarav</button>}</>}
        {stage!=="consent"&&stage!=="results"&&<button className="linkbtn" onClick={restart}>Stop without recording</button>}
      </section>
      <aside className="panel">
        <h2 className="bridge-heading">This tab’s pilot totals</h2>
        <Pair label="Completed and recorded sessions" value={String(aggregate.sessions)}/>
        <Pair label="Sessions with more correct follow-up answers" value={String(aggregate.improved)}/>
        <Pair label="Sessions with at least two correct follow-up answers" value={String(aggregate.followUpPass)}/>
        <Pair label="Participant named a next step" value={String(aggregate.verifiedNextStep)}/>
        <p className="subtle">Totals start at zero. The export contains no names, financial figures, timestamps or individual answers. Reloading or leaving this screen clears the in-memory totals.</p>
        <div className="row"><button className="btn secondary" disabled={!aggregate.sessions} onClick={()=>download("lifebackup-pilot-totals.csv",pilotCsv(aggregate),"text/csv")}>Download aggregate results</button><button className="btn secondary" disabled={!aggregate.sessions} onClick={()=>setAggregate(emptyPilot)}>Clear totals</button></div>
      </aside>
    </div>
  </>;
}