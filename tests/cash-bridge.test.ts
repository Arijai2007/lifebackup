import {describe,expect,it} from "vitest";
import {bridgeDefaults,cashBridge} from "../src/lib/cash-bridge";
import {calculate,demos} from "../src/lib/finance";

const p=demos.aarav;
describe("household cash bridge",()=>{
  it("separates the peak cash need from the long-term protection gap",()=>{
    const result=cashBridge(p,bridgeDefaults(p));
    expect(result).toMatchObject({startingCash:100000,firstShortfall:0,peak:245000,closingUnfunded:0,protection:{gap:1000000}});
    expect(result.rows[3]).toMatchObject({payments:15000,cashNeeded:245000,payout:1000000,closingCash:755000,closingUnfunded:0});
  });
  it("keeps unpaid obligations outstanding for partial or unavailable payouts",()=>{
    const a=bridgeDefaults(p);
    expect(cashBridge(p,{...a,payoutPercent:25}).closingUnfunded).toBe(40000);
    expect(cashBridge(p,{...a,payoutPercent:0}).closingUnfunded).toBe(290000);
    expect(cashBridge(p,{...a,payoutMonth:8}).closingUnfunded).toBe(290000);
  });
  it("distinguishes a later obligation due date from an immediate cash need",()=>{
    const result=cashBridge(p,{...bridgeDefaults(p),obligationMonth:4});
    expect(result.rows[0].payments).toBe(0);
    expect(result.rows[4].payments).toBe(315000);
    expect(result.peak).toBe(0);
    expect(result.protection.gap).toBe(1000000);
  });
  it("counts each asset only when selected and does not draw more opening savings than entered",()=>{
    const invested={...p,investments:200000};
    const result=cashBridge(invested,{...bridgeDefaults(invested),accessibleSavings:200000,investmentMonth:2,payoutPercent:0});
    expect(result.startingCash).toBe(100000);
    expect(result.rows[1]).toMatchObject({investments:0,closingUnfunded:215000});
    expect(result.rows[2]).toMatchObject({investments:200000,closingUnfunded:30000});
    expect(result.closingUnfunded).toBe(90000);
  });
  it("uses nominal costs and reuses the audited linked loan EMI schedule",()=>{
    const profile={...p,mode:"advanced" as const,inflation:0,returns:12,liabilities:[{...p.liabilities[0],emiResponsibilityId:"parents",monthlyEmi:2000}]};
    const result=cashBridge(profile,bridgeDefaults(profile));
    expect(result.rows[1].payments).toBe(13000);
    expect(calculate(profile).timeline[1].due).toBeLessThan(13000);
  });
  it("keeps no-need profiles neutral and excludes unknown cover",()=>{
    const kabir=demos.kabir;
    expect(cashBridge(kabir,bridgeDefaults(kabir))).toMatchObject({firstShortfall:null,peak:0,knownLifeCover:0});
    expect(cashBridge({...p,employer:null},bridgeDefaults(p))).toMatchObject({knownLifeCover:0,closingUnfunded:290000});
  });
  it("rejects invalid assumptions instead of presenting a result",()=>{
    expect(()=>cashBridge(p,{...bridgeDefaults(p),payoutMonth:-1})).toThrow();
    expect(()=>cashBridge(p,{...bridgeDefaults(p),payoutPercent:110})).toThrow();
  });
});