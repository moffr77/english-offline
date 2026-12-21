/* مَسَار — offline learning app. No network calls anywhere. */
(function(){
'use strict';
var $=function(s,r){return (r||document).querySelector(s)};
var $$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
function el(tag,cls,html){var n=document.createElement(tag);if(cls)n.className=cls;if(html!=null)n.innerHTML=html;return n}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function toAr(n){var v=String(n==null?'':n); if(v==='0') return 'صفر'; return v.replace(/[٠-٩]/g,function(d){return String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))})}
function daysAr(n,short){
  n=Number(n)||0;
  if(n<=0) return 'صفر';
  if(n===1) return short?'1 يوم':'يوم واحد';
  if(n===2) return 'يومين';
  if(n<=10) return toAr(n)+' أيام';
  return toAr(n)+' يوم';
}

/* ---------- state ---------- */
var KEY='masar.v1';
var S={xp:0,streak:0,lastDay:'',done:{},wrong:{},seen:{},theme:'dark',fav:{},fs:1,hist:{},name:'',ok:{},known:{},recent:[],answers:{right:0,total:0},bestStreak:0,flashBest:0,level:'',onboarded:false,remind:{on:false,h:20,m:0}};
function load(){try{var r=JSON.parse(localStorage.getItem(KEY)||'{}');for(var k in S) if(r[k]!==undefined) S[k]=r[k];}catch(e){}}
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
function dayKey(d){d=d||new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function touchStreak(){
  var t=dayKey(); if(S.lastDay===t) return;
  var y=new Date(); y.setDate(y.getDate()-1);
  S.streak=(S.lastDay===dayKey(y))?(S.streak||0)+1:1;
  if((S.streak||0)>(S.bestStreak||0)) S.bestStreak=S.streak;
  S.lastDay=t; save(); paintStreak();
}
function paintStreak(){var n=$('#streakNum'); if(n) n.textContent=daysAr(S.streak||0,true); var l=$('#streakLbl'); if(l) l.hidden=true}

/* ---------- audio ---------- */
window.__AUD=window.__AUD||{};
var loading={}, player=null;
function audioGroup(key){var m=/^w(\d+)/.exec(key); if(m) return 'w'+m[1]; return String(key).split('_')[0]}
var audioLoaded=false, audioLoading=null;
function ensureGroup(g){
  if(audioLoaded) return Promise.resolve();
  if(audioLoading) return audioLoading;
  audioLoading=new Promise(function(res){
    var s=document.createElement('script'); s.src='audio.js';
    s.onload=function(){audioLoaded=true;res()};
    s.onerror=function(){res()};
    document.head.appendChild(s);
  });
  return audioLoading;
}
function playKey(key,btn){
  if(!key) return;
  var hl=document.querySelector('.speaking'); if(hl) hl.classList.remove('speaking');
  ensureGroup(audioGroup(key)).then(function(){
    var d=window.__AUD&&window.__AUD[key];
    if(!d){toast('الصوت غير متاح');return}
    try{ if(player){player.pause();player.currentTime=0} }catch(e){}
    player=new Audio(d);
    var words=$$('[data-au="'+String(key).replace(/"/g,'')+'"]');
    words.forEach(function(x){x.classList.add('speaking')});
    var clearHl=function(){ words.forEach(function(x){x.classList.remove('speaking')}) };
    if(btn){btn.classList.add('playing');player.onended=function(){btn.classList.remove('playing');clearHl()}}
    var p=player.play(); if(p&&p.catch) p.catch(function(){});
  });
}

/* ---------- confirm sheet ---------- */
function askConfirm(msg,onYes,okLabel){
  var ov=el('div','confirm-ov');
  var box=el('div','confirm-box');
  box.appendChild(el('div','cmsg',esc(msg)));
  var row=el('div','btn-row'); row.style.marginTop='14px';
  var no=el('button','btn ghost','إلغاء'), yes=el('button','btn primary',okLabel||'أيوه');
  no.addEventListener('click',function(){ov.remove()});
  yes.addEventListener('click',function(){ov.remove();onYes()});
  row.appendChild(no); row.appendChild(yes); box.appendChild(row); ov.appendChild(box);
  document.body.appendChild(ov);
}

/* ---------- toast ---------- */
var toastT=null;
function toast(msg){
  var t=$('#toast'); if(!t){t=el('div','toast');t.id='toast';document.body.appendChild(t)}
  t.textContent=msg; t.classList.add('on');
  clearTimeout(toastT); toastT=setTimeout(function(){t.classList.remove('on')},1800);
}

/* ---------- router ---------- */
var stack=[];
var TITLES={home:['مَسَار','تعلّم بدون إنترنت']};
function go(screen,params,replace){
  if(!replace) stack.push({s:screen,p:params||{}});
  render(screen,params||{});
}
function back(){
  if(stack.length>1){stack.pop();var top=stack[stack.length-1];render(top.s,top.p,true)}
  else {stack=[{s:'home',p:{}}];render('home',{},true)}
}
function setBar(title,sub,showBack){
  var bt=$('#barTitle'); bt.textContent=title; bt.classList.toggle('long',title.length>18&&title.length<=26); bt.classList.toggle('xlong',title.length>26);
  bt.style.fontSize='';
  var fs=parseFloat(getComputedStyle(bt).fontSize)||19;
  var guard=0;
  while(bt.scrollWidth>bt.clientWidth+1 && fs>11 && guard<24){ fs-=0.5; bt.style.fontSize=fs+'px'; guard++; }
  $('#barSub').textContent=sub||'';
  $('#backBtn').hidden=!showBack;
  document.body.classList.toggle('immersive',!!showBack);
}
function setTab(tab){
  $$('.tab').forEach(function(b){b.classList.toggle('on',b.getAttribute('data-tab')===tab)});
}

/* ---------- helpers ---------- */
function shuffle(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var t=a[i];a[i]=a[j];a[j]=t}return a}
function pickN(a,n){return shuffle(a).slice(0,n)}
function unitsOf(track){return track.units}
function findUnit(id){
  for(var i=0;i<DATA.tracks.length;i++){var u=DATA.tracks[i].units;for(var j=0;j<u.length;j++) if(u[j].id===id) return {unit:u[j],track:DATA.tracks[i]}}
  return null;
}
function trackProgress(track){
  var tot=track.units.length, done=0;
  track.units.forEach(function(u){if(S.done[u.id]) done++});
  return {done:done,tot:tot,pct:tot?Math.round(done*100/tot):0};
}
function wrongCount(){var n=0;for(var k in S.wrong) if(S.wrong[k]>0) n++;return n}
function markAnswer(kk,good){
  if(!kk) return;
  S.answers=S.answers||{right:0,total:0};
  S.answers.total++; if(good) S.answers.right++;
  if(good){
    S.known[kk]=1;
    S.ok[kk]=(S.ok[kk]||0)+1;
    if((S.ok[kk]||0)>=3){ delete S.ok[kk]; delete S.wrong[kk]; }
  } else {
    S.ok[kk]=0;
    S.wrong[kk]=(S.wrong[kk]||0)+1;
  }
  save();
}
function addXp(n){S.xp=(S.xp||0)+n;var dk=dayKey();S.hist=S.hist||{};S.hist[dk]=(S.hist[dk]||0)+n;save()}

/* ---------- theme ---------- */
function applyTheme(){document.body.classList.toggle('light',S.theme==='light');var m=document.querySelector('meta[name=theme-color]');if(m)m.setAttribute('content',S.theme==='light'?'#FAF6EC':'#0B0C0F')}

/* ---------- icons ---------- */
var IC_PLAY='<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>';

/* ---------- boot ---------- */
load(); applyTheme(); paintStreak(); touchStreak(); paintStreak();
$('#themeBtn').addEventListener('click',function(){S.theme=S.theme==='light'?'dark':'light';save();applyTheme()});
$('#backBtn').addEventListener('click',back);
$('#searchBtn').addEventListener('click',function(){go('search',{})});
$$('.tab').forEach(function(b){b.addEventListener('click',function(){
  var t=b.getAttribute('data-tab');
  if(t==='home'){stack=[];go('home',{},true)}
  else if(t==='progress'){stack=[];go('progress',{},true)}
  else {stack=[];go('review',{},true)}
})});
window.addEventListener('load',function(){setTimeout(function(){var sp=$('#splash');if(sp)sp.classList.add('hide')},350)});
stack=[{s:'home',p:{}}];
render('home',{},true);
if(!S.onboarded){ setTimeout(function(){ go('welcome',{},true) },60) }
document.addEventListener('click',function(e){
  var t=e.target&&e.target.closest?e.target.closest('[data-au]'):null;
  if(!t) return;
  if(t.classList.contains('play')||t.classList.contains('mini-play')) return;
  var au=t.getAttribute('data-au'); if(!au) return;
  e.preventDefault(); e.stopPropagation();
  playKey(au,t);
  t.classList.add('pulse'); setTimeout(function(){ t.classList.remove('pulse') },480);
},true);

/* ---------- screens ---------- */
function render(screen,params,isBack){
  if(screen!=='flash'&&FL&&FL.timer){ clearInterval(FL.timer); FL.timer=null }
  var v=$('#view'); v.innerHTML='';
  var node;
  if(screen==='home'){node=screenHome();setTab('home');setBar('مَسَار','تعلّم بدون إنترنت',false)}
  else if(screen==='track'){node=screenTrack(params);setBar(params.title||'المسار','',true)}
  else if(screen==='study'){node=screenStudy(params);setBar(params.title||'الدرس','',true)}
  else if(screen==='quiz'){node=screenQuiz(params);setBar(params.title||'تمرين',params.title?'':'',true)}
  else if(screen==='code'){node=screenCode(params);setBar(params.title||'درس برمجة','',true)}
  else if(screen==='progress'){node=screenProgress();setTab('progress');setBar('تقدمي','',false)}
  else if(screen==='review'){node=screenReview();setTab('review');setBar('مراجعة الأخطاء','',false)}
  else if(screen==='read'){node=screenRead(params);setBar(params.title||'درس','',true)}
  else if(screen==='dialogue'){node=screenDialogue(params);setBar(params.title||'محادثة','حوار مسموع',true)}
  else if(screen==='library'){node=screenLibrary();setTab('home');setBar('إزاي تنزّل الكورسات','خطوات بسيطة',true)}
  else if(screen==='search'){node=screenSearch(params);setBar('بحث','في كل الكلمات والعبارات',true)}
  else if(screen==='favs'){node=screenFavs();setBar('كلماتي المحفوظة','اللي علّمت عليه بنجمة',true)}
  else if(screen==='level'){node=screenLevel();setBar('اختبار تحديد المستوى','12 سؤال',true)}
  else if(screen==='passage'){node=screenPassage(params);setBar(params.title||'قراءة','نص وأسئلة فهم',true)}
  else if(screen==='welcome'){node=screenWelcome();setBar('أهلًا بيك في مَسَار','خطوة واحدة قبل ما نبدأ',false)}
  else if(screen==='hard'){node=screenHard();setBar('كلماتي الصعبة','بتتشال لما تجاوبها صح 3 مرات ورا بعض',true)}
  else if(screen==='flash'){node=screenFlash();setBar('مراجعة سريعة 60 ثانية','عدّاد ونقاط',true)}
  else if(screen==='dlgdrill'){node=screenDialogueDrill(params);setBar(params.title||'تدريب المحادثة','سطر بسطر بالصوت',true)}
  else {node=screenHome();setTab('home')}
  v.appendChild(node);
  v.style.zoom=(S.fs&&S.fs>1)?S.fs:'';
  window.scrollTo(0,0);
}

function screenHome(){
  var w=el('div','screen');
  var learned=Object.keys(S.seen).length;
  var h=el('div','card');
  h.innerHTML='<div class="row between"><div><div class="h1" style="margin:0">أهلًا بيك</div>'+
    '<div class="muted" style="margin-top:4px">كل الدروس والصوت جوه التطبيق — شغال بدون إنترنت</div></div>'+
    '<div class="chip">'+ toAr(S.xp||0) +' نقطة</div></div>'+
    '<div class="hair"></div>'+
    '<div class="row between" style="font-size:12.5px;color:var(--muted)">'+
    '<span>أيام متتابعة: <b style="color:var(--gold)">'+daysAr(S.streak||0)+'</b></span>'+
    '<span>دروس خلصتها: <b style="color:var(--gold)">'+toAr(Object.keys(S.done).length)+'</b></span></div>';
  w.appendChild(h);

  var wotd=(function(){
    var pool=[];
    DATA.tracks.forEach(function(t){t.units.forEach(function(u){
      if(u.kind==='words'&&u.id&&u.id.indexOf('e_w')===0&&u.cards&&u.cards.length){
        u.cards.forEach(function(c,ci){ if(c.en&&c.ar&&c.au) pool.push({u:u,c:c,i:ci}) });
      }
    })});
    if(!pool.length) return null;
    var day=Math.floor(Date.now()/86400000);
    return pool[day%pool.length];
  })();
  if(wotd){
    var wotdCard=el('div','card');
    wotdCard.style.cssText='margin-top:12px;border-color:rgba(212,175,55,.45)';
    wotdCard.innerHTML='<div class="chip" style="margin-bottom:10px">كلمة النهاردة</div>'+
      '<div class="row between"><div class="grow">'+
      '<div style="font-size:27px;font-weight:800;line-height:1.25">'+esc(wotd.c.en)+'</div>'+
      (wotd.c.ph?'<div class="ph" style="margin-top:4px">'+esc(wotd.c.ph)+'</div>':'')+
      '<div class="muted" style="margin-top:6px">'+esc(wotd.c.ar)+'</div></div>'+
      '<div class="play" style="width:48px;height:48px;margin:0;flex:0 0 auto">'+IC_PLAY+'</div></div>';
    var wotdPlay=$('.play',wotdCard);
    if(wotdPlay) wotdPlay.addEventListener('click',function(e){e.stopPropagation();playKey(wotd.c.au,wotdPlay)});
    wotdCard.addEventListener('click',function(){go('study',{unitId:wotd.u.id,title:wotd.u.title,idx:wotd.i})});
    w.appendChild(wotdCard);
  }

  if(S.last){
    var lf=findUnit(S.last.unitId);
    if(lf){
      var cc=el('div','card');
      cc.style.cssText='margin-top:12px;border-color:rgba(212,175,55,.45)';
      cc.innerHTML='<div class="row between"><div class="grow"><div class="chip" style="margin-bottom:8px">كمّل من حيث وقفت</div>'+
        '<div class="h2" style="margin:0">'+esc(lf.unit.title)+'</div>'+
        '<div class="muted" style="margin-top:4px">واقف عند '+toAr(S.last.idx+1)+' من '+toAr((lf.unit.cards||[]).length)+'</div></div>'+
        '<div class="play" style="width:52px;height:52px;margin:0">'+IC_PLAY+'</div></div>';
      cc.addEventListener('click',function(){go('study',{unitId:S.last.unitId,title:lf.unit.title,idx:S.last.idx})});
      w.appendChild(cc);
    }
  }

  var plan=el('div','card');
  plan.style.marginTop='12px';
  plan.innerHTML='<div class="h2">خطة النهاردة</div>';
  var planRows=el('div'); planRows.style.cssText='margin-top:10px;display:flex;flex-direction:column;gap:8px';
  var wcn=wrongCount();
  var nextUnit=null;
  (function(){
    var enT=DATA.tracks.filter(function(t){return t.id==='english'})[0];
    if(enT){ enT.units.some(function(u){ if(!S.done[u.id]&&u.kind!=='mixed'&&!S.seen[u.id]){ nextUnit=u; return true } return false }) }
  })();
  var rdUnit=null;
  (function(){
    var enT=DATA.tracks.filter(function(t){return t.id==='english'})[0];
    if(!enT) return;
    var reads=enT.units.filter(function(u){return u.kind==='passage'&&!S.done[u.id]});
    if(!reads.length) reads=enT.units.filter(function(u){return u.kind==='passage'});
    if(reads.length) rdUnit=reads[0];
  })();
  function planRow(label,sub,fn){
    var r=el('div','lesson');
    r.innerHTML='<div class="num" style="font-size:15px">✓</div><div class="grow"><div style="font-weight:800;font-size:15px">'+esc(label)+'</div>'+
      '<div class="muted" style="font-size:12px;margin-top:2px">'+esc(sub)+'</div></div><div class="chev">‹</div>';
    r.addEventListener('click',fn);
    planRows.appendChild(r);
  }
  if(wcn) planRow('كلماتي الصعبة ('+toAr(wcn)+')','بتتشال لما تجاوبها صح 3 مرات ورا بعض',function(){go('hard',{})});
  if(wcn) planRow('راجع '+toAr(wcn)+' كلمة غلطت فيها','مراجعة سريعة قبل أي حاجة جديدة',function(){stack=[];go('review',{},true)});
  if(nextUnit) planRow('كمّل درس: '+nextUnit.title,'أول درس لسه مفتوحش في المسار',function(){
    if(nextUnit.kind==='code') go('code',{unitId:nextUnit.id,title:nextUnit.title});
    else if(nextUnit.kind==='read') go('read',{unitId:nextUnit.id,title:nextUnit.title});
    else if(nextUnit.kind==='passage') go('passage',{unitId:nextUnit.id,title:nextUnit.title});
    else if(nextUnit.kind==='dialogue') go('dialogue',{unitId:nextUnit.id,title:nextUnit.title});
    else if(nextUnit.kind==='mixed') startQuiz(nextUnit);
    else go('study',{unitId:nextUnit.id,title:nextUnit.title,idx:0});
  });
  if(rdUnit) planRow('نص قراءة: '+rdUnit.title,'قراءة قصيرة + أسئلة فهم',function(){go('passage',{unitId:rdUnit.id,title:rdUnit.title})});
  planRow('اختبار سريع 10 أسئلة','من كل اللي ذاكرته',function(){startQuickQuiz()});
  planRow('تدريب سماعي 12 سؤال','اسمع واختار المعنى — من غير ما تشوف الكلمة',function(){startListenDrill()});
  if((S.recent||[]).length>=4) planRow('راجع آخر '+(S.recent.length>=12?'12':toAr(S.recent.length))+' كلمة شفتها','تمرين سريع على اللي عدّى عليك',function(){startRecentDrill()});
  planRow('مراجعة سريعة 60 ثانية','فلاش كاردز بعدّاد ونقاط — أفضل نتيجة: '+toAr(S.flashBest||0),function(){startFlash()});
  plan.appendChild(planRows);
  w.appendChild(plan);

  var tt=el('div','tracks');
  DATA.tracks.forEach(function(t){
    var p=trackProgress(t);
    var c=el('div','track');
    c.innerHTML='<div class="emblem">'+esc(t.emblem)+'</div>'+
      '<div class="grow"><div class="tname">'+esc(t.name)+'</div><div class="tdesc">'+esc(t.sub)+'</div>'+
      '<div class="bar"><i style="width:'+p.pct+'%"></i></div>'+
      '<div class="tmeta">'+toAr(p.done)+' من '+toAr(p.tot)+' دروس · '+toAr(p.pct)+'٪</div></div>'+
      '<div class="chev">‹</div>';
    c.addEventListener('click',function(){go('track',{trackId:t.id,title:t.name})});
    tt.appendChild(c);
  });
  w.appendChild(tt);

  var lv=el('div','card');
  lv.style.marginTop='12px';
  lv.innerHTML='<div class="row between"><div><div class="h2" style="margin:0">اختبار تحديد المستوى</div>'+
    '<div class="muted">12 سؤال تعرف بيهم تبدأ من فين</div></div>'+
    '<div class="chev" style="color:var(--gold);opacity:.7;font-size:20px">‹</div></div>';
  lv.addEventListener('click',function(){go('level',{})});
  w.appendChild(lv);

  var fc=el('div','card');
  fc.style.marginTop='12px';
  var favN=Object.keys(S.fav||{}).length;
  fc.innerHTML='<div class="row between"><div><div class="h2" style="margin:0">كلماتي المحفوظة</div>'+
    '<div class="muted">'+(favN? favN+' كلمة علّمت عليها بنجمة' : 'علّم على أي كلمة بنجمة عشان تلاقيها هنا')+'</div></div>'+
    '<div class="chev" style="color:var(--gold);opacity:.7;font-size:20px">‹</div></div>';
  fc.addEventListener('click',function(){go('favs',{})});
  w.appendChild(fc);

  var lc=el('div','card');
  lc.style.marginTop='12px';
  lc.innerHTML='<div class="row between"><div><div class="h2" style="margin:0">إزاي تنزّل الكورسات</div>'+
    '<div class="muted">خطوات Seal + مكان تلزق فيه أي لينك</div></div>'+
    '<div class="chev" style="color:var(--gold);opacity:.7;font-size:20px">‹</div></div>';
  lc.addEventListener('click',function(){go('library',{})});
  w.appendChild(lc);

  var note=el('div','muted');
  note.style.cssText='text-align:center;margin:18px 6px 0;font-size:11.5px';
  note.textContent='مَسَار · محتوى مكتوب من الصفر · بدون أي اتصال بالإنترنت';
  w.appendChild(note);
  return w;
}

function startLevelTest(){
  var bank=[];
  DATA.tracks.forEach(function(t){t.units.forEach(function(x){
    if(x.kind==='grammar'&&x.quiz) x.quiz.forEach(function(z){bank.push({q:z.q,opts:z.opts,a:z.a,why:z.why})});
  })});
  if(!bank.length){toast('مفيش أسئلة متاحة');return}
  var qs=pickN(bank,Math.min(12,bank.length)).map(function(z){return shuffleQ(z)});
  Q={unit:{id:'level',title:'اختبار تحديد المستوى',kind:'words',cards:[]},qs:qs,i:0,correct:0,answered:false,mode:'quiz',level:true};
  go('quiz',{unitId:'level',title:'اختبار تحديد المستوى'});
}
function screenLevel(){
  var w=el('div','screen');
  var c=el('div','card');
  c.innerHTML='<div class="h2">اختبار تحديد المستوى</div>'+
    '<div class="muted" style="line-height:1.95;margin-top:8px">12 سؤال في القواعد والكلمات، من السهل للصعب. جاوب وبعدها تعرف مستواك وتبدأ من فين بالظبط.</div>';
  var b=el('button','btn primary','ابدأ الاختبار'); b.style.marginTop='14px';
  b.addEventListener('click',function(){startLevelTest()});
  c.appendChild(b); w.appendChild(c);
  var t=el('div','muted'); t.style.cssText='text-align:center;margin-top:14px;font-size:11.5px';
  t.textContent='الاختبار مش امتحان — الغرض يوجهك لأحسن نقطة بداية';
  w.appendChild(t);
  return w;
}

function screenPassage(params){
  var f=findUnit(params.unitId); if(!f) return el('div','empty','الدرس غير موجود');
  var u=f.unit,w=el('div','screen');
  var head=el('div','card');
  head.innerHTML='<div class="row between"><div class="chip">'+esc(u.sub||'')+'</div><div class="chip">قراءة</div></div>'+
    '<div class="h2" style="margin-top:10px">'+esc(u.title)+'</div>';
  w.appendChild(head);
  var tc=el('div','card'); tc.style.marginTop='12px';
  tc.innerHTML='<div class="row between"><div class="h2" style="margin:0">النص</div></div>';
  if(u.au){
    var pb=el('button','btn ghost','اسمع النص');
    pb.style.marginTop='10px';
    pb.addEventListener('click',function(){playKey(u.au,pb)});
    tc.appendChild(pb);
  }
  var body=el('div','passage',esc(u.text||''));
  body.style.cssText='direction:ltr;text-align:left;line-height:2;font-size:16px;margin-top:10px;white-space:pre-wrap;font-family:ui-serif,Georgia,serif';
  tc.appendChild(body);
  w.appendChild(tc);
  if(u.ar){
    var ac=el('div','card'); ac.style.marginTop='12px';
    ac.innerHTML='<div class="h2">الفكرة باختصار</div><div class="muted" style="margin-top:6px;line-height:1.95">'+esc(u.ar)+'</div>';
    w.appendChild(ac);
  }
  if(u.vocab&&u.vocab.length){
    var vc=el('div','card'); vc.style.marginTop='12px';
    vc.innerHTML='<div class="h2">كلمات مهمة</div>';
    var wrap=el('div'); wrap.style.cssText='display:flex;flex-wrap:wrap;gap:8px;margin-top:10px;direction:rtl';
    u.vocab.forEach(function(v){
      var chip=el('div','chip');
      chip.style.cssText='padding:8px 12px;font-size:13px';
      chip.innerHTML='<b style="direction:ltr;display:inline-block">'+esc(v[0])+'</b> <span class="muted">— '+esc(v[1])+'</span>';
      wrap.appendChild(chip);
    });
    vc.appendChild(wrap);
    w.appendChild(vc);
  }
  var row=el('div','btn-row');
  var b=el('button','btn primary','ابدأ أسئلة الفهم');
  b.addEventListener('click',function(){startQuiz(u)});
  row.appendChild(b); w.appendChild(row);
  return w;
}

function screenFavs(){
  var w=el('div','screen');
  var keys=Object.keys(S.fav||{});
  if(!keys.length){
    var e=el('div','empty','لسه مافيش كلمات محفوظة. افتح أي درس كلمات ودوس على النجمة فوق الكارت.');
    w.appendChild(e); return w;
  }
  var list=el('div','fav-list');
  keys.forEach(function(k){
    var parts=String(k).split('#'), f=findUnit(parts[0]); if(!f) return;
    var idx=parseInt(parts[1],10), c=(f.unit.cards||[])[idx]; if(!c) return;
    var row=el('div','lesson');
    row.innerHTML='<div class="grow"><div style="font-size:17px;font-weight:800"'+(c.au?' data-au="'+esc(c.au)+'"':'')+'>'+esc(c.en)+'</div>'+
      '<div class="muted" style="margin-top:2px">'+esc(c.ar)+'</div>'+
      '<div class="muted" style="margin-top:2px;font-size:11px">'+esc(f.unit.title)+'</div></div>'+
      '<div class="mini-play">'+IC_PLAY+'</div>';
    var pl=$('.mini-play',row);
    if(pl) pl.addEventListener('click',function(e){e.stopPropagation();playKey(c.au,pl)});
    row.addEventListener('click',function(){go('study',{unitId:f.unit.id,title:f.unit.title,idx:idx})});
    list.appendChild(row);
  });
  w.appendChild(list);
  var dr=el('button','btn primary','تدرّب على كلماتي المحفوظة');
  dr.style.marginTop='14px';
  dr.addEventListener('click',function(){ startFavDrill() });
  w.appendChild(dr);
  var ex=el('button','btn ghost','صدّر الكلمات كملف CSV');
  ex.style.marginTop='10px';
  ex.addEventListener('click',function(){
    var rows=[['english','arabic','example','unit']];
    keys.forEach(function(k){
      var pp=String(k).split('#'), ff=findUnit(pp[0]); if(!ff) return;
      var cc=(ff.unit.cards||[])[parseInt(pp[1],10)]; if(!cc) return;
      rows.push([cc.en||'',cc.ar||'',cc.ex||'',ff.unit.title||'']);
    });
    var csv=rows.map(function(r){return r.map(function(v){return '"'+String(v).replace(/"/g,'""')+'"'}).join(',')}).join('\n');
    var name='masar-words-'+dayKey()+'.csv';
    var b64=b64utf8(csv);
    if(window.AndroidSave&&AndroidSave.saveBase64){
      try{ AndroidSave.saveBase64(name,'text/csv',b64); toast('الملف اتحفظ في التنزيلات'); return }catch(e){}
    }
    var a=document.createElement('a');
    a.href='data:text/csv;charset=utf-8,'+encodeURIComponent(csv);
    a.download=name; document.body.appendChild(a); a.click(); a.remove();
    toast('الملف اتنزّل');
  });
  w.appendChild(ex);
  return w;
}

function screenTrack(params){
  var tr=DATA.tracks.filter(function(t){return t.id===params.trackId})[0];
  var w=el('div','screen');
  var p=trackProgress(tr);
  var head=el('div','card');
  head.innerHTML='<div class="row between"><div class="h2" style="margin:0">'+esc(tr.name)+'</div><div class="chip">'+p.pct+'%</div></div>'+
    '<div class="muted" style="margin-top:6px">'+esc(tr.desc||'')+'</div>'+
    '<div class="bar"><i style="width:'+p.pct+'%"></i></div>';
  w.appendChild(head);

  var lastSec=null;
  tr.units.forEach(function(u,i){
    if(u.section!==lastSec){
      lastSec=u.section;
      var st=el('div','sect-title');
      var secUnits=tr.units.filter(function(x){return x.section===u.section});
      var secDone=secUnits.filter(function(x){return S.done[x.id]}).length;
      st.innerHTML='<div class="st">'+esc(u.section)+'</div><div class="ss">'+toAr(secDone)+'/'+toAr(secUnits.length)+' · '+esc(u.sectionSub||'')+'</div>';
      w.appendChild(st);
      var list=el('div','section-list'); list.setAttribute('data-sec',u.section); w.appendChild(list);
    }
    var list=w.querySelector('.section-list:last-of-type');
    var done=!!S.done[u.id];
    var row=el('div','lesson'+(done?' done':''));
    var sub = u.kind==='code' ? (u.sub||'') : (u.cards? toAr(u.cards.length)+' عنصر' : (u.sub||''));
    var badge=done?((typeof S.done[u.id]==='number'&&S.done[u.id]>0)?toAr(S.done[u.id])+'%':'✓'):toAr(i+1);
    row.innerHTML='<div class="num"'+(done&&String(badge).length>2?' style="font-size:11px"':'')+'>'+badge+'</div>'+
      '<div class="grow"><div class="ltitle">'+esc(u.title)+'</div><div class="lsub">'+esc(u.sub||sub)+'</div></div>'+
      '<div class="chev" style="color:var(--gold);opacity:.7">‹</div>';
    row.addEventListener('click',function(){
      if(u.kind==='code') go('code',{unitId:u.id,title:u.title});
      else if(u.kind==='read') go('read',{unitId:u.id,title:u.title});
      else if(u.kind==='dialogue') go('dialogue',{unitId:u.id,title:u.title});
      else if(u.kind==='mixed') startQuiz(u);
      else if(u.kind==='passage') go('passage',{unitId:u.id,title:u.title});
      else if(u.kind==='listen') go('quiz',{unitId:u.id,title:u.title,listen:true});
      else go('study',{unitId:u.id,title:u.title,idx:0});
    });
    list.appendChild(row);
  });
  return w;
}

function startRecentDrill(){
  var items=[];
  (S.recent||[]).forEach(function(x){
    var p=String(x.k).split('#'), f=findUnit(p[0]); if(!f) return;
    var idx=parseInt(p[1],10), c=(f.unit.cards||[])[idx]; if(!c||!c.en||!c.ar) return;
    items.push({key:x.k,unit:f.unit,idx:idx,card:c,n:1});
  });
  if(items.length<4){ toast('لسه محتاج تفتح دروس أكتر'); return }
  startHardDrill(items.slice(0,12),'آخر الكلمات');
}
function startFavDrill(){
  var keys=Object.keys(S.fav||{});
  if(keys.length<4){ toast('علّم على 4 كلمات بنجمة على الأقل'); return }
  var items=[];
  keys.forEach(function(k){
    var p=String(k).split('#'), f=findUnit(p[0]); if(!f) return;
    var idx=parseInt(p[1],10), c=(f.unit.cards||[])[idx]; if(!c||!c.en||!c.ar) return;
    items.push({key:k,unit:f.unit,idx:idx,card:c,n:1});
  });
  if(items.length<4){ toast('الكلمات المحفوظة مش كفاية'); return }
  startHardDrill(items,'كلماتي المحفوظة');
}
function playAllCards(unit,btn){
  var cards=(unit.cards||[]).filter(function(c){return c.au});
  if(!cards.length){ toast('مفيش صوت في الدرس ده'); return }
  var i=0, stop=false;
  if(btn){ btn.textContent='وقّف التشغيل'; btn.dataset.playing='1' }
  var stopFn=function(){ stop=true; if(btn){ btn.textContent='اسمع كل الكلمات'; delete btn.dataset.playing } try{ if(player){player.pause()} }catch(e){} };
  if(btn) btn.addEventListener('click',function(){ if(btn.dataset.playing) stopFn() },{once:false});
  var next=function(){
    if(stop||i>=cards.length){ if(btn){ btn.textContent='اسمع كل الكلمات'; delete btn.dataset.playing } return }
    var c=cards[i++];
    ensureGroup(audioGroup(c.au)).then(function(){
      if(stop) return;
      var d=window.__AUD&&window.__AUD[c.au];
      if(!d){ return }
      var a=new Audio(d); player=a; a.onended=function(){ setTimeout(next,220) };
      a.play().catch(function(){});
    });
  };
  next();
}
function screenStudy(params){
  var f=findUnit(params.unitId); if(!f) return el('div','empty','الدرس غير موجود');
  var u=f.unit, i=params.idx||0;
  if(!u.cards||!u.cards.length){startQuiz(u);return el('div','empty','')}
  var c=u.cards[i];
  var w=el('div','screen');
  var top=el('div','row between');
  top.innerHTML='<div class="chip">'+esc(u.title)+'</div><div class="counter">'+toAr(i+1)+' / '+toAr(u.cards.length)+'</div>';
  w.appendChild(top);
  var bar=el('div','bar'); bar.innerHTML='<i style="width:'+Math.round((i+1)*100/u.cards.length)+'%"></i>';
  w.appendChild(bar);

  if(u.rule){
    var ruleBox=el('div','rule-box'); ruleBox.textContent=u.rule;
    ruleBox.style.display=(i===0?'block':'none');
    var ruleBtn=el('button','chip rule-btn','القاعدة');
    ruleBtn.style.cssText='margin-top:10px;align-self:flex-start;border:1px solid var(--line);background:var(--surface);padding:6px 14px';
    ruleBtn.addEventListener('click',function(){
      ruleBox.style.display=(ruleBox.style.display==='none'?'block':'none');
    });
    w.appendChild(ruleBtn); w.appendChild(ruleBox);
  }

  var card=el('div','flash');
  card.style.marginTop='14px';
  var isAlpha=u.kind==='alpha';
  card.innerHTML='<button class="play" aria-label="تشغيل">'+IC_PLAY+'</button>'+
    '<div class="en"'+(c.au?' data-au="'+esc(c.au)+'"':'')+'>'+esc(c.en)+'</div>'+
    (c.ph?'<div class="ph">'+esc(c.ph)+'</div>':'')+
    '<div class="ar">'+esc(c.ar)+'</div>'+
    (c.ex?'<div class="ex"><div class="een"'+(c.auEx?' data-au="'+esc(c.auEx)+'"':'')+'>'+esc(c.ex)+'</div>'+(c.exAr?'<div class="ear">'+esc(c.exAr)+'</div>':'')+
      (c.auEx?'<div style="margin-top:12px"><button class="mini-play explay" aria-label="تشغيل المثال">'+IC_PLAY+'</button></div>':'')+
      '</div>':'');
  var favKey=u.id+'#'+i;
  var star=el('button','fav-btn'+(S.fav[favKey]?' on':''),'★');
  star.setAttribute('aria-label','حفظ الكلمة');
  star.addEventListener('click',function(e){
    e.stopPropagation();
    if(S.fav[favKey]) delete S.fav[favKey]; else S.fav[favKey]=1;
    star.className='fav-btn'+(S.fav[favKey]?' on':'');
    save();
  });
  card.appendChild(star);
  var pb=$('.play',card); pb.addEventListener('click',function(){playKey(c.au,pb)});
  var ep=$('.explay',card); if(ep) ep.addEventListener('click',function(){playKey(c.auEx,ep)});
  w.appendChild(card);

  var pa=el('button','btn ghost','اسمع كل الكلمات');
  pa.style.marginTop='10px';
  pa.addEventListener('click',function(){ playAllCards(u,pa) });
  w.appendChild(pa);
  var last=i>=u.cards.length-1;
  var row=el('div','btn-row');
  var prev=el('button','btn ghost','السابق'); prev.disabled=(i===0);
  prev.addEventListener('click',function(){go('study',{unitId:u.id,title:u.title,idx:i-1},true)});
  var next=el('button','btn primary', last?'ابدأ التمرين':'التالي');
  next.addEventListener('click',function(){
    if(last) startQuiz(u);
    else go('study',{unitId:u.id,title:u.title,idx:i+1},true);
  });
  row.appendChild(prev); row.appendChild(next);
  w.appendChild(row);

  var tip=el('div','muted'); tip.style.cssText='text-align:center;margin-top:12px;font-size:11.5px';
  tip.textContent='دوس على الزرار الذهبي تسمع النطق';
  w.appendChild(tip);
  if(!S.seen[u.id]){S.seen[u.id]=1}
  S.last={unitId:u.id,idx:i,title:u.title,ts:Date.now()};
  S.recent=S.recent||[];
  var rk=u.id+'#'+i;
  S.recent=S.recent.filter(function(x){return x.k!==rk});
  S.recent.unshift({k:rk,ts:Date.now()});
  if(S.recent.length>30) S.recent.length=30;
  save();
  return w;
}

/* ---------- quiz engine ---------- */
var Q=null;
function cardKey(u,i){return u.id+'#'+i}
function otherCards(cards,idx,n){
  var pool=cards.map(function(c,i){return {c:c,i:i}}).filter(function(x){return x.i!==idx});
  return pickN(pool,n).map(function(x){return x.c});
}
function shuffleQ(z){
  var idx=z.opts.map(function(o,i){return i});
  var sh=shuffle(idx);
  return {q:z.q,opts:sh.map(function(i){return z.opts[i]}),a:sh.indexOf(z.a),why:z.why};
}
function buildQuestions(u,listenMode){
  var qs=[],cards=u.cards||[];
  if(listenMode||u.kind==='listen'){
    pickN(cards.map(function(c,i){return i}),Math.min(10,cards.length)).forEach(function(i){
      var c=cards[i], others=otherCards(cards,i,3);
      var opts=shuffle([c].concat(others));
      qs.push({q:'اسمع الجملة واختار معناها',au:c.au,opts:opts.map(function(o){return o.ar}),a:opts.indexOf(c),card:c,ci:i,why:c.en});
    });
    return qs;
  }
  if(u.kind==='mixed'){
    var bank=[];
    DATA.tracks.forEach(function(t){t.units.forEach(function(x){ if(x.kind==='grammar'&&x.quiz) x.quiz.forEach(function(z){bank.push(z)}) })});
    return pickN(bank,Math.min(12,bank.length)).map(function(z){return shuffleQ(z)});
  }
  if(u.quiz&&u.quiz.length){
    return shuffle(u.quiz).map(function(z){return shuffleQ(z)});
  }
  if(u.kind==='alpha'){
    pickN(cards.map(function(c,i){return i}),6).forEach(function(i){
      var c=cards[i], others=otherCards(cards,i,3), opts=shuffle([c].concat(others));
      qs.push({q:'اسمع اسم الحرف واختار الحرف الصحيح',au:c.au,opts:opts.map(function(o){return o.en}),a:opts.indexOf(c),card:c,ci:i,why:c.en+' — '+c.ex});
    });
    pickN(cards.map(function(c,i){return i}),4).forEach(function(i){
      var c=cards[i], others=otherCards(cards,i,3), opts=shuffle([c].concat(others));
      qs.push({q:'الكلمة «'+c.ex+'» بتبدأ بأنهي حرف؟',opts:opts.map(function(o){return o.en}),a:opts.indexOf(c),card:c,ci:i,why:c.en+' — '+c.ex});
    });
    return qs;
  }
  var idxs=pickN(cards.map(function(c,i){return i}),Math.min(10,cards.length));
  var typeIdx=idxs.length?idxs[idxs.length-1]:null;
  idxs.forEach(function(i,k){
    var c=cards[i], others=otherCards(cards,i,3), opts=shuffle([c].concat(others));
    var mode=k%3;
    if(i===typeIdx&&c.en&&c.en.length<40){
      qs.push({type:'type',q:'اكتب الكلمة الإنجليزية لـ «'+c.ar+'»',answer:c.en,card:c,ci:i,why:c.en+' = '+c.ar});
      return;
    }
    if(mode===0){
      qs.push({q:'معنى «'+c.en+'» إيه؟',qLtr:true,opts:opts.map(function(o){return o.ar}),a:opts.indexOf(c),card:c,ci:i,why:c.en+' = '+c.ar});
    }else if(mode===1){
      qs.push({q:'إيه الكلمة الإنجليزية لـ «'+c.ar+'»؟',opts:opts.map(function(o){return o.en}),a:opts.indexOf(c),card:c,ci:i,why:c.en+' = '+c.ar});
    }else{
      qs.push({q:'اسمع واختار الكلمة الصح',au:c.au,opts:opts.map(function(o){return o.en}),a:opts.indexOf(c),card:c,ci:i,why:c.en+' = '+c.ar});
    }
  });
  return qs;
}
function startListenDrill(){
  var pool=[];
  DATA.tracks.forEach(function(t){t.units.forEach(function(u){(u.cards||[]).forEach(function(c,i){ if(c.au&&c.ar&&c.en) pool.push({c:c,u:u,i:i}) })});});
  if(pool.length<8){toast('لسه مفيش كلمات كفاية');return}
  var picked=pickN(pool,Math.min(12,pool.length));
  var all=pool.map(function(x){return x.c});
  var qs=picked.map(function(x){
    var others=pickN(all.filter(function(c){return c.ar!==x.c.ar}),3);
    var opts=shuffle([x.c].concat(others));
    return {q:'اسمع واختار المعنى الصح',au:x.c.au,opts:opts.map(function(o){return o.ar}),a:opts.indexOf(x.c),card:x.c,ci:x.i,key:x.u.id+'#'+x.i,why:x.c.en+' = '+x.c.ar};
  });
  Q={unit:{id:'listen',title:'تدريب سماعي',kind:'words'},qs:qs,i:0,correct:0,answered:false,drill:true};
  go('quiz',{unitId:'listen',title:'تدريب سماعي'});
}
function startQuickQuiz(){
  var pool=[];
  DATA.tracks.forEach(function(t){t.units.forEach(function(u){(u.cards||[]).forEach(function(c,i){ if(c.en&&c.ar) pool.push({c:c,u:u,i:i}) })})});
  if(!pool.length){toast('لسه مفيش محتوى');return}
  var picked=pickN(pool,Math.min(10,pool.length));
  var u={id:'quick',title:'اختبار سريع',kind:'words',cards:picked.map(function(x){return x.c})};
  var qs=buildQuestions(u,false);
  Q={unit:u,qs:qs,i:0,correct:0,answered:false,quick:true};
  go('quiz',{unitId:'quick',title:'اختبار سريع'});
}
function startQuiz(u){
  var qs=buildQuestions(u,false);
  if(!qs.length){toast('مفيش أسئلة في الدرس ده');return}
  Q={unit:u,qs:qs,i:0,correct:0,answered:false,mode:'quiz'};
  go('quiz',{unitId:u.id,title:u.title});
}
function screenQuiz(params){
  var keepLevel=(params.unitId==='level'&&Q&&Q.unit&&Q.unit.id==='level');
  if(!keepLevel&&(!Q||Q.unit.id!==params.unitId||params.fresh)){var f=findUnit(params.unitId);Q={unit:f.unit,qs:buildQuestions(f.unit,params.listen),i:0,correct:0,answered:false};}
  var w=el('div','screen');
  if(Q.i>=Q.qs.length) return quizResult(w);
  var q=Q.qs[Q.i];
  var head=el('div','qhead');
  head.innerHTML='<div class="chip">'+esc(Q.unit.title)+'</div><div class="qnum">سؤال '+toAr(Q.i+1)+' من '+toAr(Q.qs.length)+'</div>';
  w.appendChild(head);
  var bar=el('div','bar'); bar.innerHTML='<i style="width:'+Math.round(Q.i*100/Q.qs.length)+'%"></i>'; w.appendChild(bar);

  var card=el('div','card'); card.style.marginTop='14px';
  card.appendChild(el('div','qtext'+(q.qLtr?' ltr':''),esc(q.q)));
  if(q.au){
    var pb=el('button','play',IC_PLAY); pb.style.margin='10px auto 0';
    pb.addEventListener('click',function(){playKey(q.au,pb)});
    card.appendChild(pb);
    setTimeout(function(){playKey(q.au,pb)},260);
  }
  if(q.type==='type'){
    var ti=el('input');
    ti.type='text'; ti.dir='ltr'; ti.autocapitalize='off'; ti.autocomplete='off'; ti.spellcheck=false;
    ti.style.cssText='width:100%;min-height:56px;border-radius:16px;border:1px solid var(--line);background:var(--surface2);color:var(--text);padding:0 16px;font-family:ui-monospace,Menlo,monospace;font-size:18px;margin-top:14px;text-align:center;-webkit-user-select:text;user-select:text';
    card.appendChild(ti);
    var chk=el('button','btn primary','تحقق'); chk.style.marginTop='12px';
    var doCheck=function(){
      if(Q.answered) return;
      var val=(ti.value||'').trim().toLowerCase().replace(/\s+/g,' ');
      var ok=val===String(q.answer).trim().toLowerCase();
      Q.answered=true; if(ok) Q.correct++;
      var kk=(q.key||cardKey(Q.unit,q.ci));
      markAnswer(kk,ok);
      if(!ok){ Q.missed=Q.missed||[]; Q.missed.push(q.card); }
      ti.disabled=true;
      var fb=el('div','feedback '+(ok?'ok':'no'));
      fb.innerHTML='<b>'+(ok?'صح ✓':'الصح: '+esc(q.answer))+'</b>'+(q.why?'<div class="muted" style="margin-top:6px">'+esc(q.why)+'</div>':'');
      card.appendChild(fb);
      var nb=el('button','btn primary','التالي'); nb.style.marginTop='12px';
      nb.addEventListener('click',function(){Q.i++;Q.answered=false;render('quiz',params,true)});
      card.appendChild(nb);
      chk.style.display='none';
    };
    chk.addEventListener('click',doCheck);
    ti.addEventListener('keydown',function(ev){if(ev.key==='Enter'){ev.preventDefault();doCheck()}});
    card.appendChild(chk);
    w.appendChild(card);
    return w;
  }
  var opts=el('div','opts');
  q.opts.forEach(function(o,k){
    var b=el('button','opt','<span class="k">'+'أبجد'[k]+'</span><span>'+esc(o)+'</span>');
    b.addEventListener('click',function(){
      if(Q.answered) return;
      Q.answered=true;
      var good=(k===q.a);
      if(good){Q.correct++;b.classList.add('good');if(q.card&&q.ci!=null){markAnswer((q.key||cardKey(Q.unit,q.ci)),true)}}
      else{b.classList.add('bad');
        $$('.opt',opts).forEach(function(x,j){if(j===q.a)x.classList.add('good')});
        if(q.card&&q.ci!=null){markAnswer((q.key||cardKey(Q.unit,q.ci)),false)}
        Q.missed=Q.missed||[]; if(q.card) Q.missed.push(q.card);
      }
      var fb=el('div','feedback '+(good?'ok':'no'));
      fb.innerHTML='<b>'+(good?'صح ✓':'الإجابة الصح: '+esc(q.opts[q.a]))+'</b>'+(q.why?'<div class="muted" style="margin-top:6px">'+esc(q.why)+'</div>':'');
      card.appendChild(fb);
      var nb=el('button','btn primary','التالي'); nb.style.marginTop='12px';
      nb.addEventListener('click',function(){Q.i++;Q.answered=false;render('quiz',params,true)});
      card.appendChild(nb);
    });
    opts.appendChild(b);
  });
  card.appendChild(opts);
  w.appendChild(card);
  return w;
}
function quizResult(w){
  var pct=Math.round(Q.correct*100/Q.qs.length);
  if(Q.unit&&Q.unit.id==='level'){
    var lvl=pct>=80?'متقدم':(pct>=50?'متوسط':'مبتدئ');
    applyLevel(lvl);
    var msg=(pct>=80)
      ? 'مستواك حلو. ابدأ من دروس القواعد المتقدمة (المضارع التام والشرطية) وكمّل على الكلمات الجديدة.'
      : ((pct>=50) ? 'أساسك موجود. ابدأ بمراجعة القواعد الأساسية (الأزمنة والضمائر) وبعدها الكلمات.'
                  : 'ابدأ من أول التطبيق: الحروف والأصوات، وبعدها وحدات الكلمات الأولى. خد وقتك.');
    var lc=el('div','card');
    lc.innerHTML='<div class="score-ring" style="--p:'+pct+'"><div class="v">'+toAr(pct)+'٪</div><div class="l">'+toAr(Q.correct)+' من '+toAr(Q.qs.length)+'</div></div>'+
      '<div class="h2" style="text-align:center;margin-top:12px">مستواك: '+lvl+'</div>'+
      '<div class="muted" style="text-align:center;line-height:1.9">'+msg+'</div>';
    w.appendChild(lc);
    var row=el('div','btn-row');
    var b1=el('button','btn primary','كمّل من هنا');
    b1.addEventListener('click',function(){go('track',{trackId:'english',title:'إنجليزي'})});
    row.appendChild(b1); w.appendChild(row);
    return w;
  }
  var c=el('div','card');
  c.innerHTML='<div class="score-ring" style="--p:'+pct+'"><div class="v">'+toAr(pct)+'٪</div><div class="l">'+toAr(Q.correct)+' من '+toAr(Q.qs.length)+'</div></div>'+
    '<div class="h2" style="text-align:center;margin-top:12px">'+(pct>=70?'تمام! كمّل كده':'محتاج مراجعة بسيطة')+'</div>'+
    '<div class="muted" style="text-align:center">'+(pct>=70?'خلصت الدرس وحفظت كلامه.':'رجّع الدرس تاني وذاكر الكلمات اللي غلطت فيها.')+'</div>';
  w.appendChild(c);
  var xp=Q.correct*10;
  if(!Q.quick && (!S.done[Q.unit.id]||pct>=70)){S.done[Q.unit.id]=Math.max(pct,S.done[Q.unit.id]||0)}
  addXp(xp); touchStreak();
  if(Q.missed&&Q.missed.length){
    var mc=el('div','card'); mc.style.marginTop='12px';
    mc.innerHTML='<div class="h2">راجع دي قبل ما تكمل</div>';
    var seen={};
    Q.missed.forEach(function(c){
      if(!c||!c.en||seen[c.en]) return; seen[c.en]=1;
      var r=el('div','lesson');
      r.innerHTML='<div class="grow"><div class="ltitle"'+(c.au?' data-au="'+esc(c.au)+'"':'')+' style="direction:ltr;text-align:right">'+esc(c.en)+'</div>'+
        '<div class="lsub">'+esc(c.ar)+'</div></div><div class="mini-play">'+IC_PLAY+'</div>';
      var pb=$('.mini-play',r);
      pb.addEventListener('click',function(ev){ev.stopPropagation();playKey(c.au,pb)});
      mc.appendChild(r);
    });
    w.appendChild(mc);
  }
  var row=el('div','btn-row');
  var again=el('button','btn ghost','أعد المحاولة'); again.addEventListener('click',function(){Q.drill?startListenDrill():(Q.quick?startQuickQuiz():startQuiz(Q.unit))});
  var next=el('button','btn primary','رجوع للدروس');
  next.addEventListener('click',function(){
    if(Q.quick||Q.drill){stack=[];go('home',{},true);return}
    var f=findUnit(Q.unit.id); stack=[]; go('track',{trackId:f.track.id,title:f.track.name},true);
  });
  row.appendChild(again); row.appendChild(next); w.appendChild(row);
  var x=el('div','muted'); x.style.cssText='text-align:center;margin-top:10px;font-size:12px';
  x.textContent='+'+toAr(xp)+' نقطة'; w.appendChild(x);
  return w;
}

/* ---------- code lessons ---------- */
function runCode(src){
  var lines=[];
  var fake={log:function(){lines.push(Array.prototype.slice.call(arguments).map(function(a){
    if(typeof a==='object'){try{return JSON.stringify(a)}catch(e){return String(a)}}
    return String(a)}).join(' '))}};
  try{ new Function('console',src)(fake); return {ok:true,out:lines.join('\n')} }
  catch(e){ return {ok:false,out:lines.join('\n'),err:String(e&&e.message||e)} }
}
function norm(s){return String(s||'').replace(/\r/g,'').split('\n').map(function(l){return l.trim()}).join('\n').trim()}
function screenCode(params){
  var f=findUnit(params.unitId); if(!f) return el('div','empty','الدرس غير موجود');
  var u=f.unit,w=el('div','screen');
  var head=el('div','card');
  head.innerHTML='<div class="chip">'+esc(u.title)+'</div><div class="muted" style="margin-top:10px;line-height:1.9">'+esc(u.intro)+'</div>';
  w.appendChild(head);
  if(u.points&&u.points.length){
    var pc=el('div','card'); pc.style.marginTop='12px';
    pc.innerHTML='<div class="h2">النقط المهمة</div>'+u.points.map(function(p){return '<div class="muted" style="margin:6px 0;line-height:1.8">• '+esc(p)+'</div>'}).join('');
    w.appendChild(pc);
  }
  if(u.code){
    var cc=el('div','card'); cc.style.marginTop='12px';
    cc.innerHTML='<div class="h2">مثال</div>';
    var pre=el('pre','code',esc(u.code)); cc.appendChild(pre);
    var rb=el('button','btn','شغّل المثال');
    rb.addEventListener('click',function(){
      var r=runCode(u.code); var o=el('div','out'+(r.ok?' ok':' no'));
      o.textContent=(r.out||'(مفيش طباعة)')+(r.err?'\nخطأ: '+r.err:'');
      cc.appendChild(o);
    });
    cc.appendChild(rb); w.appendChild(cc);
  }
  if(u.exercise){
    var ex=u.exercise;
    var ec=el('div','card'); ec.style.marginTop='12px';
    ec.innerHTML='<div class="h2">تمرين</div><div class="muted" style="margin-bottom:10px">'+esc(ex.task)+'</div>'+
      '<div class="muted" style="font-size:12px;margin-bottom:6px">الناتج المطلوب:</div>'+
      '<div class="out">'+esc(ex.expected)+'</div>';
    var ta=el('textarea','editor'); ta.value=ex.starter||''; ta.spellcheck=false;
    ec.appendChild(ta);
    var row=el('div','btn-row');
    var run=el('button','btn','تشغيل'), chk=el('button','btn primary','تحقّق');
    var outp=el('div','out'); outp.style.display='none';
    run.addEventListener('click',function(){
      var r=runCode(ta.value); outp.style.display='block'; outp.className='out'+(r.ok?'':' no');
      outp.textContent=(r.out||'(مفيش طباعة)')+(r.err?'\nخطأ: '+r.err:'');
    });
    chk.addEventListener('click',function(){
      var r=runCode(ta.value); outp.style.display='block';
      var good=r.ok&&norm(r.out)===norm(ex.expected);
      outp.className='out'+(good?' ok':' no');
      outp.textContent=(r.out||'(مفيش طباعة)')+(r.err?'\nخطأ: '+r.err:'')+'\n\n'+(good?'✓ صح، الناتج مطابق.':'✗ الناتج مش مطابق للمطلوب.');
      if(good){
        if(!S.done[u.id]){S.done[u.id]=100;addXp(40);touchStreak();save()}
        toast('اتحل صح ✓ +40 نقطة');
      }
    });
    row.appendChild(run); row.appendChild(chk); ec.appendChild(row); ec.appendChild(outp);
    var hint=el('button','btn ghost','شوف الحل'); hint.style.marginTop='10px';
    hint.addEventListener('click',function(){
      askConfirm('تحب تشوف الحل؟',function(){ ta.value=ex.solution; toast('الحل اتحط في المحرر — جرّبه'); },'شوف الحل');
    });
    ec.appendChild(hint);
    w.appendChild(ec);
  }
  return w;
}

/* ---------- progress ---------- */
function screenProgress(){
  var w=el('div','screen');
  var totalUnits=0,doneUnits=0;
  DATA.tracks.forEach(function(t){totalUnits+=t.units.length;t.units.forEach(function(u){if(S.done[u.id])doneUnits++})});
  var pct=totalUnits?Math.round(doneUnits*100/totalUnits):0;
  var c=el('div','card');
  c.innerHTML='<div class="score-ring" style="--p:'+pct+'"><div class="v">'+toAr(pct)+'٪</div><div class="l">إجمالي التقدم</div></div>'+
    '<div class="stat-grid">'+
    '<div class="stat"><div class="sv">'+toAr(doneUnits)+'</div><div class="sl">درس مكتمل من '+toAr(totalUnits)+'</div></div>'+
    '<div class="stat"><div class="sv" style="font-size:20px">'+daysAr(S.streak||0)+'</div><div class="sl">سلسلة الأيام</div></div>'+
    '<div class="stat"><div class="sv">'+toAr(S.xp||0)+'</div><div class="sl">نقطة</div></div>'+
    '<div class="stat"><div class="sv">'+toAr(wrongCount())+'</div><div class="sl">كلمة محتاجة مراجعة</div></div>'+
    '</div>';
  w.appendChild(c);
  var hc=el('div','card'); hc.style.marginTop='12px';
  var days=[],mx=1;
  for(var kk7=6;kk7>=0;kk7--){var dd=new Date();dd.setDate(dd.getDate()-kk7);var dkey=dayKey(dd);var vv=(S.hist&&S.hist[dkey])||0;if(vv>mx)mx=vv;
    days.push({v:vv,dow:['الأحد','الاتنين','التلات','الأربع','الخميس','الجمعة','السبت'][dd.getDay()]})}
  hc.innerHTML='<div class="h2" style="margin:0">آخر 7 أيام</div><div class="muted" style="margin-top:2px">النقط اللي كسبتها كل يوم</div>'+
    '<div class="week">'+days.map(function(x){var h=Math.round(x.v*100/mx);return '<div class="wd"><div class="wv">'+toAr(x.v)+'</div><div class="wbar"><i style="height:'+(x.v?Math.max(8,h):3)+'%"></i></div><div class="wl">'+x.dow.slice(0,3)+'</div></div>'}).join('')+'</div>';
  w.appendChild(hc);
  var wk=el('div','card'); wk.style.marginTop='12px';
  (function(){
    var thisW=0,lastW=0,active=0,best=0;
    for(var i=0;i<7;i++){ var d=new Date(); d.setDate(d.getDate()-i); var k=dayKey(d); var v=(S.hist&&S.hist[k])||0;
      thisW+=v; if(v>0) active++; if(v>best) best=v; }
    for(var j=7;j<14;j++){ var d2=new Date(); d2.setDate(d2.getDate()-j); lastW+=(S.hist&&S.hist[dayKey(d2)])||0; }
    var diff=thisW-lastW;
    wk.innerHTML='<div class="h2" style="margin:0">الأسبوع ده</div>'+
      '<div class="stat-grid" style="margin-top:10px">'+
      '<div class="stat"><div class="sv">'+toAr(thisW)+'</div><div class="sl">نقطة</div></div>'+
      '<div class="stat"><div class="sv">'+toAr(active)+'</div><div class="sl">يوم نشاط من 7</div></div>'+
      '<div class="stat"><div class="sv">'+toAr(best)+'</div><div class="sl">أفضل يوم</div></div>'+
      '<div class="stat"><div class="sv">'+(diff>=0?'+':'-')+toAr(Math.abs(diff))+'</div><div class="sl">مقارنة بالأسبوع اللي فات</div></div>'+
      '</div>';
  })();
  w.appendChild(wk);
  var ac=el('div','card'); ac.style.marginTop='12px';
  (function(){
    var a=S.answers||{right:0,total:0};
    var acc=a.total?Math.round(a.right*100/a.total):0;
    ac.innerHTML='<div class="h2" style="margin:0">دقة الإجابات</div>'+
      '<div class="stat-grid" style="margin-top:10px">'+
      '<div class="stat"><div class="sv">'+toAr(acc)+'٪</div><div class="sl">دقة من '+toAr(a.total)+' إجابة</div></div>'+
      '<div class="stat"><div class="sv">'+toAr(a.right)+'</div><div class="sl">إجابة صح</div></div>'+
      '<div class="stat"><div class="sv">'+daysAr(S.bestStreak||0,true)+'</div><div class="sl">أطول سلسلة</div></div>'+
      '<div class="stat"><div class="sv">'+daysAr(S.streak||0,true)+'</div><div class="sl">السلسلة الحالية</div></div>'+
      '</div>';
  })();
  w.appendChild(ac);
  DATA.tracks.forEach(function(t){
    var p=trackProgress(t);
    var d=el('div','card'); d.style.marginTop='12px';
    d.innerHTML='<div class="row between"><div class="h2" style="margin:0">'+esc(t.name)+'</div><div class="chip">'+toAr(p.pct)+'٪</div></div>'+
      '<div class="bar"><i style="width:'+p.pct+'%"></i></div>'+
      '<div class="muted" style="margin-top:8px;font-size:12px">'+toAr(p.done)+' من '+toAr(p.tot)+' درس</div>';
    var btn=el('button','btn','شهادة إتمام المسار');
    btn.style.marginTop='10px';
    btn.disabled=p.pct<100;
    btn.addEventListener('click',function(){makeCertificate(t,'pdf')});
    if(p.pct<100) btn.textContent='الشهادة بتتفتح لما تخلص كل دروس المسار';
    d.appendChild(btn);
    if(p.pct>=100){
      var btnImg=el('button','btn ghost','نزّلها صورة PNG');
      btnImg.style.marginTop='8px';
      btnImg.addEventListener('click',function(){ makeCertificate(t,'png') });
      d.appendChild(btnImg);
    }
    w.appendChild(d);
  });
  var bd=el('div','card'); bd.style.marginTop='12px';
  var bl=badgesList(), got=bl.filter(function(b){return b.ok}).length;
  bd.innerHTML='<div class="row between"><div class="h2" style="margin:0">الشارات</div><div class="chip">'+toAr(got)+' من '+toAr(bl.length)+'</div></div>'+
    '<div class="badges">'+bl.map(function(b){
      return '<div class="badge'+(b.ok?' on':'')+'"><div class="bi">'+b.icon+'</div><div class="bn">'+esc(b.name)+'</div><div class="bs">'+esc(b.sub)+'</div></div>';
    }).join('')+'</div>';
  w.appendChild(bd);

  var lv=el('div','card'); lv.style.marginTop='12px';
  lv.innerHTML='<div class="h2" style="margin:0">مستواك</div>'+
    '<div class="muted" style="margin-top:4px">'+(S.level?('مستواك الحالي: '+esc(S.level)):'لسه ما عملتش اختبار المستوى')+'</div>';
  var lvb=el('button','btn ghost','أعد اختبار المستوى');
  lvb.style.marginTop='10px';
  lvb.addEventListener('click',function(){ startLevelTest() });
  lv.appendChild(lvb);
  w.appendChild(lv);

  var nm=el('div','card'); nm.style.marginTop='12px';
  nm.innerHTML='<div class="h2">الاسم على الشهادة</div>';
  var inp=el('input'); inp.type='text'; inp.value=S.name||'محمد عبده';
  inp.style.cssText='width:100%;min-height:52px;border-radius:14px;border:1px solid var(--line);background:var(--surface2);color:var(--text);padding:0 14px;font-family:inherit;font-size:16px;font-weight:700;-webkit-user-select:text;user-select:text';
  inp.addEventListener('change',function(){S.name=inp.value.trim()||'محمد عبده';save();toast('الاسم اتحفظ')});
  nm.appendChild(inp);
  w.appendChild(nm);
  var fsc=el('div','card'); fsc.style.marginTop='12px';
  fsc.innerHTML='<div class="h2">حجم الخط</div><div class="muted" style="margin-top:4px">كبّر الكلام لو محتاج</div>';
  var fsRow=el('div','btn-row'); fsRow.style.marginTop='10px';
  [[1,'عادي'],[1.12,'كبير'],[1.25,'أكبر']].forEach(function(o){
    var b=el('button','btn'+(Math.abs((S.fs||1)-o[0])<0.01?' primary':' ghost'),o[1]);
    b.addEventListener('click',function(){S.fs=o[0];save();render('progress',{},true);toast('حجم الخط: '+o[1])});
    fsRow.appendChild(b);
  });
  fsc.appendChild(fsRow); w.appendChild(fsc);

  var bk=el('div','card'); bk.style.marginTop='12px';
  bk.innerHTML='<div class="h2">نسخة احتياطية من تقدمك</div><div class="muted" style="margin-top:4px;line-height:1.8">لو غيّرت التليفون: اعرض الكود وانسخه واحفظه، وبعدين الصقه هنا في التليفون الجديد.</div>';
  var bkRow=el('div','btn-row'); bkRow.style.marginTop='10px';
  var showBtn=el('button','btn ghost','اعرض الكود');
  var restoreBtn=el('button','btn ghost','استرجاع');
  var bkTxt=el('textarea','editor'); bkTxt.style.display='none'; bkTxt.spellcheck=false;
  bkTxt.style.cssText='display:none;width:100%;min-height:120px;margin-top:10px;font-size:12px';
  showBtn.addEventListener('click',function(){
    bkTxt.style.display='block';
    bkTxt.value=JSON.stringify(S);
    bkTxt.select&&bkTxt.select();
    toast('الكود جاهز — انسخه واحفظه');
  });
  restoreBtn.addEventListener('click',function(){
    bkTxt.style.display='block';
    if(!bkTxt.value.trim()){ toast('الصق الكود الأول'); return; }
    try{
      var o=JSON.parse(bkTxt.value);
      if(!o||typeof o!=='object') throw new Error('bad');
      for(var k in S){ if(o[k]!==undefined) S[k]=o[k]; }
      save(); toast('تم الاسترجاع ✓'); render('progress',{},true);
    }catch(e){ toast('الكود مش صالح') }
  });
  bkRow.appendChild(showBtn); bkRow.appendChild(restoreBtn);
  bk.appendChild(bkRow); bk.appendChild(bkTxt);
  w.appendChild(bk);

  var rc=el('div','card'); rc.style.marginTop='12px';
  rc.innerHTML='<div class="h2" style="margin:0">تذكير يومي</div><div class="muted" style="margin-top:4px">إشعار واحد في اليوم. تقدر تقفله أو تغيّر وقته.</div>';
  var rrow=el('div','row between'); rrow.style.marginTop='10px'; rrow.style.gap='10px';
  S.remind=S.remind||{on:false,h:20,m:0};
  var tog=el('button','btn'+(S.remind.on?' primary':' ghost'),S.remind.on?'مفتوح':'مقفول');
  var ti=el('input'); ti.type='time';
  ti.value=pad2(S.remind.h)+':'+pad2(S.remind.m);
  ti.style.cssText='min-height:48px;border-radius:14px;border:1px solid var(--line);background:var(--surface2);color:var(--text);padding:0 12px;font-family:inherit;font-size:16px;direction:ltr;flex:0 0 auto';
  function pushRemind(){
    var parts=String(ti.value||'20:00').split(':');
    var h=parseInt(parts[0],10), m=parseInt(parts[1],10);
    if(isNaN(h))h=20; if(isNaN(m))m=0;
    S.remind={on:!!S.remind.on,h:h,m:m}; save();
    if(window.AndroidApp&&AndroidApp.setReminder){
      try{ AndroidApp.setReminder(S.remind.on,h,m) }catch(e){}
      toast(S.remind.on?('إشعار كل يوم الساعة '+toAr(h)+':'+pad2(m)):'التذكير اتقفل');
    } else {
      toast('التذكير بيشتغل جوه التطبيق على الموبايل');
    }
  }
  tog.addEventListener('click',function(){
    S.remind.on=!S.remind.on;
    tog.className='btn'+(S.remind.on?' primary':' ghost');
    tog.textContent=S.remind.on?'مفتوح':'مقفول';
    pushRemind();
  });
  ti.addEventListener('change',pushRemind);
  rrow.appendChild(tog); rrow.appendChild(ti);
  rc.appendChild(rrow);
  w.appendChild(rc);

  var xc=el('div','card'); xc.style.marginTop='12px';
  xc.innerHTML='<div class="h2" style="margin:0">نقل التقدم لموبايل تاني</div><div class="muted" style="margin-top:4px">صدّر ملف واحفظه في مكان آمن، وعلى الموبايل الجديد استورده.</div>';
  var xr=el('div','btn-row'); xr.style.marginTop='10px';
  var exB=el('button','btn primary','صدّر ملف التقدم');
  exB.addEventListener('click',function(){ exportProgress() });
  var imB=el('button','btn ghost','استورد من ملف');
  imB.addEventListener('click',function(){ importProgress() });
  xr.appendChild(exB); xr.appendChild(imB); xc.appendChild(xr); w.appendChild(xc);

  var rs=el('div','card'); rs.style.marginTop='12px';
  var rb=el('button','btn ghost','تصفير التقدم');
  rb.addEventListener('click',function(){
    askConfirm('هتمسح كل التقدم والأخطاء. متأكد؟',function(){
      S.xp=0;S.done={};S.wrong={};S.seen={};S.fav={};S.streak=0;S.lastDay='';save();render('progress',{},true);toast('اتصفّر');
    },'امسح');
  });
  rs.appendChild(rb); w.appendChild(rs);
  return w;
}

/* ---------- flashcards (60s) ---------- */
var FL=null;
function startFlash(){
  var pool=[];
  DATA.tracks.forEach(function(t){t.units.forEach(function(u){(u.cards||[]).forEach(function(c,i){ if(c.en&&c.ar) pool.push({c:c,u:u,i:i}) })});});
  if(pool.length<10){ toast('لسه مفيش كلمات كفاية'); return }
  FL={pool:pickN(pool,Math.min(60,pool.length)),i:0,score:0,left:60,revealed:false,timer:null,done:false,right:0,wrong:0};
  go('flash',{});
}
function flashTick(){
  if(!FL||FL.done) return;
  FL.left--;
  var t=$('#flashTime'); if(t) t.textContent=toAr(FL.left);
  if(FL.left<=0){ flashFinish() }
}
function flashFinish(){
  if(!FL||FL.done) return;
  FL.done=true;
  if(FL.timer){ clearInterval(FL.timer); FL.timer=null }
  if(FL.score>(S.flashBest||0)) S.flashBest=FL.score;
  addXp(FL.score); touchStreak(); save();
  render('flash',{},true);
}
function screenFlash(){
  var w=el('div','screen');
  if(!FL){ return el('div','empty','ابدأ من الرئيسية') }
  if(FL.done){
    var c=el('div','card');
    c.innerHTML='<div class="score-ring" style="--p:'+Math.min(100,Math.round(FL.score*100/30))+'"><div class="v">'+toAr(FL.score)+'</div><div class="l">نقطة في 60 ثانية</div></div>'+
      '<div class="stat-grid" style="margin-top:14px">'+
      '<div class="stat"><div class="sv">'+toAr(FL.right)+'</div><div class="sl">عرفتها</div></div>'+
      '<div class="stat"><div class="sv">'+toAr(FL.wrong)+'</div><div class="sl">مش عارف</div></div>'+
      '<div class="stat"><div class="sv">'+toAr(FL.i)+'</div><div class="sl">بطاقة</div></div>'+
      '<div class="stat"><div class="sv">'+toAr(S.flashBest||0)+'</div><div class="sl">أفضل نتيجة</div></div>'+
      '</div>';
    w.appendChild(c);
    var row=el('div','btn-row');
    var again=el('button','btn primary','جرّب تاني');
    again.addEventListener('click',function(){ startFlash() });
    var home=el('button','btn ghost','الرئيسية');
    home.addEventListener('click',function(){ stack=[]; go('home',{},true) });
    row.appendChild(again); row.appendChild(home); w.appendChild(row);
    return w;
  }
  var head=el('div','row between');
  head.innerHTML='<div class="chip">وقت</div><div class="qnum"><span id="flashTime">'+toAr(FL.left)+'</span> ثانية · '+toAr(FL.score)+' نقطة</div>';
  w.appendChild(head);
  var bar=el('div','bar'); bar.innerHTML='<i style="width:'+Math.round(FL.left*100/60)+'%"></i>'; w.appendChild(bar);
  var it=FL.pool[FL.i%FL.pool.length];
  var card=el('div','flash'); card.style.marginTop='14px';
  card.innerHTML='<div class="en" data-au="'+esc(it.c.au||'')+'">'+esc(it.c.en)+'</div>'+
    (it.c.ph?'<div class="ph">'+esc(it.c.ph)+'</div>':'')+
    (FL.revealed?('<div class="ar">'+esc(it.c.ar)+'</div>'):'<div class="ar" style="opacity:.35">؟</div>');
  w.appendChild(card);
  var row=el('div','btn-row');
  if(!FL.revealed){
    var rev=el('button','btn primary','اعرف المعنى');
    rev.addEventListener('click',function(){ FL.revealed=true; playKey(it.c.au); render('flash',{},true) });
    row.appendChild(rev);
  } else {
    var ok=el('button','btn primary','عرفتها +5');
    ok.addEventListener('click',function(){ FL.score+=5; FL.right++; markAnswer(it.u.id+'#'+it.i,true); FL.i++; FL.revealed=false; render('flash',{},true) });
    var no=el('button','btn ghost','مش عارف');
    no.addEventListener('click',function(){
      markAnswer(it.u.id+'#'+it.i,false);
      FL.wrong++; FL.i++; FL.revealed=false; render('flash',{},true);
    });
    row.appendChild(ok); row.appendChild(no);
  }
  w.appendChild(row);
  if(!FL.timer){ FL.timer=setInterval(flashTick,1000) }
  return w;
}

/* ---------- badges ---------- */
function badgesList(){
  var known=Object.keys(S.known||{}).length;
  var doneN=Object.keys(S.done||{}).length;
  var bestDone=0; for(var k in S.done){ if((S.done[k]||0)>bestDone) bestDone=S.done[k] }
  return [
    {id:'first', name:'أول درس', ok:doneN>=1, sub:'خلّصت أول درس', icon:'★'},
    {id:'w100', name:'100 كلمة', ok:known>=100, sub:toAr(known)+' من 100 كلمة جاوبتها صح', icon:'✎'},
    {id:'streak7', name:'7 أيام ورا بعض', ok:(S.streak||0)>=7, sub:daysAr(S.streak||0)+' سلسلة', icon:'⌛'},
    {id:'test', name:'اختبار كامل', ok:bestDone>=70, sub:'نتيجة 70٪ أو أكتر في تمرين', icon:'✓'},
    {id:'flash15', name:'مراجعة سريعة', ok:(S.flashBest||0)>=15, sub:'15 نقطة في 60 ثانية', icon:'⚡'}
  ];
}

/* ---------- welcome + level plan ---------- */
function applyLevel(lvl){
  S.level=lvl; S.onboarded=true;
  var enT=DATA.tracks.filter(function(t){return t.id==='english'})[0];
  var skipped=0;
  if(enT){
    enT.units.forEach(function(u){
      if(lvl==='مبتدئ') return;
      var basic=(u.kind==='alpha'||u.kind==='phonics');
      var easyWords=(lvl==='متقدم'&&u.kind==='words'&&/^e_w[1-4]$/.test(u.id));
      if(basic||easyWords){ if(!S.seen[u.id]){ S.seen[u.id]=1; skipped++ } }
    });
  }
  save();
  return skipped;
}
function screenWelcome(){
  var w=el('div','screen');
  var c=el('div','card');
  c.innerHTML='<div class="h1" style="margin:0">أهلًا بيك في مَسَار</div>'+
    '<div class="muted" style="margin-top:10px;line-height:2">تعلّم إنجليزي من غير إنترنت: كلمات وقواعد ونصوص وصوت، وكله متسجل على موبايلك.</div>'+
    '<div class="muted" style="margin-top:10px;line-height:2">اختبار قصير (12 سؤال) يحدد مستواك، وعلى أساسه بنرتّب لك خطة المراجعة. ولو مش عايز، ابدأ من الأول خالص.</div>';
  w.appendChild(c);
  var b1=el('button','btn primary','اختبار قصير يحدد مستواي');
  b1.style.marginTop='16px';
  b1.addEventListener('click',function(){ S.onboarded=true; save(); startLevelTest() });
  w.appendChild(b1);
  var b2=el('button','btn ghost','أنا مبتدئ — ابدأ من الأول');
  b2.style.marginTop='10px';
  b2.addEventListener('click',function(){
    applyLevel('مبتدئ'); stack=[]; go('home',{},true); toast('خطتك: مبتدئ — من الحروف والأصوات');
  });
  w.appendChild(b2);
  return w;
}

/* ---------- hard words ---------- */
function hardItems(){
  var items=[];
  for(var k in S.wrong){ if(S.wrong[k]>0){ var p=k.split('#'); var f=findUnit(p[0]); if(f&&f.unit.cards&&f.unit.cards[+p[1]]) items.push({key:k,unit:f.unit,idx:+p[1],card:f.unit.cards[+p[1]],n:S.wrong[k],ok:S.ok[k]||0}) } }
  return items;
}
function startHardDrill(items,title){
  if(!items||!items.length){ toast('مفيش كلمات صعبة'); return }
  title=title||'كلماتي الصعبة';
  var all=[];
  DATA.tracks.forEach(function(t){t.units.forEach(function(u){(u.cards||[]).forEach(function(c){ if(c.en&&c.ar) all.push(c) })});});
  var qs=pickN(items,Math.min(12,items.length)).map(function(it){
    var others=pickN(all.filter(function(c){return c.ar!==it.card.ar}),3);
    var opts=shuffle([it.card].concat(others));
    return {q:'معنى «'+it.card.en+'» إيه؟',qLtr:true,au:it.card.au,opts:opts.map(function(o){return o.ar}),a:opts.indexOf(it.card),card:it.card,ci:it.idx,key:it.key,why:it.card.en+' = '+it.card.ar};
  });
  Q={unit:{id:'hard',title:title,kind:'words'},qs:qs,i:0,correct:0,answered:false,drill:true};
  go('quiz',{unitId:'hard',title:title});
}
function screenHard(){
  var w=el('div','screen');
  var items=hardItems();
  if(!items.length){
    var e=el('div','card');
    e.innerHTML='<div class="h1" style="text-align:center">مفيش كلمات صعبة</div>'+
      '<div class="muted" style="text-align:center;margin-top:8px;line-height:1.9">كل كلمة تغلط فيها في أي تمرين بتتحوّل هنا، وبتتشال لوحدها لما تجاوبها صح 3 مرات ورا بعض.</div>';
    w.appendChild(e);
    var b=el('button','btn primary','ابدأ تمرين');
    b.style.marginTop='14px';
    b.addEventListener('click',function(){stack=[];go('home',{},true)});
    w.appendChild(b);
    return w;
  }
  var head=el('div','card');
  head.innerHTML='<div class="h2" style="margin:0">'+toAr(items.length)+' كلمة صعبة</div>'+
    '<div class="muted" style="margin-top:6px">داوس على الكلمة تسمعها. النقط تحت كل كلمة = إجابات صح ورا بعض؛ لما توصل 3 الكلمة تتشال لوحدها.</div>';
  w.appendChild(head);
  var list=el('div','section-list');
  list.style.marginTop='12px';
  items.forEach(function(it){
    var r=el('div','lesson');
    var dots='';
    for(var i=0;i<3;i++) dots+='<i class="dot'+(i<it.ok?' on':'')+'"></i>';
    r.innerHTML='<div class="grow"><div class="ltitle"'+(it.card.au?' data-au="'+esc(it.card.au)+'"':'')+' style="direction:ltr;text-align:right">'+esc(it.card.en)+'</div>'+
      '<div class="lsub">'+esc(it.card.ar)+'</div>'+
      '<div class="dots">'+dots+'</div></div>'+
      '<div class="mini-play">'+IC_PLAY+'</div>';
    var pl=$('.mini-play',r);
    if(pl) pl.addEventListener('click',function(e){e.stopPropagation();playKey(it.card.au,pl)});
    r.addEventListener('click',function(){go('study',{unitId:it.unit.id,title:it.unit.title,idx:it.idx})});
    list.appendChild(r);
  });
  w.appendChild(list);
  var go1=el('button','btn primary','تدرّب على الكلمات دي');
  go1.style.marginTop='14px';
  go1.addEventListener('click',function(){ startHardDrill(hardItems()) });
  w.appendChild(go1);
  return w;
}

/* ---------- review ---------- */
function screenReview(){
  var w=el('div','screen');
  var items=[];
  for(var k in S.wrong){ if(S.wrong[k]>0){ var p=k.split('#'); var f=findUnit(p[0]); if(f&&f.unit.cards&&f.unit.cards[+p[1]]) items.push({key:k,unit:f.unit,idx:+p[1],card:f.unit.cards[+p[1]],n:S.wrong[k]}) } }
  if(!items.length){
    var e=el('div','card');
    e.innerHTML='<div class="h1" style="text-align:center">مفيش أخطاء محفوظة</div><div class="muted" style="text-align:center;margin-top:8px">أي كلمة تغلط فيها في التمارين هتلاقيها هنا لحد ما تراجعها وتجاوبها صح.</div>';
    w.appendChild(e);
    var b=el('button','btn primary','ابدأ درس'); b.style.marginTop='14px';
    b.addEventListener('click',function(){stack=[];go('home',{},true)});
    w.appendChild(b);
    return w;
  }
  var head=el('div','card');
  head.innerHTML='<div class="h2">عندك '+toAr(items.length)+' كلمة محتاجة مراجعة</div><div class="muted">راجعهم دلوقتي: هتسمع الكلمة وتشوف معناها، وبعدين تمرين سريع.</div>';
  w.appendChild(head);
  var top=items.slice().sort(function(a,b){ return b.n-a.n }).slice(0,5);
  if(top.length){
    var tc=el('div','card'); tc.style.marginTop='12px';
    tc.innerHTML='<div class="h2" style="margin:0">أخطائي المتكررة</div>'+
      '<div class="muted" style="margin-top:4px">أكتر الكلمات اللي بتغلط فيها</div>'+
      top.map(function(it){
        return '<div class="row between" style="margin-top:9px"><div style="direction:ltr;text-align:right;font-weight:800;font-size:14.5px">'+esc(it.card.en)+'</div><div class="chip">'+toAr(it.n)+' غلطة</div></div>';
      }).join('');
    var bd=el('button','btn primary','تدرّب على أخطائي المتكررة');
    bd.style.marginTop='12px';
    bd.addEventListener('click',function(){ startHardDrill(top,'أخطائي المتكررة') });
    tc.appendChild(bd);
    w.appendChild(tc);
  }
  var list=el('div','section-list');
  items.slice(0,40).forEach(function(it){
    var r=el('div','lesson');
    r.innerHTML='<div class="num">'+toAr(it.n)+'</div><div class="grow"><div class="ltitle"'+(it.card.au?' data-au="'+esc(it.card.au)+'"':'')+' style="direction:ltr;text-align:right">'+esc(it.card.en)+'</div>'+
      '<div class="lsub">'+esc(it.card.ar)+'</div></div>'+
      '<div class="mini-play">'+IC_PLAY+'</div>';
    var pb=$('.mini-play',r);
    pb.addEventListener('click',function(ev){ev.stopPropagation();playKey(it.card.au,pb)});
    r.addEventListener('click',function(){go('study',{unitId:it.unit.id,title:it.unit.title,idx:it.idx})});
    list.appendChild(r);
  });
  w.appendChild(list);
  var qb=el('button','btn primary','ابدأ تمرين المراجعة'); qb.style.marginTop='16px';
  qb.addEventListener('click',function(){
    var u={id:'review',title:'مراجعة',kind:'words',cards:items.map(function(x){return x.card})};
    var qs=buildQuestions(u,false);
    Q={unit:u,qs:qs,i:0,correct:0,answered:false};
    go('quiz',{unitId:'review',title:'مراجعة'});
  });
  w.appendChild(qb);
  return w;
}

/* ---------- video library ---------- */
function fmtDur(s){var h=Math.floor(s/3600),m=Math.round((s%3600)/60);return (h?toAr(h)+' س ':'')+toAr(m)+' د'}
function screenLibrary(){
  var w=el('div','screen');
  var head=el('div','card');
  head.innerHTML='<div class="h1" style="margin:0">إزاي تنزّل الكورسات</div>'+
    '<div class="muted" style="margin-top:8px;line-height:1.9">دروس الفيديو مش جوه التطبيق (عشان يفضل خفيف على التليفون). بتنزّلها مرة واحدة من يوتيوب بـSeal، وبعد كده بتتفرج عليها من غير نت من أي مشغل فيديو.</div>';
  w.appendChild(head);

  var steps=el('div','card'); steps.style.marginTop='12px';
  steps.innerHTML='<div class="h2">خطوات Seal</div>'+
    '<div class="muted" style="line-height:2">1) حمّل تطبيق Seal (مجاني ومفتوح المصدر) من F-Droid أو من صفحة الريليز بتاعته على GitHub.<br>'+
    '2) من تحت في نفس الصفحة دي، دوس على «افتح على يوتيوب» جنب الدرس، وبعدين «مشاركة» → «نسخ اللينك».<br>'+
    '3) افتح Seal، الصق اللينك في الخانة، اختار الجودة (480p كفاية)، ودوس تحميل.<br>'+
    '4) الملف بيتحفظ في مجلد التنزيلات ويفتح بدون نت — حتى في وضع الطيران.</div>';
  w.appendChild(steps);

  var paste=el('div','card'); paste.style.marginTop='12px';
  paste.innerHTML='<div class="h2">لينكاتك المحفوظة</div><div class="muted" style="margin-bottom:10px">الصق أي لينك هنا (يوتيوب أو غيره) وهيتحفظ عندك على الجهاز.</div>';
  var inp=el('input'); inp.type='url'; inp.dir='ltr'; inp.placeholder='https://youtu.be/…';
  inp.style.cssText='width:100%;min-height:52px;border-radius:14px;border:1px solid var(--line);background:var(--surface2);color:var(--text);padding:0 14px;font-family:inherit;font-size:14px;-webkit-user-select:text;user-select:text';
  var add=el('button','btn primary','احفظ اللينك'); add.style.marginTop='10px';
  paste.appendChild(inp); paste.appendChild(add);
  var list=el('div','section-list'); list.style.marginTop='12px'; paste.appendChild(list);
  function paint(){
    list.innerHTML='';
    var arr=S.links||[];
    if(!arr.length){ var e=el('div','muted','مفيش لينكات محفوظة لحد الآن.'); e.style.fontSize='12px'; list.appendChild(e); return }
    arr.forEach(function(it,k){
      var r=el('div','lesson');
      r.innerHTML='<div class="num">'+toAr(k+1)+'</div><div class="grow"><div class="ltitle" style="direction:ltr;text-align:right;font-size:12.5px">'+esc(it.url)+'</div></div>'+
        '<div class="chip">فتح</div>';
      r.addEventListener('click',function(){ window.open(it.url,'_blank') });
      list.appendChild(r);
    });
  }
  add.addEventListener('click',function(){
    var v=(inp.value||'').trim();
    if(!/^https?:\/\//i.test(v)){toast('اللينك لازم يبدأ بـhttp');return}
    S.links=S.links||[]; S.links.unshift({url:v,ts:Date.now()}); save(); inp.value=''; paint(); toast('اتحفظ');
  });
  paint();
  w.appendChild(paste);

  var courses={};
  DATA.library.forEach(function(v){(courses[v.course]=courses[v.course]||[]).push(v)});
  var st=el('div','sect-title'); st.innerHTML='<div class="st">الدروس المطلوبة</div><div class="ss">'+toAr(DATA.library.length)+' فيديو</div>';
  w.appendChild(st);
  Object.keys(courses).forEach(function(cn){
    var h=el('div','muted'); h.style.cssText='margin:10px 2px 6px;font-weight:800;color:var(--text);font-size:13px';
    h.textContent=cn; w.appendChild(h);
    var l2=el('div','section-list');
    courses[cn].forEach(function(v){
      var r=el('div','lesson');
      r.innerHTML='<div class="num">'+toAr(v.n)+'</div><div class="grow"><div class="ltitle" style="font-size:12.5px;line-height:1.45">'+esc(v.title)+'</div>'+
        '<div class="libmeta">'+fmtDur(v.dur)+'</div></div><div class="chip">افتح على يوتيوب</div>';
      r.addEventListener('click',function(){ window.open('https://youtu.be/'+v.vid,'_blank') });
      l2.appendChild(r);
    });
    w.appendChild(l2);
  });
  return w;
}

/* ---------- certificate (local PDF) ---------- */

/* ---------- search ---------- */
var SEARCH_INDEX=null;
function unitScreenFor(u){
  if(!u) return 'study';
  if(u.kind==='passage') return 'passage';
  if(u.kind==='dialogue') return 'dialogue';
  if(u.kind==='code') return 'code';
  if(u.kind==='read') return 'read';
  if(u.kind==='mixed') return 'quiz';
  return 'study';
}
function openUnitHit(unitId){
  var f=findUnit(unitId); if(!f) return;
  var u=f.unit, sc=unitScreenFor(u);
  if(sc==='study') go('study',{unitId:u.id,title:u.title,idx:0});
  else if(sc==='quiz') startQuiz(u);
  else go(sc,{unitId:u.id,title:u.title});
}
function buildSearchIndex(){
  if(SEARCH_INDEX) return SEARCH_INDEX;
  var seen={}, out=[];
  DATA.tracks.forEach(function(t){
    t.units.forEach(function(u){
      (u.cards||[]).forEach(function(c){
        var k=(c.en||'')+'|'+(c.ar||'');
        if(!c.en||seen[k]) return;
        seen[k]=1;
        out.push({t:'w',en:c.en,ar:c.ar,ex:c.ex||'',au:c.au||'',unit:u.id,card:true});
      });
      var blob=[u.title||'',u.sub||'',u.section||'',u.intro||'',u.rule||'',u.text||'',
        (u.points||[]).join(' '), (u.lines||[]).join(' '), (u.items||[]).map(function(x){return (x.en||'')+' '+(x.ar||'')}).join(' ')].join(' ');
      if((u.title||'').trim()) out.push({t:'u',en:u.title,ar:(u.sub||u.section||''),ex:'',au:'',unit:u.id,kind:u.kind||'',blob:blob,card:false});
    });
  });
  SEARCH_INDEX=out; return out;
}
function screenSearch(){
  var w=el('div','screen');
  var box=el('div','card');
  var inp=el('input');
  inp.type='search'; inp.placeholder='اكتب كلمة عربية أو إنجليزية…'; inp.setAttribute('autocomplete','off');
  inp.style.cssText='width:100%;min-height:54px;border-radius:16px;border:1px solid var(--line);background:var(--surface2);color:var(--text);padding:0 16px;font-family:inherit;font-size:15px;font-weight:700;-webkit-user-select:text;user-select:text';
  box.appendChild(inp);
  var meta=el('div','muted'); meta.style.cssText='margin-top:10px;font-size:12px';
  box.appendChild(meta);
  w.appendChild(box);
  var list=el('div','section-list'); list.style.marginTop='14px'; w.appendChild(list);
  var idx=buildSearchIndex();
  function render2(q){
    list.innerHTML='';
    q=(q||'').trim().toLowerCase();
    if(q.length<1){meta.textContent='عندك '+toAr(idx.length)+' نتيجة في كل التطبيق — كلمات ودروس ونصوص ومكتبة — اكتب حرف واحد وابدأ';return}
    var hits=idx.filter(function(c){
      if(c.t==='u') return (c.en||'').toLowerCase().indexOf(q)>=0||(c.ar||'').indexOf(q)>=0||(c.blob||'').toLowerCase().indexOf(q)>=0;
      return c.en.toLowerCase().indexOf(q)>=0||(c.ar||'').indexOf(q)>=0;
    });
    meta.textContent=hits.length?('لقينا '+toAr(hits.length)+' نتيجة'):'مفيش نتائج — جرب كلمة تانية';
    hits.slice(0,40).forEach(function(c){
      var r=el('div','lesson');
      if(c.t==='u'){
        r.innerHTML='<div class="grow"><div style="font-size:16px;font-weight:800">'+esc(c.en)+'</div>'+
          '<div class="lsub">'+esc(c.ar||'')+' · '+esc(c.kind||'درس')+'</div></div><div class="chev">‹</div>';
        r.addEventListener('click',function(){ openUnitHit(c.unit) });
      } else {
        r.innerHTML='<div class="grow"><div class="ltitle"'+(c.au?' data-au="'+esc(c.au)+'"':'')+' style="direction:ltr;text-align:right">'+esc(c.en)+'</div>'+
          '<div class="lsub">'+esc(c.ar)+(c.ex?' <span dir="ltr" style="display:inline-block;opacity:.85">'+esc(c.ex)+'</span>':'')+'</div></div>'+
          '<div class="mini-play">'+IC_PLAY+'</div>';
        var pb=$('.mini-play',r);
        pb.addEventListener('click',function(ev){ev.stopPropagation();playKey(c.au,pb)});
        r.addEventListener('click',function(){ openUnitHit(c.unit) });
      }
      list.appendChild(r);
    });
  }
  inp.addEventListener('input',function(){render2(inp.value)});
  setTimeout(function(){inp.focus()},200);
  render2('');
  return w;
}

/* ---------- dialogue ---------- */
function screenDialogue(params){
  var f=findUnit(params.unitId); if(!f) return el('div','empty','المحادثة غير موجودة');
  var u=f.unit,w=el('div','screen');
  var head=el('div','card');
  head.innerHTML='<div class="chip">'+esc(u.title)+'</div><div class="muted" style="margin-top:10px">'+esc(u.intro||'')+'</div>';
  w.appendChild(head);
  var wrap=el('div'); wrap.style.cssText='display:flex;flex-direction:column;gap:10px;margin-top:14px';
  (u.lines||[]).forEach(function(ln,idx){
    var sp=ln[0],en=ln[1],ar=ln[2],au=ln[3];
    var left=(idx%2===1);
    var b=el('div');
    b.style.cssText='max-width:88%;padding:12px 14px;border-radius:18px;border:1px solid '+(left?'rgba(255,255,255,.08)':'rgba(212,175,55,.35)')+';'+
      'background:'+(left?'var(--surface)':'rgba(212,175,55,.10)')+';align-self:'+(left?'flex-start':'flex-end');
    b.innerHTML='<div class="row between" style="gap:8px;margin-bottom:6px">'+
      '<span class="chip" style="font-size:10px;padding:3px 8px">'+esc(sp)+'</span>'+
      '<button class="mini-play" style="width:32px;height:32px" aria-label="تشغيل">'+IC_PLAY+'</button></div>'+
      '<div style="direction:ltr;text-align:left;font-size:14.5px;line-height:1.6;font-weight:700">'+esc(en)+'</div>'+
      '<div class="muted" style="font-size:12px;margin-top:6px">'+esc(ar)+'</div>';
    var pb=$('.mini-play',b);
    pb.addEventListener('click',function(){playKey(au,pb)});
    wrap.appendChild(b);
  });
  w.appendChild(wrap);
  var playAll=el('button','btn','اسمّع الحوار كله'); playAll.style.marginTop='14px';
  var playing=false;
  playAll.addEventListener('click',function(){
    if(playing){
      playing=false; playAll.textContent='اسمّع الحوار كله';
      try{ if(player){player.pause();player.currentTime=0} }catch(e){}
      return;
    }
    playing=true; playAll.textContent='وقّف الحوار';
    var i=0;
    var next=function(){
      if(!playing||i>=(u.lines||[]).length){ playing=false; playAll.textContent='اسمّع الحوار كله'; return }
      var ln=u.lines[i++];
      ensureGroup(audioGroup(ln[3])).then(function(){
        if(!playing) return;
        var d=window.__AUD&&window.__AUD[ln[3]];
        if(!d){ playing=false; playAll.textContent='اسمّع الحوار كله'; return }
        var a=new Audio(d); player=a; a.onended=function(){setTimeout(next,250)}; a.play().catch(function(){playing=false;playAll.textContent='اسمّع الحوار كله'});
      });
    };
    next();
  });
  w.appendChild(playAll);
  var drillBtn=el('button','btn primary','تدريب المحادثة — سطر بسطر');
  drillBtn.style.marginTop='10px';
  drillBtn.addEventListener('click',function(){ startDialogueDrill(u.id) });
  w.appendChild(drillBtn);
  if(u.quiz&&u.quiz.length){
    var b2=el('button','btn primary','ابدأ التمرين ('+toAr(u.quiz.length)+' أسئلة)'); b2.style.marginTop='10px';
    b2.addEventListener('click',function(){startQuiz(u)});
    w.appendChild(b2);
  }
  return w;
}

var DD=null;
function startDialogueDrill(unitId){
  var f=findUnit(unitId);
  if(!f||!f.unit.lines||!f.unit.lines.length){ toast('الحوار مش موجود'); return }
  DD={unit:f.unit,i:0,revealed:false,heard:0};
  go('dlgdrill',{unitId:unitId,title:f.unit.title});
}
function screenDialogueDrill(params){
  var f=findUnit(params.unitId); if(!f) return el('div','empty','الحوار مش موجود');
  var u=f.unit, w=el('div','screen'), lines=u.lines||[];
  if(!DD||DD.unit.id!==u.id) DD={unit:u,i:0,revealed:false,heard:0};
  var head=el('div','row between');
  head.innerHTML='<div class="chip">'+esc(u.title)+'</div><div class="qnum">سطر '+toAr(Math.min(DD.i+1,lines.length))+' من '+toAr(lines.length)+'</div>';
  w.appendChild(head);
  var bar=el('div','bar'); bar.innerHTML='<i style="width:'+Math.round((DD.i+1)*100/lines.length)+'%"></i>'; w.appendChild(bar);
  var ln=lines[DD.i%lines.length];
  var card=el('div','card'); card.style.marginTop='14px';
  card.innerHTML='<div class="row between"><span class="chip" style="font-size:10px">'+esc(ln[0])+'</span>'+
    '<button class="play" style="width:52px;height:52px;margin:0" aria-label="تشغيل">'+IC_PLAY+'</button></div>'+
    '<div style="direction:ltr;text-align:left;font-size:19px;font-weight:800;line-height:1.65;margin-top:12px" data-au="'+esc(ln[3])+'">'+esc(ln[1])+'</div>'+
    (DD.revealed?('<div class="muted" style="margin-top:10px;font-size:14px;line-height:1.8">'+esc(ln[2])+'</div>')
               :('<div class="muted" style="margin-top:10px;font-size:13px;opacity:.5">الترجمة مخفية — دوس «الترجمة» لو محتاجها</div>'));
  w.appendChild(card);
  var pb=$('.play',card); if(pb) pb.addEventListener('click',function(){ playKey(ln[3],pb) });
  setTimeout(function(){ playKey(ln[3]) },280);
  var row=el('div','btn-row');
  var tr=el('button','btn ghost',DD.revealed?'اخفي الترجمة':'الترجمة');
  tr.addEventListener('click',function(){ DD.revealed=!DD.revealed; render('dlgdrill',params,true) });
  var nx=el('button','btn primary',(DD.i>=lines.length-1)?'خلّصت الحوار':'السطر اللي بعده');
  nx.addEventListener('click',function(){
    DD.heard++;
    if(DD.i>=lines.length-1){
      DD.i=0; DD.revealed=false; addXp(10); touchStreak();
      toast('خلصت الحوار كله +10 نقطة');
      stack=[]; go('dialogue',{unitId:u.id,title:u.title},true); return;
    }
    DD.i++; DD.revealed=false; render('dlgdrill',params,true);
  });
  row.appendChild(tr); row.appendChild(nx); w.appendChild(row);
  return w;
}

function buildPdf(jpeg,pxW,pxH,ptW,ptH){
  var enc=new TextEncoder();
  var parts=[],len=0,offsets={};
  function push(u8){parts.push(u8);len+=u8.length}
  function s(t){push(enc.encode(t))}
  function obj(n,body,stream){
    offsets[n]=len;
    s(n+' 0 obj\n'+body+'\n');
    if(stream){s('stream\n');push(stream);s('\nendstream\n')}
    s('endobj\n');
  }
  s('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
  obj(1,'<< /Type /Catalog /Pages 2 0 R >>');
  obj(2,'<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
  obj(3,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+ptW+' '+ptH+'] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>');
  obj(4,'<< /Type /XObject /Subtype /Image /Width '+pxW+' /Height '+pxH+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+jpeg.length+' >>',jpeg);
  var content='q '+ptW+' 0 0 '+ptH+' 0 0 cm /Im0 Do Q';
  obj(5,'<< /Length '+content.length+' >>',enc.encode(content));
  var xref=len;
  var n=6;
  s('xref\n0 '+n+'\n0000000000 65535 f \n');
  for(var i=1;i<n;i++){s(String(offsets[i]).padStart(10,'0')+' 00000 n \n')}
  s('trailer\n<< /Size '+n+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF');
  var out=new Uint8Array(len),p=0;
  parts.forEach(function(b){out.set(b,p);p+=b.length});
  return out;
}
function b64FromBytes(u8){var s='';for(var i=0;i<u8.length;i+=0x8000){s+=String.fromCharCode.apply(null,u8.subarray(i,i+0x8000))}return btoa(s)}
function makeCertificate(track,fmt){
  fmt=fmt||'pdf';
  var name=(S.name||'محمد عبده').trim();
  var certId='MSR-'+String(track.id).toUpperCase()+'-'+Date.now().toString(36).toUpperCase().slice(-6);
  var W=1684,H=1190;
  var cv=document.createElement('canvas'); cv.width=W; cv.height=H;
  var x=cv.getContext('2d');
  x.fillStyle='#0B0C0F'; x.fillRect(0,0,W,H);
  var g=x.createLinearGradient(0,0,W,H); g.addColorStop(0,'#15171C'); g.addColorStop(.5,'#0F1116'); g.addColorStop(1,'#15171C');
  x.fillStyle=g; x.fillRect(0,0,W,H);
  x.strokeStyle='#D4AF37'; x.lineWidth=6; x.strokeRect(46,46,W-92,H-92);
  x.strokeStyle='rgba(212,175,55,.35)'; x.lineWidth=2; x.strokeRect(70,70,W-140,H-140);
  x.textAlign='center';
  x.fillStyle='#D4AF37'; x.font='900 62px Cairo, sans-serif';
  x.fillText('مَسَار',W/2,210);
  x.fillStyle='#9C9686'; x.font='600 26px Cairo, sans-serif';
  x.fillText('تعلّم بدون إنترنت',W/2,258);
  x.strokeStyle='rgba(212,175,55,.5)'; x.lineWidth=2;
  x.beginPath(); x.moveTo(W/2-260,300); x.lineTo(W/2+260,300); x.stroke();
  x.fillStyle='#F6F2E7'; x.font='900 88px Cairo, sans-serif';
  x.fillText('شهادة إتمام',W/2,430);
  x.fillStyle='#9C9686'; x.font='600 34px Cairo, sans-serif';
  x.fillText('تشهد أن',W/2,510);
  x.fillStyle='#F0D77B'; x.font='900 78px Cairo, sans-serif';
  x.fillText(name,W/2,620);
  x.fillStyle='#F6F2E7'; x.font='600 38px Cairo, sans-serif';
  x.fillText('أتمّ بنجاح مسار «'+track.name+'»',W/2,710);
  var p=trackProgress(track);
  x.fillStyle='#9C9686'; x.font='600 28px Cairo, sans-serif';
  x.fillText('عدد الدروس المكتملة: '+toAr(p.done)+' من '+toAr(p.tot),W/2,762);
  x.fillText('النسبة: '+toAr(p.pct)+'٪',W/2,806);
  var d=new Date();
  var dateStr=toAr(d.getDate())+'/'+toAr(d.getMonth()+1)+'/'+toAr(d.getFullYear());
  x.fillText('تاريخ الإتمام: '+dateStr,W/2,860);
  x.strokeStyle='rgba(212,175,55,.5)';
  x.beginPath(); x.moveTo(W/2-230,960); x.lineTo(W/2+230,960); x.stroke();
  x.fillStyle='#D4AF37'; x.font='700 30px Cairo, sans-serif';
  x.fillText('مَسَار — تطبيق تعلّم أوفلاين',W/2,1020);
  // seal
  x.save();
  x.translate(W/2-430,905);
  x.beginPath(); x.arc(0,0,86,0,Math.PI*2);
  x.strokeStyle='rgba(212,175,55,.85)'; x.lineWidth=5; x.stroke();
  x.beginPath(); x.arc(0,0,70,0,Math.PI*2);
  x.strokeStyle='rgba(212,175,55,.45)'; x.lineWidth=2; x.stroke();
  x.fillStyle='#D4AF37'; x.font='900 34px Cairo, sans-serif'; x.textAlign='center';
  x.fillText('مَسَار',0,4);
  x.font='600 15px Cairo, sans-serif'; x.fillStyle='#9C9686';
  x.fillText('موثّق',0,32);
  x.restore();
  // certificate id
  x.textAlign='center';
  x.fillStyle='#6E6A5E'; x.font='600 20px Cairo, sans-serif';
  x.fillText('رقم الشهادة: '+certId, W/2, 1090);
  var jpegUrl=cv.toDataURL('image/jpeg',0.92);
  var b64=jpegUrl.split(',')[1];
  var bin=atob(b64), bytes=new Uint8Array(bin.length);
  for(var i=0;i<bin.length;i++) bytes[i]=bin.charCodeAt(i);
  var pdf=buildPdf(bytes,W,H,842,595);
  var pdf64=b64FromBytes(pdf);
  if(fmt==='png'){
    var png64=cv.toDataURL('image/png').split(',')[1];
    var pname='masar-certificate-'+track.id+'.png';
    if(window.AndroidSave&&AndroidSave.saveBase64){
      try{ AndroidSave.saveBase64(pname,'image/png',png64); toast('الشهادة كصورة اتحفظت في التنزيلات'); return }catch(e){}
    }
    var ai=document.createElement('a');
    ai.href='data:image/png;base64,'+png64; ai.download=pname;
    document.body.appendChild(ai); ai.click(); ai.remove();
    toast('الشهادة اتنزلت كصورة');
    return;
  }
  var fname='masar-certificate-'+track.id+'.pdf';
  if(window.AndroidSave&&AndroidSave.saveBase64){
    try{ AndroidSave.saveBase64(fname,'application/pdf',pdf64); toast('الشهادة اتحفظت في مجلد التنزيلات'); return }catch(e){}
  }
  var a=document.createElement('a');
  a.href='data:application/pdf;base64,'+pdf64; a.download=fname;
  document.body.appendChild(a); a.click(); a.remove();
  toast('الشهادة اتنزلت');
}

function pad2(n){n=Number(n)||0;return (n<10?'0':'')+n}
function b64utf8(str){
  var bytes=new TextEncoder().encode(str), bin='';
  for(var i=0;i<bytes.length;i++) bin+=String.fromCharCode(bytes[i]);
  return btoa(bin);
}
function exportProgress(){
  var data=JSON.stringify({app:'masar',v:1,exported:new Date().toISOString(),state:S});
  var name='masar-progress-'+dayKey()+'.json';
  if(window.AndroidSave&&AndroidSave.saveBase64){
    try{ AndroidSave.saveBase64(name,'application/json',b64utf8(data)); toast('الملف اتحفظ في مجلد التنزيلات'); return }catch(e){}
  }
  var a=document.createElement('a');
  a.href='data:application/json;charset=utf-8,'+encodeURIComponent(data);
  a.download=name; document.body.appendChild(a); a.click(); a.remove();
  toast('الملف اتنزّل');
}
function applyImported(text){
  try{
    var o=JSON.parse(String(text||''));
    var st=(o&&o.state)?o.state:o;
    if(!st||typeof st!=='object') throw new Error('bad');
    for(var k in S){ if(st[k]!==undefined) S[k]=st[k]; }
    save(); toast('التقدم اترجع ✓'); render('progress',{},true); return true;
  }catch(e){ toast('الملف مش صالح'); return false }
}
window.MasarImport=function(txt){ applyImported(txt) };
function importProgress(){
  if(window.AndroidApp&&AndroidApp.pickProgress){ try{ AndroidApp.pickProgress(); return }catch(e){} }
  var inp=document.createElement('input'); inp.type='file'; inp.accept='application/json,.json,.txt';
  inp.style.display='none'; document.body.appendChild(inp);
  inp.addEventListener('change',function(){
    var f=inp.files&&inp.files[0]; if(!f){ inp.remove(); return }
    var rd=new FileReader();
    rd.onload=function(){ applyImported(String(rd.result||'')); inp.remove() };
    rd.onerror=function(){ toast('مش قادر أقرا الملف'); inp.remove() };
    rd.readAsText(f);
  });
  inp.click();
}
function screenRead(params){
  var f=findUnit(params.unitId); if(!f) return el('div','empty','الدرس غير موجود');
  var u=f.unit,w=el('div','screen');
  var head=el('div','card');
  head.innerHTML='<div class="chip">'+esc(u.section)+'</div><div class="h2" style="margin-top:10px">'+esc(u.title)+'</div>'+
    '<div class="muted" style="line-height:2">'+esc(u.intro)+'</div>';
  w.appendChild(head);
  if(u.points&&u.points.length){
    var pc=el('div','card'); pc.style.marginTop='12px';
    pc.innerHTML='<div class="h2">النقط المهمة</div>'+u.points.map(function(p,i){
      return '<div class="row" style="align-items:flex-start;margin:9px 0"><div class="num" style="width:28px;height:28px;border-radius:9px;flex:none;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:800;background:rgba(212,175,55,.13);color:var(--gold);border:1px solid var(--line)">'+toAr(i+1)+'</div><div class="muted" style="line-height:1.9">'+esc(p)+'</div></div>'
    }).join('');
    w.appendChild(pc);
  }
  if(u.quiz&&u.quiz.length){
    var b=el('button','btn primary','ابدأ التمرين ('+u.quiz.length+' أسئلة)');
    b.style.marginTop='16px';
    b.addEventListener('click',function(){startQuiz(u)});
    w.appendChild(b);
  }
  return w;
}
})();
