"use client";
import Link from "next/link";
import { useEffect,useState } from "react";
import { ArrowRight,Bell,BookOpen,BriefcaseBusiness,CalendarClock,ClipboardList,GitBranch,LayoutDashboard,Menu,ScanText,Settings as Gear,Sparkles,WalletCards,PanelLeftClose,Presentation as Screen,UserRound } from "lucide-react";
import { Brand,Disclaimer,Head,Pair } from "./ui";
import { useWorkspace } from "./workspace";
import { calculate,demos,inr } from "../lib/finance";
import { Dashboard,Onboarding,ResponsibilityMap } from "./profile";
import { Compare,Simulator } from "./simulator";
import { Agent } from "./agent";
import { CardPreview,FamilyCard,PolicyDecoder } from "./documents";
import { ActionPlan,Learn,Settings } from "./planning";
import { guided } from "../lib/agent";
import { CashBridge } from "./cash-bridge";
import { Readiness } from "./readiness";
import { Pilot } from "./pilot";
import { job } from "../lib/simulation";
const nav=[
  ["dashboard","Dashboard","डैशबोर्ड",LayoutDashboard],["responsibilities","Responsibility Map","ज़िम्मेदारियाँ",GitBranch],["simulator","Life Switch","जीवन बदलाव",BriefcaseBusiness],["cash-bridge","Cash Bridge","नकदी योजना",CalendarClock],["agent","Aira","आइरा",Sparkles],["policy-decoder","Policy Decoder","पॉलिसी डिकोडर",ScanText],["family-card","Family Backup Card","परिवार कार्ड",WalletCards],["readiness","Family Drill","परिवार अभ्यास",ClipboardList],["action-plan","Action Plan","कार्य योजना",ClipboardList],["learn","Learn","सीखें",BookOpen],["settings","Settings","सेटिंग्स",Gear]
] as const;
export function Portal({section}:{section:string}){
  const {state,patch,demo}=useWorkspace();
  const [collapsed,setCollapsed]=useState(false),[menu,setMenu]=useState(""),[close,setClose]=useState(false);
  const p=state.profile,hi=state.locale==="hi";
  useEffect(()=>{document.documentElement.lang=state.locale;},[state.locale]);
  if(section==="presentation")return <Presentation/>;
  const current=nav.find(([id])=>id===section);
  const demoSelect=<select aria-label="Demo profile" value={p?.demo??""} onChange={e=>{if(e.target.value)demo(e.target.value);}}><option value="" disabled>Demo profiles</option>{Object.entries(demos).map(([id,d])=><option key={id} value={id}>{d.name} · fictional</option>)}</select>;
  const navLinks=nav.map(([id,en,h,Icon])=><Link href={"/"+id} key={id} aria-current={section===id?"page":undefined} title={hi?h:en} onClick={()=>setMenu("")}><Icon size={19}/><span>{hi?h:en}</span></Link>);
  const requires=["dashboard","responsibilities","simulator","cash-bridge","readiness","action-plan"].includes(section);
  let page;
  if(requires&&!p)page=<div className="panel empty-state"><span className="tile-icon"><LayoutDashboard/></span><h2>Start with a protection profile</h2><p>Explore a fictional profile or set up your own financial snapshot.</p><div className="row"><button className="btn" onClick={()=>demo("aarav")}>Try live demo <ArrowRight size={16}/></button><Link className="btn secondary" href="/onboarding">Start my assessment</Link></div></div>;
  else if(section==="onboarding")page=<Onboarding/>;
  else if(section==="dashboard"&&p)page=<Dashboard profile={p}/>;
  else if(section==="responsibilities"&&p)page=<ResponsibilityMap profile={p} onChange={profile=>patch({profile,scenario:null})}/>;
  else if(section==="simulator"&&p)page=<Simulator key={p.demo??"personal"} profile={p}/>;
  else if(section==="cash-bridge"&&p)page=<CashBridge key={p.demo??"personal"} profile={p} scenario={state.scenario}/>;
  else if(section==="readiness"&&p)page=<Readiness key={p.demo??"personal"} profile={p}/>;
  else if(section==="pilot")page=<Pilot/>;
  else if(section==="agent")page=<Agent/>;
  else if(section==="policy-decoder")page=<PolicyDecoder/>;
  else if(section==="family-card")page=<FamilyCard/>;
  else if(section==="action-plan"&&p)page=<ActionPlan profile={p}/>;
  else if(section==="learn")page=<Learn/>;
  else if(section==="settings")page=<Settings/>;
  return <div className={"shell"+(collapsed?" collapsed":"")}><aside className="sidebar"><Brand/><div className="sidebar-links">{navLinks}</div><div className="sidebar-bottom"><Link href="/presentation"><Screen size={18}/><span>{hi?"प्रस्तुति":"Presentation mode"}</span></Link><button className="plain" onClick={()=>setCollapsed(!collapsed)} aria-label={collapsed?"Expand sidebar":"Collapse sidebar"}><PanelLeftClose size={18}/><span>Collapse</span></button></div></aside><div className="shell-body"><header className="topbar"><span>{current?(hi?current[2]:current[1]):hi?"आकलन":"Assessment"}</span><div className="row top-controls">{demoSelect}<select aria-label="Language" value={state.locale} onChange={e=>patch({locale:e.target.value==="hi"?"hi":"en"})}><option value="en">English</option><option value="hi">हिन्दी</option></select><button className="icon" aria-label="Notifications" onClick={()=>setMenu(menu==="notices"?"":"notices")}><Bell size={19}/></button><button className="icon profile-icon" aria-label="Profile menu" onClick={()=>setMenu(menu==="profile"?"":"profile")}><UserRound size={19}/></button></div>{menu==="notices"&&<div className="popover panel"><h3>Review notifications</h3>{state.notices?state.tasks.filter(t=>t.date&&!t.done).map(t=><Pair key={t.id} label={t.title} value={t.date??""}/>):<p>Notifications are disabled.</p>}{state.notices&&!state.tasks.some(t=>t.date&&!t.done)&&<p>No upcoming review dates.</p>}<Link href="/action-plan" onClick={()=>setMenu("")}>Open action plan</Link></div>}{menu==="profile"&&<div className="popover panel stack"><strong>{p?.name??"Guest"}</strong><Link href="/settings" onClick={()=>setMenu("")}>Preferences and privacy</Link>{p?.demo&&<><button className="btn secondary" onClick={()=>{demo(p.demo!);setMenu("");}}>Reset demo profile</button><button className="btn secondary" onClick={()=>setClose(true)}>Exit demo</button>{close&&<button className="btn danger" onClick={()=>{patch({profile:null,draft:null,scenario:null,saved:[],messages:[],tasks:[],card:{}});setClose(false);setMenu("");}}>Confirm exit demo</button>}</>}</div>}</header><main className="workspace">{p?.demo&&<div className="demo-banner"><span><strong>Fictional demo</strong> · {p.name}, {p.occupation}</span><Link href="/presentation">Presentation mode <ArrowRight size={14}/></Link></div>}{page}<footer className="app-footer"><Disclaimer/></footer></main></div><nav className="mobile-nav" aria-label="Mobile navigation">{nav.filter(([id])=>["dashboard","simulator","agent","action-plan"].includes(id)).map(([id,en,h,Icon])=><Link aria-current={section===id?"page":undefined} key={id} href={"/"+id}><Icon size={18}/>{hi?h:id==="dashboard"?"Home":en}</Link>)}<button onClick={()=>setMenu(menu==="more"?"":"more")} aria-expanded={menu==="more"}><Menu size={18}/>{hi?"और":"More"}</button></nav>{menu==="more"&&<div className="mobile-more panel sidebar-links">{navLinks}<Link href="/presentation">Presentation mode</Link></div>}{section!=="agent"&&<Link className="floating" href="/agent" title="Ask Aira" aria-label="Ask Aira"><Sparkles size={20}/></Link>}</div>;
}
const scenes=["Meet Aarav","The people who count on him","Map the commitments","His protection today","Select a job switch","A 40% salary hike","The old cover ends","The gap doubles","Aira explains","What Aarav can do next","Family Backup Card","LifeBackup"];
function Presentation(){
  const [scene,setScene]=useState(0),[play,setPlay]=useState(false),[switched,setSwitched]=useState(false);
  const [mapProfile,setMapProfile]=useState(demos.aarav);
  const p=demos.aarav,q=job(p,70000,0,false);
  useEffect(()=>{
    const key=(e:KeyboardEvent)=>{if(e.key==="ArrowRight")setScene(i=>Math.min(11,i+1));if(e.key==="ArrowLeft")setScene(i=>Math.max(0,i-1));};
    window.addEventListener("keydown",key);return ()=>window.removeEventListener("keydown",key);
  },[]);
  useEffect(()=>{if(!play||scene===11)return;const id=setTimeout(()=>setScene(scene+1),6500);return ()=>clearTimeout(id);},[scene,play]);
  return <main className="presentation" id="presentation"><div className="row between"><Brand/><div className="row"><button className="btn secondary btn-sm" onClick={()=>{const element=document.getElementById("presentation");if(document.fullscreenElement)void document.exitFullscreen().catch(()=>{});else void element?.requestFullscreen?.().catch(()=>{});}}>Fullscreen</button><Link className="btn secondary btn-sm" href="/dashboard">Exit presentation</Link></div></div><Head tag={`SCENE ${scene+1} OF 12 · FICTIONAL DEMO`} title={scenes[scene]} description={scene===11?"Your life changes. Does your protection keep up?":"Aarav · 23 · Software engineer"}/><section className="slide" key={scene}>
  {scene===0&&<h2>Back up the people who count on you.</h2>}
  {scene===1&&<div className="panel"><Pair label="Monthly pay" value={inr(p.income)}/><Pair label="Monthly family support" value={inr(calculate(p).monthly)}/></div>}
  {scene===2&&<ResponsibilityMap profile={mapProfile} onChange={setMapProfile}/>}
  {scene===3&&<div className="panel"><Pair label="Employer life cover" value={inr(p.employer??0)}/><Pair label="Estimated gap" value={inr(calculate(p).gap)}/></div>}
  {scene===4&&<><button className="btn" onClick={()=>setSwitched(!switched)}>{switched?"Reset job switch":"Switch job"} <ArrowRight size={16}/></button><Compare before={p} after={switched?q:p}/></>}
  {scene>=5&&scene<=7&&<Compare before={p} after={q}/>}
  {scene===8&&<div className="panel"><Sparkles/><p>{guided("switch job",p,q).text}</p></div>}
  {scene===9&&<div className="panel"><h3>Verify both employers’ coverage dates.</h3><p>Confirm the replacement death benefit and discuss the remaining estimate with an authorized professional.</p></div>}
  {scene===10&&<CardPreview data={{"Preferred name":"Aarav","Policy document location":"Private family folder","Nomination review status":"Review requested"}}/>}
  {scene===11&&<><h2>Back up the people who count on you.</h2><Link className="btn secondary" href="/pilot">Run the facilitated exercise</Link></>}</section><div className="row presentation-controls"><button className="btn secondary" disabled={!scene} onClick={()=>setScene(scene-1)}>Previous</button><button className="btn" disabled={scene===11} onClick={()=>setScene(scene+1)}>Next</button><button className="btn secondary" onClick={()=>{setScene(0);setSwitched(false);setMapProfile(demos.aarav);}}>Restart</button><button className="btn secondary" onClick={()=>{if(scene===11){setScene(0);setPlay(true);}else setPlay(!play);}}>{play&&scene!==11?"Pause":"Autoplay"}</button><div className="meter"><span style={{width:(scene+1)/12*100+"%"}}/></div></div></main>;
}