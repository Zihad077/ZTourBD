/* ================= HOME ================= */
function homeView(){
  var u=me(), notice=DB.notices[0];
  var cats=DB.categories.filter(function(c){return !c.hidden;}).map(function(c){
    var live=DB.matches.filter(function(m){return m.cat===c.id&&(m.status==="upcoming"||m.status==="ongoing");}).length;
    return '<button class="cat glass'+(c.wide?" wide":"")+'" onclick="openCategory(\''+c.id+'\')"><span class="cat-art"><img src="assets/img/cat-'+c.id+'.jpg" alt="" loading="lazy" decoding="async"></span><span class="cat-txt"><h3>'+esc(c.name)+"</h3><p>"+esc(DB.lang==="bn"?c.subBn:c.sub)+'</p><span class="pill '+(live?"pill-red":"pill-grey")+' count">'+live+" "+(DB.lang==="bn"?"ম্যাচ":(live===1?"match":"matches"))+"</span></span></button>";
  }).join("");
  return '<main class="wrap view"><h1 class="sr-only">Z Tour BD — '+t("home")+"</h1>"+headerLogoBalance()+
   '<section class="welcome"><span class="avatar" style="width:72px;height:72px"><img src="assets/img/character-final-v12.webp" alt=""></span><div><h2>'+t("welcome")+", "+esc(u.first||u.username)+" 👋</h2><p>"+t("findJoin")+"</p></div><span style=\"margin-left:auto\">"+langToggle()+"</span></section>"+
   '<section class="notice"><span class="notice-ic">'+ic("mega")+"</span><div><h3>"+t("noticeBoard")+"</h3><p>"+(notice?esc(DB.lang==="bn"&&notice.textBn?notice.textBn:notice.text):t("noNotice"))+"</p></div></section>"+
   '<section class="cat-grid">'+cats+"</section></main>"+bottomNav("home");
}
function openCategory(id){S.cat=id;S.matchTab="upcoming";go("matches");}

/* ================= MATCHES ================= */
function bannerStyle(m){
  var imgs={Bermuda:"assets/img/map-bermuda.jpg",Purgatory:"assets/img/map-purgatory.jpg",Kalahari:"assets/img/map-kalahari.jpg"};
  return "background-image:url("+(imgs[m.map]||imgs.Bermuda)+");background-size:cover;background-position:center 42%";
}
function resultArtStyle(m){
  var imgs={Bermuda:"assets/img/cat-br.jpg",Purgatory:"assets/img/bg-purgatory-v9.jpg",Kalahari:"assets/img/cat-custom.jpg"};
  return "background-image:url("+(imgs[m.map]||imgs.Bermuda)+");background-size:cover;background-position:center 38%";
}
function prizeRows(m){
  var labels=[t("place1"),t("place2"),t("place3")],cls=["","silver","bronze"],out="";
  m.prizes.forEach(function(p,i){if(p>0)out+='<div class="prize-row"><span class="rank-medal '+cls[i]+'">'+(i+1)+"</span><span>"+labels[i]+"</span><b>"+tk(p)+"</b></div>";});
  if(m.perKill>0)out+='<div class="prize-row"><span style="width:34px;display:grid;place-items:center;color:var(--red2)">'+ic("target")+"</span><span>"+t("perKill")+"</span><b>"+tk(m.perKill)+"</b></div>";
  return out;
}
function matchCard(m){
  var u=me(), joined=m.joined.indexOf(u.id)>-1, full=m.filled>=m.slots;
  var pct=Math.min(100,Math.round(m.filled/m.slots*100));
  var action="";
  if(m.status==="completed")action='<button class="btn btn-red join-btn" onclick="openResult('+m.id+')">'+t("viewResult")+"</button>";
  else if(joined)action='<button class="btn btn-ghost join-btn" onclick="go(\'mymatches\')">'+ic("check")+" "+t("joined")+"</button>";
  else if(m.status==="ongoing")action='<button class="btn btn-ghost join-btn" disabled>'+t("live")+"</button>";
  else if(full)action='<button class="btn btn-ghost join-btn" disabled>'+t("full")+"</button>";
  else action='<button class="btn btn-red join-btn" onclick="askJoin('+m.id+')">'+t("joinNow")+"</button>";
  var rank = m.status==="completed" && typeof myRank==="function" ? myRank(m) : null;
  var footLeft = m.status==="completed"
    ? '<span class="result-pills"><span class="pill pill-green">'+ic("check")+" "+t("resultPub")+"</span>"+(rank?'<span class="pill pill-gold">'+ic("crown","fill")+" "+t("rank")+" #"+rank+"</span>":"")+"</span>"
    : '<div class="progress" role="progressbar" aria-valuenow="'+m.filled+'" aria-valuemin="0" aria-valuemax="'+m.slots+'" aria-label="'+t("slots")+'"><i style="width:'+pct+'%"></i></div><p class="starts">'+ic("clock")+" "+(m.status==="ongoing"?t("live"):t("startsIn")+' <b data-countdown="'+m.start+'">'+countdown(m.start)+"</b>")+"</p>";
  var open=S.prizeOpen[m.id];
  return '<article class="match-card glass"><div class="match-banner" style="'+bannerStyle(m)+'"><span class="pill pill-red">'+(m.status==="ongoing"?'<span class="live-dot"></span>':"")+esc(m.mode)+'</span><span class="when">'+dayLabel(m.start)+" "+fmtTime(m.start)+'</span></div><div class="match-body">'+
   '<h3 class="match-title">'+esc(m.map)+'<span class="dotsep">•</span>Match #'+m.id+"</h3>"+
   '<div class="match-stats"><div class="stat"><label>'+t("entryFee")+"</label><b>"+(m.entry===0?t("free"):"Tk "+m.entry)+'</b></div><div class="stat"><label>'+t("prizePool")+"</label><b>Tk "+m.prize.toLocaleString("en-IN")+'</b></div><div class="stat"><label>'+t("perKill")+"</label><b>Tk "+m.perKill+'</b></div><div class="stat"><label>'+t("slots")+"</label><b>"+m.filled+"/"+m.slots+"</b></div></div>"+
   '<div class="match-foot"><div class="left">'+footLeft+"</div>"+action+"</div>"+
   '<button class="prize-toggle" aria-expanded="'+(!!open)+'" onclick="S.prizeOpen['+m.id+"]=!S.prizeOpen["+m.id+'];render()"><span>'+t("prizeBreak")+"</span>"+ic(open?"chevD":"chevR")+"</button>"+
   (open?'<div class="prize-rows">'+prizeRows(m)+"</div>":"")+
   "</div></article>";
}
function matchesView(){
  var cat=S.cat?catById(S.cat):null;
  var list=DB.matches.filter(function(m){return m.status===S.matchTab&&(!S.cat||m.cat===S.cat);})
    .sort(function(a,b){return S.matchTab==="completed"?b.start-a.start:a.start-b.start;});
  var tabs=["upcoming","ongoing","completed"].map(function(x){
    return '<button class="tab'+(S.matchTab===x?" on":"")+'" aria-pressed="'+(S.matchTab===x)+'" onclick="S.matchTab=\''+x+'\';render()">'+t(x)+"</button>";
  }).join("");
  return '<main class="wrap view">'+headerLogoBalance()+
   '<h1 class="page-title" style="margin-top:16px">'+t("matches")+'</h1><p class="page-sub">'+(cat?esc(cat.name)+" • ":"")+t("chooseMatch")+"</p>"+
   (S.cat?'<p style="margin-top:12px"><button class="pill pill-grey" style="min-height:36px" onclick="S.cat=null;render()">✕ '+esc(cat.name)+" — "+t("allMatches")+"</button></p>":"")+
   '<div class="tabs">'+tabs+"</div>"+
   (list.length?'<div class="grid2">'+list.map(matchCard).join("")+"</div>":'<div class="glass empty">'+ic("swords")+"<p>"+t("noMatches")+"</p></div>")+
   "</main>"+bottomNav("matches");
}
function askJoin(id){
  var m=matchById(id),u=me();
  if(m.joined.indexOf(u.id)>-1)return toast(t("alreadyJoined"));
  if(m.filled>=m.slots)return toast(t("slotFull"));
  if(bal(u)<m.entry){
    openModal("<h3>"+t("insufficient")+'</h3><p class="muted" style="line-height:1.6;margin-bottom:18px">'+esc(m.title)+" • "+t("entryFee")+" "+tk(m.entry)+" • "+t("totalBal")+" "+tk(bal(u))+'</p><button class="btn btn-red btn-block" onclick="closeModal();go(\'wallet\')">'+t("depositNow")+"</button>");
    return;
  }
  openModal("<h3>"+t("confirmJoin")+'</h3><p class="muted" style="margin-bottom:8px">'+esc(m.title)+" • "+esc(m.mode)+" • "+esc(m.map)+"</p>"+
   '<div class="kv-line"><span>'+t("entryFee")+"</span><b>"+tk(m.entry)+'</b></div><div class="kv-line"><span>'+t("prizePool")+"</span><b class=\"gold\">"+tk(m.prize)+'</b></div><div class="kv-line"><span>'+dayLabel(m.start)+" "+fmtTime(m.start)+'</span><b>'+t("startsIn")+' <span data-countdown="'+m.start+'">'+countdown(m.start)+'</span></b></div><div class="kv-line"><span>'+t("balanceAfter")+"</span><b>"+tk(bal(u)-m.entry)+"</b></div>"+
   '<div style="display:grid;grid-template-columns:1fr 1.4fr;gap:12px;margin-top:20px"><button class="btn btn-ghost" onclick="closeModal()">'+t("cancel")+'</button><button class="btn btn-red" onclick="doJoin('+m.id+',this)">'+t("confirm")+" • "+tk(m.entry)+"</button></div>");
}
function doJoin(id,btn){
  var m=matchById(id),u=me();
  if(!m||m.status!=="upcoming"||m.joined.indexOf(u.id)>-1||m.filled>=m.slots||bal(u)<m.entry)return;
  if(btn&&!busyBtn(btn,t("confirm")+"…"))return;
  ZData.call("joinMatch",{matchId:String(m.id)})
    .then(function(){return ZData.loadAll();})
    .then(function(){
      closeModal();buzz([14,40,14]);toast(t("joinSuccess"));S.myTab="upcoming";go("mymatches");
    })
    .catch(function(e){unbusyBtn(btn);toast(ZData.errText(e));});
}

/* ================= MY MATCHES ================= */
function myMatchesView(){
  var u=me();
  var mine=DB.matches.filter(function(m){return m.joined.indexOf(u.id)>-1&&m.status===S.myTab;})
    .sort(function(a,b){return S.myTab==="completed"?b.start-a.start:a.start-b.start;});
  var tabs=["upcoming","ongoing","completed"].map(function(x){
    return '<button class="tab'+(S.myTab===x?" on":"")+'" aria-pressed="'+(S.myTab===x)+'" onclick="S.myTab=\''+x+'\';render()">'+t(x)+"</button>";
  }).join("");
  var body=mine.length?mine.map(function(m){return myMatchCard(m);}).join("")
    :'<div class="glass empty">'+ic("target")+"<p>"+t("noMatches")+'</p><button class="btn btn-red" style="margin-top:16px" onclick="go(\'matches\')">'+t("joinNow")+"</button></div>";
  return '<main class="wrap view">'+headerBackTitle(t("myMatches"),"profile")+'<div class="tabs">'+tabs+"</div>"+body+"</main>"+bottomNav("matches");
}
function myMatchCard(m){
  var reveal=m.roomSent||m.start-Date.now()<=10*60e3;
  var room = m.status==="completed"
    ? '<button class="btn btn-red btn-block" style="padding:16px;border-radius:16px;font-size:17px" onclick="openResult('+m.id+')">'+t("viewResult")+"</button>"
    : '<section class="room-card glass"><div class="room-head"><span class="lock-ic">'+ic("lock")+"</span>"+t("roomDetails")+"</div>"+
      (reveal
        ? '<button class="btn btn-red btn-block" style="padding:15px;border-radius:15px" onclick="showRoom('+m.id+',this)">'+ic("lock")+" "+t("roomDetails")+'</button><p class="muted small row" style="gap:7px;margin-top:12px">'+ic("info")+" "+t("joinBefore")+"</p>"
        : '<p class="muted" style="line-height:1.65">'+ic("clock")+" "+t("roomLocked")+"</p>")+
      '</section><section class="room-card glass"><div class="room-head" style="justify-content:space-between"><span>'+t("prizeBreak")+'</span><span class="gold">'+ic("trophy")+'</span></div><div class="prize-rows" style="border:0;margin:0;padding:0">'+prizeRows(m)+'</div></section><button class="btn btn-red btn-block" style="padding:17px;border-radius:16px;font-size:18px" onclick="toast(\'Free Fire open koro, room ID diye join koro 🎮\')">'+t("openGame")+" "+ic("arrowR")+"</button>";
  return '<article style="margin-bottom:26px"><section class="joined-card glass glass-red"><div class="row"><span class="pill pill-red">'+ic("check")+" "+t("joined")+'</span><span class="starts-box"><label>'+ic("clock")+" "+(m.status==="ongoing"?t("live"):t("startsIn"))+'</label><b data-countdown="'+m.start+'">'+(m.status==="ongoing"?"LIVE":countdown(m.start))+"</b></span></div>"+
   '<h2 style="font-size:clamp(25px,6.6vw,32px);font-weight:900;margin-top:16px">'+esc(m.title)+'</h2><p class="muted" style="margin-top:5px">'+esc(m.mode)+" • "+esc(m.map)+" • "+m.slots+" Players • "+dayLabel(m.start)+" "+fmtTime(m.start)+"</p>"+
   '<div class="joined-stats"><div><span class="stat-ic">'+ic("ticket")+'</span><span><label class="muted small">'+t("entry")+"</label><br><b style=\"font-size:21px\">"+tk(m.entry)+'</b></span></div><div><span class="stat-ic gold-ic">'+ic("trophy")+'</span><span><label class="muted small">'+t("prizePool")+"</label><br><b class=\"gold\" style=\"font-size:21px\">"+tk(m.prize)+"</b></span></div></div></section>"+room+"</article>";
}
function showRoom(id,btn){
  if(btn&&!busyBtn(btn,t("roomDetails")+"…"))return;
  ZData.init()
    .then(function(){return ZData.db.collection("roomSecrets").doc(String(id)).get();})
    .then(function(doc){
      unbusyBtn(btn);
      if(!doc.exists){toast(t("roomLocked"));return;}
      var sec=doc.data();
      openModal("<h3>"+t("roomDetails")+'</h3><div style="height:8px"></div>'+
        '<div class="room-field"><div><label>'+t("roomId")+"</label><b>"+esc(sec.roomId)+'</b></div><button class="copy-btn" onclick="copyText(\''+esc(sec.roomId)+'\')" aria-label="Copy Room ID">'+ic("copy")+"</button></div>"+
        '<div class="room-field"><div><label>Password</label><b>'+esc(sec.roomPass)+'</b></div><button class="copy-btn" onclick="copyText(\''+esc(sec.roomPass)+'\')" aria-label="Copy password">'+ic("copy")+"</button></div>"+
        '<p class="muted small row" style="gap:7px">'+ic("info")+" "+t("joinBefore")+"</p>");
    })
    .catch(function(e){unbusyBtn(btn);toast(t("roomLocked"));});
}

