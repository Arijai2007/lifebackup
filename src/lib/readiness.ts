import { inr,type Profile } from "./finance";
import type { BridgeAssumptions } from "./cash-bridge";

export type ReviewStatus = "verified"|"follow-up";
export type Review = Partial<Record<ReviewId,ReviewStatus>>;
type ReviewId = "access"|"loan"|"cover"|"claims"|"handoff";
export type BridgeHandoff = {
  assumptions:BridgeAssumptions;
  peak:number;
  firstShortfall:number|null;
  basis:"profile"|"scenario";
};
export type ReviewItem = {id:ReviewId; title:string; check:string; next:string; href?:string};

export function readinessItems(profile:Profile):ReviewItem[] {
  const potentialCover=profile.personal>0||profile.other>0||profile.employer!==0;
  const items:ReviewItem[]=[{
    id:"access",title:"Confirm who can access the household’s cash",
    check:"Check what a trusted household member can access directly, and when. Review bills due before any assumed receipt.",
    next:"Check which accounts a household member can legally access and list the first bills due.",href:"/cash-bridge"
  }];
  if(profile.liabilities.some(item=>item.balance>0))items.push({
    id:"loan",title:"Check lender dates and obligations",
    check:"Confirm upcoming payment dates, the outstanding balance and any lender-specific insurance using your documents.",
    next:"Find the current loan statement and ask the lender how payments and any separate loan cover are handled.",href:"/responsibilities"
  });
  if(potentialCover)items.push({
    id:"cover",title:"Verify applicable life cover",
    check:"Confirm which policy is in force, the applicable benefit and any employment transition dates directly from the policy or issuer.",
    next:"Find the latest policy schedule and confirm coverage dates and benefits with the insurer or employer.",href:"/policy-decoder"
  },{
    id:"claims",title:"Find the official claims instructions",
    check:"Confirm the official contact route and required documents with the insurer. A nomination entry and a projected payout do not confirm a claim decision.",
    next:"Find the insurer’s official claims instructions and check where supporting documents are kept.",href:"/family-card"
  });
  items.push({
    id:"handoff",title:"Rehearse with a trusted person",
    check:"Ask them to locate the Family Backup Card and point to the first action they would take. Keep account credentials and full policy numbers private.",
    next:"Review the card together and have the trusted person explain where they would start.",href:"/family-card"
  });
  return items;
}

export function readinessSummary(items:ReviewItem[],review:Review) {
  const verified=items.filter(item=>review[item.id]==="verified");
  const pending=items.filter(item=>review[item.id]!=="verified");
  return {verified,pending};
}

export function handoffLines(items:ReviewItem[],review:Review,bridge?:BridgeHandoff|null) {
  const {verified,pending}=readinessSummary(items,review);
  const lines=[
    "Review together with a trusted person.",
    "Verification status is self-reported. Refer to official policy, lender and account records.",
    "",
    "VERIFIED BY YOU",
    ...verified.map(item=>"- "+item.title),
    ...(verified.length?[]:["No checks marked verified."]),
    "",
    "FOLLOW-UP ACTIONS",
    ...pending.map(item=>"- "+item.next),
    ...(pending.length?[]:["No follow-up items on this checklist."]),
  ];
  if(bridge) {
    const {assumptions,peak,firstShortfall,basis}=bridge;
    lines.push(
      "",
      "HYPOTHETICAL CASH FLOW",
      basis==="scenario"?"Source: active Life Switch scenario at time of capture.":"Source: profile entries at time of capture.",
      "Peak cash needed: "+inr(peak),
      "First modeled shortfall: "+(firstShortfall===null?"None in the selected window":firstShortfall===0?"At the start":"Month "+firstShortfall),
      "Planning window: "+assumptions.months+" months.",
      "Assumed payout: "+(assumptions.payoutPercent===0?"None":assumptions.payoutPercent+"% of entered cover in month "+assumptions.payoutMonth)+".",
      "Check actual due dates, fund access, cover and the insurer’s claims process before relying on these estimates."
    );
  }
  return lines;
}