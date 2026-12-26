"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowDownToLine, CalendarClock, CircleHelp } from "lucide-react";
import { cashBridge,bridgeDefaults,type BridgeAssumptions } from "../lib/cash-bridge";
import { inr,type Profile } from "../lib/finance";
import { Check,Choice,Head,Num,Pair } from "./ui";
import { download,useWorkspace } from "./workspace";

const monthLabel=(month:number)=>month===0?"At the start":"Month "+month;
const presets=[
  {label:"Short delay",payoutMonth:1,payoutPercent:100},
  {label:"Delayed payout",payoutMonth:3,payoutPercent:100},
  {label:"No payout",payoutMonth:3,payoutPercent:0},
];

export function CashBridge({profile,scenario}:{profile:Profile;scenario:Profile|null}) {
  const [basis,setBasis]=useState(false);
  return <>{scenario&&<div className="panel row" aria-label="Cash-flow basis"><strong>Use financial inputs from</strong><button className="btn secondary" aria-pressed={!basis} onClick={()=>setBasis(false)}>Confirmed profile</button><button className="btn secondary" aria-pressed={basis} onClick={()=>setBasis(true)}>Active hypothetical scenario</button></div>}<BridgeCalculator key={basis&&scenario?"scenario":"confirmed"} profile={basis&&scenario?scenario:profile} hypothetical={Boolean(basis&&scenario)}/></>;
}

function BridgeCalculator({profile,hypothetical}:{profile:Profile;hypothetical:boolean}) {
  const {patch}=useWorkspace();
  const [assumptions,setAssumptions]=useState(()=>bridgeDefaults(profile));
  const edit=(patch:Partial<BridgeAssumptions>)=>setAssumptions(current=>({...current,...patch}));
  const result=cashBridge(profile,assumptions);
  const anyCommitments=result.protection.requirement>0||assumptions.extraCosts>0;
  const cashLabel=result.firstShortfall===null?"No modeled shortfall":monthLabel(result.firstShortfall);
  const scenarioRows=result.rows.map(row=>[
    row.month,row.openingCash,row.openingUnfunded,row.payments,row.investments,row.payout,row.cashNeeded,row.closingCash,row.closingUnfunded,
  ].join(","));
  const exportPlan=()=>download("lifebackup-hypothetical-cash-flow.csv",[
    "Month (0 = start),Opening cash,Opening unfunded amount,Payments due,Investments released,Assumed payout,Cash needed before receipts,Closing cash,Unfunded at month end",
    ...scenarioRows,
  ].join("\r\n"),"text/csv");

  return <>
    <Head tag="HOUSEHOLD CASH BRIDGE" title="What can your family pay while waiting?" description="Stress-test the cash your household could access between a death and an assumed payout. Changes here are hypothetical and only affect this estimate."/>
    {hypothetical&&<p className="notice">This estimate uses the active Life Switch scenario. Your confirmed profile has not been edited.</p>}
    <div className="row bridge-presets" aria-label="Illustrative scenarios">
      {presets.map(preset=><button className="btn secondary" key={preset.label} aria-pressed={assumptions.payoutPercent===preset.payoutPercent&&(preset.payoutPercent===0||assumptions.payoutMonth===preset.payoutMonth)} onClick={()=>edit({payoutMonth:preset.payoutMonth,payoutPercent:preset.payoutPercent})}>{preset.label}</button>)}
      <button className="linkbtn" onClick={()=>setAssumptions(bridgeDefaults(profile))}>Reset assumptions</button>
    </div>
    <div className="grid sim-grid">
      <section className="panel">
        <h2 className="bridge-heading">Cash and timing assumptions</h2>
        <Num label="Savings the household can access at the start (₹)" value={assumptions.accessibleSavings} max={profile.savings} onChange={accessibleSavings=>edit({accessibleSavings})}/>
        <p className="subtle">Entered savings: {inr(profile.savings)}. Include only money the household can access at the start.</p>
        {profile.investments>0&&<><Check label={"Include liquid investments ("+inr(profile.investments)+")"} checked={assumptions.investmentMonth!==null} onChange={use=>edit({investmentMonth:use?1:null})}/>{assumptions.investmentMonth!==null&&<Num label="Investment release month" min={1} max={24} value={assumptions.investmentMonth} onChange={investmentMonth=>edit({investmentMonth:Math.trunc(investmentMonth)})}/>}</>}
        {result.protection.loans>0&&<><Pair label="Net outstanding obligations" value={inr(result.protection.loans)}/><Num label="Assumed month net obligations come due (0 = at the start)" value={assumptions.obligationMonth} max={24} onChange={obligationMonth=>edit({obligationMonth:Math.trunc(obligationMonth)})}/>{assumptions.obligationMonth>assumptions.months&&<p className="notice">The assumed due month falls outside the selected planning window.</p>}</>}
        <Num label="Additional one-time costs not already entered (₹)" value={assumptions.extraCosts} onChange={extraCosts=>edit({extraCosts})}/>
        <Choice label="Planning window" value={assumptions.months+" months"} options={["3 months","6 months","12 months","24 months"]} onChange={value=>edit({months:parseInt(value,10)})}/>
        <hr className="bridge-rule"/>
        <Pair label="Entered life cover with a known amount" value={inr(result.knownLifeCover)}/>
        {result.knownLifeCover>0&&<>
          <Num label="Assumed share of entered cover received (%)" max={100} value={assumptions.payoutPercent} onChange={payoutPercent=>edit({payoutPercent})}/>
          {assumptions.payoutPercent>0&&<Num label="Assumed payout month" min={1} max={24} value={assumptions.payoutMonth} onChange={payoutMonth=>edit({payoutMonth:Math.trunc(payoutMonth)})}/>}
        </>}
        {profile.employer===null&&<p className="notice">Unknown employer cover is excluded from receipts.</p>}
        {result.knownLifeCover>0&&assumptions.payoutPercent>0&&assumptions.payoutMonth>assumptions.months&&<p className="notice">The assumed payout falls outside the selected planning window.</p>}
        <p className="subtle">The selected timing and payout share are stress-test assumptions. Confirm policy and claim information with the insurer.</p>
      </section>
      <section className="panel bridge-result" aria-live="polite">
        <div className="eyebrow"><CalendarClock size={16}/> NEAR-TERM CASH NEED</div>
        <h2>Peak amount to bridge</h2>
        <strong className="bridge-amount">{inr(result.peak)}</strong>
        <p>{!anyCommitments?"No near-term payments were identified from these inputs.":result.peak>0?"The largest running shortfall before any receipts due in that month arrive.":"The entered household cash covers the modeled payments when they are due."}</p>
        <Pair label="First modeled shortfall" value={cashLabel}/>
        <Pair label={"Unfunded at end of month "+assumptions.months} value={inr(result.closingUnfunded)}/>
        <Pair label="Long-term estimated protection gap" value={inr(result.protection.gap)}/>
        <div className="bridge-actions">
          <h3>Check these with your household</h3>
          <ol>
            <li>Confirm which funds a trusted person can actually access at the start.</li>
            {result.protection.loans>0&&<li>Check due dates, applicable loan cover and how the lender handles outstanding balances.</li>}
            {result.knownLifeCover>0&&<li>Ask the insurer about its claims process and put the document location on your Family Backup Card.</li>}
            {!anyCommitments&&<li>Review the estimate if you take on someone’s financial support or a new obligation.</li>}
          </ol>
          <div className="row"><Link href="/readiness" className="btn secondary" onClick={()=>patch({bridgeHandoff:{assumptions:{...assumptions,payoutPercent:result.knownLifeCover?assumptions.payoutPercent:0},peak:result.peak,firstShortfall:result.firstShortfall,basis:hypothetical?"scenario":"profile"}})}>Take estimate to family drill</Link><button className="btn secondary" onClick={exportPlan}><ArrowDownToLine size={17}/> Download cash-flow plan</button></div>
        </div>
      </section>
    </div>
    <section className="panel">
      <h2 className="bridge-heading">Cash flow by month</h2>
      <div className="bridge-scroll" role="region" aria-label="Monthly payments, receipts and cash needs" tabIndex={0}>
        <table className="bridge-table">
          <caption>Payments are modeled before receipts in the same month.</caption>
          <thead><tr>{["Timing","Payments due","Receipts","Cash needed before receipts","Unfunded at month end"].map(column=><th key={column} scope="col">{column}</th>)}</tr></thead>
          <tbody>{result.rows.map(row=><tr key={row.month}>
            <th scope="row">{monthLabel(row.month)}</th><td>{inr(row.payments)}</td><td>{inr(row.investments+row.payout)}{row.payout>0&&<small>Includes assumed payout</small>}</td>
            <td className={row.cashNeeded>0?"bridge-short":""}>{inr(row.cashNeeded)}</td><td>{inr(row.closingUnfunded)}</td>
          </tr>)}</tbody>
        </table>
      </div>
    </section>
    <details className="panel disclosure">
      <summary><CircleHelp size={16}/> How the cash bridge is calculated</summary>
      <p>The schedule uses entered support and goals in payment-date rupees. Net outstanding obligations use the selected due month. Additional one-time costs are modeled at the start. If the profile uses advanced assumptions, payments include the entered inflation assumptions. The cash balance earns no modeled investment return.</p>
      <p>Month-end receipts first offset modeled unpaid amounts. The table assumes no borrowing, late fees, policy approval or automatic asset access. Loan balances are net of entered loan insurance offsets, so confirm when that benefit actually applies. Recheck dated obligations and accessible funds before using any result for a household decision.</p>
    </details>
  </>;
}