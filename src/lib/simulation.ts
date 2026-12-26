import { Profile,calculate } from "./finance";
export const events=["Switch job","Freelance","Buy a house","Get married","Have a child","Salary hike","Complete a commitment","Custom event"] as const;
export type Event = typeof events[number];
export function job(p:Profile,income:number,replacement:number,continues:boolean):Profile {
  const known = continues ? Math.max(p.employer??0,replacement) : replacement;
  return {...p,income,employer:continues&&p.employer===null&&!known?null:known,continues:false};
}
type JobDates = {leave:string; ends:string; starts:string; continues:boolean};
export function jobTransition(p:Profile, income:number, replacement:number, dates:JobDates) {
  const validDate = (date:string) => {
    const ms=Date.parse(date);
    return /^\d{4}-\d{2}-\d{2}$/.test(date)&&Number.isFinite(ms)&&new Date(ms).toISOString().slice(0,10)===date;
  };
  if (!validDate(dates.leave)||!validDate(dates.starts)||(!dates.continues&&!validDate(dates.ends))) return null;
  // Dates represent the first day without old cover and the first day with new cover.
  const dateSet = new Set([dates.leave,dates.starts,...(dates.continues?[]:[dates.ends])]);
  return [...dateSet].sort().map(date=>{
    const oldActive = dates.continues||date<dates.ends;
    const replacementActive = date>=dates.starts;
    const profile=job(p,income,replacementActive?replacement:0,oldActive);
    return {date,profile,oldActive,replacementActive,provisional:oldActive&&p.employer===null,overlap:oldActive&&replacementActive&&replacement>0};
  });
}
export function comparison(p:Profile,q:Profile) {
  const before=calculate(p),after=calculate(q);
  return {before,after,delta:after.gap-before.gap,percent:before.gap?(after.gap-before.gap)/before.gap*100:null};
}