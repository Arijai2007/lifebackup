import { Profile,calculate } from "./finance";
export const events=["Switch job","Freelance","Buy a house","Get married","Have a child","Salary hike","Complete a commitment","Custom event"] as const;
export type Event = typeof events[number];
export function job(p:Profile,income:number,replacement:number,continues:boolean):Profile {
  return {...p,income,employer:continues?(p.employer===null?null:Math.max(p.employer,replacement)):replacement,continues};
}
export function comparison(p:Profile,q:Profile) {
  const before=calculate(p),after=calculate(q);
  return {before,after,delta:after.gap-before.gap,percent:before.gap?(after.gap-before.gap)/before.gap*100:null};
}