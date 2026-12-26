import {describe,it,expect} from "vitest";
import {calculate,demos,explanation} from "../src/lib/finance";
import {job,comparison} from "../src/lib/simulation";
import {guided,extract,amount} from "../src/lib/agent";
import {parsePolicy,sample} from "../src/lib/policy";
const p=demos.aarav;
describe("financial model",()=>{
  it("calculates Aarav’s baseline and full support months",()=>{const r=calculate(p);expect(r).toMatchObject({requirement:2100000,resources:1100000,gap:1000000,support:53});expect(r.coverage).toBeCloseTo(52.38095);});
  it("removes expired employment cover and discloses immediate shortfall",()=>expect(calculate(job(p,70000,0,false))).toMatchObject({resources:100000,gap:2000000,support:0,cashShort:200000}));
  it("counts replacement employer protection",()=>expect(calculate(job(p,70000,1500000,false))).toMatchObject({gap:500000,resources:1600000}));
  it("does not change needs when salary alone rises",()=>expect(calculate({...p,income:70000}).gap).toBe(1000000));
  it("matches Ishita’s profile",()=>expect(calculate(demos.ishita)).toMatchObject({requirement:1640000,gap:840000}));
  it("handles no identified requirements",()=>expect(calculate(demos.kabir)).toMatchObject({requirement:0,gap:0,coverage:null}));
  it("shows excess protection",()=>expect(calculate({...p,personal:1500000})).toMatchObject({gap:0,excess:500000}));
  it("isolates comparisons from the original",()=>{expect(comparison(p,job(p,70000,0,false)).percent).toBe(100);expect(p.employer).toBe(1000000);});
  it("clearly excludes unknown cover",()=>{expect(calculate({...p,employer:null}).uncertain).toBe(true);expect(explanation({...p,employer:null})).toContain("Provisional");});
  it("keeps missing policy details unknown",()=>expect(parsePolicy([sample]).find(r=>r.field==="Riders")).toMatchObject({status:"Not found",value:"",page:null}));
  it("matches simple and advanced zero rates",()=>expect(calculate({...p,mode:"advanced"})).toEqual(calculate(p)));
  it("uses engine figures in Aira",()=>expect(guided("leave my job",p,job(p,70000,0,false)).text).toContain("₹20,00,000"));
  it("uses fractional support months, offsets loan cover and discounts goals",()=>{
    const r=calculate({...p,mode:"advanced",returns:10,responsibilities:[{id:"r",label:"Help",monthly:100,years:0.125,start:0,inflation:10}],liabilities:[{...p.liabilities[0],insured:50000}],goals:[{id:"g",label:"Goal",years:1,cost:1100,future:true,inflation:0}]});
    expect(r.supportCost).toBeCloseTo(150);expect(r.loans).toBe(250000);expect(r.goalsCost).toBeCloseTo(1000);
  });
  it("reads Indian denominations and a guided draft",()=>{expect(amount("2.5L")).toBe(250000);expect(amount("1 करोड़")).toBe(10000000);const draft=extract("I earn 50k a month, give 10k to my parents and 5k for my sister's studies. My company gives me 10 lakh insurance.");expect(draft?.income).toBe(50000);expect(draft?.responsibilities.map(r=>r.monthly)).toEqual([10000,5000]);expect(draft?.employer).toBe(1000000);});
});