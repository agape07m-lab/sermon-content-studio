'use strict';
(()=>{
 const KEYS={projects:'noan_sermon_studio_v1',inbox:'noan_sermon_private_inbox_v2',weeks:'go_pastor_sermon_lab_weeks_v1'};
 const LINK='go_pastor_sync_link_v1', META='go_pastor_sync_meta_v1';const $=id=>document.getElementById(id);const enc=new TextEncoder(),dec=new TextDecoder();
 let busy=false,conflict=null,code='',timer=null,lastError='';
 const get=(k,d)=>{try{return JSON.parse(localStorage.getItem(k)||'null')??d}catch{return d}};
 const set=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
 function flush(){if(typeof saveTimer!=='undefined'&&saveTimer){clearTimeout(saveTimer);saveTimer=null;persist();}}
 function snapshot(){flush();const s=get(KEYS.projects,{});return {format:1,projects:Array.isArray(s.projects)?s.projects:[],inbox:get(KEYS.inbox,{}),weeks:Object.fromEntries(Object.entries(get(KEYS.weeks,{})).filter(([,w])=>w?.passage||w?.direction||w?.note||w?.checks?.some(Boolean)))};}
 const canon=x=>Array.isArray(x)?x.map(canon):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canon(x[k])])):x;
 const stringify=x=>JSON.stringify(canon(x));
 const hex=b=>Array.from(new Uint8Array(b),v=>v.toString(16).padStart(2,'0')).join('');
 const hash=async s=>hex(await crypto.subtle.digest('SHA-256',enc.encode(s)));
 const b64=b=>{let s='';for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode(...b.subarray(i,i+8192));return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
 const unb64=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),x=>x.charCodeAt(0));
 const validCode=s=>/^GSL1-[A-Za-z0-9_-]{43}$/.test(s)&&unb64(s.slice(5)).length===32;
 async function auth(c){return hash('sermon-sync-auth:v1:'+c);}
 async function key(c){return crypto.subtle.importKey('raw',await crypto.subtle.digest('SHA-256',enc.encode('sermon-sync-aes:v1:'+c)),{name:'AES-GCM'},false,['encrypt','decrypt']);}
 async function encrypt(s,c){const iv=crypto.getRandomValues(new Uint8Array(12));const data=await crypto.subtle.encrypt({name:'AES-GCM',iv},await key(c),enc.encode(stringify(s)));return 'v1.'+b64(iv)+'.'+b64(new Uint8Array(data));}
 async function decrypt(s,c){const [v,iv,body]=s.split('.');if(v!=='v1')throw Error('지원하지 않는 암호 형식');const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(iv)},await key(c),unb64(body));const data=JSON.parse(dec.decode(plain));if(data.format!==1||!Array.isArray(data.projects)||!data.inbox||typeof data.inbox!=='object'||!data.weeks||typeof data.weeks!=='object')throw Error('자료 형식을 확인할 수 없습니다.');return data;}
 async function request(method,c,body){const r=await fetch('/api/sync',{method,cache:'no-store',headers:{Authorization:'Bearer '+await auth(c),...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});if(r.status===409)return {conflict:true};if(!r.ok)throw Error('동기화 서버 응답 '+r.status);return r.json();}
 function status(s){$('syncStatus').textContent=s;}
 function empty(s){return !s.projects.length&&!Object.keys(s.inbox).length&&!Object.values(s.weeks).some(w=>w?.passage||w?.direction||w?.note||w?.checks?.some(Boolean));}
 function download(data,name){const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
 function backup(s){download({format:'noan-sermon-studio',version:3,projects:s.projects,inbox:s.inbox,weeks:s.weeks},'고목사_동기화_백업_'+new Date().toISOString().slice(0,10)+'.json');}
 function showConflict(local,remote,rev){conflict={local,remote,rev};$('syncPanel').open=true;$('syncConflict').hidden=false;status('두 기기의 변경사항이 다릅니다. 백업 후 유지할 자료를 선택하세요.');}
 async function apply(remote,c,rev,expected){const meta={codeHash:await auth(c),revision:rev,hash:await hash(stringify(remote))};if(c!==code||stringify(snapshot())!==expected)return false;const old=localStorage.getItem(KEYS.projects),oldInbox=localStorage.getItem(KEYS.inbox),oldWeeks=localStorage.getItem(KEYS.weeks);
   try{set(KEYS.projects,{projects:remote.projects,activeId:remote.projects[0]?.id||null});set(KEYS.inbox,remote.inbox);set(KEYS.weeks,remote.weeks);set(META,meta);location.reload();return true;}catch(e){for(const [k,v] of [[KEYS.projects,old],[KEYS.inbox,oldInbox],[KEYS.weeks,oldWeeks]]){if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v);}throw e;}}
 async function sync(force=false){if(busy||conflict||!code||!navigator.onLine||(!force&&document.hidden))return;busy=true;const c=code;try{
   const local=snapshot(),raw=stringify(local),h=await hash(raw),ch=await auth(c),m=get(META,{});const same=m.codeHash===ch;
   const r=await request('GET',c);if(c!==code)return;
   if(r.revision===0||(same&&r.revision===m.revision&&h!==m.hash)){
     if(r.revision===0&&empty(local)){status('연결됨 · 저장할 자료가 생기면 동기화합니다.');return;}
     const ciphertext=await encrypt(local,c);if(ciphertext.length>8*1024*1024)throw Error('동기화 용량 초과. 원고를 백업해 주세요.');
     if(c!==code)return;const u=await request('PUT',c,{revision:r.revision,ciphertext});if(c!==code)return;
     if(u.conflict){status('다른 기기에서 먼저 저장했습니다. 다시 확인합니다.');schedule();return;}
     set(META,{codeHash:ch,revision:u.revision,hash:h});status('동기화 완료 · '+new Date().toLocaleTimeString('ko-KR',{hour:'2-digit',minute:'2-digit'}));return;
   }
   if(same&&r.revision===m.revision&&h===m.hash){status('동기화 완료 · 최신 상태');return;}
   const remote=await decrypt(r.ciphertext,c);const rh=await hash(stringify(remote));if(c!==code)return;
   if(rh===h){set(META,{codeHash:ch,revision:r.revision,hash:h});status('동기화 완료 · 최신 상태');return;}
   if((same&&h===m.hash)||(!same&&empty(local))){
     if(!force&&document.activeElement?.matches('input,textarea,select')){status('다른 기기 변경 확인 · 편집이 끝나면 반영합니다.');return;}
     if(!await apply(remote,c,r.revision,raw))schedule();return;
   }
   // Never silently overwrite independently edited devices or a non-empty device joining for the first time.
   showConflict(snapshot(),remote,r.revision);
 }catch(e){lastError=e.message;status('연결 확인 필요 · '+lastError+' · 기기 자료는 그대로 보관됩니다.');}finally{busy=false;}}
 function schedule(){clearTimeout(timer);timer=setTimeout(()=>sync(),2500);}
 async function connect(c){try{if(!validCode(c))throw Error('연결 코드를 정확히 입력해 주세요.');if(busy){status('동기화 작업 중입니다. 다시 시도하세요.');return;}if(code&&code!==c&&!confirm('다른 연구실에 연결할까요? 현재 기기의 자료는 유지됩니다.'))return;code=c;set(LINK,c);$('syncCode').value=c;$('syncCode').type='password';conflict=null;$('syncConflict').hidden=true;await sync(true);}catch(e){status(e.message);}}
 async function resolve(which){if(busy||!conflict)return;const c=code;const cur=snapshot(),expected=stringify(cur);if(!confirm((which==='local'?'이 기기 자료를':'서버 자료를')+' 기준으로 맞출까요? 변경 전 두 자료를 각각 백업하는 것이 안전합니다.'))return;busy=true;try{
 const r=await request('GET',c);if(r.revision!==conflict.rev){conflict=null;$('syncConflict').hidden=true;status('서버가 변경되었습니다. 다시 확인합니다.');schedule();return;}
 if(which==='remote'){if(!await apply(conflict.remote,c,r.revision,expected))throw Error('이 기기에서 편집 중입니다. 저장 후 다시 시도하세요.');}
 else{const u=await request('PUT',c,{revision:r.revision,ciphertext:await encrypt(cur,c)});if(u.conflict)throw Error('다른 기기에서 먼저 저장했습니다.');set(META,{codeHash:await auth(c),revision:u.revision,hash:await hash(expected)});conflict=null;$('syncConflict').hidden=true;status('이 기기 자료로 동기화 완료');}
 }catch(e){status('동기화 보류 · '+e.message);}finally{busy=false;}}
 function init(){if(!$('syncStatus'))return;if(!crypto?.subtle){status('보안 연결(HTTPS)이 필요합니다.');return;}
 code=get(LINK,'');if(typeof code!=='string'||!code||!validCode(code))code='';
 if(code){$('syncCode').value=code;status('연결된 연구실 확인 중');sync(true);}
 $('syncCreate').onclick=()=>{if(code){status('이미 연결되어 있습니다. 기존 연결 코드를 다른 기기에 입력하세요.');return;}connect('GSL1-'+b64(crypto.getRandomValues(new Uint8Array(32))));};
 $('syncConnect').onclick=()=>connect($('syncCode').value.trim());
 $('syncReveal').onclick=()=>{$('syncCode').type=$('syncCode').type==='password'?'text':'password';};
 $('syncCopy').onclick=async()=>{if(!code){status('먼저 연결 코드를 만들거나 연결하세요.');return;}try{await navigator.clipboard.writeText(code);status('연결 코드를 복사했습니다. 다른 기기에만 입력하세요.');}catch{$('syncCode').type='text';$('syncCode').select();status('연결 코드를 직접 복사하세요.');}};
 $('syncNow').onclick=()=>sync(true);
 $('syncDisconnect').onclick=()=>{if(!confirm('이 기기의 연결만 해제할까요? 기기 원고와 서버 자료는 보존됩니다.'))return;if(busy){status('동기화 작업 중입니다. 완료 후 다시 시도하세요.');return;}code='';localStorage.removeItem(LINK);localStorage.removeItem(META);$('syncCode').value='';conflict=null;$('syncConflict').hidden=true;status('연결 해제 · 이 기기에만 저장됩니다.');};
 $('syncLocalBackup').onclick=()=>backup(snapshot());$('syncCloudBackup').onclick=()=>{if(conflict)backup(conflict.remote);};$('syncUseLocal').onclick=()=>resolve('local');$('syncUseCloud').onclick=()=>resolve('remote');
 document.addEventListener('input',schedule);document.addEventListener('change',schedule);document.addEventListener('click',schedule);document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync(true);});window.addEventListener('online',()=>sync(true));window.addEventListener('storage',e=>{if(Object.values(KEYS).includes(e.key))schedule();});setInterval(()=>sync(),30000);
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();