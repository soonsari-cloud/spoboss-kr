const $=(s,r=document)=>r.querySelector(s);
const m=$('#open');m.onclick=()=>{const o=document.documentElement.classList.toggle('open');m.setAttribute('aria-expanded',o);m.setAttribute('aria-label',o?'메뉴 닫기':'메뉴 열기')};
addEventListener('keydown',e=>{if(e.key==='Escape'){if(document.documentElement.classList.contains('open'))m.click();else if(e.target.closest('.nav'))e.target.blur()}});
document.querySelectorAll('.pause').forEach(b=>{const v=b.parentElement.querySelector('video');const s=()=>{b.textContent=v.paused?'영상 재생':'영상 멈춤'};b.onclick=()=>v.paused?v.play():v.pause();v.onplay=v.onpause=s;if(v.preload!=='none')v.play().catch(()=>{});else if(!matchMedia('(prefers-reduced-motion:reduce)').matches)new IntersectionObserver(e=>e[0].isIntersecting?v.play().catch(()=>{}):v.pause(),{threshold:.35}).observe(v);s()});
/* 경기 영상 분석: 파일은 이 기기 밖으로 나가지 않는다. 진행률은 실제로 끝난 양만 보여 준다 */
const f=$('#game');if(f){const v=$('#gv'),c=$('#wave'),say=$('#say'),list=$('#hits'),go=$('#go'),bar=$('#bar'),pct=$('#pct'),mk=$('#mk'),pv=$('#pv'),drop=$('#drop'),BEFORE=8,AFTER=5;
let file=null,L=[],M=[],clips=[],run=0,busy='',queue=null,ac=null,gain=null,out=null;
const mm=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0'),tick=()=>new Promise(r=>setTimeout(r)),step=(p,t)=>{bar.value=p;pct.textContent=Math.floor(p)+'%';if(t)say.textContent=t};
const until=(e,n,ms)=>new Promise((ok,no)=>{const d=()=>{clearTimeout(z);e.removeEventListener(n,y);e.removeEventListener('error',x)},y=()=>{d();ok()},x=()=>{d();no(Error('video'))},z=setTimeout(()=>{d();no(Error('time'))},ms);e.addEventListener(n,y);e.addEventListener('error',x)});
const seek=async(e,t)=>{const w=until(e,'seeked',8000);e.currentTime=t;await w};
const draw=()=>{const r=devicePixelRatio||1,w=c.width=c.clientWidth*r,h=c.height=c.clientHeight*r,x=c.getContext('2d'),n=L.length||1,D=v.duration||n;
clips.forEach(k=>{x.fillStyle=k.on?'#e6c48c55':'#ffffff14';x.fillRect(k.start/D*w,0,(k.end-k.start)/D*w,h)});
const hi=Math.max(1,...L),mh=Math.max(1,...M);L.forEach((e,i)=>{const on=clips.some(k=>k.on&&i>=k.start&&i<k.end),y=Math.max(r,e/hi*h*.72);x.fillStyle=on?'#e6c48c':'#838b88';x.fillRect(i/n*w,h-y,Math.max(1,w/n*.78),y)});
x.strokeStyle='#7fd0ff';x.lineWidth=1.5*r;x.beginPath();M.forEach((e,i)=>x.lineTo((i+.5)/n*w,h-e/mh*h*.72));x.stroke();
clips.forEach((k,i)=>{const p=k.at/D*w;x.fillStyle=k.on?'#e6c48c':'#838b88';x.beginPath();x.arc(Math.min(w-10*r,Math.max(10*r,p)),12*r,10*r,0,7);x.fill();x.fillStyle='#111519';x.font=`700 ${12*r}px sans-serif`;x.textAlign='center';x.textBaseline='middle';x.fillText(i+1,Math.min(w-10*r,Math.max(10*r,p)),12.5*r)});
if(v.duration){x.fillStyle='#fff';x.fillRect(v.currentTime/D*w,0,2*r,h)}};
const norm=a=>{const b=a.map((_,i)=>((a[i-1]??a[i])+a[i]+(a[i+1]??a[i]))/3),q=x=>[...x].sort((p,r)=>p-r)[x.length>>1],m=q(b),d=q(b.map(x=>Math.abs(x-m)))*1.4826,av=b.reduce((p,r)=>p+r,0)/b.length,sd=Math.sqrt(b.reduce((p,r)=>p+(r-av)**2,0)/b.length);return b.map(x=>Math.min(8,Math.max(0,(x-m)/Math.max(d,sd*.3,1e-9))))};
/* 호루라기: 2~4.5kHz 에 뾰족하게 몰린 소리 */
const N=1024,win=Float32Array.from({length:N},(_,i)=>.5-.5*Math.cos(6.283185*i/(N-1)));
const peak=(d,o)=>{const a=new Float32Array(N),b=new Float32Array(N);for(let i=0,j=0;i<N;i++){a[j]=d[o+i]*win[i];let k=N>>1;for(;j&k;k>>=1)j^=k;j^=k}
for(let n=2;n<=N;n*=2){const wr=Math.cos(6.283185/n),wi=-Math.sin(6.283185/n);for(let i=0;i<N;i+=n){let r=1,q=0;for(let k=0;k<n/2;k++){const u=i+k,w=u+n/2,x=a[w]*r-b[w]*q,y=a[w]*q+b[w]*r;a[w]=a[u]-x;b[w]=b[u]-y;a[u]+=x;b[u]+=y;[r,q]=[r*wr-q*wi,r*wi+q*wr]}}}
let s=0,m=0;for(let i=0;i<=N/2;i++){const e=a[i]*a[i]+b[i]*b[i];s+=e;if(i>128&&i<288&&e>m)m=e}return m/(s+1e-9)>.25&&m>1e-2};
const sound=async(n,id)=>{const buf=await new Promise((ok,no)=>{const r=new FileReader;r.onprogress=e=>id===run&&step(e.loaded/e.total*15,'1/3 영상을 읽고 있습니다.');r.onload=()=>ok(r.result);r.onerror=no;r.readAsArrayBuffer(file)});
if(id!==run)return;say.textContent='2/3 소리를 듣고 있습니다.';let a;try{a=await new OfflineAudioContext(1,16000,16000).decodeAudioData(buf)}catch{return null}
const d=a.getChannelData(0),sr=a.sampleRate,l=new Array(n).fill(-5),w=new Array(n).fill(0);
for(let i=0;i<n&&id===run;i++){const o=i*sr,e=Math.min(d.length,o+sr);if(e-o<2048)break;let s=0;for(let j=o;j<e;j++)s+=d[j]*d[j];l[i]=Math.log10(Math.sqrt(s/(e-o))+1e-5);let k=0,z=0;for(let j=o;j+N<=e;j+=N){z++;k+=peak(d,j)}w[i]=k/z;if(i%8===7){step(15+i/n*25);await tick()}}
return[l,w]};
const move=async(n,id)=>{const e=document.createElement('video');e.muted=e.playsInline=true;e.preload='auto';const w=until(e,'loadeddata',15000);e.src=v.src;e.load();await w;
const k=document.createElement('canvas');k.width=96;k.height=54;const x=k.getContext('2d',{willReadFrequently:true}),g=Math.max(1,Math.ceil(n/400)),r=new Array(n).fill(0);
const shot=async t=>{await seek(e,Math.min(t,Math.max(0,v.duration-.05)));x.drawImage(e,0,0,96,54);const p=x.getImageData(0,0,96,54).data,q=new Int16Array(5184);for(let i=0;i<5184;i++)q[i]=(p[i*4]*77+p[i*4+1]*150+p[i*4+2]*29)>>8;return q};
for(let i=0;i<n&&id===run;i+=g){const a=await shot(i+.1),b=await shot(i+.6);let s=0;for(let j=0;j<5184;j++)s+=Math.abs(a[j]-b[j]);for(let j=i;j<Math.min(n,i+g);j++)r[j]=s/5184;step(40+Math.min(n,i+g)/n*55,`3/3 화면 움직임을 보고 있습니다. ${mm(Math.min(n,i+g))} / ${mm(n)}`)}
return[r,e]};
const thumb=(e,w=240)=>{const k=document.createElement('canvas');k.width=w;k.height=Math.round(w*e.videoHeight/e.videoWidth);k.getContext('2d').drawImage(e,0,0,k.width,k.height);return k};
const count=()=>{const a=clips.filter(k=>k.on);$('#sum').textContent=a.length?`고른 장면 ${a.length}개, 모두 ${Math.round(parts().reduce((s,p)=>s+p[1]-p[0],0))}초`:'넣을 장면을 골라 주세요.';pv.disabled=mk.disabled=!a.length;draw()};
const parts=()=>{const o=[];clips.filter(k=>k.on).forEach(k=>{const z=o.at(-1);z&&k.start<=z[1]?z[1]=Math.max(z[1],k.end):o.push([k.start,k.end])});return o};
const mode=b=>{busy=b;go.textContent=b==='scan'?'분석 멈추기':clips.length?'다시 분석하기':'분석 시작';mk.textContent=b==='make'?'만들기 멈추기':'하이라이트 내려받기';pv.textContent=b==='view'?'미리보기 멈추기':'하이라이트 미리보기';go.disabled=b==='make'||b==='view';mk.disabled=b==='scan'||b==='view';pv.disabled=b==='scan'||b==='make';f.disabled=b==='make';list.inert=!!b;$('#prog').hidden=!(b==='scan'||b==='make');v.controls=b!=='make'};
const pick=q=>{if(!q||busy==='make')return;run++;v.pause();queue=null;if(out){URL.revokeObjectURL(out);out=null}$('#dl').hidden=true;clips=[];L=[];M=[];list.replaceChildren();$('#res').hidden=true;mode('');
if(q.size>300*1048576){say.textContent='300MB보다 큰 영상은 이 화면에서 열기 어렵습니다. 짧게 자른 영상으로 해 보세요.';return}
file=q;if(v.src)URL.revokeObjectURL(v.src);v.src=URL.createObjectURL(q);$('#work').hidden=false;drop.classList.add('has');$('#fname').textContent=q.name;say.textContent='준비됐습니다. 「분석 시작」을 눌러 주세요.'};
f.onchange=()=>{pick(f.files[0]);f.value=''};['dragover','dragleave','drop'].forEach(n=>drop.addEventListener(n,e=>{e.preventDefault();drop.classList.toggle('over',n==='dragover');if(n==='drop')pick(e.dataTransfer.files[0])}));
go.onclick=async()=>{if(busy==='scan'){run++;mode('');say.textContent='분석을 멈췄습니다.';return}
const id=++run;v.pause();clips=[];L=[];M=[];list.replaceChildren();$('#res').hidden=true;$('#dl').hidden=true;mode('scan');step(0,'영상을 열고 있습니다.');const t0=performance.now();
try{if(!(v.readyState>=1))await until(v,'loadedmetadata',15000);if(!v.videoWidth||!isFinite(v.duration))throw Error('video');
const n=Math.max(1,Math.ceil(v.duration)),s=await sound(n,id);if(id!==run)return;const[mv,e]=await move(n,id);if(id!==run)return;
const l=s&&n>3?norm(s[0]):Array(n).fill(0),w=s?s[1].map(x=>Math.min(4,x*4)):Array(n).fill(0),m=n>3?norm(mv):Array(n).fill(0),sc=l.map((x,i)=>x+w[i]+m[i]*.5);L=l;M=m;
while(clips.length<12){const top=Math.max(...sc);if(!(top>2.5))break;const t=sc.indexOf(top),why=[['함성',l,1.5],['호루라기',w,1],['큰 움직임',m,2]].filter(a=>a[1][t]>a[2]).map(a=>a[0]);clips.push({at:t,start:Math.max(0,t-BEFORE),end:Math.min(v.duration,t+AFTER),why:why.length?why:['소리와 움직임'],on:true});for(let i=Math.max(0,t-BEFORE);i<=Math.min(n-1,t+AFTER);i++)sc[i]=-1}
clips.sort((a,b)=>a.at-b.at);
for(const[i,k]of clips.entries()){await seek(e,Math.min(k.at,v.duration-.05));if(id!==run)return;const li=document.createElement('li'),b=document.createElement('button'),lb=document.createElement('label'),ck=document.createElement('input'),tx=document.createElement('span');
b.type='button';b.append(thumb(e));b.setAttribute('aria-label',`장면 ${i+1} 보기, ${mm(k.at)}`);b.onclick=()=>{v.currentTime=k.start;v.play()};ck.type='checkbox';ck.checked=true;ck.onchange=()=>{k.on=ck.checked;count()};
const h=document.createElement('b');h.textContent=`${i+1}. ${mm(k.at)}`;tx.append(h,document.createElement('br'),k.why.join(', '));lb.append(ck,tx);li.append(b,lb);list.append(li);step(95+(i+1)/clips.length*5)}
e.removeAttribute('src');e.load();step(100);$('#res').hidden=false;$('#t1').textContent=mm(v.duration/2);$('#t2').textContent=mm(v.duration);mode('');
say.textContent=(clips.length?`주요 장면 후보 ${clips.length}개를 찾았습니다.`:'유난히 소리나 움직임이 커진 곳이 없습니다.')+` 분석에 ${Math.max(1,Math.round((performance.now()-t0)/1000))}초 걸렸습니다.`+(s?'':' 소리가 없어 화면 움직임만 보았습니다.');$('#make').hidden=!clips.length;count()}
catch(x){if(id!==run)return;run++;mode('');say.textContent='이 영상은 읽지 못했습니다. 휴대폰이나 카메라로 찍은 MP4 파일로 다시 해 보세요.'}};
/* 고른 장면을 차례로 튼다. each 는 장면이 바뀔 때 앞뒤로 부른다 */
const play=async(id,on,off)=>{for(const[a,b]of parts()){await seek(v,a);if(id!==run)return false;await v.play();on&&on();while(id===run&&v.currentTime<b&&!v.ended)await new Promise(r=>setTimeout(r,30));off&&off();v.pause();if(id!==run)return false}return true};
pv.onclick=async()=>{if(busy==='view'){run++;v.pause();mode('');count();return}const id=++run;mode('view');v.scrollIntoView({block:'nearest',behavior:'smooth'});try{await play(id)}catch{say.textContent='미리보기를 틀지 못했습니다. 다시 눌러 주세요.'}if(id===run){run++;mode('');count()}};
mk.onclick=async()=>{if(busy==='make'){run++;return}const type=['video/mp4;codecs=avc1.42E01F,mp4a.40.2','video/mp4','video/webm;codecs=vp9,opus','video/webm'].find(t=>window.MediaRecorder&&MediaRecorder.isTypeSupported(t));
if(!type||!HTMLCanvasElement.prototype.captureStream){say.textContent='이 브라우저에서는 영상 만들기가 되지 않습니다. 크롬이나 최신 사파리로 열어 주세요.';return}
const id=++run,all=parts().reduce((s,p)=>s+p[1]-p[0],0);mode('make');$('#dl').hidden=true;step(0,'하이라이트를 만들고 있습니다. 이 화면을 켜 두세요.');let rec,raf=0,done=0,base=0;
try{if(!ac){ac=new AudioContext;gain=ac.createGain();const q=ac.createMediaElementSource(v);q.connect(gain);gain.connect(ac.destination);ac.tap=ac.createMediaStreamDestination();q.connect(ac.tap)}await ac.resume();gain.gain.value=0;
const r=Math.min(1,1280/Math.max(v.videoWidth,v.videoHeight)),k=document.createElement('canvas');k.width=Math.round(v.videoWidth*r/2)*2;k.height=Math.round(v.videoHeight*r/2)*2;const x=k.getContext('2d');
const st=k.captureStream(30);ac.tap.stream.getAudioTracks().forEach(t=>st.addTrack(t));rec=new MediaRecorder(st,{mimeType:type,videoBitsPerSecond:5e6});const data=[];rec.ondataavailable=e=>e.data.size&&data.push(e.data);const end=new Promise(z=>rec.onstop=z);
const paint=()=>{x.drawImage(v,0,0,k.width,k.height);if(rec.state==='recording')step(Math.min(99,(base+v.currentTime-done)/all*100));raf=requestAnimationFrame(paint)};
const hide=()=>{if(document.hidden){run++}};document.addEventListener('visibilitychange',hide);
const ok=await play(id,()=>{done=v.currentTime;x.drawImage(v,0,0,k.width,k.height);if(!raf)paint();rec.state==='inactive'?rec.start(1000):rec.resume()},()=>{base+=v.currentTime-done;if(rec.state==='recording')rec.pause()});
document.removeEventListener('visibilitychange',hide);cancelAnimationFrame(raf);if(rec.state!=='inactive'){rec.stop();await end}
if(ok){const ext=type.includes('mp4')?'mp4':'webm',bl=new Blob(data,{type:type.split(';')[0]}),a=$('#dl');if(out)URL.revokeObjectURL(out);out=a.href=URL.createObjectURL(bl);a.download='SPOBOSS-하이라이트.'+ext;a.hidden=false;step(100);say.textContent=`하이라이트 ${Math.round(all)}초를 만들었습니다. 저장되지 않으면 「파일 저장」을 눌러 주세요.`;a.click()}
else say.textContent=document.hidden?'화면이 꺼지거나 다른 창으로 넘어가 만들기를 멈췄습니다.':'만들기를 멈췄습니다.'}
catch(e){cancelAnimationFrame(raf);if(rec&&rec.state!=='inactive')rec.stop();say.textContent='하이라이트를 만들지 못했습니다. 다른 영상으로 다시 해 보세요.'}
v.pause();if(gain)gain.gain.value=1;run++;mode('');count()};
v.ontimeupdate=draw;onresize=draw;c.onclick=e=>{if(v.duration&&!busy)v.currentTime=e.offsetX/c.clientWidth*v.duration}}
/* 선수 카드: 사진과 로고는 이 기기 밖으로 나가지 않는다 */
const k=$('#card');if(k){let pic=null,logo=null,style='a',Z=1,X=0,Y=0;const W=1080,H=1350,g=id=>$('#'+id).value.trim(),csay=$('#csay'),R=['zm','px','py'].map(i=>$('#'+i)),F=',"Malgun Gothic",sans-serif';
const fonts=Promise.all(['100px Anton','100px Han','700 40px Noto'].map(x=>document.fonts.load(x,'가10'))).catch(()=>{});
const fit=(x,t,w,z,min)=>{do{x.font=z+'px Han'+F;z-=4}while(x.measureText(t).width>w&&z>min)};
const photo=(x,a,b,w,h)=>{x.save();x.beginPath();x.rect(a,b,w,h);x.clip();x.fillStyle='#15191c';x.fillRect(a,b,w,h);if(pic){const s=Math.max(w/pic.width,h/pic.height)*Z,pw=pic.width*s,ph=pic.height*s;x.drawImage(pic,a+(w-pw)/2+X*(pw-w)/2,b+(h-ph)/2+Y*(ph-h)/2,pw,ph)}else{x.fillStyle='#20262a';for(let i=-H;i<W;i+=120){x.beginPath();x.moveTo(a+i,b+h);x.lineTo(a+i+50,b+h);x.lineTo(a+i+50+h*.5,b);x.lineTo(a+i+h*.5,b);x.fill()}}x.restore()};
const mark=(x,a,b,z,al)=>{if(!logo)return;const s=Math.min(z/logo.width,z/logo.height),w=logo.width*s,h=logo.height*s;x.drawImage(logo,al==='r'?a-w:al==='c'?a-w/2:a,b,w,h)};
const shade=(x,t)=>{const q=x.createLinearGradient(0,H*t,0,H);q.addColorStop(0,'rgba(0,0,0,0)');q.addColorStop(1,'rgba(0,0,0,.93)');x.fillStyle=q;x.fillRect(0,0,W,H)};
const paint=(c=k)=>{const x=c.getContext('2d');x.setTransform(c.width/W,0,0,c.height/H,0,0);x.imageSmoothingQuality='high';x.textBaseline='alphabetic';x.textAlign='left';const no=g('pn')||'10',nm=g('pname')||'선수 이름',sub=[g('pp'),g('pt')].filter(Boolean).join(' · ');
if(style==='a'){photo(x,0,0,W,H);shade(x,.35);x.fillStyle='#e6c48c';x.font='420px Anton,sans-serif';x.fillText(no,56,H-330);x.fillStyle='#fff';fit(x,nm,W-120,150,40);x.fillText(nm,60,H-170);x.font='700 44px Noto'+F;x.fillText(sub,62,H-90,W-120);mark(x,56,50,150);x.font='40px Anton,sans-serif';x.textAlign='right';x.fillText('SPOBOSS',W-56,92)}
if(style==='b'){x.fillStyle='#111519';x.fillRect(0,0,W,H);photo(x,48,48,W-96,930);x.strokeStyle='#e6c48c';x.lineWidth=8;x.strokeRect(28,28,W-56,H-56);x.fillStyle='#e6c48c';x.font='230px Anton,sans-serif';const w=Math.max(250,x.measureText(no).width+70);x.fillRect(48,900,w,300);x.fillStyle='#111519';x.textAlign='center';x.fillText(no,48+w/2,1148);x.textAlign='left';x.fillStyle='#fff';fit(x,nm,W-w-150,112,34);x.fillText(nm,w+84,1108);x.fillStyle='#e6c48c';x.font='700 40px Noto'+F;x.fillText(sub,w+86,1180,W-w-150);mark(x,W-76,76,150,'r');x.fillStyle='#8b948e';x.font='36px Anton,sans-serif';x.textAlign='center';x.fillText('SPOBOSS',W/2,1276)}
if(style==='c'){photo(x,0,0,W,H);x.globalCompositeOperation='saturation';x.fillStyle='#808080';x.fillRect(0,0,W,H);x.globalCompositeOperation='source-over';shade(x,.5);x.textAlign='center';x.font='620px Anton,sans-serif';x.lineWidth=7;x.strokeStyle='#ffffffd9';x.strokeText(no,W/2,1010,W-80);x.fillStyle='#e6c48c';x.fillRect(0,1060,W,170);x.fillStyle='#111519';fit(x,nm,W-120,124,40);x.textBaseline='middle';x.fillText(nm,W/2,1148);x.textBaseline='alphabetic';x.fillStyle='#fff';x.font='700 42px Noto'+F;x.fillText(sub,W/2,1298,W-120);mark(x,W/2,48,150,'c');x.font='38px Anton,sans-serif';x.textAlign='right';x.fillText('SPOBOSS',W-50,88)}};
const all=()=>fonts.then(()=>paint());
const open=(e,then)=>{const q=e.target.files[0];if(!q)return;const i=new Image,u=URL.createObjectURL(q);i.onload=()=>{then(i);csay.textContent='';all()};i.onerror=()=>{URL.revokeObjectURL(u);csay.textContent='사진을 열지 못했습니다. JPG나 PNG로 해 보세요.'};i.src=u};
const put=()=>{R[0].value=Z;R[1].value=X;R[2].value=Y;paint()},lim=n=>Math.max(-1,Math.min(1,n));
$('#pf').onchange=e=>open(e,i=>{pic=i;Z=1;X=Y=0;$('#adj').hidden=false;k.classList.add('mv');put()});$('#lf').onchange=e=>open(e,i=>{logo=i});
['pn','pname','pp','pt'].forEach(i=>$('#'+i).oninput=()=>paint());R.forEach((r,i)=>r.oninput=()=>{[Z,X,Y]=R.map(q=>+q.value);paint()});
document.querySelectorAll('[name=ds]').forEach(r=>r.onchange=()=>{style=r.value;all()});
/* 손가락이나 마우스로 끌기, 두 손가락으로 키우기 */
const pt=new Map;k.onpointerdown=e=>{if(!pic)return;k.setPointerCapture(e.pointerId);pt.set(e.pointerId,[e.clientX,e.clientY])};k.onpointerup=k.onpointercancel=e=>pt.delete(e.pointerId);
k.onpointermove=e=>{const o=pt.get(e.pointerId);if(!o)return;const n=[e.clientX,e.clientY];if(pt.size===2){const z=[...pt].find(a=>a[0]!==e.pointerId)[1],d=p=>Math.hypot(p[0]-z[0],p[1]-z[1]);Z=Math.max(1,Math.min(3,Z*d(n)/(d(o)||1)))}else{const h=style==='b'?930:H,w=style==='b'?W-96:W,s=Math.max(w/pic.width,h/pic.height)*Z,u=W/k.clientWidth,rx=pic.width*s-w,ry=pic.height*s-h;if(rx>1)X=lim(X+(n[0]-o[0])*u*2/rx);if(ry>1)Y=lim(Y+(n[1]-o[1])*u*2/ry)}pt.set(e.pointerId,n);put()};
const big=async(t,q)=>{await fonts;const c=document.createElement('canvas');c.width=W*2;c.height=H*2;paint(c);return new Promise(r=>c.toBlob(r,t,q))},name=x=>`SPOBOSS-${(g('pname')||'선수카드').replace(/[\\/:*?"<>|]/g,'')}.${x}`;
const down=(b,n)=>{const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=n;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),6e4)};
$('#save').onclick=async()=>{const b=await big('image/png');if(!b){csay.textContent='카드를 저장하지 못했습니다. 다시 눌러 주세요.';return}down(b,name('png'));csay.textContent='고화질 카드를 저장했습니다. 가로 2160, 세로 2700 크기입니다.'};
/* 카카오톡, 인스타그램 등은 휴대폰의 공유 창에서 고른다 */
$('#share').onclick=async()=>{const b=await big('image/jpeg',.93),q=b&&new File([b],name('jpg'),{type:'image/jpeg'});if(q&&navigator.canShare&&navigator.canShare({files:[q]})){try{await navigator.share({files:[q],title:'SPOBOSS 선수 카드'});csay.textContent='공유 창을 닫았습니다.'}catch(e){csay.textContent=e.name==='AbortError'?'공유를 그만두었습니다.':'공유 창을 열지 못했습니다. 카드를 저장한 뒤 올려 주세요.'}}else if(b){down(b,name('jpg'));csay.textContent='이 기기에서는 공유 창이 열리지 않아 카드를 저장했습니다. 저장한 사진을 올려 주세요.'}};
$('#pn').value='';all()}

/* 저작권 연도: 해가 바뀌면 저절로 바뀐다(한국 시각). 기기 시계가 틀려 옛날이면 2027 그대로 */
document.querySelectorAll('[data-year]').forEach(e=>{const y=+new Intl.DateTimeFormat('en',{timeZone:'Asia/Seoul',year:'numeric'}).format(new Date);if(y>2027)e.textContent=y});
