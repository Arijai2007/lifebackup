import {describe,expect,it} from "vitest";
import {demos} from "../src/lib/finance";
import {bridgeDefaults} from "../src/lib/cash-bridge";
import {handoffLines,readinessItems,readinessSummary} from "../src/lib/readiness";
import {comprehensionScore,emptyPilot,pilotCsv,post,pre,recordPilot} from "../src/lib/pilot";

describe("family readiness and pilot",()=>{
  it("includes loan and claims verification only when applicable",()=>{
    expect(readinessItems(demos.aarav).map(item=>item.id)).toEqual(["access","loan","cover","claims","handoff"]);
    expect(readinessItems(demos.kabir).map(item=>item.id)).toEqual(["access","handoff"]);
    expect(readinessItems({...demos.kabir,employer:null}).map(item=>item.id)).toContain("cover");
  });
  it("keeps unreviewed items open and excludes profile data from default export",()=>{
    const profile={...demos.aarav,name:"Sensitive name"};
    const review={access:"verified",loan:"follow-up"} as const;
    const items=readinessItems(profile),summary=readinessSummary(items,review);
    expect(summary.verified.map(item=>item.id)).toEqual(["access"]);
    expect(summary.pending.map(item=>item.id)).toContain("loan");
    const lines=handoffLines(items,review).join("\n");
    expect(lines).not.toContain(profile.name);
    expect(lines).not.toContain("HYPOTHETICAL CASH FLOW");
  });
  it("labels an optional cash flow snapshot as hypothetical and identifies its basis",()=>{
    const profile=demos.aarav;
    const report=handoffLines(readinessItems(profile),{},{
      assumptions:bridgeDefaults(profile),peak:245000,firstShortfall:0,basis:"scenario"
    }).join("\n");
    expect(report).toContain("HYPOTHETICAL CASH FLOW");
    expect(report).toContain("active Life Switch scenario at time of capture");
    expect(report).toContain("₹2,45,000");
  });
  it("scores only complete valid answers and aggregates counts without answers or identifiers",()=>{
    expect(comprehensionScore(pre,[0,undefined,1])).toBeNull();
    expect(comprehensionScore(pre,[0,2,1])).toBeNull();
    const before=comprehensionScore(pre,[1,0,0])!;
    const after=comprehensionScore(post,[0,0,1])!;
    expect([before,after]).toEqual([0,3]);
    const result=recordPilot(emptyPilot,before,after,true);
    expect(recordPilot(result,-1,3,true)).toBe(result);
    expect(pilotCsv(result)).toMatch(/\r\n1,0,3,3,1,1,1$/);
  });
});