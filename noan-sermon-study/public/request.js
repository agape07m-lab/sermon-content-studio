'use strict';
(()=>{
 const $=id=>document.getElementById(id);
 const ROOT='https://chatgpt.com/space/page_6b2060da347c8191b7acb91c32d1de31';
 const DOCS=[
  '운영 헌장 https://chatgpt.com/space/page_cf02d2cacc18819189b60aec0f4930a7',
  '주일 https://chatgpt.com/space/page_ff968a4c5ebc8191a94500b1b6ec6c95',
  '기타 예배 https://chatgpt.com/space/page_e949a59eed4481918a9f4e2e212a5d1e'
 ];
 const RULES='노안 설교연구실 집필 업무. 지금 실제 결과를 작성해. 접근 가능한 연구실, 일정, 기존 원고 및 자료를 확인하고 중복을 피하되 접근 불가를 이유로 집필을 멈추거나 자료를 다시 요구하지 마. 모르는 사실은 명시하고 합리적 가정으로 초안을 완성해. 본문·문맥·신학·목회 연구→중심 메시지와 대안 비교→강단용 완성 원고→본문 충실성·신학·논리·적용·문체·중복 비평→실제 수정→예배 자료. 개역개정, 예장 통합, 자연스러운 문단형 구어체, 은혜에 근거한 적용. 절 나열, 상투어, 허위 인용 금지. 주일 40분과 찬양5곡·찬송·봉헌/마무리기도·축도·주보·가정예배, 수요 20~25분과 찬양·통성기도2제목·기도, 새벽 다음 예배 10~15분·찬송·기도, 개관 기존 30주 진도. 상황 요청은 적절한 본문을 선정해 완성 원고 제공. 확정 여부·실제 사용·저장 여부를 구분하고 가능하면 연구실에 비공개 기록. 외부 공개·자동화 변경 금지. 기존 수정 요청은 지정 범위만 수정. 계획만 답하지 말고 연구와 수정 반영한 설교문을 지금 작성해.';
 function build(input){return ['목회자 요청: '+input.trim(),RULES,'연구실 '+ROOT,...DOCS,'주해·교단 기준 https://chatgpt.com/space/page_b5ce61d798688191945722d4e4dfd278',"자료 필수: 소장 주석(BKC·BST·WBC·IVP·칼빈 등) 실제 관련 권/쪽, 2027 예배와 설교 핸드북 44–62쪽 방법과 해당 날짜, 예장 통합 최신 공식 헌법 교리·21세기 신앙고백/교리문답을 대조. 본문 확정·번역비교·양식/구조·해설·중심주제·정경 연결. 주일은 가능하면 학술자료 5개 이상, 장신논단 및 검증된 현대 학술자료 보완. 성경 우선, 주석/교단 공식/개인견해 구분. 실제 열람한 쪽·조항과 미확보 자료, 교리 비평 및 수정 근거는 비공개 연구노트에 남겨. 원고 형식 유지. 자료 접근 불가 시 허위 인용 금지."].join('\n\n');}
 const urlFor=q=>'https://chatgpt.com/?q='+encodeURIComponent(q);
 function refresh(){const t=$('requestText').value.trim();$('requestPrompt').value=t?build(t):'';return t;}
 async function copy(){const t=refresh();if(!t){$('requestText').focus();$('requestStatus').textContent='설교 요청을 한 문장 입력해 주세요.';return false;}try{await navigator.clipboard.writeText($('requestPrompt').value);return true;}catch{$('requestDetails').open=true;$('requestPrompt').focus();$('requestPrompt').select();return false;}}
 function init(){if(!$('sermonRequest'))return;document.querySelectorAll('[data-sermon-request]').forEach(b=>b.addEventListener('click',()=>{$('requestText').value=b.dataset.sermonRequest;refresh();$('requestText').focus();}));$('requestText').addEventListener('input',refresh);
 $('requestCopy').addEventListener('click',async()=>{const ok=await copy();$('requestStatus').textContent=ok?'요청문을 복사했습니다. ChatGPT에서 전송하세요.':'요청문을 직접 복사해 주세요.';});
 $('requestOpen').addEventListener('click',()=>{const t=refresh();if(!t){$('requestStatus').textContent='설교 요청을 입력하거나 위의 예배 종류를 선택해 주세요.';$('requestText').focus();return;}
 const q=$('requestPrompt').value,url=urlFor(q),preset=[...document.querySelectorAll('[data-sermon-request]')].some(b=>b.dataset.sermonRequest.trim()===t)&&!t.endsWith('말씀을 작성해줘.');
 if(!preset&&!confirm('요청 내용이 ChatGPT로 전달되며 브라우저 방문 기록에 남을 수 있습니다. 민감한 정보가 없는지 확인해 주세요.'))return;
 const link=document.createElement('a');link.href=url.length<=7500?url:'https://chatgpt.com/';link.target='_blank';link.rel='noopener noreferrer';
 $('requestStatus').textContent=url.length<=7500?'ChatGPT에 연구실 작성 기준을 포함한 요청을 전달했습니다. 열리는 ChatGPT에서 답변을 확인하세요. 로그인 상태와 접근 권한에 따라 연구자료 확인 범위가 달라집니다.':'긴 요청입니다. 아래 요청문을 복사하여 열린 ChatGPT에서 전송하세요.';
 $('requestDetails').open=true;link.click();});
 }
 if(typeof module==='object'&&module.exports){module.exports={build,urlFor};return;}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();