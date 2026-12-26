import { z } from "zod";
export const dynamic="force-static";
const body=z.object({topic:z.enum(["coverage","support","job","policy","general"])});
const output=z.object({guidance:z.string().min(4).max(650).refine(s=>!/[\d₹$%]/.test(s))});
export async function POST(request:Request){
  const key=process.env.OPENAI_API_KEY;
  if(!key)return Response.json({mode:"guided"});
  try {
    const payload=await request.text();
    if(payload.length>1024)return Response.json({mode:"guided"});
    const parsed=body.parse(JSON.parse(payload));
    const response=await fetch("https://api.openai.com/v1/chat/completions",{
      method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+key},signal:AbortSignal.timeout(7000),
      body:JSON.stringify({model:process.env.OPENAI_MODEL||"gpt-4.1-mini",messages:[{role:"system",content:"Give one concise educational follow-up about the supplied life insurance topic. No numbers, advice to buy products, or claim or coverage guarantees. Return an object with a guidance string."},{role:"user",content:parsed.topic}],response_format:{type:"json_object"},max_completion_tokens:160})
    });
    if(!response.ok)return Response.json({mode:"guided"});
    const result=await response.json();
    const validated=output.parse(JSON.parse(result.choices[0].message.content));
    return Response.json({mode:"live",...validated});
  } catch {return Response.json({mode:"guided"});}
}