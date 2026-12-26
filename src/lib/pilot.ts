export const pre=[
  {question:"Your pay rises, but your employer’s group life cover ends with no replacement. What can happen to the protection gap?", options:["It can increase","It must fall"],answer:0},
  {question:"A life policy may pay later. Can the assumed payout be counted as cash available at the start?",options:["Yes","No"],answer:1},
  {question:"You do not yet know whether cover continues after leaving a job. What is the next step?",options:["Assume it continues","Check with the insurer or employer"],answer:1},
] as const;
export const post=[
  {question:"Your salary and family commitments stay the same. Confirmed cover is replaced with a smaller benefit. What can happen to the estimated gap?",options:["It can increase","It must fall"],answer:0},
  {question:"Bills come due before an assumed payout. What should you check first?",options:["What cash the household can actually access","Only the policy’s face value"],answer:0},
  {question:"A scenario shows cash arriving in month three. What does that date establish?",options:["An insurer commitment","A planning assumption"],answer:1},
] as const;
export type Question = (typeof pre|typeof post)[number];

export function comprehensionScore(questions:readonly Question[],answers:readonly (number|undefined)[]) {
  if(answers.length!==questions.length||questions.some((question,i)=>answers[i]!==0&&answers[i]!==1))return null;
  return questions.reduce((score,question,i)=>score+Number(question.answer===answers[i]),0);
}

export type PilotAggregate = {sessions:number;beforeTotal:number;afterTotal:number;improved:number;followUpPass:number;verifiedNextStep:number};
export const emptyPilot:PilotAggregate={sessions:0,beforeTotal:0,afterTotal:0,improved:0,followUpPass:0,verifiedNextStep:0};

export function recordPilot(aggregate:PilotAggregate,before:number,after:number,nextStep:boolean):PilotAggregate {
  if(![before,after].every(score=>Number.isInteger(score)&&score>=0&&score<=3))return aggregate;
  return {
    sessions:aggregate.sessions+1,
    beforeTotal:aggregate.beforeTotal+before,
    afterTotal:aggregate.afterTotal+after,
    improved:aggregate.improved+Number(after>before),
    followUpPass:aggregate.followUpPass+Number(after>=2),
    verifiedNextStep:aggregate.verifiedNextStep+Number(nextStep),
  };
}
export function pilotCsv(pilot:PilotAggregate) {
  return [
    "completed_sessions,before_points,after_points,max_points_per_session,sessions_improved,follow_up_at_least_two_correct,facilitator_observed_next_step",
    [pilot.sessions,pilot.beforeTotal,pilot.afterTotal,3,pilot.improved,pilot.followUpPass,pilot.verifiedNextStep].join(","),
  ].join("\r\n");
}