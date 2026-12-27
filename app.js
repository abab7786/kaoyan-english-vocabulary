let navigationToken=0;
function loadBundle(g){
 let id=g.exam+'-'+g.year;
 if(window.loadedBundle===id)return Promise.resolve();
 return new Promise((resolve,reject)=>{
  let s=document.createElement('script');s.src='bundles/'+id+'.js';
  s.onload=()=>{window.EMBEDDED_ASSETS=window.BUNDLE_CACHE[id];delete window.BUNDLE_CACHE[id];window.loadedBundle=id;s.remove();resolve()};
  s.onerror=()=>{s.remove();reject(Error('题库加载失败'))};document.head.append(s);
 });
}
'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const DATA=window.EXAM_DATA, KEYS=window.REF_KEYS||{};
const STORE='kaoyan-practice-v3';
let state={units:{},words:[],templates:[],keys:{},last:'1-2024-1'};
try{let s=JSON.parse(localStorage.getItem(STORE));if(s)state={...state,...s}}catch(e){}
let current,idx=0,inkMode={left:false,right:false},side='left',toastTimer;
function save(){try{localStorage.setItem(STORE,JSON.stringify(state))}catch(e){toast('存储空间不足，请先导出备份')}}
function toast(t){$('toast').textContent=t;$('toast').style.display='block';clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').style.display='none',2600)}
const key=(g,i)=>g.exam+'-'+g.year+'-'+i;
const all=DATA.flatMap(g=>g.items.map((u,i)=>({g,u,i,id:key(g,i)})));
function record(){return state.units[current.id]??=( {answers:{},marks:[],ink:{left:[],right:[]},draft:'',checked:false} )}
function groupKey(){return current.g.exam+'-'+current.g.year}
async function openUnit(id){let ticket=++navigationToken;let v=all.find(x=>x.id===id);if(!v)return;
 try{await loadBundle(v.g)}catch{toast('题库加载失败，请检查网络后重试');return}
 if(ticket!==navigationToken)return;current=v;idx=all.indexOf(v);state.last=id;inkMode={left:false,right:false};save();filters();render();$('leftScroll').scrollTop=0;$('rightScroll').scrollTop=0}
function filters(){
 let g=current.g;
 $('exam').value=g.exam;
 $('year').innerHTML=DATA.filter(x=>x.exam===g.exam).sort((a,b)=>b.year-a.year).map(x=>'<option value="'+x.year+'">'+x.year+(x.year<2010?' · 统考卷':'')+'</option>').join('');
 $('year').value=g.year;
 $('unit').innerHTML=g.items.map((u,i)=>'<option value="'+i+'">'+esc(u.label)+'</option>').join('');
 $('unit').value=current.i;
}
function nums(){
 let i=current.i;
 if(i===0)return Array.from({length:20},(_,j)=>j+1);
 if(i>=1&&i<=5)return Array.from({length:5},(_,j)=>21+(i-1)*5+j);
 return [];
}
function letters(){return current.i===5?'ABCDEFGHTF'.split(''):['A','B','C','D']}
function reference(){return state.keys[groupKey()]||KEYS[groupKey()]||{}}
function score(){let r=record(),n=nums(),k=reference(),known=n.filter(q=>k[q]&&r.answers[q]);return {known:known.length,right:known.filter(q=>r.answers[q]===k[q]).length}}
function passageHTML(text,p){
 let marks=record().marks.filter(m=>m.p===p).sort((a,b)=>a.start-b.start);
 let pos=0,out='';
 for(let m of marks){let a=Math.max(pos,m.start),b=Math.min(text.length,m.end);if(b<=a)continue;out+=esc(text.slice(pos,a))+'<mark>'+esc(text.slice(a,b))+'</mark>';pos=b}
 return out+esc(text.slice(pos));
}
function parseQuestions(lines){
 let qs=[],q=null;
 for(let s of lines){
  let m=s.match(/^(\d{1,2})\s*[.．、]\s*(.+)/);
  if(m&&+m[1]>=21&&+m[1]<=40){q={n:+m[1],text:m[2],opts:[]};qs.push(q);continue}
  m=s.match(/^\[?([A-D])\s*[.)\]]\s*(.+)/i);
  if(m&&q){q.opts.push([m[1].toUpperCase(),m[2]]);continue}
  if(q&&q.opts.length===0&&!/^\d+\.?$/.test(s))q.text+=' '+s;
  else if(q&&q.opts.length>0)q.opts[q.opts.length-1][1]+=' '+s;
 }
 let n=nums();
 return qs.length===5&&qs.every((q,i)=>q.n===n[i]&&q.opts.length===4&&q.opts.every((o,j)=>o[0]==='ABCD'[j]))?qs:null;
}
function cls(q,l){let r=record(),k=reference();if(r.checked&&k[q]){if(l===k[q])return 'correct';if(r.answers[q]===l)return 'wrong'}return r.answers[q]===l?'selected':''}
function grid(){
 return '<div class="answergrid">'+nums().map(q=>'<div class="answerrow"><strong>'+q+'</strong>'+letters().map(l=>'<button class="letter '+cls(q,l)+'" data-q="'+q+'" data-l="'+l+'" aria-label="第'+q+'题 '+l+'">'+l+'</button>').join('')+'</div>').join('')+'</div>';
}
function assetSource(n){return window.EMBEDDED_ASSETS?.[n]||'assets/'+encodeURIComponent(n)}
function scans(list){return list.map(n=>'<img loading="lazy" class="scan" src="'+esc(assetSource(n))+'" alt="试卷原页">').join('')}
function render(){
 let u=current.u,r=record(),i=current.i,n=nums(),qs=i>=1&&i<=4?parseQuestions(u.right):null;
 let title='英语'+(current.g.exam===1?'一':'二')+' · '+current.g.year;
 let left='<div class="eyebrow">'+esc(title)+'</div><h1>'+esc(u.label)+'</h1>';
 left+=u.left.map((s,j)=>'<p class="passage" data-p="'+j+'">'+passageHTML(s,j)+'</p>').join('');
 if(u.leftImages.length)left+='<details '+(i===8||i===6?'open':'')+'><summary>查看材料原页</summary>'+scans(u.leftImages)+'</details>';
 if(inkMode.left)left='<div class="inkbar"><span>手写模式</span><button data-undo="left">撤销</button><button data-clearink="left">清除</button><button data-exitink="left">完成</button></div>'+left;
 $('leftContent').innerHTML='<div class="inkwrap" id="leftWrap">'+left+'</div>';
 let right='<div class="eyebrow">'+esc(title)+'</div><h1>'+esc(u.label)+'</h1>';
 if(n.length){
  if(qs){
   right+=qs.map(q=>'<article class="question"><h3>'+q.n+'. '+esc(q.text)+'</h3>'+q.opts.map(([l,t])=>'<button class="choice '+cls(q.n,l)+'" data-q="'+q.n+'" data-l="'+l+'"><b>'+l+'</b><span>'+esc(t)+'</span></button>').join('')+'</article>').join('');
  }else{
   right+='<div class="hint">对照下方原卷选择答案。原页可放大查看。</div>'+grid();
   right+='<details open><summary>题目原页</summary>'+scans(u.rightImages.length?u.rightImages:u.scans)+'</details>';
  }
  right+='<div class="actions"><button class="primary" id="check">核对答案</button><button id="editKey">录入 / 核对答案</button><button id="resetAnswers">清空作答</button></div>';
  if(r.checked){let s=score();right+='<div class="hint">'+(s.known?'已核对 '+s.known+' 题，答对 '+s.right+' 题。':'暂无可核对的参考答案，请先录入。')+'<br>自动提取的参考答案可能有误，请对照原卷核实。</div>'}
 }else{
  right+=u.right.map(s=>'<p class="passage">'+esc(s)+'</p>').join('');
  right+='<label>作答 / 草稿<textarea class="field draft" id="draft" placeholder="输入你的翻译或作文，也可切换手写">'+esc(r.draft)+'</textarea></label>';
 }
 right+='<div class="hint"><strong>独立草稿</strong><textarea class="field draft" id="scratch" placeholder="输入草稿，或用手写笔在下方书写">'+esc(r.scratch||'')+'</textarea><canvas class="scratchpad" id="scratchpad"></canvas><button id="clearPad">清空手写草稿</button></div>';
 if(inkMode.right)right='<div class="inkbar"><span>手写模式</span><button data-undo="right">撤销</button><button data-clearink="right">清除</button><button data-exitink="right">完成</button></div>'+right;
 $('rightContent').innerHTML='<div class="inkwrap" id="rightWrap">'+right+'</div>';
 if($('draft'))$('draft').oninput=e=>{r.draft=e.target.value;save()};
 $('scratch').oninput=e=>{r.scratch=e.target.value;save()};
 if($('check'))$('check').onclick=()=>{r.checked=true;save();refreshRight()};
 if($('editKey'))$('editKey').onclick=editKey;
 if($('resetAnswers'))$('resetAnswers').onclick=()=>{confirmBox('清空本篇选择？',()=>{r.answers={};r.checked=false;save();refreshRight()})};
 $('original').onclick=()=>showDialog('试卷原页','<div class="hint">点击图片可在浏览器中放大查看。</div>'+scans(u.scans));
 $('passageOriginal').onclick=()=>$('original').click();
 $('position').textContent=(idx+1)+' / '+all.length+' 篇目';
 $('prev').disabled=idx===0;$('next').disabled=idx===all.length-1;
 $('inkLeft').classList.toggle('active',inkMode.left);$('inkRight').classList.toggle('active',inkMode.right);
 updateProgress();
 mountPad();
 for(let s of ['left','right'])if(inkMode[s])mountInk(s);
}
function refreshRight(){let y=$('rightScroll').scrollTop,x=$('leftScroll').scrollTop;render();$('rightScroll').scrollTop=y;$('leftScroll').scrollTop=x}
function updateProgress(){let n=nums(),r=record(),done=n.filter(q=>r.answers[q]).length;$('progressText').textContent=n.length?'本篇已答 '+done+' / '+n.length:(r.draft||r.scratch?'已保存草稿':'草稿自动保存');$('progressBar').style.width=(n.length?done/n.length*100:(r.draft||r.scratch?100:0))+'%';$('wordCount').textContent=state.words.length}
function choose(q,l){let r=record();r.answers[q]=l;r.checked=false;save();refreshRight()}
document.addEventListener('click',e=>{
 let b=e.target.closest('[data-q]');if(b){choose(+b.dataset.q,b.dataset.l);return}
 for(let [attr,fn] of Object.entries({undo:s=>{record().ink[s].pop();save();redrawInk(s)},clearink:s=>{record().ink[s]=[];save();redrawInk(s)},exitink:s=>toggleInk(s)})){
  b=e.target.closest('[data-'+attr+']');if(b){fn(b.dataset[attr]);return}
 }
});
function toggleInk(s){inkMode[s]=!inkMode[s];refreshRight();if(inkMode[s])toast('手写模式已开启，完成后可继续滑动')}
function mountInk(s){
 let wrap=$(s+'Wrap'),c=document.createElement('canvas');c.className='inklayer';wrap.append(c);
 let resize=()=>{let w=wrap.clientWidth,h=wrap.clientHeight,scale=Math.min(2,4096/Math.max(w,h));c.width=Math.max(1,Math.round(w*scale));c.height=Math.max(1,Math.round(h*scale));redrawInk(s)};
 c._resize=resize;resize();
 let active=null;
 function point(e){let b=c.getBoundingClientRect();return [Math.max(0,Math.min(1,(e.clientX-b.left)/b.width)),Math.max(0,Math.min(1,(e.clientY-b.top)/b.height))]}
 c.onpointerdown=e=>{e.preventDefault();c.setPointerCapture(e.pointerId);active=[point(e)];record().ink[s].push(active);redrawInk(s)};
 c.onpointermove=e=>{if(!active)return;e.preventDefault();active.push(point(e));redrawInk(s)};
 c.onpointerup=c.onpointercancel=()=>{if(active){active=null;save()}};
}
function redrawInk(s){
 let c=$(s+'Wrap')?.querySelector('canvas');if(!c)return;
 let ctx=c.getContext('2d');ctx.clearRect(0,0,c.width,c.height);ctx.strokeStyle='#1964bb';ctx.lineWidth=Math.max(2,c.width/350);ctx.lineCap='round';ctx.lineJoin='round';
 for(let stroke of record().ink[s]){if(!stroke.length)continue;ctx.beginPath();let [x,y]=stroke[0];ctx.moveTo(x*c.width,y*c.height);ctx.lineTo(x*c.width+.1,y*c.height+.1);for(let [a,b] of stroke)ctx.lineTo(a*c.width,b*c.height);ctx.stroke()}
}
window.addEventListener('resize',()=>{for(let s of ['left','right'])$(s+'Wrap')?.querySelector('canvas')?._resize?.()});
$('inkLeft').onclick=()=>toggleInk('left');$('inkRight').onclick=()=>toggleInk('right');
$('exam').onchange=()=>{let g=DATA.filter(x=>x.exam===+$('exam').value).sort((a,b)=>b.year-a.year)[0];openUnit(key(g,0))};
$('year').onchange=()=>openUnit($('exam').value+'-'+$('year').value+'-0');
$('unit').onchange=()=>openUnit(key(current.g,+$('unit').value));
$('prev').onclick=()=>openUnit(all[idx-1]?.id);$('next').onclick=()=>openUnit(all[idx+1]?.id);
function showDialog(t,html){$('dialogTitle').textContent=t;$('dialogBody').innerHTML=html;if(!$('dialog').open)$('dialog').showModal()}
$('closeDialog').onclick=()=>$('dialog').close();
function confirmBox(t,fn){showDialog(t,'<div class="actions"><button class="primary" id="confirmYes">确认</button><button id="confirmNo">取消</button></div>');$('confirmYes').onclick=()=>{$('dialog').close();fn()};$('confirmNo').onclick=()=>$('dialog').close()}
$('menu').onclick=()=>{
 showDialog('真题目录','<div class="catalog">'+[...DATA].sort((a,b)=>a.exam-b.exam||b.year-a.year).map(g=>'<details '+(g===current.g?'open':'')+'><summary>英语'+(g.exam===1?'一':'二')+' · '+g.year+'</summary>'+g.items.map((u,i)=>'<button style="width:100%;margin:3px 0" class="'+(key(g,i)===current.id?'current':'')+'" data-open="'+key(g,i)+'">'+esc(u.label)+'</button>').join('')+'</details>').join('')+'</div>');
 $('dialogBody').querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>{$('dialog').close();openUnit(b.dataset.open)});
};
function selectionInfo(){
 let sel=window.getSelection();if(!sel||sel.isCollapsed)return null;
 let range=sel.getRangeAt(0),a=range.startContainer.parentElement?.closest('[data-p]'),b=range.endContainer.parentElement?.closest('[data-p]');
 if(!a||a!==b||!$('leftContent').contains(a))return null;
 let pre=range.cloneRange();pre.selectNodeContents(a);pre.setEnd(range.startContainer,range.startOffset);
 let start=pre.toString().length,text=range.toString();return {p:+a.dataset.p,start,end:start+text.length,text};
}
for(let id of ['highlight','saveWord'])$(id).addEventListener('pointerdown',e=>e.preventDefault());
$('highlight').onclick=()=>{let m=selectionInfo();if(!m){toast('请先在文章同一段中选中文字');return}record().marks.push(m);save();window.getSelection().removeAllRanges();refreshRight();toast('已标记')};
$('saveWord').onclick=()=>{let m=selectionInfo();wordForm(m?.text||'',m?current.u.left[m.p]:'')};
function source(){return '英语'+(current.g.exam===1?'一':'二')+' '+current.g.year+' · '+current.u.label}
function wordForm(t='',context=''){
 let img='';
 showDialog('摘录词组','<label>词组<input class="field" id="wt" value="'+esc(t)+'"></label><label>释义<textarea class="field" id="wn" placeholder="写下中文释义"></textarea></label><label>原句 / 备注<textarea class="field" id="wc">'+esc(context)+'</textarea></label><label>附加截图（可选）<input class="field" id="wi" type="file" accept="image/*"></label><div id="previewWord"></div><p class="hint">'+esc(source())+'</p><button class="primary" id="addWord">保存到生词本</button>');
 $('wi').onchange=async e=>{let f=e.target.files[0];if(!f)return;try{let bmp=await createImageBitmap(f),scale=Math.min(1,1000/Math.max(bmp.width,bmp.height)),c=document.createElement('canvas');c.width=Math.round(bmp.width*scale);c.height=Math.round(bmp.height*scale);c.getContext('2d').drawImage(bmp,0,0,c.width,c.height);img=c.toDataURL('image/jpeg',.72);bmp.close?.();$('previewWord').innerHTML='<img style="max-width:100%;max-height:180px" src="'+img+'">'}catch{toast('图片无法读取')}};
 $('addWord').onclick=()=>{let text=$('wt').value.trim();if(!text&&!img){toast('请填写词组或添加截图');return}state.words.push({text:text||'截图词组',note:$('wn').value,context:$('wc').value,source:source(),img});save();updateProgress();$('dialog').close();toast('已加入生词本')};
}
$('words').onclick=()=>wordList();
function wordList(){
 showDialog('生词本','<div class="actions"><button id="newWord">添加词组</button><button class="primary" id="exportWord">导出 Word</button></div>'+state.words.map((w,i)=>'<div class="entry"><strong>'+esc(w.text)+'</strong><small> · '+esc(w.source)+'</small><p>'+esc(w.note)+'</p><p>'+esc(w.context)+'</p>'+(w.img?.startsWith('data:image/jpeg;base64,')?'<img style="max-width:100%;max-height:160px" src="'+w.img+'">':'')+'<button data-delword="'+i+'">删除</button></div>').join('')+(state.words.length?'':'<p>选中文章中的词组后点击摘录。</p>'));
 $('newWord').onclick=()=>wordForm();$('exportWord').onclick=exportWords;
 $('dialogBody').querySelectorAll('[data-delword]').forEach(b=>b.onclick=()=>{state.words.splice(+b.dataset.delword,1);save();updateProgress();wordList()});
}
function editKey(){
 showDialog('核对参考答案','<p class="hint">按题号录入答案，例如 21 A，每行一题。录入后覆盖本年度已有参考答案。</p>'+(current.g.keySheet?'<details><summary>查看原卷答案表</summary>'+scans([current.g.keySheet])+'</details>':'')+'<textarea class="field draft" id="keyInput">'+esc(Object.entries(reference()).sort((a,b)=>a[0]-b[0]).map(([n,l])=>n+' '+l).join('\n'))+'</textarea><button class="primary" id="saveKey">保存</button>');
 $('saveKey').onclick=()=>{let k={};for(let line of $('keyInput').value.split('\n')){let m=line.trim().match(/^(\d{1,2})\s*[.、:：\s]+\s*([A-HFT])$/i);if(m&&+m[1]>=1&&+m[1]<=45)k[+m[1]]=m[2].toUpperCase();else if(line.trim()){toast('格式有误，请检查：'+line);return}}state.keys[groupKey()]=k;record().checked=false;save();$('dialog').close();refreshRight();toast('答案已保存')};
}
function mountPad(){
 let c=$('scratchpad'),r=record();if(!c)return;r.pad??=[];
 let w=c.clientWidth||300,h=210,scale=Math.min(2,window.devicePixelRatio||1);
 c.width=Math.round(w*scale);c.height=Math.round(h*scale);
 function paint(){let x=c.getContext('2d');x.clearRect(0,0,c.width,c.height);x.strokeStyle='#1964bb';x.lineWidth=2*scale;x.lineCap='round';x.lineJoin='round';
 for(let s of r.pad){if(!s.length)continue;x.beginPath();x.moveTo(s[0][0]*c.width,s[0][1]*c.height);for(let [a,b] of s)x.lineTo(a*c.width+.01,b*c.height);x.stroke()}}
 function pt(e){let b=c.getBoundingClientRect();return [Math.max(0,Math.min(1,(e.clientX-b.left)/b.width)),Math.max(0,Math.min(1,(e.clientY-b.top)/b.height))]}
 let stroke=null;c.onpointerdown=e=>{e.preventDefault();c.setPointerCapture(e.pointerId);stroke=[pt(e)];r.pad.push(stroke);paint()};
 c.onpointermove=e=>{if(stroke){e.preventDefault();stroke.push(pt(e));paint()}};
 c.onpointerup=c.onpointercancel=()=>{if(stroke){stroke=null;save()}};
 $('clearPad').onclick=()=>confirmBox('清空本篇手写草稿？',()=>{r.pad=[];save();paint()});
 paint();
}
function download(name,blob){let url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)}
function exportWords(){
 const x=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
 const p=s=>String(s??'').split('\n').map(t=>'<w:p><w:r><w:t xml:space="preserve">'+x(t)+'</w:t></w:r></w:p>').join('');
 let body=p('考研英语词组摘录');
 let media={},rels='',imageCount=0;
 state.words.forEach((w,i)=>{body+=p((i+1)+'. '+w.text)+p('释义　'+(w.note||'待补充'))+p('出处　'+w.source)+p('原句　'+(w.context||''));
 if(w.img?.startsWith('data:image/jpeg;base64,')){
  let raw=Uint8Array.from(atob(w.img.split(',')[1]),c=>c.charCodeAt(0)),n=++imageCount;
  media['word/media/image'+n+'.jpg']=raw;
  rels+='<Relationship Id="rId'+n+'" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/image'+n+'.jpg"/>';
  body+='<w:p><w:r><w:drawing><wp:inline><wp:extent cx="3600000" cy="2400000"/><wp:docPr id="'+n+'" name="Screenshot '+n+'"/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="0" name="image'+n+'.jpg"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rId'+n+'"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="3600000" cy="2400000"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>';
 }});
 const files={
  '[Content_Types].xml':'<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="jpg" ContentType="image/jpeg"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
  '_rels/.rels':'<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
  'word/document.xml':'<?xml version="1.0" encoding="UTF-8"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><w:body>'+body+'<w:sectPr/></w:body></w:document>',
  'word/_rels/document.xml.rels':'<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+rels+'</Relationships>',
  ...media
 };
 download('考研英语_生词摘录.docx',zipStore(files));toast('已生成 Word 文档');
}
$('templates').onclick=templateList;
function templateList(){
 showDialog('作文模板','<p class="hint">练习后保存新版本，逐步整理自己的可用模板。选中不熟练的表达可加入生词本。</p><button class="primary" id="newTemplate">新建模板</button>'+state.templates.map((t,i)=>'<div class="entry"><strong>'+esc(t.name)+'</strong><p>'+esc(t.category)+' · '+t.versions.length+' 个版本</p><button data-template="'+i+'">编辑 / 查看版本</button></div>').join(''));
 $('newTemplate').onclick=()=>templateEdit(-1);
 $('dialogBody').querySelectorAll('[data-template]').forEach(b=>b.onclick=()=>templateEdit(+b.dataset.template));
}
function templateEdit(i){
 let t=state.templates[i]||{name:'',category:'大作文',versions:[]};
 showDialog('练习作文模板','<label>名称<input class="field" id="tn" value="'+esc(t.name)+'"></label><label>分类<select class="field" id="tc">'+['大作文','小作文','开头','主体','结尾','其他'].map(c=>'<option '+(c===t.category?'selected':'')+'>'+c+'</option>').join('')+'</select></label><label>当前版本<textarea class="field draft" id="tt">'+esc(t.versions.at(-1)?.text||'')+'</textarea></label><div class="actions"><button class="primary" id="ts">保存为新版本</button><button id="tb">返回</button></div>'+t.versions.slice(0,-1).reverse().map(v=>'<details class="entry"><summary>'+esc(v.date)+'</summary><p class="passage">'+esc(v.text)+'</p></details>').join(''));
 $('ts').onclick=()=>{let name=$('tn').value.trim(),text=$('tt').value.trim();if(!name||!text){toast('请填写名称和内容');return}t.name=name;t.category=$('tc').value;t.versions.push({text,date:new Date().toLocaleString()});if(i<0)state.templates.push(t);save();templateList();toast('版本已保存')};
 $('tb').onclick=templateList;
}
$('backup').onclick=()=>{showDialog('备份与恢复','<p class="hint">作答、批注和生词保存在当前浏览器。更换设备或网址时请先导出备份。</p><div class="actions"><button class="primary" id="saveBackup">导出备份</button><button id="loadBackup">恢复备份</button></div>');$('saveBackup').onclick=()=>download('考研英语_练习备份.json',new Blob([JSON.stringify(state)],{type:'application/json'}));$('loadBackup').onclick=()=>$('importFile').click()};
$('importFile').onchange=async e=>{try{let file=e.target.files[0];if(!file)return;let s=JSON.parse(await file.text());if(!s.units||!Array.isArray(s.words)||!Array.isArray(s.templates))throw Error();confirmBox('用备份替换当前练习记录？',()=>{state={units:s.units,words:s.words,templates:s.templates,keys:s.keys||{},last:s.last};save();$('dialog').close();openUnit(state.last||all[0].id);toast('备份已恢复')})}catch(err){toast('备份格式无法识别')}finally{e.target.value=''}};
document.querySelectorAll('[data-side]').forEach(b=>b.onclick=()=>{side=b.dataset.side;setSide()});
function setSide(){for(let s of ['left','right'])$(s+'Pane').classList.toggle('hidden',side!==s);document.querySelectorAll('[data-side]').forEach(b=>b.classList.toggle('active',b.dataset.side===side))}
document.addEventListener('keydown',e=>{if($('dialog').open||/INPUT|TEXTAREA|SELECT|BUTTON/.test(document.activeElement.tagName)||e.ctrlKey||e.metaKey)return;let l='ABCD'['1234'.indexOf(e.key)];if(l&&nums().length){let q=nums().find(n=>!record().answers[n]);if(q)choose(q,l)}});
document.addEventListener('click',e=>{if(e.target.matches('img.scan')){let src=e.target.getAttribute('src');showDialog('原页放大','<div style="overflow:auto"><img src="'+esc(src)+'" style="width:100%;min-width:700px" alt="原页"></div>')}});
setSide();openUnit(state.last&&all.some(x=>x.id===state.last)?state.last:all[0].id);

function zipStore(files){
let enc=new TextEncoder(),parts=[],central=[],offset=0,cs=0;
function header(n){let a=new Uint8Array(n);return [a,new DataView(a.buffer)]}
function crc(a){let c=0xffffffff;for(let b of a){c^=b;for(let j=0;j<8;j++)c=(c>>>1)^((c&1)?0xedb88320:0)}return (c^0xffffffff)>>>0}
for(let [name,value] of Object.entries(files)){
let n=enc.encode(name),v=typeof value==='string'?enc.encode(value):value,c=crc(v),[a,d]=header(30);
d.setUint32(0,0x04034b50,true);d.setUint16(4,20,true);d.setUint16(10,0,true);d.setUint16(12,33,true);d.setUint32(14,c,true);d.setUint32(18,v.length,true);d.setUint32(22,v.length,true);d.setUint16(26,n.length,true);
parts.push(a,n,v);let [b,e]=header(46);e.setUint32(0,0x02014b50,true);e.setUint16(4,20,true);e.setUint16(6,20,true);e.setUint16(12,0,true);e.setUint16(14,33,true);e.setUint32(16,c,true);e.setUint32(20,v.length,true);e.setUint32(24,v.length,true);e.setUint16(28,n.length,true);e.setUint32(42,offset,true);central.push(b,n);cs+=46+n.length;offset+=30+n.length+v.length;
}
let [end,d]=header(22);d.setUint32(0,0x06054b50,true);d.setUint16(8,Object.keys(files).length,true);d.setUint16(10,Object.keys(files).length,true);d.setUint32(12,cs,true);d.setUint32(16,offset,true);return new Blob([...parts,...central,end],{type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'})
}
