import {set,del,entries} from 'idb-keyval'
import {schema,type Game,types,standard} from './model'
import {invalid} from './career'
export function restore(input:unknown){
if(input&&typeof input==='object'&&'version' in input&&input.version===0)input={...input,version:1,transportAuto:true}
const result=schema.safeParse(input)
if(!result.success)throw Error('Invalid or incompatible save file.')
const g=result.data
if((g.phase!=='Briefing'&&invalid(g))||!g.level||g.config.duration<=0||g.incidents.some((i,n)=>i.id!==n+1||i.needs.some(k=>k!=='Police'&&!types.some(t=>t===k)))||g.units.some(u=>u.task&&!g.incidents[u.task-1]||u.crew.some(id=>!g.officers[id-1])||u.status==='Patrolling'&&!u.patrol[u.index])||!['Briefing','Live'].includes(g.phase)&&g.phase==='Review'&&!g.history.length||g.fraction>=1||![0,1,2,5,10].includes(g.speed))throw Error('Inconsistent game data.')
return g
}
export async function save(g:Game){g.saved=Date.now();await set(g.id,structuredClone(g))}
export async function slots(){
const games:Game[]=[],bad:string[]=[]
for(const [key,value] of await entries())try{const g=restore(value);if(g.id!==key)throw Error();games.push(g)}catch{bad.push(String(key))}
return {games:games.sort((a,b)=>b.saved-a.saved),bad}
}
export const remove=del
export function copy(g:Game,name:string){return {...structuredClone(g),id:crypto.randomUUID(),name}}
export function download(g:Game){
const a=document.createElement('a')
a.href=URL.createObjectURL(new Blob([JSON.stringify(g)],{type:'application/json'}));a.download=g.name+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
export const defaults={config:standard,labels:true,calls:true,routes:false,markers:1,reduced:false,contrast:false,scale:1,notifications:true,tutorial:true,master:.6,sounds:true,speech:false,voice:'',volume:.8,rate:1,urgent:true}
export type Pref=typeof defaults
export function preferences():Pref{try{return {...defaults,...JSON.parse(localStorage.getItem('hc-settings')||'{}')}}catch{return structuredClone(defaults)}}
