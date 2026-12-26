import { z } from "zod";
import { calculate, money, type Profile } from "./finance";

export const bridgeAssumptions = z.object({
  accessibleSavings: money,
  investmentMonth: z.number().int().min(1).max(24).nullable(),
  payoutMonth: z.number().int().min(1).max(24),
  payoutPercent: z.number().min(0).max(100),
  extraCosts: money,
  obligationMonth: z.number().int().min(0).max(24),
  months: z.number().int().min(1).max(24),
});
export type BridgeAssumptions = z.infer<typeof bridgeAssumptions>;

export function bridgeDefaults(profile:Profile):BridgeAssumptions {
  return {accessibleSavings:profile.savings,investmentMonth:null,payoutMonth:3,payoutPercent:100,extraCosts:0,obligationMonth:0,months:6};
}

export function cashBridge(profile:Profile,assumptions:BridgeAssumptions) {
  const a=bridgeAssumptions.parse(assumptions);
  const protection=calculate(profile);
  const startingCash=Math.min(profile.savings,a.accessibleSavings);
  const knownLifeCover=profile.personal+profile.other+(profile.employer??0);
  let balance=startingCash;
  const rows=Array.from({length:a.months+1},(_,month)=>{
    const openingCash=Math.max(0,balance);
    const openingUnfunded=Math.max(0,-balance);
    const payments=(protection.timeline[month]?.nominalDue??0)+(month===a.obligationMonth?protection.loans:0)+(month===0?a.extraCosts:0);
    balance-=payments;
    const cashNeeded=Math.max(0,-balance);
    const investments=month===a.investmentMonth?profile.investments:0;
    const payout=month===a.payoutMonth?knownLifeCover*a.payoutPercent/100:0;
    balance+=investments+payout;
    return {month,openingCash,openingUnfunded,payments,cashNeeded,investments,payout,closingCash:Math.max(0,balance),closingUnfunded:Math.max(0,-balance)};
  });
  const peak=rows.reduce((max,row)=>Math.max(max,row.cashNeeded),0);
  return {
    startingCash,knownLifeCover,peak,firstShortfall:rows.find(row=>row.cashNeeded>1e-7)?.month??null,
    closingUnfunded:rows.at(-1)?.closingUnfunded??0, rows, protection,
  };
}