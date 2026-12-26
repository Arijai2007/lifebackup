import { z } from "zod";
import { educationalNote } from "../../../lib/agent";
export const dynamic="force-static";
const body=z.object({topic:z.enum(["coverage","support","job","policy","general"])});

export async function POST(request:Request){
  const key=process.env.OPENAI_API_KEY;
  if(!key)return Response.json({mode:"guided"});
  try {
    const payload=await request.text();
    if(payload.length>1024)return Response.json({mode:"guided"});
    const parsed=body.parse(JSON.parse(payload));
    const response=await fetch("https://api.openai.com/v1/chat/completions",{
      method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+key},signal:AbortSignal.timeout(7000),
      body:JSON.stringify({model:process.env.OPENAI_MODEL||"gpt-4.1-mini",messages:[{role:"system",content:"Select a follow-up education category for the supplied topic. Return only a JSON object with one key, note. Valid values are verify-dates, check-benefit, review-assumptions, confirm-documents. Never return free text."},{role:"user",content:parsed.topic}],response_format:{type:"json_object"},max_completion_tokens:160})
    });
    if(!response.ok)return Response.json({mode:"guided"});
    const result=await response.json();
    const guidance=educationalNote(JSON.parse(result.choices[0].message.content));
    return Response.json(guidance?{mode:"live",guidance}:{mode:"guided"});
  } catch {return Response.json({mode:"guided"});}
}