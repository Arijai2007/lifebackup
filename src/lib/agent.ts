import { Profile,calculate,empty,explanation,inr,supportText,uid } from "./finance";
import { job } from "./simulation";
import { z } from "zod";

const notes={
  "verify-dates":"Check the group policy certificate or ask the employer for the last covered day and when replacement cover starts.",
  "check-benefit":"Check which death benefit is applicable under the terms of the policy.",
  "review-assumptions":"Review the commitments, eligible resources and payment dates used by the estimate.",
  "confirm-documents":"Use the policy schedule and insurer’s official instructions to verify which documents are needed."
} as const;
const providerNote=z.strictObject({note:z.enum(Object.keys(notes) as (keyof typeof notes)[])});
export function educationalNote(output:unknown) {
  const parsed=providerNote.safeParse(output);
  return parsed.success?notes[parsed.data.note]:null;
}
export function amount(text:string) {
  const m=text.match(/(?<![\d,])([-−]?\d[\d,]*(?:\.\d+)?)\s*(crore|cr\b|करोड़|lakh|lac|लाख|l\b|thousand|हज़ार|हजार|k\b)?/i);
  if(!m)return null;
  const unit=m[2]?.toLowerCase()??"";
  const value=Number(m[1].replaceAll(",",""))*(/crore|cr|करोड़/.test(unit)?1e7:/lakh|lac|^l$|लाख/.test(unit)?1e5:/thousand|^k$|हज़ार|हजार/.test(unit)?1e3:1);
  return Number.isFinite(value)&&value>=0&&value<=1e10?value:null;
}
export function draftNeedsClarification(text:string) {
  return /\b(?:actually|instead|correction|either|maybe|approximately between|not)\b|[?]|[-−]\s*(?:₹\s*)?\d/i.test(text)
    || /(?:\d[\d,]*(?:\.\d+)?\s*(?:k|lakh|l|crore)?\s*)(?:or|to|and)\s*₹?\s*\d/i.test(text)
    || /(?:\d+(?:\.\d+)?\s*(?:years?|साल)).*(?:\d+(?:\.\d+)?\s*(?:years?|साल))/i.test(text);
}
export function extract(text:string,p:Profile=empty):Profile|null {
  if (draftNeedsClarification(text)) return null;
  let updated={...p},changed=false;
  const cash=String.raw`(?:₹\s*)?(\d[\d,.]*\s*(?:crore|cr\b|करोड़|lakh|lac|लाख|l\b|thousand|हज़ार|हजार|k\b)?)`;
  const read=(labels:string)=>{const a=text.match(new RegExp(`(?:${labels})\\s*(?:(?:is|are|gives me|provides|of|at|support|receive|:|=)\\s*){0,3}`+cash,"i"));return a?amount(a[1]):null;};
  const reverse=(labels:string)=>{const a=text.match(new RegExp(cash+`\\s*(?:(?:to|for|in|of|towards)\\s*)?(?:my\\s+)?(?:${labels})(?![a-z])`,"i"));return a?amount(a[1]):null;};
  for(const [key,labels] of [["income","earn|salary|income|कमाता|आय"],["savings","saving|बचत"],["employer","employer|company|कंपनी"],["personal","personal cover|individual cover"]] as const){
    if(key==="employer"&&!/life\s+cover|insurance|death\s+benefit|बीमा/i.test(text))continue;
    const n=read(labels)??reverse(labels);if(n!==null){updated={...updated,[key]:n};changed=true;}
  }
  const loanTerms="outstanding obligation|outstanding loan|loan|obligation|कर्ज़";
  const obligation=read(loanTerms)??reverse(loanTerms);
  if(obligation!==null){updated.liabilities=[...updated.liabilities.filter(l=>l.id!=="aira-obligation"),{id:"aira-obligation",label:"Outstanding obligation",balance:obligation,include:obligation,insured:0,emiIncluded:false,monthlyEmi:0}];changed=true;}
  for(const [label,pattern] of [["Parents","parents|माता-पिता"],["Sister’s education","sister|बहन"]] as const){
    const n=reverse(pattern)??read(pattern);
    if(n!==null){const previous=updated.responsibilities.find(r=>r.label===label);updated.responsibilities=[...updated.responsibilities.filter(r=>r.label!==label),{id:previous?.id??uid(),label,monthly:n,years:previous?.years??0,start:0}];changed=true;}
  }
  const years=text.match(/(\d+(?:\.\d+)?)\s*(?:years?|साल)/i);
  if(years&&Number(years[1])<=60&&updated.responsibilities.some(r=>!r.years)){updated.responsibilities=updated.responsibilities.map(r=>r.years?r:{...r,years:Number(years[1])});changed=true;}
  return changed?updated:null;
}
export function guided(question:string,p?:Profile|null,scenario?:Profile|null){
  const q=question.toLowerCase();
  if(!p)return {text:"Start with a summary such as “I earn 50k a month and give 10k to my parents.” I’ll prepare a draft for your review.",link:"/onboarding",label:"Open guided onboarding"};
  const r=calculate(p);
  if(r.requirement===0&&!scenario)return {text:explanation(p),link:"/action-plan",label:"Review future milestones"};
  if(/switch|leave|job|scenario|बदल/.test(q)){
    const after=calculate(scenario??job(p,Math.round(p.income*1.4),0,p.continues));
    return {text:`The estimated gap changes from ${inr(r.gap)} to ${inr(after.gap)} under this hypothetical scenario${scenario?".": " assuming a 40% pay increase and no replacement employer cover."} Check whether your old cover continues and confirm when replacement cover starts.${after.uncertain?" This estimate excludes unknown employer cover.":""}`,link:"/simulator",label:"Open Life Switch"};
  }
  if(/how long|runway|months|parents|कितने/.test(q))return {text:`Estimated support after reserving ${inr(r.loans)} for immediate obligations: ${supportText(r)}. This covers the household’s entered schedule; the model does not assign resources to individual beneficiaries.`,link:"/dashboard",label:"View protection timeline"};
  if(/check|policy|verify/.test(q))return {text:"Look for the applicable death benefit, coverage dates and exclusions in the policy schedule. Check group coverage with your employer or insurer.",link:"/policy-decoder",label:"Open Policy Decoder"};
  if(/house|home loan/.test(q))return {text:"Add the net home loan balance after applicable loan insurance. Exclude the same EMI from family support if the full balance is already included.",link:"/simulator",label:"Simulate a home loan"};
  return {text:explanation(p),link:"/action-plan",label:"Review your next steps"};
}