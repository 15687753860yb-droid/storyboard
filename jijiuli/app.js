"use strict";
const scenes=window.STORYBOARD;
const nav=document.querySelector("#scene-nav");
const view=document.querySelector("#scene-view");
const toast=document.querySelector("#toast");
let toastTimer, renderToken=0;
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e};
const btn=(label,cl,fn)=>{const b=el("button",cl,label);b.type="button";b.addEventListener("click",fn);return b};
const say=(message)=>{toast.textContent=message;toast.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.classList.remove("show"),2100)};
async function copyText(text){
 try{if(navigator.clipboard&&window.isSecureContext){await navigator.clipboard.writeText(text)}else{throw new Error("Clipboard unavailable")}}
 catch{const ta=el("textarea","sr-only");ta.value=text;document.body.append(ta);ta.focus();ta.select();const ok=document.execCommand("copy");ta.remove();if(!ok){say("复制失败，请展开完整提示词手动复制");return}}
 say("已复制到剪贴板");
}
function downloadText(text,filename){const u=URL.createObjectURL(new Blob([text],{type:"text/plain;charset=utf-8"}));const a=el("a");a.href=u;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1000);say("已导出提示词")}
function parseGroup(raw){
 const chunks=raw.split(/\n━{10,}\n/).map(x=>x.trim()).filter(Boolean);
 const prefix=chunks.shift();
 const header=prefix.match(/^【[^\n]+】/)[0];
 const masters=[...prefix.slice(header.length).matchAll(/^【([^\n]+)】\s*\n([\s\S]*?)(?=^【[^\n]+】\s*$|\s*$)/gm)];
 // Split explicitly by heading lines to preserve paragraph breaks inside sections.
 const lines=prefix.slice(header.length).trim().split("\n");
 let section=null;const sections=[];
 for(const l of lines){const match=l.match(/^【(.+)】$/);if(match){if(section)sections.push(section);section={title:match[1],body:""}}else if(section){section.body+=(section.body?"\n":"")+l}}
 if(section)sections.push(section);
 const shots=[];const tails=[];
 for(const ch of chunks){const s=ch.match(/^【(S\d+)｜([^｜]+)｜([^】]+)】\n([^\n]+)\n/);if(!s){const m=ch.match(/^【([^\n]+)】\n([\s\S]*)$/);tails.push({title:m?m[1]:"衔接要求",body:m?m[2].trim():ch});continue}
 const fields=[];const content=ch.slice(s[0].length).trim();
 const marks=[...content.matchAll(/^(\d{2}) ([^：\n]+)：/gm)];
 for(let i=0;i<marks.length;i++){const m=marks[i];fields.push({number:m[1],label:m[2],body:content.slice(m.index+m[0].length,i+1<marks.length?marks[i+1].index:content.length).trim()})}
 shots.push({id:s[1],range:s[2],duration:s[3],seconds:parseFloat(s[3]),title:s[4],fields,raw:ch});
 }
 return {sections:sections.map(s=>({...s,body:s.body.trim()})),shots,tails};
}
function details(title,body,open=false,raw=false){const d=el("details");d.open=open;d.append(el("summary",null,title));const c=el(raw?"pre":"div",raw?"raw":"master-content",body);d.append(c);return d}
function updateNav(current){
 nav.replaceChildren();
 for(const s of scenes){
   const a=el("a","scene-link"+(s.number===current?" active":""));a.href="#scene-"+s.number;a.setAttribute("aria-label","第"+s.number+"场 "+s.name);if(s.number===current)a.setAttribute("aria-current","page");
   a.append(el("span","scene-num",String(s.number)));
   const names=el("span");names.append(el("span","scene-name",s.name),el("span","scene-status",s.groups.length?s.groups.length+" 组 · 已写入":"待编写"));
   a.append(names,el("span","scene-dot"+(s.groups.length?" ready":"")));nav.append(a);
 }
 const count=scenes.filter(s=>s.groups.length).length;document.querySelector("#progress-count").textContent=count+" / "+scenes.length+" 场";document.querySelector("#progress-fill").style.width=(100*count/scenes.length)+"%";
}
function buildGroup(scene,group,raw){
 const data=parseGroup(raw);
 let a=el("article","group");
 const head=el("header","group-head"), titleBlock=el("div"), t=el("div","group-title");
 t.append(el("span","group-id",group.id),el("h2",null,group.title));titleBlock.append(t);
 const meta=el("div","group-meta");meta.append(el("span",null,group.duration.toFixed(1)+" 秒"),el("span",null,data.shots.length+" 镜"),el("span",null,raw.length.toLocaleString("zh-CN")+" 字符"));titleBlock.append(meta);head.append(titleBlock);
 const actions=el("div","group-actions");actions.append(btn("复制完整组","btn primary",()=>copyText(raw)),btn("导出 TXT","btn",()=>downloadText(raw,"季九离_第"+scene.number+"场_"+group.id+".txt")));head.append(actions);a.append(head);
 const masters=el("div","masters");data.sections.forEach((s,i)=>masters.append(details(s.title,s.body,i===0)));a.append(masters);
 const sh=el("div","shots-head");sh.append(el("h3",null,"分镜 · 横向画板"),el("span","hint","横向滑动查看各镜完整12字段"));
 const scrollActions=el("div","scroll-actions");const strip=el("div","shot-strip");
 const left=btn("‹","",()=>strip.scrollBy({left:-365,behavior:"smooth"})),right=btn("›","",()=>strip.scrollBy({left:365,behavior:"smooth"}));left.setAttribute("aria-label","向左查看分镜");right.setAttribute("aria-label","向右查看分镜");scrollActions.append(left,right);sh.append(scrollActions);a.append(sh);
 const tl=el("div","timeline");
 data.shots.forEach((s,i)=>{const b=btn(s.id,"",()=>{const node=strip.children[i];strip.scrollTo({left:node.offsetLeft-strip.offsetLeft-20,behavior:"smooth"});tl.querySelectorAll("button").forEach(x=>x.classList.remove("selected"));b.classList.add("selected")});b.style.flexGrow=String(s.seconds);b.title=s.id+" · "+s.range+" · "+s.title;if(i===0)b.classList.add("selected");tl.append(b)});
 a.append(tl);
 for(const s of data.shots){
   const card=el("section","shot-card");
   const st=el("header","shot-title"), row=el("div","shot-title-row");row.append(el("strong",null,s.id),el("span",null,s.range+" · "+s.duration));st.append(row,el("div","shot-name",s.title));
   const summary=s.fields.find(f=>f.number==="02")?.body+" · "+(s.fields.find(f=>f.number==="04")?.body.split("\n")[0]??"");st.append(el("div","shot-tag",summary));card.append(st);
   for(const f of s.fields){const fe=el("div","field");fe.dataset.field=f.number;fe.append(el("div","field-label",f.number+" "+f.label),el("div","field-content",f.body));card.append(fe)}
   const sf=el("footer","shot-footer");sf.append(btn("复制本镜","btn compact",()=>copyText(s.raw)));card.append(sf);strip.append(card)
 }
 a.append(strip);
 const bottom=el("div","group-bottom");
 data.tails.forEach(s=>bottom.append(details(s.title,s.body,true)));
 bottom.append(details("查看完整组原文",raw,false,true));a.append(bottom);
 return a;
}
async function render(){
 const v=++renderToken;
 const id=Number(location.hash.match(/^#scene-(\d+)$/)?.[1]||18);
 const scene=scenes.find(s=>s.number===id)||scenes[0];
 updateNav(scene.number);view.replaceChildren();
 const head=el("header","scene-header"), h=el("div");
 h.append(el("div","eyeline","第 "+scene.number+" 场"),el("h1",null,scene.name),el("p","scene-time",scene.time));head.append(h);view.append(head);
 document.title="第"+scene.number+"场｜季九离 · 杨博段导演分镜";
 if(!scene.groups.length){const empty=el("div","empty");empty.append(el("div","empty-mark","—"),el("h2",null,"本场暂未写入分镜"),el("p",null,""));view.append(empty);return}
 const loading=el("div","loading","正在加载分镜…");view.append(loading);
 try{
  const all=await Promise.all(scene.groups.map(async g=>{const r=await fetch(g.file,{cache:"no-cache"});if(!r.ok)throw new Error("分镜原文未找到");return [g,await r.text()]}));
  if(v!==renderToken)return;loading.remove();
  for(const [g,raw] of all){view.append(buildGroup(scene,g,raw))}
 }catch(e){if(v!==renderToken)return;loading.className="error";loading.textContent="分镜加载失败："+e.message}
}
window.addEventListener("hashchange",()=>{render();window.scrollTo(0,0)});render();
