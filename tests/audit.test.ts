import {describe,expect,it} from "vitest";
import {amount,draftNeedsClarification,educationalNote,extract,guided} from "../src/lib/agent";
import {calculate,demos,profileSchema} from "../src/lib/finance";
import {job,jobTransition} from "../src/lib/simulation";

const p=demos.aarav;
describe("audit regressions",()=>{
  it("orders cover events and models a real gap after temporary continuation expires",()=>{
    const dates={leave:"2027-01-01",ends:"2027-01-15",starts:"2027-02-01",continues:false};
    expect(jobTransition(p,70000,1500000,dates)?.map(x=>[x.date,calculate(x.profile).gap])).toEqual([
      ["2027-01-01",1000000],["2027-01-15",2000000],["2027-02-01",500000]
    ]);
  });
  it("models overlap and expiry, inclusive start date, unknown inputs, and date validation",()=>{
    const dates={leave:"2027-01-01",ends:"2027-03-01",starts:"2027-01-01",continues:false};
    expect(jobTransition(p,70000,500000,dates)?.map(x=>[x.overlap,x.profile.employer])).toEqual([[true,1000000],[false,500000]]);
    expect(jobTransition({...p,employer:null},70000,500000,dates)?.[0]).toMatchObject({provisional:true,profile:{employer:500000}});
    expect(jobTransition(p,70000,0,{...dates,ends:"2027-02-30"})).toBeNull();
    expect(job({...p,employer:null},70000,1500000,true).employer).toBe(1500000);
    expect(job(p,70000,0,true).continues).toBe(false);
  });
  it("excludes a linked EMI only when full settlement is reflected",()=>{
    const l={...p.liabilities[0],emiResponsibilityId:"parents",monthlyEmi:2000};
    const result=calculate({...p,liabilities:[l]});
    expect(result).toMatchObject({monthly:13000,requirement:1860000,gap:760000,unresolvedEmis:[]});
    expect(calculate({...p,liabilities:[{...l,include:200000}]})).toMatchObject({monthly:15000,unresolvedEmis:[l.label]});
    expect(calculate({...p,liabilities:[{...l,insured:120000,include:180000}]}).monthly).toBe(13000);
    expect(calculate({...p,liabilities:[{...l,emiResponsibilityId:"missing"}]}).unresolvedEmis).toEqual([l.label]);
  });
  it("does not allow unrelated or contradictory statements to assign amounts or rewrite existing durations",()=>{
    expect(amount("-50k")).toBeNull();
    expect(amount("999999999 crore")).toBeNull();
    expect(draftNeedsClarification("I earn 50k or 70k")).toBe(true);
    expect(extract("Actually my salary is 70k, not 50k",p)).toBeNull();
    expect(extract("My company pays my salary of 70k",p)?.employer).toBe(1000000);
    expect(extract("10 years for both",p)).toBeNull();
    expect(extract("I earn 60k and support my parents",p)?.responsibilities[0].monthly).toBe(10000);
  });
  it("uses the active scenario for all quoted gaps and stays neutral when there are no identified commitments",()=>{
    const scenario=job(p,70000,1500000,false);
    expect(guided("what if I leave my job",p,scenario).text).toContain("₹5,00,000");
    expect(guided("what if I leave my job",demos.kabir).text).toContain("No immediate income-replacement requirement");
    expect(guided("how long could my parents be supported?",p).text).toContain("does not assign resources to individual beneficiaries");
  });
  it("rejects provider-written figures, advice and extra fields",()=>{
    expect(educationalNote({note:"verify-dates"})).toContain("last covered day");
    expect(educationalNote({note:"twenty lakh is guaranteed"})).toBeNull();
    expect(educationalNote({note:"verify-dates",guidance:"Buy ₹20 lakh of cover"})).toBeNull();
  });
  it("rejects negative, non-finite and out-of-bounds records and stays finite for tiny valid entries",()=>{
    expect(profileSchema.safeParse({...p,savings:-1}).success).toBe(false);
    expect(profileSchema.safeParse({...p,income:Infinity}).success).toBe(false);
    expect(profileSchema.safeParse({...p,employer:1e11}).success).toBe(false);
    const result=calculate({...demos.kabir,goals:[{id:"tiny",label:"Tiny",years:0,cost:Number.MIN_VALUE,inflation:0,future:true}]});
    expect(Number.isFinite(result.coverage)).toBe(true);
  });
});