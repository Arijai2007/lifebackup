"use client";
import { createContext,useContext,useSyncExternalStore } from "react";
import { Profile,demos,profileSchema } from "../lib/finance";
import type { BridgeHandoff,Review } from "../lib/readiness";
export type Saved = {id:string; name:string; profile:Profile};
export type Message = {who:string; text:string};
export type Task = {id:string; title:string; date?:string; done?:boolean};
type State = {profile:Profile|null; scenario:Profile|null; draft:Profile|null; saved:Saved[]; messages:Message[]; tasks:Task[]; card:Record<string,string>; review:Review; bridgeHandoff:BridgeHandoff|null; locale:"en"|"hi"; persistent:boolean; notices:boolean};
const initial:State={profile:null,scenario:null,draft:null,saved:[],messages:[],tasks:[],card:{},review:{},bridgeHandoff:null,locale:"en",persistent:false,notices:true};
let current=initial;
let loaded=false;
const key="lifebackup-v1";
const deletionKey=key+"-cleared";
let deletionStamp:string|null=null;
function notify(){listeners.forEach(fn=>fn());}
function discardSession(){try{sessionStorage.removeItem(key);sessionStorage.removeItem(deletionKey);}catch{}}
function onDeletion(e:StorageEvent){
  if(e.key!==deletionKey)return;
  deletionStamp=e.newValue;
  current=initial;
  discardSession();
  notify();
}
const listeners=new Set<()=>void>();
function update(next:State){
  const wasPersistent=current.persistent;
  current=next;
  try {
    if(next===initial) discardSession();
    else {
      sessionStorage.setItem(key,JSON.stringify(next));
      sessionStorage.setItem(deletionKey,deletionStamp??"");
    }
  } catch {}
  try {
    if(next.persistent) localStorage.setItem(key,JSON.stringify(next));
    else if(next===initial||wasPersistent) localStorage.removeItem(key);
  } catch {}
  notify();
}
function clear(){
  discardSession();
  try {
    deletionStamp=crypto.randomUUID();
    localStorage.removeItem(key);
    localStorage.setItem(deletionKey,deletionStamp);
  }catch{}
  update(initial);
}
function subscribe(fn:()=>void){
  listeners.add(fn);
  if(!loaded){
    loaded=true;
    let persistent:string|null=null;
    try {deletionStamp=localStorage.getItem(deletionKey);persistent=localStorage.getItem(key);}catch{}
    let session:string|null=null;
    try{
      if((sessionStorage.getItem(deletionKey)||null)===deletionStamp)session=sessionStorage.getItem(key);
      else discardSession();
    }catch{}
    try{
      const raw=JSON.parse(session??persistent??"null");
      if(raw&&typeof raw==="object"){
        current={...initial,...raw,profile:profileSchema.safeParse(raw.profile).data??null,scenario:profileSchema.safeParse(raw.scenario).data??null,saved:Array.isArray(raw.saved)?raw.saved.filter((x:Saved)=>x&&profileSchema.safeParse(x.profile).success):[]};
      }
    }catch{}
    window.addEventListener("storage",onDeletion);
  }
  return ()=>{listeners.delete(fn);};
}
const Context=createContext({state:initial,patch:(_values:Partial<State>)=>{void _values;},demo:(_id:string)=>{void _id;},clear:()=>{},finishReply:(_pending:Message[],_reply:Message)=>{void _pending;void _reply;}});
export function Workspace({children}:{children:React.ReactNode}){
  const state=useSyncExternalStore(subscribe,()=>current,()=>initial);
  return <Context.Provider value={{state,patch:values=>{const changed=values.profile!==undefined&&values.profile!==current.profile;update({...current,...(changed?{review:{},bridgeHandoff:null}:{}),...values});},demo:id=>update({...current,profile:structuredClone(demos[id]),draft:null,scenario:null,saved:[],messages:[],tasks:[],card:{},review:{},bridgeHandoff:null}),clear,finishReply:(pending,reply)=>{if(current.messages===pending)update({...current,messages:[...pending,reply]});}}}>{children}</Context.Provider>;
}
export function useWorkspace(){return useContext(Context);}
export function download(name:string,content:string,type="text/plain"){
  const url=URL.createObjectURL(new Blob([content],{type}));
  const a=document.createElement("a");a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
export async function pdf(name:string,title:string,lines:string[]){
  const {jsPDF}=await import("jspdf");const doc=new jsPDF();
  doc.setTextColor(13,37,65);doc.setFontSize(23);doc.text(title,17,24);doc.setFontSize(11);
  let y=38;
  for(const line of lines){
    const wrapped:string[]=doc.splitTextToSize(line.replaceAll("₹","INR ").replaceAll("→"," to ").replaceAll("’","'"),175);
    for(const part of wrapped){if(y>275){doc.addPage();y=24;}doc.text(part,17,y);y+=6;}y+=3;
  }
  doc.save(name+".pdf");
}