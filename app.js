/* مَسَار — offline learning app. No network calls anywhere. */
(function(){
'use strict';
var $=function(s,r){return (r||document).querySelector(s)};
var $$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
function el(tag,cls,html){var n=document.createElement(tag);if(cls)n.className=cls;if(html!=null)n.innerHTML=html;return n}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}

/* ---------- state ---------- */
var KEY='masar.v1';
var S={xp:0,streak:0,lastDay:'',done:{},wrong:{},seen:{},theme:'dark'};
function load(){try{var r=JSON.parse(localStorage.getItem(KEY)||'{}');for(var k in S) if(r[k]!==undefined) S[k]=r[k];}catch(e){}}
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
function dayKey(d){d=d||new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function touchStreak(){
  var t=dayKey(); if(S.lastDay===t) return;
  var y=new Date(); y.setDate(y.getDate()-1);
  S.streak=(S.lastDay===dayKey(y))?(S.streak||0)+1:1;
  S.lastDay=t; save(); paintStreak();
}
function paintStreak(){var n=$('#streakNum'); if(n) n.textContent=S.streak||0}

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
  ensureGroup(audioGroup(key)).then(function(){
    var d=window.__AUD&&window.__AUD[key];
    if(!d){toast('الصوت غير متاح');return}
    try{ if(player){player.pause();player.currentTime=0} }catch(e){}
    player=new Audio(d);
    if(btn){btn.classList.add('playing');player.onended=function(){btn.classList.remove('playing')}}
    var p=player.play(); if(p&&p.catch) p.catch(function(){});
  });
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
  $('#barTitle').textContent=title; $('#barSub').textContent=sub||'';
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
function addXp(n){S.xp=(S.xp||0)+n;save()}

/* ---------- theme ---------- */
function applyTheme(){document.body.classList.toggle('light',S.theme==='light');var m=document.querySelector('meta[name=theme-color]');if(m)m.setAttribute('content',S.theme==='light'?'#FAF6EC':'#0B0C0F')}

/* ---------- icons ---------- */
var IC_PLAY='<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>';

/* ---------- boot ---------- */
load(); applyTheme(); touchStreak();
$('#themeBtn').addEventListener('click',function(){S.theme=S.theme==='light'?'dark':'light';save();applyTheme()});
$('#backBtn').addEventListener('click',back);
$$('.tab').forEach(function(b){b.addEventListener('click',function(){
  var t=b.getAttribute('data-tab');
  if(t==='home'){stack=[];go('home',{},true)}
  else if(t==='progress'){stack=[];go('progress',{},true)}
  else {stack=[];go('review',{},true)}
})});
window.addEventListener('load',function(){setTimeout(function(){var sp=$('#splash');if(sp)sp.classList.add('hide')},350)});
stack=[{s:'home',p:{}}];
render('home',{},true);

/* ---------- screens ---------- */
function render(screen,params,isBack){
  var v=$('#view'); v.innerHTML='';
  var node;
  if(screen==='home'){node=screenHome();setTab('home');setBar('مَسَار','تعلّم بدون إنترنت',false)}
  else if(screen==='track'){node=screenTrack(params);setBar(params.title||'المسار','',true)}
  else if(screen==='study'){node=screenStudy(params);setBar(params.title||'الدرس','',true)}
  else if(screen==='quiz'){node=screenQuiz(params);setBar('تمرين','',true)}
  else if(screen==='code'){node=screenCode(params);setBar(params.title||'درس برمجة','',true)}
  else if(screen==='progress'){node=screenProgress();setTab('progress');setBar('تقدمي','',false)}
  else if(screen==='review'){node=screenReview();setTab('review');setBar('مراجعة الأخطاء','',false)}
  else if(screen==='read'){node=screenRead(params);setBar(params.title||'درس','',true)}
  else if(screen==='library'){node=screenLibrary();setTab('home');setBar('مكتبة الفيديو','دروس فيديو للتنزيل',true)}
  else {node=screenHome();setTab('home')}
  v.appendChild(node);
  window.scrollTo(0,0);
}

function screenHome(){
  var w=el('div','screen');
  var learned=Object.keys(S.seen).length;
  var h=el('div','card');
  h.innerHTML='<div class="row between"><div><div class="h1" style="margin:0">أهلًا بيك</div>'+
    '<div class="muted" style="margin-top:4px">كل الدروس والصوت جوه التطبيق — شغال بدون إنترنت</div></div>'+
    '<div class="chip">'+ (S.xp||0) +' نقطة</div></div>'+
    '<div class="hair"></div>'+
    '<div class="row between" style="font-size:12.5px;color:var(--muted)">'+
    '<span>أيام متتابعة: <b style="color:var(--gold)">'+(S.streak||0)+'</b></span>'+
    '<span>دروس خلصتها: <b style="color:var(--gold)">'+Object.keys(S.done).length+'</b></span></div>';
  w.appendChild(h);

  var tt=el('div','tracks');
  DATA.tracks.forEach(function(t){
    var p=trackProgress(t);
    var c=el('div','track');
    c.innerHTML='<div class="emblem">'+esc(t.emblem)+'</div>'+
      '<div class="grow"><div class="tname">'+esc(t.name)+'</div><div class="tdesc">'+esc(t.sub)+'</div>'+
      '<div class="bar"><i style="width:'+p.pct+'%"></i></div>'+
      '<div class="tmeta">'+p.done+' من '+p.tot+' دروس · '+p.pct+'%</div></div>'+
      '<div class="chev">‹</div>';
    c.addEventListener('click',function(){go('track',{trackId:t.id,title:t.name})});
    tt.appendChild(c);
  });
  w.appendChild(tt);

  var rc=el('div','card');
  rc.style.marginTop='14px';
  var wc=wrongCount();
  rc.innerHTML='<div class="row between"><div><div class="h2" style="margin:0">مراجعة الأخطاء</div>'+
    '<div class="muted">'+ (wc? wc+' كلمة محتاجة مراجعة' : 'مفيش أخطاء محفوظة لحد الآن') +'</div></div>'+
    '<div class="mini-play">'+IC_PLAY+'</div></div>';
  rc.addEventListener('click',function(){stack=[];go('review',{},true)});
  w.appendChild(rc);

  var lc=el('div','card');
  lc.style.marginTop='12px';
  lc.innerHTML='<div class="row between"><div><div class="h2" style="margin:0">مكتبة الفيديو</div>'+
    '<div class="muted">'+DATA.library.length+' درس فيديو — تنزيل مرة واحدة وتشغيل أوفلاين</div></div>'+
    '<div class="chev" style="color:var(--gold);opacity:.7;font-size:20px">‹</div></div>';
  lc.addEventListener('click',function(){go('library',{})});
  w.appendChild(lc);

  var note=el('div','muted');
  note.style.cssText='text-align:center;margin:18px 6px 0;font-size:11.5px';
  note.textContent='مَسَار · محتوى مكتوب من الصفر · بدون أي اتصال بالإنترنت';
  w.appendChild(note);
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
      st.innerHTML='<div class="st">'+esc(u.section)+'</div><div class="ss">'+esc(u.sectionSub||'')+'</div>';
      w.appendChild(st);
      var list=el('div','section-list'); list.setAttribute('data-sec',u.section); w.appendChild(list);
    }
    var list=w.querySelector('.section-list:last-of-type');
    var done=!!S.done[u.id];
    var row=el('div','lesson'+(done?' done':''));
    var sub = u.kind==='code' ? (u.sub||'') : (u.cards? u.cards.length+' عنصر' : (u.sub||''));
    row.innerHTML='<div class="num">'+(done?'✓':(i+1))+'</div>'+
      '<div class="grow"><div class="ltitle">'+esc(u.title)+'</div><div class="lsub">'+esc(u.sub||sub)+'</div></div>'+
      '<div class="chev" style="color:var(--gold);opacity:.7">‹</div>';
    row.addEventListener('click',function(){
      if(u.kind==='code') go('code',{unitId:u.id,title:u.title});
      else if(u.kind==='read') go('read',{unitId:u.id,title:u.title});
      else if(u.kind==='listen') go('quiz',{unitId:u.id,title:u.title,listen:true});
      else go('study',{unitId:u.id,title:u.title,idx:0});
    });
    list.appendChild(row);
  });
  return w;
}

function screenStudy(params){
  var f=findUnit(params.unitId); if(!f) return el('div','empty','الدرس غير موجود');
  var u=f.unit, i=params.idx||0, c=u.cards[i];
  var w=el('div','screen');
  var top=el('div','row between');
  top.innerHTML='<div class="chip">'+esc(u.title)+'</div><div class="counter">'+(i+1)+' / '+u.cards.length+'</div>';
  w.appendChild(top);
  var bar=el('div','bar'); bar.innerHTML='<i style="width:'+Math.round((i+1)*100/u.cards.length)+'%"></i>';
  w.appendChild(bar);

  var card=el('div','flash');
  card.style.marginTop='14px';
  var isAlpha=u.kind==='alpha';
  card.innerHTML='<button class="play" aria-label="تشغيل">'+IC_PLAY+'</button>'+
    '<div class="en">'+esc(c.en)+'</div>'+
    (c.ph?'<div class="ph">'+esc(c.ph)+'</div>':'')+
    '<div class="ar">'+esc(c.ar)+'</div>'+
    (c.ex?'<div class="ex"><div class="een">'+esc(c.ex)+'</div>'+(c.exAr?'<div class="ear">'+esc(c.exAr)+'</div>':'')+
      (c.auEx?'<div style="margin-top:12px"><button class="mini-play explay" aria-label="تشغيل المثال">'+IC_PLAY+'</button></div>':'')+
      '</div>':'');
  var pb=$('.play',card); pb.addEventListener('click',function(){playKey(c.au,pb)});
  var ep=$('.explay',card); if(ep) ep.addEventListener('click',function(){playKey(c.auEx,ep)});
  w.appendChild(card);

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
  if(!S.seen[u.id]){S.seen[u.id]=1;save()}
  return w;
}

/* ---------- quiz engine ---------- */
var Q=null;
function cardKey(u,i){return u.id+'#'+i}
function otherCards(cards,idx,n){
  var pool=cards.map(function(c,i){return {c:c,i:i}}).filter(function(x){return x.i!==idx});
  return pickN(pool,n).map(function(x){return x.c});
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
  if(u.quiz&&u.quiz.length){
    return shuffle(u.quiz).map(function(z){return {q:z.q,opts:z.opts,a:z.a,why:z.why}});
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
  idxs.forEach(function(i,k){
    var c=cards[i], others=otherCards(cards,i,3), opts=shuffle([c].concat(others));
    var mode=k%3;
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
function startQuiz(u){
  var qs=buildQuestions(u,false);
  if(!qs.length){toast('مفيش أسئلة في الدرس ده');return}
  Q={unit:u,qs:qs,i:0,correct:0,answered:false,mode:'quiz'};
  go('quiz',{unitId:u.id,title:u.title});
}
function screenQuiz(params){
  if(!Q||Q.unit.id!==params.unitId||params.fresh){var f=findUnit(params.unitId);Q={unit:f.unit,qs:buildQuestions(f.unit,params.listen),i:0,correct:0,answered:false};}
  var w=el('div','screen');
  if(Q.i>=Q.qs.length) return quizResult(w);
  var q=Q.qs[Q.i];
  var head=el('div','qhead');
  head.innerHTML='<div class="chip">'+esc(Q.unit.title)+'</div><div class="qnum">سؤال '+(Q.i+1)+' من '+Q.qs.length+'</div>';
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
  var opts=el('div','opts');
  q.opts.forEach(function(o,k){
    var b=el('button','opt','<span class="k">'+'ABCD'[k]+'</span><span>'+esc(o)+'</span>');
    b.addEventListener('click',function(){
      if(Q.answered) return;
      Q.answered=true;
      var good=(k===q.a);
      if(good){Q.correct++;b.classList.add('good');if(q.card&&q.ci!=null){var kk=cardKey(Q.unit,q.ci);if(S.wrong[kk]){S.wrong[kk]--;if(S.wrong[kk]<=0) delete S.wrong[kk]}}}
      else{b.classList.add('bad');
        $$('.opt',opts).forEach(function(x,j){if(j===q.a)x.classList.add('good')});
        if(q.card&&q.ci!=null){var kk2=cardKey(Q.unit,q.ci);S.wrong[kk2]=(S.wrong[kk2]||0)+1}
      }
      save();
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
  var c=el('div','card');
  c.innerHTML='<div class="score-ring" style="--p:'+pct+'"><div class="v">'+pct+'%</div><div class="l">'+Q.correct+' من '+Q.qs.length+'</div></div>'+
    '<div class="h2" style="text-align:center;margin-top:12px">'+(pct>=70?'تمام! كمّل كده':'محتاج مراجعة بسيطة')+'</div>'+
    '<div class="muted" style="text-align:center">'+(pct>=70?'خلصت الدرس وحفظت كلامه.':'رجّع الدرس تاني وذاكر الكلمات اللي غلطت فيها.')+'</div>';
  w.appendChild(c);
  var xp=Q.correct*10;
  if(!S.done[Q.unit.id]||pct>=70){S.done[Q.unit.id]=Math.max(pct,S.done[Q.unit.id]||0)}
  addXp(xp); touchStreak();
  var row=el('div','btn-row');
  var again=el('button','btn ghost','أعد المحاولة'); again.addEventListener('click',function(){startQuiz(Q.unit)});
  var next=el('button','btn primary','رجوع للدروس');
  next.addEventListener('click',function(){
    var f=findUnit(Q.unit.id); stack=[]; go('track',{trackId:f.track.id,title:f.track.name},true);
  });
  row.appendChild(again); row.appendChild(next); w.appendChild(row);
  var x=el('div','muted'); x.style.cssText='text-align:center;margin-top:10px;font-size:12px';
  x.textContent='+'+xp+' نقطة'; w.appendChild(x);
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
        toast('اتحل صح ✓ +٤٠ نقطة');
      }
    });
    row.appendChild(run); row.appendChild(chk); ec.appendChild(row); ec.appendChild(outp);
    var hint=el('button','btn ghost','شوف الحل'); hint.style.marginTop='10px';
    hint.addEventListener('click',function(){
      if(!confirm('تحب تشوف الحل؟')) return;
      ta.value=ex.solution; toast('الحل اتحط في المحرر — جرّبه');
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
  c.innerHTML='<div class="score-ring" style="--p:'+pct+'"><div class="v">'+pct+'%</div><div class="l">إجمالي التقدم</div></div>'+
    '<div class="stat-grid">'+
    '<div class="stat"><div class="sv">'+doneUnits+'</div><div class="sl">درس مكتمل من '+totalUnits+'</div></div>'+
    '<div class="stat"><div class="sv">'+(S.streak||0)+'</div><div class="sl">أيام متتابعة</div></div>'+
    '<div class="stat"><div class="sv">'+(S.xp||0)+'</div><div class="sl">نقطة</div></div>'+
    '<div class="stat"><div class="sv">'+wrongCount()+'</div><div class="sl">كلمة محتاجة مراجعة</div></div>'+
    '</div>';
  w.appendChild(c);
  DATA.tracks.forEach(function(t){
    var p=trackProgress(t);
    var d=el('div','card'); d.style.marginTop='12px';
    d.innerHTML='<div class="row between"><div class="h2" style="margin:0">'+esc(t.name)+'</div><div class="chip">'+p.pct+'%</div></div>'+
      '<div class="bar"><i style="width:'+p.pct+'%"></i></div>'+
      '<div class="muted" style="margin-top:8px;font-size:12px">'+p.done+' من '+p.tot+' درس</div>';
    var btn=el('button','btn','شهادة إتمام المسار');
    btn.style.marginTop='10px';
    btn.disabled=p.pct<100;
    btn.addEventListener('click',function(){makeCertificate(t)});
    if(p.pct<100) btn.textContent='الشهادة بتتفتح لما تخلص كل دروس المسار';
    d.appendChild(btn);
    w.appendChild(d);
  });
  var nm=el('div','card'); nm.style.marginTop='12px';
  nm.innerHTML='<div class="h2">الاسم على الشهادة</div>';
  var inp=el('input'); inp.type='text'; inp.value=S.name||'محمد عبده';
  inp.style.cssText='width:100%;min-height:52px;border-radius:14px;border:1px solid var(--line);background:var(--surface2);color:var(--text);padding:0 14px;font-family:inherit;font-size:16px;font-weight:700;-webkit-user-select:text;user-select:text';
  inp.addEventListener('change',function(){S.name=inp.value.trim()||'محمد عبده';save();toast('الاسم اتحفظ')});
  nm.appendChild(inp);
  w.appendChild(nm);
  var rs=el('div','card'); rs.style.marginTop='12px';
  var rb=el('button','btn ghost','تصفير التقدم');
  rb.addEventListener('click',function(){
    if(!confirm('هتمسح كل التقدم والأخطاء. متأكد؟')) return;
    S.xp=0;S.done={};S.wrong={};S.seen={};S.streak=0;S.lastDay='';save();render('progress',{},true);toast('اتصفّر');
  });
  rs.appendChild(rb); w.appendChild(rs);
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
  head.innerHTML='<div class="h2">عندك '+items.length+' كلمة محتاجة مراجعة</div><div class="muted">راجعهم دلوقتي: هتسمع الكلمة وتشوف معناها، وبعدين تمرين سريع.</div>';
  w.appendChild(head);
  var list=el('div','section-list');
  items.slice(0,40).forEach(function(it){
    var r=el('div','lesson');
    r.innerHTML='<div class="num">'+it.n+'</div><div class="grow"><div class="ltitle" style="direction:ltr;text-align:right">'+esc(it.card.en)+'</div>'+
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
function fmtDur(s){var h=Math.floor(s/3600),m=Math.round((s%3600)/60);return (h?h+' س ':'')+m+' د'}
function screenLibrary(){
  var w=el('div','screen');
  var head=el('div','card');
  head.innerHTML='<div class="h1" style="margin:0">مكتبة الفيديو</div>'+
    '<div class="muted" style="margin-top:8px;line-height:1.9">الفيديوهات مش جوه التطبيق (عشان حجمه يفضل صغير). نزّل كل درس مرة واحدة من اللينك بتاعه، وبعد كده بيتفرج عليه من غير نت من أي مشغل فيديو.</div>';
  w.appendChild(head);
  var tip=el('div','card'); tip.style.marginTop='12px';
  tip.innerHTML='<div class="h2">طريقة التنزيل</div>'+
    '<div class="muted" style="line-height:1.9">١) حمّل تطبيق Seal من F-Droid أو GitHub (مجاني ومفتوح المصدر).<br>٢) انسخ لينك الدرس من تحت.<br>٣) افتح Seal، الصق اللينك، اختار ٤٨٠p، واضغط تحميل.<br>٤) الملف هيتحفظ في التليفون ويفتح بدون نت.</div>';
  w.appendChild(tip);
  var courses={};
  DATA.library.forEach(function(v){(courses[v.course]=courses[v.course]||[]).push(v)});
  Object.keys(courses).forEach(function(cn){
    var st=el('div','sect-title'); st.innerHTML='<div class="st">'+esc(cn)+'</div><div class="ss">'+courses[cn].length+' فيديو</div>';
    w.appendChild(st);
    var list=el('div','section-list');
    courses[cn].forEach(function(v){
      var r=el('div','lesson libitem');
      r.innerHTML='<div class="num">'+v.n+'</div><div class="grow"><div class="ltitle">'+esc(v.title)+'</div>'+
        '<div class="libmeta">'+fmtDur(v.dur)+' · '+esc(v.file)+'</div></div>'+
        '<div class="chip">تحميل</div>';
      r.addEventListener('click',function(){
        if(!v.url){toast('لينك الدرس هيتضاف قريب');return}
        window.open(v.url,'_blank');
      });
      list.appendChild(r);
    });
    w.appendChild(list);
  });
  return w;
}

/* ---------- certificate (local PDF) ---------- */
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
function makeCertificate(track){
  var name=(S.name||'محمد عبده').trim();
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
  x.fillText(p.done+' درس مكتمل من '+p.tot+' — بنسبة '+p.pct+'%',W/2,770);
  var d=new Date();
  var dateStr=d.getDate()+'/'+(d.getMonth()+1)+'/'+d.getFullYear();
  x.fillText('تاريخ الإتمام: '+dateStr,W/2,860);
  x.strokeStyle='rgba(212,175,55,.5)';
  x.beginPath(); x.moveTo(W/2-230,960); x.lineTo(W/2+230,960); x.stroke();
  x.fillStyle='#D4AF37'; x.font='700 30px Cairo, sans-serif';
  x.fillText('مَسَار — تطبيق تعلّم أوفلاين',W/2,1020);
  var jpegUrl=cv.toDataURL('image/jpeg',0.92);
  var b64=jpegUrl.split(',')[1];
  var bin=atob(b64), bytes=new Uint8Array(bin.length);
  for(var i=0;i<bin.length;i++) bytes[i]=bin.charCodeAt(i);
  var pdf=buildPdf(bytes,W,H,842,595);
  var pdf64=b64FromBytes(pdf);
  var fname='شهادة-'+track.name+'.pdf';
  if(window.AndroidSave&&AndroidSave.saveBase64){
    try{ AndroidSave.saveBase64(fname,'application/pdf',pdf64); toast('الشهادة اتحفظت في مجلد التنزيلات'); return }catch(e){}
  }
  var a=document.createElement('a');
  a.href='data:application/pdf;base64,'+pdf64; a.download=fname;
  document.body.appendChild(a); a.click(); a.remove();
  toast('الشهادة اتنزلت');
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
      return '<div class="row" style="align-items:flex-start;margin:9px 0"><div class="num" style="width:28px;height:28px;border-radius:9px;flex:none;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:800;background:rgba(212,175,55,.13);color:var(--gold);border:1px solid var(--line)">'+(i+1)+'</div><div class="muted" style="line-height:1.9">'+esc(p)+'</div></div>'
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
