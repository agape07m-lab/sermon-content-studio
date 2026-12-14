'use strict';
(()=>{
 const $=id=>document.getElementById(id);
 const ROOT='https://chatgpt.com/space/page_6b2060da347c8191b7acb91c32d1de31';
 const BASE='노안 설교연구실 기준으로 아래 요청을 실행해 줘. 단순한 계획이나 프롬프트가 아니라 실제 연구와 집필 결과를 제공해 줘.';
 function build(input){return [BASE,'목회자 요청: '+input.trim(),'연구실: '+ROOT,'운영 헌장: https://chatgpt.com/space/page_cf02d2cacc18819189b60aec0f4930a7','주일 프로토콜: https://chatgpt.com/space/page_ff968a4c5ebc8191a94500b1b6ec6c95','수요·새벽·성경개관: https://chatgpt.com/space/page_e949a59eed4481918a9f4e2e212a5d1e','요청 종류·예배일·본문·기존 확정 원고와 일정을 확인하고 해당 연구실 기준을 실제 읽어 적용해. 필요한 경우 자료 접근 실패를 표시하고 다음 예정 예배 또는 요청 상황에 맞는 본문을 제안해. 기존 완료 원고를 우선 활용하며 중복 생성하지 마. 성서학·신학·목회 연구→중심 메시지 선정→완성 원고 집필→본문/신학/논리/적용/문체/중복 비평→실제 수정→예배별 자료 작성 순서로 진행해. 개역개정, 예장 통합 맥락, 실제 강단 구어체, 문단 중심, 복음에 근거한 적용을 지켜. 주일 오전은 40분 목표 및 예배 패키지, 수요는 20~25분 및 통성기도 2제목, 새벽은 10~15분 및 찬송·기도, 성경개관은 기존 30주 진도와 산출물을 유지해. 불명확한 상황 요청은 가능한 범위에서 가장 적절한 본문과 예배 형식을 가정이라고 밝혀 제안하고 완성 원고를 작성해. 기존 수정 요청은 지정 범위만 수정해. 실제 확인한 출처와 추론을 구분하고, 완료 상태·목회자 승인·실제 선포를 구분해. 가능하면 연구실에 예배일별 작업 결과를 비공개로 기록하고 실제 저장 여부를 알려줘. 외부 공개·SNS 게시·기존 자동화 변경은 하지 마.'].join('\n\n');}
 function refresh(){const t=$('requestText').value.trim();$('requestPrompt').value=t?build(t):'';return t;}
 async function copy(){const t=refresh();if(!t){$('requestText').focus();$('requestStatus').textContent='설교 요청을 한 문장 입력해 주세요.';return false;}try{await navigator.clipboard.writeText($('requestPrompt').value);return true;}catch{$('requestDetails').open=true;$('requestPrompt').focus();$('requestPrompt').select();return false;}}
 function init(){if(!$('sermonRequest'))return;document.querySelectorAll('[data-sermon-request]').forEach(b=>b.addEventListener('click',()=>{$('requestText').value=b.dataset.sermonRequest;refresh();$('requestText').focus();}));$('requestText').addEventListener('input',refresh);
 $('requestCopy').addEventListener('click',async()=>{const ok=await copy();$('requestStatus').textContent=ok?'요청문을 복사했습니다. ChatGPT에 붙여 넣고 전송하세요.':'요청문을 직접 복사해 주세요.';});
 $('requestOpen').addEventListener('click',()=>{const t=refresh();if(!t){$('requestStatus').textContent='설교 요청을 입력하거나 위의 예배 종류를 선택해 주세요.';$('requestText').focus();return;}
 // User explicitly chooses to send this text to ChatGPT. Avoid placing confidential information in the URL.
 const q=[BASE,'목회자 요청: '+t,'연구실: '+ROOT,'운영 헌장·예배별 작성 기준과 기존 원고를 실제 확인해 적용하고, 연구→집필→비평→수정→예배 자료까지 완성해 줘. 미확인 사항은 명시하고 완료본을 연구실에 비공개로 기록해 줘. 기존 자동화·외부 공개는 변경하지 마.'].join('\n\n');
 const url='https://chatgpt.com/?q='+encodeURIComponent(q);
 const preset=[...document.querySelectorAll('[data-sermon-request]')].some(b=>b.dataset.sermonRequest.trim()===t)&&!t.endsWith('말씀을 작성해줘.');
 if(!preset&&!confirm('요청 내용이 ChatGPT로 전달되며 브라우저 방문 기록에 남을 수 있습니다. 민감한 정보가 없는지 확인해 주세요.'))return;
 const link=document.createElement('a');link.href=url.length<=6500?url:'https://chatgpt.com/';link.target='_blank';link.rel='noopener noreferrer';
 // The ChatGPT interface controls actual sending. A navigation is not a submission receipt.
 $('requestStatus').textContent=url.length<=6500?'ChatGPT 요청 화면을 열었습니다. 입력창 확인 후 전송하세요. 자동 입력이 안 되면 아래에서 요청문을 복사하세요.':'긴 요청입니다. 아래 요청문을 복사하여 열린 ChatGPT에 붙여 넣고 전송하세요.';$('requestDetails').open=true;
 link.click();});
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();