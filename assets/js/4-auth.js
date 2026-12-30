/* ================= AUTH ================= */
function fieldHTML(label,icon,id,ph,type,val){
  var ac="off",im="",cap="";
  if(/email/.test(id))ac="email";
  else if(/pass2/.test(id))ac="new-password";
  else if(/pass/.test(id))ac=(S.authMode==="register"?"new-password":"current-password");
  else if(/user/.test(id))ac="username";
  else if(/first/.test(id))ac="given-name";
  else if(/last/.test(id))ac="family-name";
  else if(/num|phone/.test(id)){ac="tel";im=' inputmode="tel"';}
  else if(/uid|amt|kills|slots|entry|prize|perkill|hours/.test(id))im=' inputmode="numeric"';
  if(/email|user|trx|uid/.test(id))cap=' autocapitalize="none" autocorrect="off" spellcheck="false"';
  return '<div class="field"><label for="'+id+'">'+label+'</label><div class="inp"><span class="lead">'+ic(icon)+'</span><input id="'+id+'" type="'+(type||"text")+'" placeholder="'+esc(ph)+'" value="'+esc(val||"")+'" autocomplete="'+ac+'"'+im+cap+'>'+
  (type==="password"?'<button type="button" class="eye" onclick="toggleEye(\''+id+'\',this)" aria-label="Show password" aria-pressed="false">'+ic("eye")+"</button>":"")+"</div></div>";
}
function toggleEye(id,btn){var el=document.getElementById(id);var show=el.type==="password";el.type=show?"text":"password";if(btn){btn.setAttribute("aria-pressed",show);btn.setAttribute("aria-label",show?"Hide password":"Show password");}}
function authView(){
  var mode=S.authMode, body="";
  if(mode==="login"){
    body='<div id="auth-err"></div>'+
      fieldHTML(t("email"),"mail","li-email",t("enterEmail"),"email")+
      fieldHTML(t("password"),"lock","li-pass",t("enterPass"),"password")+
      '<button class="forgot" onclick="S.authMode=\'forgot\';render()">'+t("forgot")+"</button>"+
      '<button class="btn btn-red btn-block" style="padding:17px;font-size:19px;border-radius:999px" onclick="doLogin(this)">'+t("login")+"</button>"+
      '<div class="or-line">'+t("or")+"</div>"+
      '<button class="btn btn-ghost btn-block" style="padding:16px;font-size:18px;border-radius:999px" onclick="S.authMode=\'register\';render()">'+t("createAcc")+"</button>"+
      (ZData.configured()?"":'<div style="height:14px"></div><div class="setup-row" role="status"><span class="setup-ic">'+ic("shield")+'</span><span><b style="font-size:17px">'+t("setupTitle")+'</b><br><span class="muted small">'+t("setupSub")+"</span></span></div>");
  }else if(mode==="register"){
    body='<div id="auth-err"></div><div class="form-grid">'+
      fieldHTML(t("firstName"),"user","rg-first","Rakib")+fieldHTML(t("lastName"),"user","rg-last","Hasan")+"</div>"+
      fieldHTML(t("username"),"user","rg-user","letters, numbers, _")+
      fieldHTML(t("email"),"mail","rg-email",t("enterEmail"),"email")+
      '<div class="form-grid">'+fieldHTML(t("ffUid"),"target","rg-uid","51234890")+fieldHTML(t("ign"),"swords","rg-ign","Your FF name")+"</div>"+
      fieldHTML(t("password"),"lock","rg-pass",t("enterPass"),"password")+
      fieldHTML(t("confirmPass"),"lock","rg-pass2",t("enterPass"),"password")+
      '<button class="btn btn-red btn-block" style="padding:17px;font-size:18px;border-radius:999px" onclick="doRegister(this)">'+t("register")+"</button>"+
      '<div class="or-line">'+t("or")+"</div>"+
      '<button class="btn btn-ghost btn-block" style="padding:15px;border-radius:999px" onclick="S.authMode=\'login\';render()">'+t("haveAcc")+" "+t("login")+"</button>";
  }else{
    body='<h3 style="font-size:24px;font-weight:900;margin-bottom:6px">'+t("forgotTitle")+'</h3><p class="muted" style="margin-bottom:20px;line-height:1.55">'+t("forgotSub")+'</p><div id="auth-err"></div>'+
      fieldHTML(t("email"),"mail","fp-email",t("enterEmail"),"email")+
      '<button class="btn btn-red btn-block" style="padding:16px;border-radius:999px" onclick="doForgot(this)">'+t("sendReset")+"</button>"+
      '<div style="height:12px"></div><button class="btn btn-ghost btn-block" style="padding:14px;border-radius:999px" onclick="S.authMode=\'login\';render()">'+t("back")+"</button>";
  }
  var title = mode==="register" ? (DB.lang==="bn"?"অ্যাকাউন্ট<br>খোলো":"Create<br>Account") : t("welcomeBack");
  return '<main class="auth view"><div class="auth-top">'+brandHTML({text:"Free Fire Tournament Bangladesh",grey:true})+langToggle()+"</div>"+
   '<section class="auth-hero"><h1>'+title+"</h1><p>"+t("loginSub")+'</p><img class="auth-char" src="assets/img/character-final-v12.webp" alt="Z Tour BD character" fetchpriority="high"></section>'+
   '<section class="auth-card glass glass-red">'+body+"</section>"+
   '<p class="auth-foot">'+t("needHelp")+' <a href="'+CONFIG.telegramUrl+'" target="_blank" rel="noopener"><b>@Sapport07Z</b></a></p><span class="age-pill">18+ only</span></main>';
}
function authErr(msg){var el=document.getElementById("auth-err");if(el)el.innerHTML='<div class="err">'+esc(msg)+"</div>";}
function afterAuth(profile){
  S.user=profile;
  if(profile.email&&CONFIG.adminEmail&&profile.email.toLowerCase()===CONFIG.adminEmail.toLowerCase())S.user.role="admin";
  return ZData.loadAll().then(function(){
    go(S.user.role==="admin"?"dashboard":"home");
  });
}
function fetchProfile(fbUser){
  return ZData.db.collection("users").doc(fbUser.uid).get().then(function(doc){
    var p=ZData.profile(doc.exists?Object.assign({id:fbUser.uid},doc.data()):{id:fbUser.uid},fbUser.email);
    return p;
  });
}
function doLogin(btn){
  var em=document.getElementById("li-email").value.trim().toLowerCase();
  var pw=document.getElementById("li-pass").value;
  if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)){authErr(t("loginNeed"));markInvalid("li-email");return;}
  if(!pw){authErr(t("loginNeed"));markInvalid("li-pass");return;}
  if(!ZData.configured()){authErr(ZData.errText({code:"ztour/not-configured"}));return;}
  if(btn&&!busyBtn(btn,t("login")+"…"))return;
  ZData.init()
    .then(function(){return ZData.auth.signInWithEmailAndPassword(em,pw);})
    .then(function(cred){return fetchProfile(cred.user);})
    .then(function(profile){
      if(profile.banned){ZData.auth.signOut();authErr(t("bannedMsg"));return;}
      buzz(12);return afterAuth(profile);
    })
    .catch(function(e){authErr(ZData.errText(e));})
    .then(function(){unbusyBtn(btn);});
}
function doRegister(btn){
  var g=function(id){return document.getElementById(id).value.trim();};
  var first=g("rg-first"),last=g("rg-last"),un=g("rg-user"),em=g("rg-email").toLowerCase(),uid=g("rg-uid"),ign=g("rg-ign"),pw=g("rg-pass"),pw2=g("rg-pass2");
  if(!first||!/^[A-Za-z0-9_]{3,20}$/.test(un)||!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)||!ign||pw.length<6)return authErr(t("fillAll"));
  if(!/^[0-9]{6,15}$/.test(uid)){authErr(t("uidBad"));markInvalid("rg-uid");return;}
  if(pw!==pw2)return authErr(t("passMismatch"));
  if(!ZData.configured()){authErr(ZData.errText({code:"ztour/not-configured"}));return;}
  if(btn&&!busyBtn(btn,t("register")+"…"))return;
  ZData.init()
    .then(function(){
      return ZData.db.collection("users").where("username","==",un).limit(1).get()
        .then(function(snap){if(!snap.empty)throw{code:"ztour/username-taken",message:t("userExists")};})
        .catch(function(e){if(e&&e.code==="ztour/username-taken")throw e;});
    })
    .then(function(){return ZData.auth.createUserWithEmailAndPassword(em,pw);})
    .then(function(cred){
      var profile=ZData.profile({id:cred.user.uid,first:first,last:last,username:un,email:em,uid:uid,ign:ign,level:1},em);
      return ZData.createProfile(profile)
        .then(function(){return ZData.createLeaderboardEntry(profile);})
        .then(function(){return profile;});
    })
    .then(function(profile){toast(t("accCreated"));return afterAuth(profile);})
    .catch(function(e){authErr(ZData.errText(e));})
    .then(function(){unbusyBtn(btn);});
}
function doForgot(btn){
  var em=document.getElementById("fp-email").value.trim().toLowerCase();
  if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)){authErr(t("fillAll"));markInvalid("fp-email");return;}
  if(!ZData.configured()){authErr(ZData.errText({code:"ztour/not-configured"}));return;}
  if(btn&&!busyBtn(btn,t("sendReset")+"…"))return;
  ZData.init()
    .then(function(){return ZData.auth.sendPasswordResetEmail(em);})
    .then(function(){toast(t("resetSent"));S.authMode="login";render();})
    .catch(function(e){authErr(ZData.errText(e));})
    .then(function(){unbusyBtn(btn);});
}
function doLogout(){
  openModal("<h3>"+t("logoutAsk")+'</h3><p class="muted" style="line-height:1.6;margin-bottom:18px">'+esc(me()?me().username:"")+"</p>"+
   '<div style="display:grid;grid-template-columns:1fr 1.2fr;gap:12px"><button class="btn btn-ghost" onclick="closeModal()">'+t("cancel")+'</button><button class="btn btn-red" onclick="confirmLogout()">'+t("logout")+"</button></div>");
}
function confirmLogout(){
  closeModal();
  var done=function(){
    S.user=null;S.view="login";S.authMode="login";S.scrollPos={};
    DB.matches=[];DB.payments=[];DB.txs=[];DB.users=[];DB.leaderboard=[];DB.activity=[];
    try{history.replaceState({view:"login"},"");}catch(e){}
    render();scrollTop0();
  };
  if(ZData.auth)ZData.auth.signOut().then(done,done);else done();
}

