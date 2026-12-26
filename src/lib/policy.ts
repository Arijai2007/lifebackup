export const fields=["Insurance provider","Product name","Policy type","Sum assured","Death benefit","Premium amount","Premium frequency","Policy duration","Premium payment duration","Policy maturity date","Important exclusions","Riders","Nomination information","Conditions affecting coverage"] as const;
export type PolicyRow={field:typeof fields[number];value:string;excerpt:string;page:number|null;status:"Found in document"|"Needs confirmation"|"Not found"};
export const sample="Insurance provider: Example Life (fictional)\nProduct name: Sample Term Plan\nPolicy type: Term life\nSum assured: INR 500000\nDeath benefit: INR 500000 subject to applicable policy conditions\nPremium amount: INR 2400\nPremium frequency: Annual\nPolicy duration: 20 years\nPremium payment duration: 20 years\nNomination information: Refer to signed nomination schedule\nConditions affecting coverage: Subject to the fictional contract and premiums being current.";
export function parsePolicy(pages:string[]):PolicyRow[]{
  return fields.map(field=>{
    const alias=field==="Insurance provider"?"insurance provider|insurer":field;
    const pattern=new RegExp(`(?:^|[\\n;])\\s*(?:${alias})\\s*[:–-]\\s*([^\\n;]+)`,"i");
    for(let i=0;i<pages.length;i++){const match=pages[i].match(pattern);if(match?.[1].trim())return {field,value:match[1].trim().slice(0,360),excerpt:match[0].trim().slice(0,400),page:i+1,status:/death benefit|conditions|exclusions/i.test(field)?"Needs confirmation":"Found in document"};}
    return {field,value:"",excerpt:"",page:null,status:"Not found"};
  });
}