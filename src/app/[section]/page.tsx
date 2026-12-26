import { notFound } from "next/navigation";
import { Portal } from "../../components/portal";
const sections = ["onboarding","dashboard","responsibilities","simulator","cash-bridge","readiness","pilot","agent","policy-decoder","family-card","action-plan","learn","settings","presentation"];
export const dynamicParams = false;
export function generateStaticParams(){return sections.map(section=>({section}));}
export default async function Page({params}:{params:Promise<{section:string}>}){const {section}=await params;if(!sections.includes(section)) notFound();return <Portal section={section}/>;}