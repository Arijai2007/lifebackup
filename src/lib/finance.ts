import { z } from "zod";

export const money = z.number().finite().min(0).max(1e10);
const rate = z.number().finite().min(-50).max(50);
export const responsibility = z.object({ id: z.string(), label: z.string().min(1).max(100), monthly: money, years: z.number().min(0).max(60), start: z.number().min(0).max(60), inflation: rate.optional() });
export const liability = z.object({ id: z.string(), label: z.string().min(1).max(100), balance: money, insured: money, include: money, emiIncluded: z.boolean(), monthlyEmi: money, emiResponsibilityId: z.string().optional() });
export const goal = z.object({ id: z.string(), label: z.string().min(1).max(100), cost: money, years: z.number().min(0).max(60), inflation: rate, future: z.boolean() });
export const profileSchema = z.object({
  name: z.string().min(1).max(60), age: z.number().int().min(18).max(120), occupation: z.string().max(100),
  employment: z.string().max(40), frequency: z.string().max(40), stability: z.string().max(40),
  income: money, expenses: money, savings: money, investments: money, personal: money, employer: money.nullable(), other: money,
  continues: z.boolean(), responsibilities: z.array(responsibility).max(100), liabilities: z.array(liability).max(100), goals: z.array(goal).max(100),
  mode: z.enum(["simple","advanced"]), inflation: rate, returns: rate, demo: z.string().optional()
});
export type Profile = z.infer<typeof profileSchema>;
export type Responsibility = z.infer<typeof responsibility>;
export type Liability = z.infer<typeof liability>;
export type Goal = z.infer<typeof goal>;
export const inr = (v: number) => new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",maximumFractionDigits:0}).format(v);
export const uid = () => globalThis.crypto.randomUUID();
export const empty: Profile = {name:"",age:18,occupation:"",employment:"Student",frequency:"Monthly",stability:"Regular",income:0,expenses:0,savings:0,investments:0,personal:0,employer:null,other:0,continues:false,responsibilities:[],liabilities:[],goals:[],mode:"simple",inflation:0,returns:0};
export const demos: Record<string,Profile> = {
  aarav:{...empty,demo:"aarav",name:"Aarav",age:23,occupation:"Software Engineer",employment:"Salaried",income:50000,expenses:20000,savings:100000,employer:1000000,responsibilities:[{id:"parents",label:"Parents",monthly:10000,years:10,start:0},{id:"sister",label:"Sister’s education",monthly:5000,years:10,start:0}],liabilities:[{id:"loan",label:"Outstanding obligation",balance:300000,insured:0,include:300000,emiIncluded:false,monthlyEmi:0}]},
  ishita:{...empty,demo:"ishita",name:"Ishita",age:26,occupation:"Freelance Designer",employment:"Freelancer",stability:"Irregular",income:65000,savings:300000,personal:500000,employer:0,responsibilities:[{id:"family",label:"Family",monthly:15000,years:8,start:0}],liabilities:[{id:"loan",label:"Outstanding obligation",balance:200000,insured:0,include:200000,emiIncluded:false,monthlyEmi:0}]},
  kabir:{...empty,demo:"kabir",name:"Kabir",age:21,occupation:"College Graduate",employment:"Currently unemployed",savings:50000,employer:0}
};
export const netLoan = (l: Liability) => Math.min(l.include, Math.max(0,l.balance-l.insured));
export function calculate(p: Profile) {
  const advanced = p.mode === "advanced";
  const loans = p.liabilities.reduce((sum,l)=>sum+netLoan(l),0);
  const horizon = Math.ceil(Math.max(0,...p.responsibilities.map(r=>(r.start+r.years)*12),...p.goals.map(g=>g.years*12)));
  const discount = (m:number) => advanced ? (1+p.returns/100)**(m/12) : 1;
  const resources = p.savings+p.investments+p.personal+(p.employer??0)+p.other;
  const confirmedEmis = new Map<string,number>();
  const unresolvedEmis: string[] = [];
  for (const liability of p.liabilities) {
    if (!liability.emiResponsibilityId || !liability.monthlyEmi) continue;
    const r = p.responsibilities.find(item=>item.id===liability.emiResponsibilityId);
    const credited = confirmedEmis.get(liability.emiResponsibilityId)??0;
    if (!r || netLoan(liability)+liability.insured<liability.balance || credited+liability.monthlyEmi>r.monthly) {
      unresolvedEmis.push(liability.label);
      continue;
    }
    confirmedEmis.set(r.id,credited+liability.monthlyEmi);
  }
  const netMonthly = (r: Responsibility) => r.monthly-(confirmedEmis.get(r.id)??0);
  const monthly = p.responsibilities.filter(r=>r.start===0&&r.years>0).reduce((sum,r)=>sum+netMonthly(r),0);
  let remaining = resources-loans, support = 0, failed = remaining < 0, supportCost = 0, goalsCost = 0;
  const byId: Record<string,number> = {};
  const timeline = Array.from({length:horizon+1},(_,m)=>{
    let due = 0, nominalDue = 0;
    for(const r of p.responsibilities) {
      const fraction = Math.max(0,Math.min(m,(r.start+r.years)*12)-Math.max(m-1,r.start*12));
      const payment = netMonthly(r)*fraction*(advanced?(1+(r.inflation??p.inflation)/100)**(m/12):1);
      const value = payment/discount(m);
      nominalDue+=payment;
      byId[r.id]=(byId[r.id]??0)+value;
      due+=value;
      supportCost+=value;
    }
    for(const g of p.goals.filter(g=>Math.ceil(g.years*12)===m)){
      const payment = g.cost*(advanced&&!g.future?(1+g.inflation/100)**g.years:1);
      const value = payment/discount(g.years*12);
      nominalDue+=payment;
      byId[g.id]=value; due+=value; goalsCost+=value;
    }
    remaining-=due;
    if(remaining < -1e-7) failed=true;
    if(!failed) support=m;
    return {month:m,remaining:Math.max(0,remaining),due,nominalDue};
  });
  const requirement = supportCost+goalsCost+loans;
  return {requirement,resources,gap:Math.max(0,requirement-resources),excess:Math.max(0,resources-requirement),coverage:requirement?Math.min(Number.MAX_VALUE,resources/requirement*100):null,support,horizon,covered:!failed,uncertain:p.employer===null,unresolvedEmis,loans,supportCost,goalsCost,timeline,monthly,byId,cashShort:Math.max(0,loans-p.savings-p.investments)};
}
export const supportText = (r: ReturnType<typeof calculate>)=>r.requirement===0?"No identified requirement":r.covered?"All entered commitments covered for the selected period.":r.support+" complete calendar months";
export function explanation(p:Profile) {
  const r=calculate(p);
  return (r.requirement===0?"No immediate income-replacement requirement was identified from the information entered.":`The estimated protection gap is ${inr(r.gap)}. Entered commitments total ${inr(r.requirement)} and available resources total ${inr(r.resources)}. Estimated support: ${supportText(r)}.`)+(r.uncertain?" Provisional: unverified employer cover is excluded.":"");
}