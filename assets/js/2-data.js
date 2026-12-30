/* ================= Firebase-ready data layer =================
   Collections: users, matches, results, payments, txs, notices,
   notifs, activity, settings/app. DB above is the in-memory cache
   the UI renders from; ZData syncs it with Firestore. */
var ZData={
  auth:null,db:null,_ready:null,
  configured:function(){
    var f=CONFIG.firebase;
    return !!(f&&f.apiKey&&f.apiKey.indexOf("YOUR_")!==0&&f.projectId&&f.projectId.indexOf("YOUR_")!==0);
  },
  _script:function(src){
    return new Promise(function(res,rej){
      var el=document.createElement("script");el.src=src;el.onload=res;el.onerror=rej;
      document.head.appendChild(el);
    });
  },
  init:function(){
    if(!ZData.configured())return Promise.reject({code:"ztour/not-configured"});
    if(ZData._ready)return ZData._ready;
    var base="https://www.gstatic.com/firebasejs/10.14.1/";
    ZData._ready=ZData._script(base+"firebase-app-compat.js")
      .then(function(){return Promise.all([
        ZData._script(base+"firebase-auth-compat.js"),
        ZData._script(base+"firebase-firestore-compat.js"),
        ZData._script(base+"firebase-functions-compat.js")]);})
      .then(function(){
        if(!firebase.apps.length)firebase.initializeApp(CONFIG.firebase);
        ZData.auth=firebase.auth();ZData.db=firebase.firestore();
        return ZData.auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL);
      });
    return ZData._ready;
  },
  errText:function(e){
    var bn=DB.lang==="bn",code=(e&&e.code)||"";
    if(code==="ztour/not-configured")return bn?"Firebase setup এখনো বাকি — config-এ keys বসালেই live হবে।":"Firebase setup pending — add keys in config to go live.";
    if(code.indexOf("wrong-password")>-1||code.indexOf("user-not-found")>-1||code.indexOf("invalid-credential")>-1||code.indexOf("invalid-login")>-1)
      return bn?"ইমেইল বা পাসওয়ার্ড ভুল।":"Wrong email or password.";
    if(code.indexOf("email-already-in-use")>-1)return bn?"এই ইমেইল দিয়ে ইতিমধ্যে অ্যাকাউন্ট আছে।":"An account with this email already exists.";
    if(code.indexOf("weak-password")>-1)return bn?"পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।":"Password must be at least 6 characters.";
    if(code.indexOf("network")>-1)return bn?"নেটওয়ার্ক সমস্যা — আবার চেষ্টা করো।":"Network problem — please try again.";
    if(code.indexOf("too-many-requests")>-1)return bn?"অনেকবার চেষ্টা হয়েছে — একটু পরে আবার করো।":"Too many attempts — try again later.";
    return (e&&e.message)||(bn?"কিছু একটা সমস্যা হয়েছে।":"Something went wrong.");
  },
  profile:function(doc,email){
    var d=doc||{};
    return {id:d.id||"",first:d.first||"",last:d.last||"",username:d.username||(email?email.split("@")[0]:"Player"),
      email:d.email||email||"",uid:d.uid||"—",ign:d.ign||"",role:d.role||"player",
      dep:Number(d.dep)||0,win:Number(d.win)||0,matches:Number(d.matches)||0,
      winnings:Number(d.winnings)||0,monthWinnings:Number(d.monthWinnings)||0,weekWinnings:Number(d.weekWinnings)||0,
      kills:Number(d.kills)||0,winRate:Number(d.winRate)||0,level:Number(d.level)||1,banned:!!d.banned};
  },
  _docs:function(q){return q.get().then(function(snap){var out=[];snap.forEach(function(d){var o=d.data();o.id=isNaN(Number(d.id))?d.id:Number(d.id);out.push(o);});return out;}).catch(function(){return[];});},
  loadAll:function(){
    if(!ZData.db||!S.user)return Promise.resolve();
    var db=ZData.db,isAdmin=S.user.role==="admin",uid=S.user.id;
    var jobs=[
      ZData._docs(db.collection("matches").orderBy("start","asc").limit(200)),
      ZData._docs(db.collection("notices").orderBy("time","desc").limit(20)),
      ZData._docs(db.collection("notifs").orderBy("time","desc").limit(20)),
      ZData._docs(db.collection("results").limit(200)),
      isAdmin?ZData._docs(db.collection("users").limit(500)):Promise.resolve([]),
      ZData._docs(db.collection("leaderboard").orderBy("earn","desc").limit(50)),
      isAdmin?ZData._docs(db.collection("roomSecrets").limit(200)):Promise.resolve([]),
      isAdmin?ZData._docs(db.collection("payments").orderBy("time","desc").limit(300))
             :ZData._docs(db.collection("payments").where("userId","==",uid).limit(100)),
      isAdmin?ZData._docs(db.collection("txs").orderBy("time","desc").limit(300))
             :ZData._docs(db.collection("txs").where("userId","==",uid).limit(100)),
      isAdmin?ZData._docs(db.collection("activity").orderBy("time","desc").limit(30)):Promise.resolve([]),
      db.collection("settings").doc("app").get().then(function(d){return d.exists?d.data():null;}).catch(function(){return null;})
    ];
    return Promise.all(jobs).then(function(r){
      DB.matches=r[0].map(function(m){
        m.joined=m.joined||[];m.prizes=m.prizes||[0,0,0];
        if(!isAdmin){delete m.roomId;delete m.roomPass;}
        return m;});
      DB.notices=r[1];DB.notifs=r[2];
      DB.results={};r[3].forEach(function(x){DB.results[x.id]=x.rows||[];});
      DB.users=isAdmin?r[4].map(function(u){return ZData.profile(u,u.email);}):[S.user];
      if(isAdmin&&!DB.users.some(function(u){return u.id===uid;}))DB.users.push(S.user);
      /* Public projection only: display name + stats, never email/balance. */
      DB.leaderboard=r[5].map(function(u){
        return {name:u.name||"Player",kills:Number(u.kills)||0,matches:Number(u.matches)||0,
          win:Number(u.win)||0,earn:Number(u.earn)||0,month:Number(u.month)||0,week:Number(u.week)||0,
          c1:"#8c2b12",c2:"#2b0a0a"};});
      if(isAdmin)r[6].forEach(function(sec){
        var m=DB.matches.find(function(x){return String(x.id)===String(sec.id);});
        if(m){m.roomId=sec.roomId||"";m.roomPass=sec.roomPass||"";}
      });
      DB.payments=r[7].sort(function(a,b){return b.time-a.time;});
      DB.txs=r[8].sort(function(a,b){return b.time-a.time;});
      DB.activity=r[9];
      var st=r[10];
      if(st){
        if(st.payNumbers)DB.payNumbers=st.payNumbers;
        if(st.hiddenCats)DB.categories.forEach(function(c){c.hidden=st.hiddenCats.indexOf(c.id)>-1;});
      }
      var meDoc=DB.users.find(function(u){return u.id===uid;});
      if(meDoc){var role=S.user.role;S.user=meDoc;S.user.role=role;}
    });
  },
  /* Money/role/ban changes run server-side (functions/index.js).
     The client never writes balances, payment status, results,
     bans or roles directly — Firestore rules deny it too. */
  call:function(name,data){
    return ZData.init().then(function(){
      var u=firebase.auth().currentUser;
      return (u?u.getIdToken():Promise.resolve("")).then(function(tk){
        return fetch("/api/call",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+tk},body:JSON.stringify({name:name,data:data||{}})});
      });
    }).then(function(r){
      return r.json().then(function(j){ if(!r.ok) throw new Error(j.error||"Server error"); return j; });
    });
  },
  /* NO client Firestore writes at all. Every mutation — profile,
     payment requests, matches, room secrets, notices, settings,
     balances, results, bans, roles — goes through authenticated
     Cloud Functions (functions/index.js in the production folder)
     that verify the caller server-side; firestore.rules there
     denies direct client writes to every collection. */
  createProfile:function(u){
    return ZData.call("createProfile",{first:u.first,last:u.last,username:u.username,
      uid:u.uid,ign:u.ign});
  },
  createLeaderboardEntry:function(){return Promise.resolve();},
  saveProfileFields:function(u){
    return ZData.call("updateProfile",{first:u.first,last:u.last,uid:u.uid,ign:u.ign})
      .catch(ZData._fail);
  },
  saveMatch:function(m){
    var copy=Object.assign({},m);delete copy.roomId;delete copy.roomPass;
    return ZData.call("adminSaveMatch",{match:copy}).catch(ZData._fail);
  },
  removeMatch:function(id){
    return ZData.call("adminDeleteMatch",{matchId:String(id)}).catch(ZData._fail);
  },
  saveRoomSecret:function(m){
    return ZData.call("adminSendRoom",{matchId:String(m.id),roomId:m.roomId,roomPass:m.roomPass})
      .catch(ZData._fail);
  },
  createPaymentRequest:function(p){
    return ZData.call("createPaymentRequest",{type:p.type,method:p.method,amount:p.amount,
      number:p.number,trx:p.trx||""});
  },
  saveNotice:function(n){
    return ZData.call("adminSaveNotice",{id:n.id,text:n.text}).catch(ZData._fail);
  },
  removeNotice:function(id){
    return ZData.call("adminDeleteNotice",{id:String(id)}).catch(ZData._fail);
  },
  saveNotif:function(){return Promise.resolve();},
  saveSettings:function(){
    return ZData.call("adminSaveSettings",{payNumbers:DB.payNumbers,
      hiddenCats:DB.categories.filter(function(c){return c.hidden;})
        .map(function(c){return c.id;})}).catch(ZData._fail);
  },
  _fail:function(e){toast(ZData.errText(e));},
  logActivity:function(icon,color,title,sub){
    DB.activity.unshift({id:"a"+Date.now(),icon:icon,color:color,title:title,sub:sub,time:Date.now()});
  }
};
