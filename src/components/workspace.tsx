"use client";
import { createContext,useContext,useSyncExternalStore } from "react";
import { Profile,demos } from "../lib/finance";
export type Saved = {id:string; name:string; profile:Profile};
export type Message = {who:string; text:string};
export type Task = {id:string; title:string; date?:string; done?:boolean};
type State = {profile:Profile|null; scenario:Profile|null; draft:Profile|null; saved:Saved[]; messages:Message[]; tasks:Task[]; card:Record<string,string>; locale:"en"|"hi"; persistent:boolean; notices:boolean};
const initial:State={profile:null,scenario:null,draft:null,saved:[],messages:[],tasks:[],card:{},locale:"en",persistent:false,notices:true};
let current=initial;
let loaded=false;
const key="lifebackup-v1";
const listeners=new Set<()=>void>();
function update(next:State){
  current=next;
  try {
    sessionStorage.setItem(key,JSON.stringify(next));
    if(next.persistent) localStorage.setItem(key,JSON.stringify(next));
    else localStorage.removeItem(key);
    if(next===initial) sessionStorage.removeItem(key);
  } catch {}
  listeners.forEach(fn=>fn());
}
function subscribe(fn:()=>void){
  listeners.add(fn);
  if(!loaded){
    loaded=true;
    try{const stored=sessionStorage.getItem(key)??localStorage.getItem(key);if(stored) current={...initial,...JSON.parse(stored)};}catch{}
  }
  return ()=>{listeners.delete(fn);};
}
const Context=createContext({state:initial,patch:(_values:Partial<State>)=>{void _values;},demo:(_id:string)=>{void _id;},clear:()=>{}});
export function Workspace({children}:{children:React.ReactNode}){
  const state=useSyncExternalStore(subscribe,()=>current,()=>initial);
  return <Context.Provider value={{state,patch:values=>update({...current,...values}),demo:id=>update({...current,profile:structuredClone(demos[id]),draft:null,scenario:null,saved:[],messages:[],tasks:[],card:{}}),clear:()=>update(initial)}}>{children}</Context.Provider>;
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