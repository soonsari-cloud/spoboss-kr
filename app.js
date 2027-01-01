const $=(s,r=document)=>r.querySelector(s);
const m=$('#open');m.onclick=()=>{const o=document.documentElement.classList.toggle('open');m.setAttribute('aria-expanded',o);m.setAttribute('aria-label',o?'메뉴 닫기':'메뉴 열기')};
addEventListener('keydown',e=>{if(e.key==='Escape'){if(document.documentElement.classList.contains('open'))m.click();else if(e.target.closest('.nav'))e.target.blur()}});
document.querySelectorAll('.pause').forEach(b=>{const v=b.parentElement.querySelector('video');const s=()=>{b.textContent=v.paused?'영상 재생':'영상 멈춤'};b.onclick=()=>v.paused?v.play():v.pause();v.onplay=v.onpause=s;if(v.preload!=='none')v.play().catch(()=>{});else if(!matchMedia('(prefers-reduced-motion:reduce)').matches)new IntersectionObserver(e=>e[0].isIntersecting?v.play().catch(()=>{}):v.pause(),{threshold:.35}).observe(v);s()});
/* 함성 찾기: 파일은 이 기기 밖으로 나가지 않는다 */
const f=$('#game');if(f){const v=$('#gv'),c=$('#wave'),say=$('#say'),hits=$('#hits');let env=[],picks=[],step=.5;
const mm=t=>Math.floor(t/60)+'분 '+String(Math.floor(t%60)).padStart(2,'0')+'초';
const draw=()=>{const w=c.width=c.clientWidth*devicePixelRatio,h=c.height=c.clientHeight*devicePixelRatio,x=c.getContext('2d');if(!env.length)return;const mx=Math.max(...env)||1,bw=w/env.length;
env.forEach((e,i)=>{const hot=picks.some(p=>Math.abs(p-i*step)<3);x.fillStyle=hot?'#e6c48c':'#777';const y=e/mx*h*.92;x.fillRect(i*bw,h-y,Math.max(1,bw*.8),y)});
if(v.duration){x.fillStyle='#fff';x.fillRect(v.currentTime/v.duration*w,0,2*devicePixelRatio,h)}};
f.onchange=async()=>{const file=f.files[0];if(!file)return;hits.replaceChildren();env=[];picks=[];
if(file.size>300*1048576){say.textContent='300MB보다 큰 영상은 이 화면에서 열기 어렵습니다. 짧게 자른 영상으로 해 보세요.';return}
v.src=URL.createObjectURL(file);v.hidden=c.hidden=false;say.textContent='소리를 듣고 있습니다…';
try{const a=await new OfflineAudioContext(1,16000,16000).decodeAudioData(await file.arrayBuffer());const d=a.getChannelData(0),n=Math.floor(a.sampleRate*step);
for(let i=0;i+n<=d.length;i+=n){let s=0;for(let j=i;j<i+n;j+=4)s+=d[j]*d[j];env.push(Math.sqrt(s/(n/4)))}
const base=[...env].sort((p,q)=>p-q)[Math.floor(env.length/2)]||1e-6;
const o=env.map((e,i)=>[e,i*step]).filter(e=>e[0]>base*1.8).sort((p,q)=>q[0]-p[0]);
for(const[,t]of o){if(picks.length>=8)break;if(picks.every(p=>Math.abs(p-t)>12))picks.push(t)}picks.sort((p,q)=>p-q);
say.textContent=picks.length?`소리가 크게 솟은 곳 ${picks.length}군데를 찾았습니다. 누르면 5초 앞부터 봅니다.`:'유난히 소리가 커진 곳이 없습니다. 관중 소리가 담긴 영상으로 해 보세요.';
picks.forEach(t=>{const b=document.createElement('button');b.textContent=mm(t);b.onclick=()=>{v.currentTime=Math.max(0,t-5);v.play()};hits.append(b)});draw()}
catch(e){say.textContent='이 영상의 소리를 읽지 못했습니다. 소리가 있는 MP4 파일로 다시 해 보세요.'}};
v.ontimeupdate=draw;onresize=draw;c.onclick=e=>{if(v.duration)v.currentTime=e.offsetX/c.clientWidth*v.duration}}
/* 선수 카드 */
const k=$('#card');if(k){const x=k.getContext('2d');let pic=null;const g=id=>$('#'+id).value.trim();
const paint=async()=>{await document.fonts.load('100px Anton');await document.fonts.load('100px Han');const W=k.width,H=k.height;x.fillStyle='#0b0b0b';x.fillRect(0,0,W,H);
if(pic){const s=Math.max(W/pic.width,H/pic.height);x.drawImage(pic,(W-pic.width*s)/2,(H-pic.height*s)/2,pic.width*s,pic.height*s)}
const gr=x.createLinearGradient(0,H*.35,0,H);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(1,'rgba(0,0,0,.92)');x.fillStyle=gr;x.fillRect(0,0,W,H);
x.fillStyle='#e6c48c';x.font='420px Anton,sans-serif';x.textBaseline='alphabetic';x.fillText(g('pn')||'10',56,H-330);
x.fillStyle='#fff';let z=150;const nm=g('pname')||'선수 이름';do{x.font=z+'px Han,"Malgun Gothic",sans-serif';z-=6}while(x.measureText(nm).width>W-120&&z>40);x.fillText(nm,60,H-170);
x.font='700 44px Noto,"Malgun Gothic",sans-serif';x.fillText([g('pp'),g('pt')].filter(Boolean).join(' · '),62,H-90,W-120);
x.font='40px Anton';x.textAlign='right';x.fillText('SPOBOSS',W-56,92);x.textAlign='left'};
['pn','pname','pp','pt'].forEach(i=>$('#'+i).oninput=paint);
$('#pf').onchange=e=>{const q=e.target.files[0];if(!q)return;const i=new Image;i.onload=()=>{pic=i;paint()};i.onerror=()=>{$('#csay').textContent='사진을 열지 못했습니다. JPG나 PNG로 해 보세요.'};i.src=URL.createObjectURL(q)};
$('#save').onclick=()=>k.toBlob(b=>{const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='선수카드.png';a.click();$('#csay').textContent='선수 카드를 저장했습니다.'});
$('#pn').value='';paint()}

/* 저작권 연도: 해가 바뀌면 저절로 바뀐다(한국 시각). 기기 시계가 틀려 옛날이면 2027 그대로 */
document.querySelectorAll('[data-year]').forEach(e=>{const y=+new Intl.DateTimeFormat('en',{timeZone:'Asia/Seoul',year:'numeric'}).format(new Date);if(y>2027)e.textContent=y});
