"use client";
import { useId,useState } from "react";
import { ShieldCheck,ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { calculate,inr,Profile,supportText } from "../lib/finance";
export function Brand(){return <Link href="/" className="brand"><span className="logo"><ShieldCheck size={21}/></span>Life<span>Backup</span></Link>;}
export function Head({tag,title,description,children}:{tag:string;title:string;description:string;children?:React.ReactNode}){return <header className="pagehead"><div><div className="eyebrow">{tag}</div><h1>{title}</h1><p>{description}</p></div>{children}</header>;}
export function Num({label,value,onChange,max=1e10,min=0,step=1}:{label:string;value:number;onChange:(n:number)=>void;max?:number;min?:number;step?:number}){
  const id=useId();
  const [invalid,setInvalid]=useState(false);
  return <label className="field">{label}<input type="number" min={min} max={max} step={step} value={value} aria-invalid={invalid||undefined} aria-describedby={invalid?id:undefined} onChange={e=>{
    const n=Number(e.target.value);
    const valid=!e.target.validity.badInput&&Number.isFinite(n)&&n>=min&&n<=max;
    setInvalid(!valid);
    if(valid)onChange(n);
  }}/>{invalid&&<span id={id} role="alert">Enter a number from {min.toLocaleString("en-IN")} to {max.toLocaleString("en-IN")}. The previous value is still in use.</span>}</label>;
}
export function Text({label,value,onChange}:{label:string;value:string;onChange:(s:string)=>void}){return <label className="field">{label}<input maxLength={100} value={value} onChange={e=>onChange(e.target.value)}/></label>;}
export function Check({label,checked,onChange}:{label:string;checked:boolean;onChange:(b:boolean)=>void}){return <label className="check"><input type="checkbox" checked={checked} onChange={e=>onChange(e.target.checked)}/>{label}</label>;}
export function Choice({label,value,options,onChange}:{label:string;value:string;options:string[];onChange:(s:string)=>void}){return <label className="field">{label}<select value={value} onChange={e=>onChange(e.target.value)}>{options.map(o=><option key={o}>{o}</option>)}</select></label>;}
export function Pair({label,value}:{label:string;value:string}){return <div className="pair"><span>{label}</span><strong>{value}</strong></div>;}
export function Breakdown({profile}:{profile:Profile}){const r=calculate(profile);return <details className="panel disclosure"><summary>How we calculated this</summary><p>{profile.mode==="simple"?"Monthly contributions × 12 × duration, plus immediate net obligations and entered goals.":"Each scheduled payment is adjusted for inflation and discounted back to today. Returns are assumptions."}</p><Pair label="Support commitments" value={inr(r.supportCost)}/><Pair label="Net immediate obligations" value={inr(r.loans)}/><Pair label="Financial goals" value={inr(r.goalsCost)}/><Pair label="Resources available after death" value={inr(r.resources)}/><Pair label="Estimated support" value={supportText(r)}/>{r.uncertain&&<p>Provisional. Unknown employer cover is excluded. Enter a confirmed or hypothetical amount to compare.</p>}{r.unresolvedEmis.length>0&&<p className="notice">Review possible EMI overlap for {r.unresolvedEmis.join(", ")}. The linked payment stays in family support until the entire balance is accounted for and the amount fits the linked contribution.</p>}{r.cashShort>0&&<p>Accessible cash and investments fall short of immediate obligations by {inr(r.cashShort)}. Insurance payout timing can vary.</p>}<p className="subtle">Educational estimate for entered commitments. Employer cover and claim eligibility depend on policy terms.</p></details>;}
export function Tile({href,title,description,icon}:{href:string;title:string;description:string;icon:React.ReactNode}){return <Link className="panel tile" href={href}><span className="tile-icon">{icon}</span><ArrowUpRight size={17} className="tile-arrow"/><h3>{title}</h3><p>{description}</p></Link>;}
export function Disclaimer(){return <span>LifeBackup is an independent student concept for SBI Life IdeationX 3.0. Educational estimates only.</span>;}
