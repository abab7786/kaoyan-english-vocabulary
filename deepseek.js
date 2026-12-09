(function(){
  const $=id=>document.getElementById(id);
  const panel=document.querySelector('#add .panel');
  const box=document.createElement('div');
  box.innerHTML='<h3>DeepSeek API 设置</h3><label>API Key（只保存在本机浏览器）</label><input id="deepseekKey" type="password"><button id="saveDeepSeek">保存 Key</button><p id="deepseekStatus"></p>';
  panel.appendChild(box);
  $('deepseekKey').value=localStorage.getItem('deepseekKey')||'';
  $('saveDeepSeek').onclick=()=>{localStorage.setItem('deepseekKey',$('deepseekKey').value.trim());$('deepseekStatus').textContent='\u5df2\u4fdd\u5b58 DeepSeek API Key';};
  $('ai').onclick=async()=>{
    const key=localStorage.getItem('deepseekKey')||$('deepseekKey').value.trim();
    const term=$('term').value.trim();
    if(!key){alert('\u8bf7\u5148\u586b\u5199 DeepSeek API Key');return;}
    if(!term){alert('\u8bf7\u5148\u8f93\u5165\u82f1\u6587\u5355\u8bcd\u6216\u8bcd\u7ec4');return;}
    $('ai').disabled=true;$('ai').textContent='\u89e3\u6790\u4e2d...';
    const prompt='Return JSON only with keys meaning, root, affix, example, exampleCn, hint. Give concise Chinese vocabulary information. Word: '+term;
    try{
      const res=await fetch('https://api.deepseek.com/chat/completions',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+key},body:JSON.stringify({model:'deepseek-chat',messages:[{role:'user',content:prompt}],temperature:0.2})});
      if(!res.ok)throw new Error('HTTP '+res.status);
      const data=await res.json();let text=data.choices[0].message.content.replace(/```json|```/g,'').trim();const out=JSON.parse(text);
      ['meaning','root','affix','example','exampleCn','hint'].forEach(id=>{if($(id)&&out[id]!=null)$(id).value=out[id];});$('msg').textContent='\u5df2\u4f7f\u7528 DeepSeek \u5b8c\u6210\u89e3\u6790';
    }catch(e){alert('\u89e3\u6790\u5931\u8d25\uff1a\u8bf7\u68c0\u67e5 API Key\u3001\u7f51\u7edc\u548c\u8d26\u6237\u4f59\u989d\u3002\n'+e.message);}
    finally{$('ai').disabled=false;$('ai').textContent='DeepSeek \u81ea\u52a8\u89e3\u6790';}
  };
})();
