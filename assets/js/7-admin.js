/* ================= ADMIN ================= */
function revenueChart(){
  var days=[],labels7=[],now=new Date();
  for(var i=6;i>=0;i--){var d=new Date(now.getFullYear(),now.getMonth(),now.getDate()-i);days.push(d);labels7.push(["Sun","Mon","Tue","Wed","Thu","Fri","Sat"][d.getDay()]);}
  var totals=days.map(function(d){
    return DB.payments.filter(function(p){return p.type==="deposit"&&p.status==="approved"&&new Date(p.time).toDateString()===d.toDateString();})
      .reduce(function(sum,p){return sum+p.amount;},0);});
  var max=Math.max.apply(null,totals.concat([1]));
  var pts=totals.map(function(v){return Math.round(v/max*92);});
  var W=640,H=210,P=14;
  var xy=pts.map(function(v,i){return [P+i*(W-2*P)/(pts.length-1), H-24-(v/100)*(H-58)];});
  var line=xy.map(function(p,i){return (i?"L":"M")+p[0].toFixed(1)+" "+p[1].toFixed(1);}).join(" ");
  var area=line+" L"+(W-P)+" "+(H-24)+" L"+P+" "+(H-24)+" Z";
  var dots=xy.map(function(p){return '<circle cx="'+p[0]+'" cy="'+p[1]+'" r="4.5" fill="#fff" stroke="#ff2b3a" stroke-width="2.5"/>';}).join("");
  var labels=labels7.map(function(d,i){return '<text x="'+(P+i*(W-2*P)/6)+'" y="'+(H-4)+'" fill="#8b919e" font-size="14" text-anchor="middle">'+d+"</text>";}).join("");
  return '<svg viewBox="0 0 '+W+" "+H+'" style="width:100%;height:auto;display:block" role="img" aria-label="Revenue chart"><defs><linearGradient id="rev" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8112d" stop-opacity=".55"/><stop offset="1" stop-color="#e8112d" stop-opacity=".02"/></linearGradient></defs><path d="'+area+'" fill="url(#rev)"/><path d="'+line+'" fill="none" stroke="#ff5a66" stroke-width="3.5" stroke-linecap="round"/>'+dots+labels+"</svg>";
}
function adminDashboard(){
  var pendW=DB.payments.filter(function(p){return p.type==="withdraw"&&p.status==="pending";}).length;
  var pendD=DB.payments.filter(function(p){return p.type==="deposit"&&p.status==="pending";}).length;
  function stat(icon,label,value,delta,warn){
    return '<article class="admin-stat glass'+(warn?" warn":"")+'"><div class="top"><span class="menu-ic" style="'+(warn?"background:radial-gradient(circle at 35% 28%,rgba(255,176,46,.55),rgba(150,70,5,.55));border-color:rgba(255,176,46,.7)":"")+'">'+ic(icon)+'</span><span><label>'+label+"</label><b>"+value+"</b></span></div>"+delta+"</article>";
  }
  var quick=[["plus","Create<br>Match","amatches","#ff8a94","rgba(232,17,45,.5)"],["trophy","Add<br>Result","ausers","#ffb35c","rgba(255,150,40,.55)"],["check","Approve<br>Payment","apayments","#4ade80","rgba(34,197,94,.55)"],["users","Manage<br>Users","ausers","#93b8ff","rgba(90,130,255,.55)"]];
  return '<main class="wrap view"><div class="topbar">'+brandHTML({text:t("adminPanel"),grey:true})+
   '<button class="icon-btn" style="margin-left:auto" onclick="openNotifs()" aria-label="Notifications">'+ic("bell")+'<span class="badge">'+(pendD+pendW)+'</span></button><span class="avatar" style="width:52px;height:52px;border-color:rgba(255,90,102,.8)"><img src="assets/img/character-final-v12.webp" alt=""></span></div>'+
   '<h1 class="page-title" style="margin-top:14px">'+t("dashboard")+'</h1><p class="page-sub">Welcome back, Admin</p>'+
   '<section class="stat-grid" style="margin-top:20px">'+
   stat("users","Total Users",DB.users.filter(function(u){return u.role!=="admin";}).length.toLocaleString("en-IN"),'<span class="vs" style="margin-left:0">Registered players</span>')+
   stat("swords","Total Matches",String(DB.matches.length),'<span class="vs" style="margin-left:0">All categories</span>')+
   stat("wallet","Total Deposits",tk(DB.payments.filter(function(p){return p.type==="deposit"&&p.status==="approved";}).reduce(function(a,p){return a+p.amount;},0)),'<span class="vs" style="margin-left:0">Approved only</span>')+
   stat("clock","Pending Withdraws",String(pendW),'<button class="pill" style="margin-top:10px;background:rgba(120,40,5,.55);border:1px solid rgba(255,150,70,.7);color:#ffd9b3;min-height:36px" onclick="S.adminPayTab=\'withdraw\';go(\'apayments\')">Action Needed ›</button>',true)+
   "</section>"+
   '<section class="chart-card glass"><div class="row"><div class="grow"><h3 style="font-size:19px;font-weight:900">Revenue Overview</h3><p class="muted small">Last 7 days</p></div><span class="pill pill-grey" style="text-transform:none;font-size:13px;padding:8px 14px">Last 7 days '+ic("chevD")+'</span></div><p style="margin:14px 0 6px"><b style="font-size:36px;font-weight:900">'+tk(DB.payments.filter(function(p){return p.type==="deposit"&&p.status==="approved"&&p.time>Date.now()-7*864e5;}).reduce(function(a,p){return a+p.amount;},0))+'</b> <span class="muted">approved deposits</span></p>'+(DB.payments.some(function(p){return p.type==="deposit"&&p.status==="approved";})?revenueChart():'<div class="empty" style="padding:22px">'+ic("wallet")+"<p>No approved deposits yet</p></div>")+"</section>"+
   '<h2 class="sec-title" style="margin-left:0">Quick Actions</h2><section class="quick-grid">'+quick.map(function(q){
     return '<button class="quick glass" onclick="go(\''+q[2]+'\')"><span class="qic" style="color:'+q[3]+";border-color:"+q[4]+";background:rgba(0,0,0,.3)\">"+ic(q[0])+"</span>"+q[1]+"</button>";
   }).join("")+"</section>"+
   '<h2 class="sec-title" style="margin-left:0">Recent Activity<span class="small" style="margin-left:auto"><button class="red" style="font-weight:800;min-height:36px" onclick="go(\'apayments\')">Payments ›</button></span></h2><section class="activity glass">'+(DB.activity.map(function(a){
     var col=a.color==="green"?"plus":a.color==="blue"?"pend":"minus";
     return '<div class="act-row"><span class="tx-ic '+col+'">'+ic(a.icon)+'</span><div><h4>'+esc(a.title)+"</h4><p>"+esc(a.sub)+"</p></div><time>"+ago(a.time)+"</time></div>";
   }).join("")||'<div class="empty">'+ic("history")+"<p>No activity yet</p></div>")+"</section>"+
   '<button class="btn btn-outline btn-block" style="margin-top:20px;padding:15px" onclick="doLogout()">'+ic("logout")+" "+t("logout")+"</button></main>"+adminNav("dashboard");
}
function adminMatches(){
  var tabs=[["ongoing","Live"],["upcoming","Upcoming"],["completed","Completed"],["draft","Drafts"]].map(function(x){
    return '<button class="'+(S.adminMatchTab===x[0]?"on":"")+'" onclick="S.adminMatchTab=\''+x[0]+'\';render()">'+x[1]+"</button>";
  }).join("");
  var list=DB.matches.filter(function(m){return m.status===S.adminMatchTab;}).sort(function(a,b){return a.start-b.start;});
  var cards=list.map(function(m){
    var pct=Math.round(m.filled/m.slots*100);
    return '<article class="admin-match glass"><div class="row"><span class="pill '+(m.status==="ongoing"?"pill-red":m.status==="completed"?"pill-green":m.status==="draft"?"pill-grey":"pill-gold")+'">'+(m.status==="ongoing"?'<span class="live-dot"></span>LIVE':m.status.toUpperCase())+'</span><h3 class="grow">'+esc(m.title)+" #"+m.id+'</h3><button class="icon-btn" style="width:44px;height:44px" onclick="matchMenu('+m.id+')" aria-label="Match options">'+ic("dots")+"</button></div>"+
     '<div class="kv-grid"><span class="kv"><span class="kv-ic">'+ic("pin")+"</span>Map: <b>"+esc(m.map)+'</b></span><span class="kv"><span class="kv-ic">'+ic("clock")+"</span>Time: <b>"+fmtTime(m.start)+'</b></span><span class="kv"><span class="kv-ic">'+ic("ticket")+"</span>Entry Fee: <b>"+tk(m.entry)+'</b></span><span class="kv"><span class="kv-ic">'+ic("trophy")+'</span>Prize Pool: <b class="gold">'+tk(m.prize)+'</b></span></div>'+
     '<div class="row" style="margin-bottom:10px"><span class="kv"><span class="kv-ic">'+ic("users")+"</span>Slots: <b>"+m.filled+"/"+m.slots+' Joined</b></span><b class="red" style="margin-left:auto">'+pct+'%</b></div><div class="progress"><i style="width:'+pct+'%"></i></div>'+
     (m.status==="draft"
       ? '<button class="btn btn-red btn-block" style="padding:15px;margin-top:16px;border-radius:15px" onclick="publishDraft('+m.id+')">'+ic("send")+' Publish Match</button>'
       : m.status!=="completed"
       ? '<div class="form-grid" style="margin-top:16px"><div class="field" style="margin:0"><label>Room ID</label><div class="inp box"><input id="room-id-'+m.id+'" value="'+esc(m.roomId)+'" placeholder="8392014"></div></div><div class="field" style="margin:0"><label>Room Password</label><div class="inp box"><input id="room-pass-'+m.id+'" value="'+esc(m.roomPass)+'" placeholder="ztour88"></div></div></div><button class="btn btn-red btn-block" style="padding:15px;margin-top:15px;border-radius:15px" onclick="sendRoom('+m.id+')">'+ic("send")+" Send Room Details</button>"
       : '<button class="btn btn-red btn-block" style="padding:15px;margin-top:16px;border-radius:15px" onclick="S.resultMatch='+m.id+';go(\'ausers\')">Publish Result ›</button>')+
     "</article>";
  }).join("");
  var e=S.editMatch?matchById(S.editMatch):null;
  var catOpts=DB.categories.map(function(c){return '<option value="'+c.id+'"'+(e&&e.cat===c.id?" selected":"")+">"+esc(c.name)+"</option>";}).join("");
  var form='<section class="form-card glass" id="match-form"><h3>'+(e?"Edit Match #"+e.id:"Create Match")+'<span class="lock-ic" style="margin-left:auto">'+ic("edit")+"</span></h3>"+
   fieldHTML("Match Title","doc","mf-title","Solo Battle Royale","text",e?e.title:"")+
   '<div class="form-grid"><div class="field"><label>Category</label><div class="inp box"><select id="mf-cat">'+catOpts+'</select></div></div><div class="field"><label>Mode</label><div class="inp box"><select id="mf-mode">'+["Solo","Duo","Squad"].map(function(x){return '<option'+(e&&e.mode===x?" selected":"")+">"+x+"</option>";}).join("")+"</select></div></div></div>"+
   '<div class="form-grid"><div class="field"><label>Map</label><div class="inp box"><select id="mf-map">'+["Bermuda","Purgatory","Kalahari"].map(function(x){return '<option'+(e&&e.map===x?" selected":"")+">"+x+"</option>";}).join("")+'</select></div></div>'+fieldHTML("Total Slots","users","mf-slots","48","number",e?e.slots:48)+"</div>"+
   '<div class="form-grid">'+fieldHTML("Entry Fee ৳","ticket","mf-entry","20","number",e?e.entry:20)+fieldHTML("Prize Pool ৳","trophy","mf-prize","1,000","number",e?e.prize:1000)+"</div>"+
   '<div class="form-grid">'+fieldHTML("Per Kill ৳","target","mf-perkill","10","number",e?e.perKill:10)+fieldHTML("Starts in (hours)","clock","mf-hours","2","number",2)+"</div>"+
   '<div style="display:grid;grid-template-columns:1fr 1.3fr;gap:13px"><button class="btn btn-ghost" style="padding:15px" onclick="saveMatch(true)">'+ic("save")+' Save Draft</button><button class="btn btn-red" style="padding:15px" onclick="saveMatch(false)">'+(e?"Save Changes":"Publish Match")+"</button></div>"+
   (e?'<button class="btn btn-darkred btn-block" style="margin-top:12px" onclick="S.editMatch=null;render()">Cancel Edit</button>':"")+"</section>";
  return '<main class="wrap view"><div class="topbar">'+backBtn("dashboard")+'<div class="grow"><h1 style="font-size:clamp(26px,6.6vw,34px);font-weight:900">Manage Matches</h1><p class="muted">Create & control tournaments</p></div><button class="btn btn-red" style="padding:11px 20px;border-radius:999px" onclick="document.getElementById(\'match-form\').scrollIntoView({behavior:\'smooth\'})">'+ic("plus")+" New</button></div>"+
   '<div class="seg">'+tabs+"</div>"+(cards||'<div class="glass empty">'+ic("swords")+"<p>No matches</p></div>")+form+"</main>"+adminNav("amatches");
}
function matchMenu(id){
  var m=matchById(id);
  openModal("<h3>"+esc(m.title)+" #"+m.id+'</h3><p class="muted" style="margin-bottom:16px">'+esc(m.mode)+" • "+esc(m.map)+" • "+m.filled+"/"+m.slots+" joined</p>"+
   '<button class="btn btn-ghost btn-block" style="margin-bottom:11px" onclick="closeModal();S.editMatch='+id+';render();setTimeout(function(){document.getElementById(\'match-form\').scrollIntoView({behavior:\'smooth\'})},60)">'+ic("edit")+' Edit Match</button>'+
   (m.status!=="completed"?'<button class="btn btn-ghost btn-block" style="margin-bottom:11px" onclick="closeModal();S.resultMatch='+id+';go(\'ausers\')">'+ic("trophy")+" Publish Result</button>":"")+
   '<button class="btn btn-darkred btn-block" onclick="deleteMatch('+id+')">'+ic("trash")+" Delete Match</button>");
}
function publishDraft(id){var m=matchById(id);if(!m)return;m.status="upcoming";ZData.saveMatch(m);ZData.logActivity("swords","red","Match #"+m.id+" published",m.title);S.adminMatchTab="upcoming";toast("✓ Match published — players can join now");render();}
function deleteMatch(id){
  var m=matchById(id);
  openModal("<h3>Delete match #"+id+'?</h3><p class="muted" style="line-height:1.6;margin-bottom:18px">'+esc(m?m.title:"")+" — joined players will lose this match.</p>"+
   '<div style="display:grid;grid-template-columns:1fr 1.2fr;gap:12px"><button class="btn btn-ghost" onclick="closeModal()">'+t("cancel")+'</button><button class="btn btn-red" onclick="confirmDeleteMatch('+id+')">'+ic("trash")+" Delete</button></div>");
}
function confirmDeleteMatch(id){DB.matches=DB.matches.filter(function(m){return m.id!==id;});ZData.removeMatch(id);closeModal();toast("Match deleted");render();}
function sendRoom(id){
  var m=matchById(id);
  m.roomId=document.getElementById("room-id-"+id).value.trim();
  m.roomPass=document.getElementById("room-pass-"+id).value.trim();
  if(!m.roomId||!m.roomPass)return toast("Room ID & password dao age");
  m.roomSent=true;
  ZData.saveRoomSecret(m);
  ZData.saveMatch(m);
  var notif={id:"n"+Date.now(),title:"Room ID ready",body:m.title+" room details are in My Matches.",time:Date.now()};
  DB.notifs.unshift(notif);ZData.saveNotif(notif);
  toast("✓ Room details sent to joined players");render();
}
function saveMatch(draft){
  var g=function(id){return document.getElementById(id).value;};
  var title=g("mf-title").trim();if(!title){toast("Match title dao");markInvalid("mf-title");return;}
  var entry=Math.floor(Number(g("mf-entry"))),prize=Math.floor(Number(g("mf-prize"))),
      perKill=Math.floor(Number(g("mf-perkill"))),slots=Math.floor(Number(g("mf-slots"))),
      hours=Number(g("mf-hours"));
  if(!(entry>=0)||!(prize>=0)||!(perKill>=0)){toast("Entry / prize / per-kill cannot be negative");return;}
  if(!(slots>=2&&slots<=200)){toast("Slots must be between 2 and 200");markInvalid("mf-slots");return;}
  if(!draft&&!(hours>0)){toast("Start time must be in the future");markInvalid("mf-hours");return;}
  var data={cat:g("mf-cat"),title:title,mode:g("mf-mode"),map:g("mf-map"),slots:slots,entry:entry,prize:prize,perKill:perKill,
    prizes:[Math.round(prize*.45),Math.round(prize*.27),Math.round(prize*.16)]};
  if(S.editMatch){
    var m=matchById(S.editMatch);Object.assign(m,data);
    if(draft)m.status="draft";else if(m.status==="draft")m.status="upcoming";
    if(hours>0&&m.status!=="completed")m.start=Date.now()+hours*3600e3;
    ZData.saveMatch(m);S.editMatch=null;toast("✓ Match updated");
  }else{
    var id=DB.matches.length?Math.max.apply(null,DB.matches.map(function(m){return m.id;}))+1:1001;
    var nm=Object.assign({id:id,start:Date.now()+(hours>0?hours:2)*3600e3,filled:0,status:draft?"draft":"upcoming",roomId:"",roomPass:"",roomSent:false,joined:[]},data);
    DB.matches.push(nm);ZData.saveMatch(nm);
    if(!draft)ZData.logActivity("swords","red","Match #"+id+" published",title);
    S.adminMatchTab=draft?"draft":"upcoming";toast(draft?"✓ Draft saved":"✓ Match published — players can join now");
  }
  buzz(12);render();
}
function adminUsers(){
  var q=S.userSearch.toLowerCase();
  var players=DB.users.filter(function(u){return u.role==="player";});
  if(S.adminUserTab==="banned")players=players.filter(function(u){return u.banned;});
  if(S.adminUserTab==="winners")players=players.filter(function(u){return u.winnings>0;}).sort(function(a,b){return b.winnings-a.winnings;});
  if(q)players=players.filter(function(u){return (u.first+" "+u.last+" "+u.username+" "+u.uid).toLowerCase().indexOf(q)>-1;});
  var hues=["linear-gradient(150deg,#a30d22,#4d0812)","linear-gradient(150deg,#2b3a8c,#141a4d)","linear-gradient(150deg,#8c2b12,#3d1408)","linear-gradient(150deg,#0d5e4d,#083d2b)","linear-gradient(150deg,#5e1f6e,#2b0a3d)"];
  var rows=players.map(function(u,i){
    var initials=((u.first[0]||"")+(u.last[0]||"")).toUpperCase();
    return '<button class="user-row glass'+(S.selUser===u.id?" sel":"")+'" onclick="S.selUser=\''+u.id+'\';render()"><span class="init-ava" style="background:'+hues[i%hues.length]+'">'+initials+'</span><span class="grow"><h4>'+esc(u.first+" "+u.last)+"</h4><p>UID "+esc(u.uid)+"</p><p>Balance <b>"+tk(bal(u))+'</b></p></span><span class="pill '+(u.banned?"pill-red":"pill-green")+'">'+(u.banned?"⊘ Banned":"● Active")+'</span><span class="chev" style="color:var(--faint)">'+ic("chevR")+"</span></button>";
  }).join("");
  var sel=userById(S.selUser)||players[0];if(sel)S.selUser=sel.id;
  var adjust=sel?'<h2 class="sec-title" style="margin-left:0">Adjust Balance — <span class="muted" style="font-weight:600">'+esc(sel.first+" "+sel.last)+'</span></h2><section class="form-card glass"><div class="inp box" style="margin-bottom:14px"><span class="gold" style="font-weight:900;font-size:22px">৳</span><input id="adj-amt" type="number" value="500" style="font-size:26px;font-weight:900"><span class="faint">BDT</span></div>'+
   fieldHTML("Reason (log)","doc","adj-reason","e.g. prize correction")+
   '<div style="display:grid;grid-template-columns:1fr 1fr;gap:13px"><button class="btn btn-green" style="padding:15px" onclick="adjustBalance(1,this)">'+ic("plus")+' Add</button><button class="btn btn-darkred" style="padding:15px" onclick="adjustBalance(-1,this)">'+ic("minus")+' Deduct</button></div>'+
   '<div class="row" style="margin-top:18px"><span class="menu-ic">'+ic("ban")+'</span><div class="grow"><b>Ban User</b><p class="muted small">Restrict this user from tournaments</p></div><button class="switch'+(sel.banned?" on":"")+'" onclick="toggleBan()" aria-label="Ban user" role="switch" aria-checked="'+(!!sel.banned)+'"></button></div></section>':"";
  var pubMatches=DB.matches.filter(function(m){return m.status!=="upcoming";});
  var pm=matchById(S.resultMatch)||pubMatches[0];
  var playerList=DB.users.filter(function(u){return u.role==="player"&&!u.banned;});
  function userOpts(selIdx){return playerList.map(function(u,i){return '<option value="'+u.id+'"'+(i===selIdx?" selected":"")+">"+esc(u.username)+"</option>";}).join("");}
  var publish=(pm&&playerList.length>=3)?'<h2 class="sec-title" style="margin-left:0">Publish Results — <span class="muted" style="font-weight:600">Match #'+pm.id+'</span><span class="pill pill-gold" style="margin-left:auto;text-transform:none">'+ic("trophy")+" Match #"+pm.id+'</span></h2><section class="form-card glass">'+
   '<div class="field"><label>Match</label><div class="inp box"><select onchange="S.resultMatch=Number(this.value);render()">'+pubMatches.map(function(m){return '<option value="'+m.id+'"'+(m.id===pm.id?" selected":"")+">#"+m.id+" "+esc(m.title)+" ("+m.status+")</option>";}).join("")+"</select></div></div>"+
   [1,2,3].map(function(r){
     return '<div class="form-grid"><div class="field"><label>'+["","1st","2nd","3rd"][r]+" Place — "+tk(pm.prizes[r-1]||0)+'</label><div class="inp box"><select id="win-'+r+'">'+userOpts(r-1)+'</select></div></div>'+fieldHTML("Kills","target","kills-"+r,"0","number",0)+"</div>";
   }).join("")+
   '<button class="btn btn-red btn-block" style="padding:16px;font-size:17px;border-radius:15px" onclick="publishResult(this)">'+ic("mega")+" Publish Result "+ic("chevR")+"</button></section>":"";
  return '<main class="wrap view"><div class="topbar">'+backBtn("dashboard")+'<div class="grow"><h1 style="font-size:clamp(26px,6.6vw,34px);font-weight:900">Users & Results</h1><p class="muted">Manage players and winners</p></div>'+bellBtn().replace("margin-left:auto","")+"</div>"+
   '<div class="inp" style="border-radius:16px;margin-top:16px;padding-left:16px"><span class="muted">'+ic("search")+'</span><input id="user-search" placeholder="Search by name, phone or UID" value="'+esc(S.userSearch)+'" oninput="userSearchInput(this)"><span class="lock-ic" style="background:rgba(255,255,255,.06);border-color:var(--brd2);color:var(--muted)">'+ic("sliders")+"</span></div>"+
   '<div class="seg">'+[["all","All Users"],["winners","Winners"],["banned","Banned"]].map(function(x){
     return '<button class="'+(S.adminUserTab===x[0]?"on":"")+'" onclick="S.adminUserTab=\''+x[0]+'\';render()">'+x[1]+"</button>";
   }).join("")+"</div>"+(rows||'<div class="glass empty">'+ic("users")+"<p>No users found</p></div>")+adjust+publish+"</main>"+adminNav("ausers");
}
var _searchTimer=null;
function userSearchInput(el){
  S.userSearch=el.value;
  clearTimeout(_searchTimer);
  _searchTimer=setTimeout(function(){
    render();
    var n=document.getElementById("user-search");
    if(n){n.focus();try{n.setSelectionRange(n.value.length,n.value.length);}catch(e){}}
  },220);
}
function adjustBalance(dir,btn){
  var u=userById(S.selUser),amt=Math.abs(Math.floor(Number(document.getElementById("adj-amt").value)||0));
  var reason=document.getElementById("adj-reason").value.trim();
  if(!u||!amt)return toast("Amount dao");
  if(!reason){toast("Reason dao — audit log-e thakbe");markInvalid("adj-reason");return;}
  if(btn&&!busyBtn(btn,"…"))return;
  ZData.call("adjustBalance",{uid:u.id,amount:dir*amt,reason:reason})
    .then(function(){return ZData.loadAll();})
    .then(function(){toast("✓ "+u.username+" balance "+(dir>0?"+":"−")+tk(amt));render();})
    .catch(function(e){unbusyBtn(btn);toast(ZData.errText(e));});
}
function toggleBan(){
  var u=userById(S.selUser);if(!u)return;
  var next=!u.banned;
  ZData.call("setBan",{uid:u.id,banned:next})
    .then(function(){u.banned=next;toast(next?"⊘ "+u.username+" banned":"✓ "+u.username+" unbanned");render();})
    .catch(function(e){toast(ZData.errText(e));});
}
function publishResult(btn){
  var m=matchById(S.resultMatch);if(!m)return;
  if(DB.results[m.id]&&DB.results[m.id].length)return toast(t("alreadyPub"));
  var picks=[1,2,3].map(function(r){
    return {uid:document.getElementById("win-"+r).value,
            kills:Math.max(0,Math.floor(Number(document.getElementById("kills-"+r).value)||0))};
  });
  if(new Set(picks.map(function(x){return x.uid;})).size!==3)
    return toast("Ekjon player-ke ekbar-i select koro");
  if(btn&&!busyBtn(btn,"Publish…"))return;
  ZData.call("publishResult",{matchId:String(m.id),picks:picks})
    .then(function(){return ZData.loadAll();})
    .then(function(){buzz([14,40,14]);toast("✓ Result published — prize credited to winners");render();})
    .catch(function(e){unbusyBtn(btn);toast(ZData.errText(e));});
}
function adminPayments(){
  var pendD=DB.payments.filter(function(p){return p.type==="deposit"&&p.status==="pending";});
  var pendW=DB.payments.filter(function(p){return p.type==="withdraw"&&p.status==="pending";});
  var sum=function(list){return list.reduce(function(s,p){return s+p.amount;},0);};
  var list;
  if(S.adminPayTab==="history")list=DB.payments.filter(function(p){return p.status!=="pending";});
  else list=DB.payments.filter(function(p){return p.type===S.adminPayTab&&p.status==="pending";});
  var cards=list.map(function(p){
    var u=userById(p.userId);
    return '<article class="pay-card glass"><div class="pay-head"><span class="pay-brand '+p.method+'">'+(p.method==="bkash"?"bKash":"Nagad")+'</span><div class="grow"><h4>'+esc(u?u.first+" "+u.last:"Player")+'</h4><p class="meta">'+ic("phone")+" "+esc(p.number)+"</p>"+(p.trx?'<p class="meta">'+ic("link")+" TrxID: "+esc(p.trx)+"</p>":"")+'<p class="meta">'+(p.type==="deposit"?t("deposit"):t("withdraw"))+" • "+t(p.status)+'</p></div><div class="pay-amt"><b>'+tk(p.amount)+"</b><span>"+ic("clock")+" "+ago(p.time)+"</span></div></div>"+
     (p.status==="pending"?'<div class="pay-actions"><button class="btn btn-green" onclick="decidePayment(\''+p.id+'\',true)">'+ic("check")+' Approve</button><button class="btn btn-darkred" onclick="decidePayment(\''+p.id+'\',false)">'+ic("x")+" Reject</button></div>":"")+
     "</article>";
  }).join("");
  return '<main class="wrap view"><div class="topbar">'+backBtn("dashboard")+'<div class="grow"><h1 style="font-size:clamp(28px,7vw,36px);font-weight:900">Payments</h1><p class="muted">Deposits & withdraws</p></div>'+bellBtn().replace("margin-left:auto","")+"</div>"+
   '<section class="stat-grid" style="margin-top:18px"><article class="admin-stat glass" style="border-color:rgba(255,196,64,.55)"><div class="top"><span class="menu-ic" style="background:radial-gradient(circle at 35% 28%,rgba(255,176,46,.55),rgba(150,70,5,.55));border-color:rgba(255,176,46,.7)">'+ic("clock")+'</span><span><label>Pending Deposits</label><b>'+pendD.length+'</b></span></div><p class="gold" style="font-weight:900;font-size:19px;margin-top:10px">'+tk(sum(pendD))+'</p></article>'+
   '<article class="admin-stat glass warn"><div class="top"><span class="menu-ic">'+ic("wallet")+'</span><span><label>Pending Withdraws</label><b>'+pendW.length+'</b></span></div><p style="color:#ff8a5c;font-weight:900;font-size:19px;margin-top:10px">'+tk(sum(pendW))+"</p></article></section>"+
   '<div class="seg">'+[["deposit","down","Deposits"],["withdraw","up","Withdraws"],["history","history","History"]].map(function(x){
     return '<button class="'+(S.adminPayTab===x[0]?"on":"")+'" onclick="S.adminPayTab=\''+x[0]+'\';render()">'+ic(x[1])+" "+x[2]+"</button>";
   }).join("")+"</div>"+
   (cards||'<div class="glass empty">'+ic("check")+"<p>Nothing pending here 🎉</p></div>")+
   '<p style="text-align:center;margin-top:8px"><span class="pill pill-grey" style="text-transform:none;font-size:13.5px;padding:10px 18px">'+ic("shield")+" Verify TrxID before approving</span></p></main>"+adminNav("apayments");
}
function decidePayment(id,approve,btn){
  var p=DB.payments.find(function(x){return x.id===id;});if(!p||p.status!=="pending")return;
  if(btn&&!busyBtn(btn,"…"))return;
  ZData.call("decidePayment",{paymentId:String(id),approve:!!approve})
    .then(function(){return ZData.loadAll();})
    .then(function(){buzz(12);toast(approve?"✓ Approved — balance updated":"✕ Rejected");render();})
    .catch(function(e){unbusyBtn(btn);toast(ZData.errText(e));});
}
function adminSettings(){
  var cats=DB.categories.map(function(c){
    return '<div class="act-row"><span class="cat-art" style="width:46px;height:46px;border-radius:13px"><img src="assets/img/cat-'+c.id+'.jpg" alt="" loading="lazy"></span><div class="grow"><h4>'+esc(c.name)+"</h4><p>"+esc(c.sub)+'</p></div><button class="switch'+(!c.hidden?" on":"")+'" onclick="toggleCat(\''+c.id+'\')" aria-label="Toggle category" role="switch" aria-checked="'+(!c.hidden)+'"></button></div>';
  }).join("");
  return '<main class="wrap view"><div class="topbar">'+backBtn("dashboard")+'<div class="grow"><h1 style="font-size:clamp(28px,7vw,36px);font-weight:900">'+t("settings")+'</h1><p class="muted">Notices, categories & payment numbers</p></div></div>'+
   '<h2 class="sec-title" style="margin-left:0">Notice Board</h2><section class="form-card glass"><textarea class="inp-ta" id="notice-text" placeholder="New notice for Home page..."></textarea><button class="btn btn-red btn-block" style="padding:15px;margin-top:14px" onclick="addNotice()">'+ic("mega")+' Publish Notice</button>'+
   DB.notices.map(function(n,i){return '<div class="act-row"><span class="tx-ic pend">'+ic("mega")+'</span><p class="grow" style="color:var(--ink)">'+esc(n.text)+'</p><button class="icon-btn" style="width:42px;height:42px" onclick="delNotice('+i+')" aria-label="Delete notice">'+ic("trash")+"</button></div>";}).join("")+"</section>"+
   '<h2 class="sec-title" style="margin-left:0">Payment Numbers</h2><section class="form-card glass">'+
   fieldHTML("bKash Send Money number","phone","set-bkash","","text",DB.payNumbers.bkash)+
   fieldHTML("Nagad Send Money number","phone","set-nagad","","text",DB.payNumbers.nagad)+
   '<button class="btn btn-red btn-block" style="padding:15px" onclick="savePayNumbers()">'+t("save")+"</button></section>"+
   '<h2 class="sec-title" style="margin-left:0">Categories</h2><section class="activity glass">'+cats+"</section>"+
   '<button class="btn btn-red btn-block" style="padding:17px;font-size:18px;border-radius:17px;margin-top:22px" onclick="doLogout()">'+t("logout")+"</button></main>"+adminNav("asettings");
}
function addNotice(){
  var txt=document.getElementById("notice-text").value.trim();if(!txt)return toast("Notice lekho age");
  var n={id:"n"+Date.now(),text:txt,time:Date.now()};DB.notices.unshift(n);ZData.saveNotice(n);toast("✓ Notice published on Home");render();
}
function delNotice(i){var n=DB.notices.splice(i,1)[0];if(n&&n.id)ZData.removeNotice(n.id);render();}
function savePayNumbers(){
  var b=document.getElementById("set-bkash").value.trim(),n=document.getElementById("set-nagad").value.trim();
  if(b&&!normPhone(b)){toast(t("badPhone"));markInvalid("set-bkash");return;}
  if(n&&!normPhone(n)){toast(t("badPhone"));markInvalid("set-nagad");return;}
  if(b)DB.payNumbers.bkash=normPhone(b);
  if(n)DB.payNumbers.nagad=normPhone(n);
  ZData.saveSettings();toast("✓ Payment numbers saved");render();
}
function toggleCat(id){var c=catById(id);c.hidden=!c.hidden;ZData.saveSettings();render();}

