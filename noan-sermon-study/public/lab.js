'use strict';
(() => {
  const KEY='go_pastor_sermon_lab_weeks_v1';
  const $=id=>document.getElementById(id);
  const stages=['월 · 지난 설교와 일정 확인','화 · 본문 연구 및 방향 제안 확인','수 · 설교 초고 확인','목 · 비평 및 수정 확인','금 · 예배 자료 확인','목회자 · 최종 원고 확정','목회자 · 실제 선포 확인'];
  const roles=[
    ['연구실장','일정·총괄','최근 실제 사용 설교, 이번 주 일정 및 교회력을 확인하고 연구진 업무를 배분한다. 미확정 일정과 자료 접근 실패를 표시하고 중복 실행을 방지한다.'],
    ['성서학 연구원','문맥·주해','본문의 역사·문학적 맥락, 구조와 중요한 원어, 해석의 쟁점을 검토한다. 실제 열람한 주석 및 출처와 추론을 구별한다.'],
    ['신학 연구원','복음·교리','본문의 신학적 논지, 정경적 의미와 복음의 연결, 예장 통합 맥락과 해석의 경계를 검토한다. 이견을 공정하게 구분한다.'],
    ['목회 연구원','회중·적용','본문에서 도출되는 목회적 의미와 적용 후보를 제시한다. 도덕주의, 협소하거나 억지스러운 적용, 개인정보 노출을 경계한다.'],
    ['설교 집필자','강단 원고','확인된 연구와 설교 방향을 종합해 자연스러운 문단형 강단 원고를 작성한다. 주일 오전은 약 40분 목표. 본문 흐름을 살리고 절 나열·상투어·반복을 피한다.'],
    ['설교 비평위원','비평·재작성','초고와 근거를 대조하여 본문 충실성, 신학, 중심 논지, 전개, 적용, 언어, 기존 설교와 중복을 평가한다. 치명 오류는 점수와 관계없이 보완하고 문단별 수정 근거와 수정본을 제시한다.'],
    ['예배 기획자','예배 패키지','설교와 일치하는 예배 전 찬양 5곡, 찬송가, 봉헌기도, 마무리 기도, 축도, 주보, 가정예배 자료와 나눔 질문을 준비한다. 번호와 출처는 확인한다.'],
    ['기록관리자','이력·피드백','예배일, 제목, 본문, 핵심 논지, 예화, 수정 이유, 원고 버전, 승인 및 실제 사용 상태를 구분해 기록한다. 미확인 사항은 임의로 확정하지 않는다.'],
    ['콘텐츠 담당','묵상·콘텐츠','확정 원고나 실제 발언에 근거하여 가정예배, 묵상 질문, 카드뉴스 문안 및 릴스 기획을 제안한다. 원문을 지어내거나 승인 없이 게시하지 않는다.'],
    ['운영 담당','자료 연동','기존 앱 원고 동기화 규칙에 따라 완료·개인정보·원문 검증 및 중복 방지를 점검한다. 검증 없는 외부 공개와 기존 경로 임의 변경을 금지한다.']
  ];
  let weeks={}, selected=0;
  function validDate(s){if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s))return false;const d=new Date(s+'T00:00:00Z');return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===s;}
  function normalize(raw){const out={};if(!raw||typeof raw!=='object'||Array.isArray(raw))return out;for(const [key,val] of Object.entries(raw).slice(0,1500)){if(!validDate(key)||!val||typeof val!=='object')continue;out[key]={passage:typeof val.passage==='string'?val.passage.slice(0,500):'',direction:typeof val.direction==='string'?val.direction.slice(0,1000):'',note:typeof val.note==='string'?val.note.slice(0,20000):'',checks:stages.map((_,i)=>val.checks?.[i]===true)};}return out;}
  function defaultSunday(){const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());const get=t=>parts.find(p=>p.type===t).value;const d=new Date(get('year')+'-'+get('month')+'-'+get('day')+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+((7-d.getUTCDay())%7));return d.toISOString().slice(0,10);}
  function entry(){const date=$('labDate').value;if(!validDate(date))return null;return weeks[date]||(weeks[date]={passage:'',direction:'',note:'',checks:stages.map(()=>false)});}
  function save(){try{localStorage.setItem(KEY,JSON.stringify(weeks));$('labSaveStatus').textContent='이 기기에 저장했습니다.';}catch{$('labSaveStatus').textContent='저장 실패 · 진행표를 백업해 주세요.';}}
  function progress(){const p=entry();const n=p?p.checks.filter(Boolean).length:0;const home=$('homeLabStatus');if(home){const w=weeks[defaultSunday()];home.textContent=w?'이번 주 '+w.checks.filter(Boolean).length+'/7 단계 확인':'주간 연구와 묵상 기록';}$('labProgressBar').style.width=(n/7*100)+'%';$('labProgressBar').parentElement.setAttribute('aria-valuenow',String(n));$('labProgressText').textContent='직접 확인 '+n+' / 7 단계 (자동 실행 현황 아님)';}
  function prompt(role){const p=entry()||{passage:'',direction:'',note:''};return '노안 설교연구실 기준으로 작업해 줘.\n연구실: https://chatgpt.com/space/page_6b2060da347c8191b7acb91c32d1de31\n주일 예배일: '+($('labDate').value||'미확정')+'\n본문: '+(p.passage||'미확정 — 교회력과 기존 일정 확인 후 제안')+'\n설교 방향/제목: '+(p.direction||'미확정')+'\n목회자 메모: '+(p.note||'없음')+'\n\n업무: '+role+'\n\n공통 기준: 성경 주해·교단 신학·참고문헌 연구 기준 https://chatgpt.com/space/page_b5ce61d798688191945722d4e4dfd278 을 실제 읽고 적용한다. 자료 필수: 소장 주석(BKC·BST·WBC·IVP·칼빈 등) 실제 관련 권/쪽, 2027 예배와 설교 핸드북 44–62쪽 방법과 해당 날짜, 예장 통합 최신 공식 헌법 교리·21세기 신앙고백/교리문답을 대조. 본문 확정·번역비교·양식/구조·해설·중심주제·정경 연결. 주일은 가능하면 학술자료 5개 이상, 장신논단 및 검증된 현대 학술자료 보완. 성경 우선, 주석/교단 공식/개인견해 구분. 실제 열람한 쪽·조항과 미확보 자료, 교리 비평 및 수정 근거는 비공개 연구노트에 남겨. 원고 형식 유지. 자료 접근 불가 시 허위 인용 금지. 최신 연구실 운영 헌장 및 이전 확정 설교·피드백을 실제 확인하고, 접근할 수 없는 자료는 명시한다. 개역개정, 예장 통합 맥락, 본문 중심, 자연스러운 강단 구어체, 은혜에 근거한 응답을 지향한다. 연구 결과와 근거, 미확인 사항, 다음 단계, 실제 저장 여부를 구분한다. 목회자 승인이나 실제 사용을 추정하지 않고 외부 공개하지 않는다.';}
  function updatePrompt(){$('labPrompt').value=prompt(roles[selected][0]+' — '+roles[selected][2]);}
  function render(){const p=entry();for(const k of ['Passage','Direction','Note'])$('lab'+k).value=p?p[k.toLowerCase()]:'';document.querySelectorAll('[data-lab-stage]').forEach(b=>{b.checked=!!p?.checks[Number(b.dataset.labStage)];b.disabled=!p;});progress();updatePrompt();}
  async function copy(value){try{await navigator.clipboard.writeText(value);$('labSaveStatus').textContent='요청문을 복사했습니다. ChatGPT에 붙여 넣어 주세요.';}catch{const a=$('labPrompt');const details=a.closest('details');if(details)details.open=true;a.value=value;a.focus();a.select();$('labSaveStatus').textContent='자동 복사 실패 · 선택한 요청문을 직접 복사해 주세요.';}}
  function init(){if(!$('labDesk'))return;try{weeks=normalize(JSON.parse(localStorage.getItem(KEY)||'{}'));}catch{weeks={};}
    $('labDate').value=defaultSunday();
    stages.forEach((name,i)=>{const label=document.createElement('label');label.className='lab-stage';const input=document.createElement('input');input.type='checkbox';input.dataset.labStage=String(i);input.addEventListener('change',()=>{const p=entry();if(!p)return;p.checks[i]=input.checked;save();progress();});const span=document.createElement('span');span.textContent=name;label.append(input,span);$('labStages').append(label);});
    roles.forEach((r,i)=>{const b=document.createElement('button');b.type='button';b.className='lab-role';b.setAttribute('aria-pressed',i===0?'true':'false');const strong=document.createElement('strong');strong.textContent=r[0];const desc=document.createElement('span');desc.textContent=r[1];b.append(strong,desc);b.addEventListener('click',()=>{selected=i;document.querySelectorAll('.lab-role').forEach((x,j)=>x.setAttribute('aria-pressed',j===i?'true':'false'));updatePrompt();});$('labRoles').append(b);});
    $('labDate').addEventListener('change',render);
    for(const k of ['Passage','Direction','Note'])$('lab'+k).addEventListener('input',e=>{const p=entry();if(!p)return;p[k.toLowerCase()]=e.target.value;save();updatePrompt();});
    $('labCopyRole').addEventListener('click',()=>copy($('labPrompt').value));$('labCopyWeek').addEventListener('click',()=>copy(prompt('총괄실장: 이번 주 설교의 연구·집필·비평·예배 자료 준비를 현재 단계부터 이어서 진행해 줘. 이미 완료된 원고를 불필요하게 새로 만들지 말고, 이번 주 연구실 기록을 실제 확인해 줘.')));
    $('labExport').addEventListener('click',()=>{const blob=new Blob([JSON.stringify({format:'go-pastor-sermon-lab-weeks',version:1,weeks},null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='go-pastor-research-weeks.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});
    $('labImport').addEventListener('click',()=>$('labImportFile').click());$('labImportFile').addEventListener('change',async e=>{const f=e.target.files[0];try{if(!f)return;if(f.size>6000000)throw Error('파일 크기 제한 초과');const raw=JSON.parse(await f.text());if(raw.format!=='go-pastor-sermon-lab-weeks')throw Error('진행표 백업 형식이 아닙니다.');const incoming=normalize(raw.weeks);if(!Object.keys(incoming).length)throw Error('가져올 진행표가 없습니다.');if(!confirm('같은 예배일의 진행표는 가져온 내용으로 교체합니다. 기존 자료를 백업했습니까?'))return;weeks={...weeks,...incoming};save();render();}catch(err){$('labSaveStatus').textContent='가져오기 실패: '+err.message;}finally{e.target.value='';}});
    render();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();