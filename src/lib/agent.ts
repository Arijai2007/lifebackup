import { Profile,calculate,empty,explanation,inr,supportText,uid } from "./finance";
import { job } from "./simulation";
export function amount(text:string) {
  const m=text.match(/(\d[\d,]*(?:\.\d+)?)\s*(crore|cr\b|करोड़|lakh|lac|लाख|l\b|thousand|हज़ार|हजार|k\b)?/i);
  if(!m)return null;
  const unit=m[2]?.toLowerCase()??"";
  return Math.min(1e10,Number(m[1].replaceAll(",",""))*(/crore|cr|करोड़/.test(unit)?1e7:/lakh|lac|^l$|लाख/.test(unit)?1e5:/thousand|^k$|हज़ार|हजार/.test(unit)?1e3:1));
}
export function extract(text:string,p:Profile=empty):Profile|null {
  let updated={...p},changed=false;
  const cash=String.raw`(?:₹\s*)?(\d[\d,.]*\s*(?:crore|cr\b|करोड़|lakh|lac|लाख|l\b|thousand|हज़ार|हजार|k\b)?)`;
  const read=(labels:string)=>{const a=text.match(new RegExp(`(?:${labels})[^\\d,.]{0,24}`+cash,"i"));return a?amount(a[1]):null;};
  const reverse=(labels:string)=>{const a=text.match(new RegExp(cash+`[^\\d,.]{0,24}(?:${labels})`,"i"));return a?amount(a[1]):null;};
  for(const [key,labels] of [["income","earn|salary|income|कमाता|आय"],["savings","saving|बचत"],["employer","employer|company|कंपनी"],["personal","personal cover|individual cover"]] as const){
    const n=read(labels)??reverse(labels);if(n!==null){updated={...updated,[key]:n};changed=true;}
  }
  const obligation=read("loan|obligation|outstanding|कर्ज़")??reverse("loan|obligation|outstanding|कर्ज़");
  if(obligation!==null){updated.liabilities=[...updated.liabilities.filter(l=>l.id!=="aira-obligation"),{id:"aira-obligation",label:"Outstanding obligation",balance:obligation,include:obligation,insured:0,emiIncluded:false,monthlyEmi:0}];changed=true;}
  for(const [label,pattern] of [["Parents","parents|माता-पिता"],["Sister’s education","sister|बहन"]] as const){
    const n=reverse(pattern)??read(pattern);
    if(n!==null){const previous=updated.responsibilities.find(r=>r.label===label);updated.responsibilities=[...updated.responsibilities.filter(r=>r.label!==label),{id:previous?.id??uid(),label,monthly:n,years:previous?.years??0,start:0}];changed=true;}
  }
  const years=text.match(/(\d+(?:\.\d+)?)\s*(?:years?|साल)/i);
  if(years&&updated.responsibilities.length){updated.responsibilities=updated.responsibilities.map(r=>({...r,years:Math.min(60,Number(years[1]))}));changed=true;}
  return changed?updated:null;
}
export function guided(question:string,p?:Profile|null,scenario?:Profile|null){
  const q=question.toLowerCase();
  if(!p)return {text:"Start with a summary such as “I earn 50k a month and give 10k to my parents.” I’ll prepare a draft for your review.",link:"/onboarding",label:"Open guided onboarding"};
  const r=calculate(p);
  if(/switch|leave|job|scenario|बदल/.test(q)){
    const after=calculate(scenario??job(p,Math.round(p.income*1.4),0,p.continues));
    return {text:`The estimated gap changes from ${inr(r.gap)} to ${inr(after.gap)} under this scenario. Check whether your old cover continues and confirm when replacement cover starts.${after.uncertain?" This estimate excludes unknown employer cover.":""}`,link:"/simulator",label:"Open Life Switch"};
  }
  if(/how long|runway|months|parents|कितने/.test(q))return {text:`Estimated support after reserving ${inr(r.loans)} for immediate obligations: ${supportText(r)}.`,link:"/dashboard",label:"View protection timeline"};
  if(/check|policy|verify/.test(q))return {text:"Look for the applicable death benefit, coverage dates and exclusions in the policy schedule. Check group coverage with your employer or insurer.",link:"/policy-decoder",label:"Open Policy Decoder"};
  if(/house|home loan/.test(q))return {text:"Add the net home loan balance after applicable loan insurance. Exclude the same EMI from family support if the full balance is already included.",link:"/simulator",label:"Simulate a home loan"};
  return {text:explanation(p),link:"/action-plan",label:"Review your next steps"};
}