/* ================= WALLET ================= */
function walletView(){
  var u=me();
  var amts=[50,100,200,500,1000,5000].map(function(a){
    return '<button class="amt'+(S.walletAmt===a?" on":"")+'" aria-pressed="'+(S.walletAmt===a)+'" onclick="S.walletAmt='+a+';render()">'+tk(a)+"</button>";
  }).join("");
  function method(id,name){
    return '<button class="pay-method'+(S.walletMethod===id?" on":"")+'" aria-pressed="'+(S.walletMethod===id)+'" onclick="S.walletMethod=\''+id+'\';render()"><span class="pay-logo '+id+'">'+(id==="bkash"?"b":"N")+'</span><span><h4>'+name+'</h4><p>Mobile Banking</p></span><span class="radio-dot">'+ic("check")+"</span></button>";
  }
  /* Deposits and withdraws are already listed from payments, so skip their log copies. */
  var myTx=DB.txs.filter(function(x){return x.userId===u.id&&!/^(Deposit|Withdraw) via /.test(x.label);});
  var myPay=DB.payments.filter(function(p){return p.userId===u.id;}).map(function(p){
    return {id:p.id,label:(p.type==="deposit"?t("deposit"):t("withdraw"))+" via "+(p.method==="bkash"?"bKash":"Nagad"),amount:p.type==="deposit"?p.amount:-p.amount,time:p.time,kind:p.type,status:p.status};
  });
  var all=myPay.concat(myTx).sort(function(a,b){return b.time-a.time;});
  if(S.txFilter!=="all")all=all.filter(function(x){return x.kind===S.txFilter;});
  var txHTML=all.length?all.map(function(x){
    var cls=x.status==="pending"?"pend":(x.amount>=0?"plus":"minus");
    var icon=x.status==="pending"?"clock":(x.kind==="win"?"trophy":(x.amount>=0?"down":"target"));
    var status=x.status?' <span class="pill '+(x.status==="pending"?"pill-gold":x.status==="approved"?"pill-green":"pill-red")+'" style="font-size:10px;padding:3px 8px">'+t(x.status)+"</span>":"";
    return '<div class="tx-row glass"><span class="tx-ic '+cls+'">'+ic(icon)+'</span><div><h4>'+esc(DB.lang==="bn"&&x.labelBn?x.labelBn:x.label)+status+'</h4><p>'+dayLabel(x.time)+" • "+fmtTime(x.time)+'</p></div><span class="tx-amt '+(x.amount>=0?"green":"red")+'">'+(x.amount>=0?"+":"−")+tk(Math.abs(x.amount))+"</span></div>";
  }).join(""):'<div class="glass empty">'+ic("wallet")+"<p>"+t("noTx")+"</p></div>";
  var filters=[["all",t("all")],["deposit",t("deposits")],["withdraw",t("withdrawals")]].map(function(f){
    return '<button class="tab'+(S.txFilter===f[0]?" on":"")+'" style="min-width:80px;padding:10px" onclick="S.txFilter=\''+f[0]+'\';render()">'+f[1]+"</button>";
  }).join("");
  return '<main class="wrap view"><div class="topbar">'+backBtn("home")+'<h1 style="font-size:clamp(30px,7.5vw,38px);font-weight:900;margin:0 auto">'+t("wallet")+"</h1>"+bellBtn().replace("margin-left:auto","")+"</div>"+
   '<section class="balance-card glass glass-red" style="margin-top:14px"><p class="lbl">'+t("totalBal")+" "+ic("wallet")+'</p><p class="balance-big" data-countup="'+bal(u)+'">'+tk(bal(u))+'</p><div class="balance-split"><div class="split-box"><span class="stat-ic">'+ic("wallet")+'</span><span><label>'+t("deposit")+"</label><b>"+tk(u.dep)+'</b></span></div><div class="split-box"><span class="stat-ic gold-ic">'+ic("trophy")+'</span><span><label>'+t("winning")+"</label><b>"+tk(u.win)+"</b></span></div></div></section>"+
   '<h2 class="sec-title" style="margin-left:0">'+t("addMoney")+'</h2><section class="glass" style="padding:19px"><div class="amount-grid">'+amts+"</div>"+
   '<div class="field" style="margin:16px 0 0"><label for="custom-amt" class="sr-only">'+t("customAmt")+'</label><div class="inp box"><span class="gold" style="font-weight:900;font-size:19px">৳</span><input id="custom-amt" type="number" inputmode="numeric" min="10" max="50000" step="1" placeholder="'+t("customAmt")+'" value="'+([50,100,200,500,1000,5000].indexOf(S.walletAmt)>-1?"":S.walletAmt)+'" oninput="customAmtInput(this)"></div><p class="field-hint">'+t("minMax")+'</p></div>'+
   '<div class="pay-methods">'+method("bkash","bKash")+method("nagad","Nagad")+"</div>"+
   '<div class="wallet-actions"><button class="btn btn-red" onclick="openDeposit()">'+t("deposit")+'</button><button class="btn btn-outline" onclick="openWithdraw()">'+t("withdraw")+"</button></div></section>"+
   '<h2 class="sec-title" style="margin-left:0">'+t("txHistory")+'</h2><div class="tabs" style="margin-top:0">'+filters+"</div>"+txHTML+"</main>"+bottomNav("wallet");
}
function customAmtInput(el){S.walletAmt=Math.floor(Number(el.value)||0);document.querySelectorAll(".amt.on").forEach(function(b){b.classList.remove("on");b.setAttribute("aria-pressed","false");});}
function openDeposit(){
  var amt=Math.floor(Number(S.walletAmt)||0);S.walletAmt=amt;
  if(amt<10||amt>50000){toast(t("amtRange"));markInvalid("custom-amt");return;}
  var method=S.walletMethod,name=method==="bkash"?"bKash":"Nagad";
  openModal("<h3>"+t("deposit")+" "+tk(amt)+" — "+name+'</h3><p class="muted" style="line-height:1.6;margin-bottom:16px">'+t("sendMoneyTo")+':</p><div class="room-field"><div><label>'+name+' Send Money</label><b>'+esc(DB.payNumbers[method])+'</b></div><button class="copy-btn" onclick="copyText(\''+esc(DB.payNumbers[method])+'\')">'+ic("copy")+"</button></div>"+
   fieldHTML(t("trxId"),"link","dep-trx",t("enterTrx"))+
   fieldHTML(t("yourNumber"),"phone","dep-num","01XXXXXXXXX")+
   '<button class="btn btn-red btn-block" style="padding:16px" onclick="submitDeposit(this)">'+t("submitDeposit")+"</button>");
}
function submitDeposit(btn){
  var trx=document.getElementById("dep-trx").value.trim().toUpperCase().replace(/[^A-Z0-9]/g,"");
  var num=normPhone(document.getElementById("dep-num").value);
  if(!/^[A-Z0-9]{6,20}$/.test(trx)){toast(t("badTrx"));markInvalid("dep-trx");return;}
  if(!num){toast(t("badPhone"));markInvalid("dep-num");return;}
  if(DB.payments.some(function(p){return p.trx&&p.trx.toUpperCase()===trx;})){toast(t("dupTrx"));markInvalid("dep-trx");return;}
  if(btn&&!busyBtn(btn,t("submitDeposit")+"…"))return;
  setTimeout(function(){
    var pay={userId:me().id,type:"deposit",method:S.walletMethod,amount:Math.floor(Number(S.walletAmt)),number:num,trx:trx};
    ZData.createPaymentRequest(pay).then(function(){return ZData.loadAll();})
      .then(function(){closeModal();buzz(14);toast(t("depSubmitted"));render();})
      .catch(function(e){unbusyBtn(btn);toast(ZData.errText(e));});
  },520);
}
function switchWithdrawMethod(m){S.walletMethod=m;var a=document.getElementById("wd-amt"),n=document.getElementById("wd-num");openWithdraw(a?a.value:"",n?n.value:"");}
function openWithdraw(keepAmt,keepNum){
  var u=me();
  openModal("<h3>"+t("withdraw")+'</h3><p class="muted" style="margin-bottom:16px">'+t("winning")+": <b class=\"gold\">"+tk(u.win)+"</b> • "+t("minWithdraw")+"</p>"+
   fieldHTML(t("withdrawAmt"),"wallet","wd-amt","100","number",keepAmt||"")+
   '<div class="pay-methods" style="margin:0 0 16px"><button class="pay-method'+(S.walletMethod==="bkash"?" on":"")+'" onclick="switchWithdrawMethod(\'bkash\')"><span class="pay-logo bkash">b</span><span><h4>bKash</h4><p>Mobile Banking</p></span><span class="radio-dot">'+ic("check")+'</span></button><button class="pay-method'+(S.walletMethod==="nagad"?" on":"")+'" onclick="switchWithdrawMethod(\'nagad\')"><span class="pay-logo nagad">N</span><span><h4>Nagad</h4><p>Mobile Banking</p></span><span class="radio-dot">'+ic("check")+"</span></button></div>"+
   fieldHTML(t("yourNumber"),"phone","wd-num","01XXXXXXXXX","text",keepNum||"")+
   '<button class="btn btn-red btn-block" style="padding:16px" onclick="submitWithdraw(this)">'+t("submitWithdraw")+"</button>");
}
function submitWithdraw(btn){
  var amt=Math.floor(Number(document.getElementById("wd-amt").value)||0);
  var num=normPhone(document.getElementById("wd-num").value);
  var pending=DB.payments.filter(function(p){return p.userId===me().id&&p.type==="withdraw"&&p.status==="pending";}).reduce(function(s,p){return s+p.amount;},0);
  if(!amt||amt<100){toast(t("minWithdraw"));markInvalid("wd-amt");return;}
  if(!num){toast(t("badPhone"));markInvalid("wd-num");return;}
  if(amt>me().win-pending){toast(t("wdTooMuch"));markInvalid("wd-amt");return;}
  if(btn&&!busyBtn(btn,t("submitWithdraw")+"…"))return;
  setTimeout(function(){
    var pay={userId:me().id,type:"withdraw",method:S.walletMethod,amount:amt,number:num,trx:""};
    ZData.createPaymentRequest(pay).then(function(){return ZData.loadAll();})
      .then(function(){closeModal();buzz(14);toast(t("wdSubmitted"));render();})
      .catch(function(e){unbusyBtn(btn);toast(ZData.errText(e));});
  },520);
}

/* ================= RESULTS ================= */
function myRank(m){
  var r=(DB.results[m.id]||[]).find(function(x){return x.name===me().username;});
  return r?r.rank:null;
}
function resultsView(){
  var u=me();
  var list=DB.matches.filter(function(m){return m.status==="completed"&&(S.resultTab==="all"||m.joined.indexOf(u.id)>-1);})
    .sort(function(a,b){return b.start-a.start;});
  var tabs=[["mine",t("myMatches")],["all",t("allMatches")]].map(function(x){
    return '<button class="tab'+(S.resultTab===x[0]?" on":"")+'" aria-pressed="'+(S.resultTab===x[0])+'" onclick="S.resultTab=\''+x[0]+'\';render()">'+x[1]+"</button>";
  }).join("");
  return '<main class="wrap view">'+headerLogoBalance()+
   '<h1 class="page-title" style="margin-top:16px">'+t("results")+'</h1><p class="page-sub">'+t("resultPub")+"</p>"+
   '<div class="tabs">'+tabs+"</div>"+
   (list.length?'<div class="grid2">'+list.map(matchCard).join("")+"</div>":'<div class="glass empty">'+ic("star")+"<p>"+t("noMatches")+"</p></div>")+
   "</main>"+bottomNav("results");
}
function openResult(id){
  var m=matchById(id),rows=DB.results[id]||[];
  var body=rows.length?rows.map(function(r){
    var medal=r.rank<=3?'<span class="rank-medal '+["","silver","bronze"][r.rank-1]+'">'+r.rank+"</span>":'<span class="lb-rank" style="width:34px;height:34px;font-size:15px">'+r.rank+"</span>";
    var mine=r.name===me().username;
    return '<div class="prize-row" style="'+(mine?"background:rgba(232,17,45,.1);border-radius:12px;padding-left:8px;padding-right:8px":"")+'">'+medal+"<span><b>"+esc(r.name)+'</b><br><span class="muted tiny">'+r.kills+" "+t("kills")+'</span></span><b class="gold">'+tk(r.prize)+"</b></div>";
  }).join(""):'<p class="muted" style="padding:14px 0">'+t("noMatches")+"</p>";
  openModal("<h3>"+t("resultOf")+'</h3><p class="muted" style="margin-bottom:10px">'+esc(m.title)+" • "+esc(m.mode)+" • "+esc(m.map)+" • "+dayLabel(m.start)+" "+fmtTime(m.start)+'</p><div class="prize-rows" style="border:0">'+body+"</div>");
}

/* ================= LEADERBOARD ================= */
function leaderboardView(){
  var key=S.lbTab==="month"?"month":S.lbTab==="week"?"week":"earn";
  var rows=DB.leaderboard.slice().sort(function(a,b){return b[key]-a[key];}).map(function(p,i){
    var rankCls=i===0?"r1":i===1?"r2":i===2?"r3":"";
    var rowCls=i===0?"top1":i===1?"top2":i===2?"top3":"";
    var initials=p.name.replace(/[^A-Za-z]/g,"").slice(0,2).toUpperCase();
    return '<article class="lb-row glass '+rowCls+'"><span class="lb-rank '+rankCls+'">'+(i===0?'<span class="crown">'+ic("crown","fill")+"</span>":"")+(i+1)+'</span><span class="lb-ava" style="background:linear-gradient(150deg,'+p.c1+","+p.c2+')">'+initials+"</span><div class=\"grow\"><h3>"+esc(p.name)+"</h3><p>"+p.kills.toLocaleString()+" "+t("kills")+" • "+p.matches+" "+t("matches").toLowerCase()+" • "+p.win+"% win</p></div><span class=\"lb-earn\">"+tk(p[key])+"</span></article>";
  }).join("");
  var tabs=[["all",t("allTime")],["month",t("thisMonth")],["week",t("thisWeek")]].map(function(x){
    return '<button class="tab'+(S.lbTab===x[0]?" on":"")+'" aria-pressed="'+(S.lbTab===x[0])+'" onclick="S.lbTab=\''+x[0]+'\';render()">'+x[1]+"</button>";
  }).join("");
  return '<main class="wrap view">'+headerLogoBell()+
   '<section class="trophy-hero" style="margin-top:18px"><span class="big-trophy"><svg viewBox="0 0 24 24"><path d="M7 3h10v5.5a5 5 0 0 1-10 0zM7 4.5H3.8A3.2 3.2 0 0 0 7.2 9M17 4.5h3.2A3.2 3.2 0 0 1 16.8 9M12 13.5V17M8.5 20.5h7M9.8 17h4.4l.8 3.5H9z"/></svg></span><h1 class="page-title">'+t("topPlayers")+'</h1><p class="page-sub">'+t("rankedBy")+"</p></section>"+
   '<div class="tabs">'+tabs+"</div>"+(rows||'<div class="glass empty">'+ic("trophy")+"<p>"+t("noMatches")+"</p></div>")+"</main>"+bottomNav("results");
}

/* ================= PROFILE ================= */
function profileView(){
  var u=me();
  var menu=[["target",t("myMatches"),"mymatches"],["wallet",t("wallet"),"wallet"],["trophy",t("topPlayers"),"leaderboard"],["users",t("community"),"community"],["doc",t("rules"),"rules"],["chip",t("aiAssistant"),"ai"],["headset",t("support"),"support"],["shield",t("privacy"),"privacy"]];
  return '<main class="wrap view">'+headerLogoBell()+
   '<section class="profile-card glass glass-red" style="margin-top:16px"><div class="profile-top"><span class="avatar profile-ava"><img src="assets/img/character-final-v12.webp" alt=""></span><div><h2 class="profile-name">'+esc(u.username)+'</h2><p class="profile-id">'+ic("user")+"ID: "+esc(u.uid)+'</p><p style="color:var(--gold2);margin-top:7px">'+ic("crown","fill")+'</p><span class="level-pill"><i></i>'+t("level")+" "+u.level+'</span></div><div class="wallet-mini"><label>'+ic("wallet")+" "+t("walletBal")+"</label><b>"+tk(bal(u))+'</b><button class="btn btn-red" onclick="go(\'wallet\')">+ '+t("addMoney")+"</button></div></div>"+
   '<div class="profile-stats"><div class="pstat"><b>'+u.matches+"</b><span>"+t("matches")+'</span></div><div class="pstat"><b>'+tk(u.winnings)+"</b><span>"+t("winnings")+'</span></div><div class="pstat"><b>'+u.winRate+"%</b><span>"+t("winRate")+"</span></div></div>"+
   '<button class="btn btn-ghost btn-block" style="margin-top:16px" onclick="openEditProfile()">'+ic("edit")+" "+t("editProfile")+"</button></section>"+
   '<section class="menu-card glass">'+menu.map(function(m){
     return '<button class="menu-item" onclick="go(\''+m[2]+'\')"><span class="menu-ic">'+ic(m[0])+"</span>"+m[1]+'<span class="chev">'+ic("chevR")+"</span></button>";
   }).join("")+"</section>"+
   '<button class="btn btn-red btn-block" style="padding:18px;font-size:19px;border-radius:18px;margin-top:20px" onclick="doLogout()">'+t("logout")+"</button>"+
   '<p class="auth-foot">'+t("needHelp")+' <a href="'+CONFIG.telegramUrl+'" target="_blank" rel="noopener"><b>@Sapport07Z</b></a></p><span class="age-pill">18+ only</span></main>'+bottomNav("profile");
}
function openEditProfile(){
  var u=me();
  openModal("<h3>"+t("editProfile")+'</h3><div style="height:10px"></div><div class="form-grid">'+
   fieldHTML(t("firstName"),"user","ep-first","", "text",u.first)+fieldHTML(t("lastName"),"user","ep-last","","text",u.last)+"</div>"+
   fieldHTML(t("ffUid"),"target","ep-uid","","text",u.uid)+fieldHTML(t("ign"),"swords","ep-ign","","text",u.ign)+
   '<button class="btn btn-red btn-block" style="padding:15px" onclick="saveProfile()">'+t("save")+"</button>");
}
function saveProfile(){
  var u=me();
  var uid=document.getElementById("ep-uid").value.trim();
  if(uid&&!/^[0-9]{6,15}$/.test(uid)){toast(t("uidBad"));markInvalid("ep-uid");return;}
  u.first=document.getElementById("ep-first").value.trim()||u.first;
  u.last=document.getElementById("ep-last").value.trim();
  u.uid=document.getElementById("ep-uid").value.trim()||u.uid;
  u.ign=document.getElementById("ep-ign").value.trim()||u.ign;
  ZData.saveProfileFields(u);closeModal();toast("✓ "+t("save"));render();
}

/* ================= RULES / SUPPORT / PRIVACY / COMMUNITY / AI ================= */
var FAQS=[
 ["How do I get the Room ID?","Join a match first. Room ID & Password appear in My Matches 5-10 minutes before the match starts. Only joined players can see them."],
 ["When will I receive my prize?","After the result is published, prize money is added to your Winning balance automatically."],
 ["How do I withdraw my winnings?","Go to Wallet → Withdraw, choose bKash or Nagad, enter your number and amount (minimum ৳100). You will receive it within 24 hours."],
 ["What if my deposit is not added?","Check that the TrxID is correct. One TrxID can be used only once. If it still does not arrive, message support on Telegram @Sapport07Z with your TrxID."]
];
function rulesView(){
  var rules=[["clock","Room ID & password given 5-10 minutes before match"],["shield","No team-up, hacking or cheating allowed"],["wallet","Withdraw winnings within 24 hours"],["handshake","Join the room on time, late entry not allowed"]];
  var extra=[["target","Use your own Free Fire UID and in-game name. Wrong UID means no prize."],["ban","Team-up, hacking, panel or emulator abuse = permanent ban and balance freeze."],["trophy","Prize is shared by rank + per-kill prize, exactly as shown on the match card."],["info","If a match is cancelled by admin, entry fee is refunded to your wallet."]];
  return '<main class="wrap view">'+headerLogoBell()+
   '<h1 class="page-title" style="margin-top:16px">'+t("rulesSupport")+'</h1><div style="width:130px;height:4px;border-radius:4px;background:linear-gradient(90deg,var(--red2),transparent);margin-top:14px;box-shadow:0 0 14px rgba(255,43,58,.7)"></div>'+
   '<h2 class="sec-title">'+t("tournRules")+'</h2><section class="rule-card glass">'+rules.concat(extra).map(function(r){
     return '<div class="rule-item"><span class="menu-ic">'+ic(r[0])+"</span><span>"+r[1]+"</span></div>";
   }).join("")+"</section>"+
   supportBlock()+
   '<p class="auth-foot">18+ only • Play responsibly</p></main>'+bottomNav("profile");
}
function supportBlock(){
  return '<h2 class="sec-title">'+t("support")+'</h2><a class="tg-row glass glass-red" href="'+CONFIG.telegramUrl+'" target="_blank" rel="noopener"><span class="tg-ic">'+ic("send")+'</span><span class="grow"><b style="font-size:19px">Telegram</b><br><span class="muted">@Sapport07Z</span></span>'+ic("chevR")+"</a>"+
   '<h2 class="sec-title">'+t("faq")+'<span class="faint small" style="margin-left:auto;font-weight:600">'+FAQS.length+" "+t("questions")+'</span></h2><section class="rule-card glass">'+FAQS.map(function(f,i){
     return '<div class="faq-item'+(S.faqOpen===i?" open":"")+'"><button class="faq-q" aria-expanded="'+(S.faqOpen===i)+'" onclick="S.faqOpen=S.faqOpen==='+i+"?-1:"+i+';render()"><span class="q-ic">?</span>'+f[0]+'<span class="chev">'+ic("chevD")+'</span></button><p class="faq-a">'+f[1]+"</p></div>";
   }).join("")+"</section>"+
   '<a class="btn btn-red btn-block" style="padding:18px;font-size:18px;border-radius:17px;margin-top:20px;letter-spacing:.05em" href="'+CONFIG.telegramUrl+'" target="_blank" rel="noopener">'+t("contactSupport")+" "+ic("headset")+"</a>";
}
function supportView(){
  return '<main class="wrap view">'+headerBackTitle(t("support"),"profile")+supportBlock()+
   '<p class="auth-foot">'+t("needHelp")+' <b>@Sapport07Z</b></p></main>'+bottomNav("profile");
}
function privacyView(){
  return '<main class="wrap view">'+headerBackTitle(t("privacy"),"profile")+
   '<section class="text-card glass" style="margin-top:16px"><h3>What we collect</h3><p>Account details (name, username, email), your Free Fire UID and in-game name, match join history, results, and wallet transaction records (deposit/withdraw requests, TrxID, bKash/Nagad number).</p>'+
   '<h3>How we use it</h3><ul><li>To run tournaments and show Room ID/Password only to joined players</li><li>To verify deposits and process withdrawals within 24 hours</li><li>To publish results and the Top Players leaderboard</li><li>To stop cheating, team-up and duplicate TrxID abuse</li></ul>'+
   '<h3>Payments</h3><p>Deposit and withdraw requests are verified manually by admin. We never ask for your bKash/Nagad PIN or password. Never share it with anyone.</p>'+
   '<h3>Security & retention</h3><p>Your balance can only be changed by the system/admin with a transaction log. Records are kept while your account is active so prize and payment history stays correct.</p>'+
   '<h3>Your rights</h3><p>You can ask us to correct your profile information or close your account through Telegram support <b>@Sapport07Z</b>. 18+ only.</p></section></main>'+bottomNav("profile");
}
function communityView(){
  return '<main class="wrap view">'+headerBackTitle(t("community"),"profile")+
   '<section class="glass glass-red" style="padding:24px;margin-top:16px;text-align:center"><img src="assets/img/character-final-v12.webp" alt="" style="width:150px;margin:0 auto;-webkit-mask-image:linear-gradient(180deg,#000 84%,rgba(0,0,0,.78) 90%,rgba(0,0,0,.38) 96%,transparent 100%);mask-image:linear-gradient(180deg,#000 84%,rgba(0,0,0,.78) 90%,rgba(0,0,0,.38) 96%,transparent 100%)"><h2 style="font-size:26px;font-weight:900;margin-top:10px">Z Tour BD Community</h2><p class="muted" style="line-height:1.65;margin:10px 0 20px">Match updates, free match alerts and winner posts — সব এক জায়গায়। Join us on Telegram.</p><a class="btn btn-red btn-block" style="padding:16px" href="'+CONFIG.telegramUrl+'" target="_blank" rel="noopener">'+ic("send")+" Telegram @Sapport07Z</a></section>"+
   '<h2 class="sec-title">'+t("noticeBoard")+'</h2>'+DB.notices.map(function(n){
     return '<div class="notice" style="margin-bottom:12px"><span class="notice-ic">'+ic("mega")+"</span><div><h3>"+t("noticeBoard")+"</h3><p>"+esc(DB.lang==="bn"&&n.textBn?n.textBn:n.text)+"</p></div></div>";
   }).join("")+"</main>"+bottomNav("profile");
}
function aiView(){
  if(!S.chat.length)S.chat=[{from:"bot",text:"Assalamu alaikum! Ami Z Tour BD AI Assistant 🤖 Room ID, deposit, withdraw ba match niye ja janar ache bolo."}];
  var bubbles=S.chat.map(function(c){return '<div class="bubble '+c.from+'">'+esc(c.text)+"</div>";}).join("");
  return '<main class="wrap view">'+headerBackTitle(t("aiAssistant"),"profile")+
   '<section class="glass" style="padding:19px;margin-top:16px"><div class="chat-box" id="chat-box">'+bubbles+'</div><div class="row"><div class="inp box grow"><input id="ai-input" placeholder="Type your question..." onkeydown="if(event.key===\'Enter\')askAI()"></div><button class="btn btn-red" style="border-radius:14px;padding:13px 20px" onclick="askAI()">'+t("send")+"</button></div>"+
   '<div class="chip-row" style="justify-content:flex-start;margin-top:14px"><button class="hint-chip" onclick="askAI(\'Room ID kokhon pabo?\')">Room ID</button><button class="hint-chip" onclick="askAI(\'Deposit kivabe korbo?\')">Deposit</button><button class="hint-chip" onclick="askAI(\'Withdraw minimum koto?\')">Withdraw</button><button class="hint-chip" onclick="askAI(\'Free match ache?\')">Free match</button></div></section></main>'+bottomNav("profile");
}
function askAI(preset){
  var inp=document.getElementById("ai-input");
  var q=(preset||(inp?inp.value:"")).trim();if(!q)return;
  S.chat.push({from:"me",text:q});
  var s=q.toLowerCase(),a;
  if(s.indexOf("room")>-1)a="Match join korar por My Matches page-e Room ID & Password pabe, match shurur 5-10 minute age. Shudhu joined player-rai dekhte pabe.";
  else if(s.indexOf("deposit")>-1||s.indexOf("bkash")>-1||s.indexOf("nagad")>-1)a="Wallet page-e jao, amount select koro, bKash/Nagad beche Deposit chap dao. Send Money kore TrxID ta submit koro — admin verify kore balance add kore dibe.";
  else if(s.indexOf("withdraw")>-1)a="Winning balance theke withdraw korte parbe. Minimum ৳100, bKash/Nagad number diye request dao, 24 ghontar moddhe peye jabe.";
  else if(s.indexOf("free")>-1)a="Home page-e FREE MATCH category ache — entry fee charai khelte parbe, prize-o ache!";
  else if(s.indexOf("prize")>-1||s.indexOf("win")>-1)a="Result publish hole prize Winning balance-e auto add hoye jabe. Results page-e rank, kills ar prize dekhte parbe.";
  else if(s.indexOf("ban")>-1||s.indexOf("hack")>-1||s.indexOf("team")>-1)a="Team-up, hacking ba cheating korle permanent ban. Fair play kore khelo!";
  else a="Bujhlam! Aro details jante Telegram support-e message dao: @Sapport07Z. Room ID, deposit, withdraw niyeo amake jiggesh korte paro.";
  S.chat.push({from:"bot",text:a});render();
  var box=document.getElementById("chat-box");if(box)box.scrollTop=box.scrollHeight;
  var inp2=document.getElementById("ai-input");if(inp2)inp2.focus({preventScroll:true});
}
