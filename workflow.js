const KEY="kaoyan_group_vocab_v2";
const $=id=>document.getElementById(id);
const today=()=>new Date().toLocaleDateString('en-CA');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const all=[...ALL.conf,...ALL.near], byId=new Map(all.map(g=>[g.id,g]));
let state={},list=[],idx=0,shown=false,storageError=false;
try{state=JSON.parse(localStorage.getItem(KEY)||'{}')}catch(e){state={}}
function normalize(x){
  if(!x||typeof x!=='object'||Array.isArray(x))throw Error('备份内容无效');
  const groups={};
  for(const [id,v] of Object.entries(x.groups||{}))if(byId.has(id)&&v&&typeof v==='object')groups[id]={status:v.status==='wrong'?'wrong':v.status==='known'?'known':undefined,last:typeof v.last==='string'?v.last:undefined,reps:Math.max(0,Number(v.reps)||0),interval:Math.max(0,Number(v.interval)||0),ease:Math.max(1.3,Number(v.ease)||2.5),due:typeof v.due==='string'?v.due:undefined,correct:Math.max(0,Number(v.correct)||0),wrong:Math.max(0,Number(v.wrong)||0)};
  const daily={};for(const [day,n] of Object.entries(x.daily||{}))if(/^\d{4}-\d{2}-\d{2}$/.test(day))daily[day]=Math.max(0,Number(n)||0);
  const session=x.session&&Array.isArray(x.session.ids)?{ids:x.session.ids.filter(id=>byId.has(id)),index:Math.max(0,Number(x.session.index)||0),deck:x.session.deck==='near'?'near':'conf',mode:x.session.mode||'seq',shown:!!x.session.shown}:null;
  return {version:3,groups,daily,session};
}
try{state=normalize(state)}catch(e){state=normalize({})}
function get(g){return state.groups[g.id]||{}}
function persist(){try{localStorage.setItem(KEY,JSON.stringify(state));storageError=false}catch(e){storageError=true}stats()}
function addDays(n){const d=new Date();d.setHours(12,0,0,0);d.setDate(d.getDate()+n);return d.toLocaleDateString('en-CA')}
function due(g){const r=get(g);return !!r.due&&r.due<=today()}
function stats(){
  const known=all.filter(g=>get(g).status==='known').length,wrong=all.filter(g=>get(g).status==='wrong').length,dueCount=all.filter(due).length;
  const attempts=Object.values(state.daily).reduce((a,b)=>a+b,0),days=Object.keys(state.daily).sort().reverse(),recent=days.slice(0,7).map(d=>`<tr><td>${d}</td><td>${state.daily[d]}</td></tr>`).join('');
  let streak=0,d=new Date();if(!state.daily[today()])d.setDate(d.getDate()-1);while(state.daily[d.toLocaleDateString('en-CA')]){streak++;d.setDate(d.getDate()-1)}
  $('total').textContent=all.length;$('known').textContent=known;$('remaining').textContent=all.length-known;$('today').textContent=state.daily[today()]||0;$('bar').style.width=known/all.length*100+'%';$('progressText').textContent=`已掌握 ${known} / ${all.length} 组（${Math.round(known/all.length*100)}%）`;
  $('statsPanel').innerHTML=`<div class="stats"><div class="stat"><b>${dueCount}</b><span>今日到期</span></div><div class="stat"><b>${wrong}</b><span>待重学</span></div><div class="stat"><b>${attempts}</b><span>累计作答</span></div><div class="stat"><b>${streak}</b><span>连续学习天数</span></div></div><p>已掌握 ${known} 组 · 已学习 ${all.filter(g=>get(g).last).length} 组</p><h3>最近学习</h3><table><thead><tr><th>日期</th><th>作答次数</th></tr></thead><tbody>${recent||'<tr><td colspan="2">暂无记录</td></tr>'}</tbody></table>${storageError?'<p role="alert">本地存储失败，请立即导出备份并检查浏览器存储空间。</p>':''}`;
  $('resume').disabled=!state.session||state.session.index>=state.session.ids.length;
}
function pool(){return ALL[$('deck').value]}
function checkpoint(){state.session={ids:list.map(g=>g.id),index:idx,deck:$('deck').value,mode:$('order').value,shown};persist()}
function start(custom,mode){let p=custom||pool().filter(g=>!get(g).last);mode=mode||$('order').value;if(mode==='due')p=pool().filter(due);if(mode==='wrong')p=pool().filter(g=>get(g).status==='wrong');if(mode==='random')p=[...p].sort(()=>Math.random()-.5);list=p;idx=0;shown=false;checkpoint();draw()}
function resume(){if(!state.session)return;list=state.session.ids.map(id=>byId.get(id)).filter(Boolean);idx=Math.min(state.session.index,list.length);$('deck').value=state.session.deck;$('order').value=state.session.mode;draw(!!state.session.shown)}
function draw(restore=false){let g=list[idx];shown=restore;if(!g){$('meta').textContent='本轮完成';$('front').textContent='这一轮背完了！';$('sub').textContent='可继续新组、到期复习或错组重学。';$('rootHint').classList.add('hidden');$('back').classList.add('hidden');stats();return}
  $('meta').textContent=`${idx+1} / ${list.length} · ${g.id} · ${g.deck==='near'?'意思相近词':'相似易混词'}${get(g).due?' · 下次复习 '+get(g).due:''}`;$('front').textContent=g.title.replace(/^\d+\.\s*/,'').replace(/^G\d+\s*/,'');$('sub').textContent=g.deck==='near'?'记整体意思即可，不必纠结细微差别':g.reason;$('rootHint').textContent=rootInfo(g);$('back').textContent=answer(g);$('rootHint').classList.toggle('hidden',!shown);$('back').classList.toggle('hidden',!shown)
}
function reveal(){if(!list[idx])return;shown=true;$('back').classList.remove('hidden');$('rootHint').classList.remove('hidden');checkpoint()}
function mark(status){const g=list[idx];if(!g)return;const old=get(g),ok=status==='known',reps=ok?(old.reps||0)+1:0,interval=ok?(reps===1?1:reps===2?3:Math.max(1,Math.round((old.interval||3)*(old.ease||2.5)))):1,ease=Math.max(1.3,(old.ease||2.5)+(ok?0.1:-0.2));state.groups[g.id]={...old,status,last:today(),reps,interval,ease,due:addDays(interval),correct:(old.correct||0)+(ok?1:0),wrong:(old.wrong||0)+(ok?0:1)};state.daily[today()]=(state.daily[today()]||0)+1;idx++;shown=false;checkpoint();draw()}
function move(n){idx=Math.max(0,Math.min(list.length,idx+n));shown=false;checkpoint();draw()}
function browse(){const d=$('browseDeck').value,q=$('search').value.toLowerCase().trim(),p=ALL[d].filter(g=>(g.title+' '+(g.words||[]).map(w=>typeof w==='string'?w:w.word+' '+w.meaning).join(' ')+' '+(g.distinction||'')).toLowerCase().includes(q));$('resultCount').textContent=`共找到 ${p.length} 组（显示前 120 组）`;$('results').innerHTML=p.slice(0,120).map(g=>`<div class="group"><h3>${esc(g.title)}</h3>${g.deck==='conf'?g.words.map(w=>`<div class="wordrow"><b>${esc(w.word)}</b> <span class="small">${esc(w.phonetic)}</span><br>${esc(w.meaning)}</div>`).join(''):`<p>整体意思：${esc(g.overall)}</p><details><summary>查看详细辨析</summary><p>${esc(g.distinction)}</p><p>搭配：${esc(g.collocations)}</p><p>例句：${esc(g.example)}</p></details>`}</div>`).join('')}
function wrong(){const p=all.filter(g=>get(g).status==='wrong');$('wrongList').innerHTML=p.length?p.map(g=>`<div class="group"><b>${esc(g.title)}</b><span class="small"> · 错 ${get(g).wrong||1} 次 · ${get(g).due&&due(g)?'现在可复习':'下次 '+(get(g).due||'随时')}</span></div>`).join(''):'<p>目前没有待重学的组。</p>'; $('reviewWrong').disabled=!p.length;$('reviewWrong').onclick=()=>{document.querySelector('[data-tab=study]').click();start(p,'custom')}}
$('start').onclick=()=>start();$('resume').onclick=resume;$('reveal').onclick=reveal;$('know').onclick=()=>mark('known');$('miss').onclick=()=>mark('wrong');$('prev').onclick=()=>move(-1);$('next').onclick=()=>move(1);
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>{document.querySelectorAll('nav button').forEach(x=>x.classList.remove('active'));b.classList.add('active');['study','browse','wrong','stats'].forEach(id=>$(id).classList.toggle('hidden',id!==b.dataset.tab));if(b.dataset.tab==='browse')browse();if(b.dataset.tab==='wrong')wrong();if(b.dataset.tab==='stats')stats()});
$('browseDeck').onchange=browse;$('search').oninput=browse;
$('export').onclick=()=>{const a=document.createElement('a'),u=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:'application/json'}));a.href=u;a.download='考研英语分组背词进度.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)};
$('importBtn').onclick=()=>$('importFile').click();$('importFile').onchange=async e=>{try{const file=e.target.files[0];if(!file)return;const incoming=normalize(JSON.parse(await file.text()));if(!confirm('导入将替换当前进度，确定继续吗？'))return;state=incoming;list=[];idx=0;persist();if(state.session)resume();else draw();alert('进度导入成功')}catch(err){alert('文件格式不正确：'+err.message)}finally{e.target.value=''}};
$('reset').onclick=()=>{if(confirm('确定清空本机全部学习进度？请先导出备份。')){state=normalize({});list=[];idx=0;persist();draw()}};
if(state.session)resume();else{stats();draw()}
