/* ================= ROUTER ================= */
function render(){
  var app=document.getElementById("app"),html;
  if(!S.user||S.view==="login"){html=authView();}
  else if(S.user.role==="admin"){
    if(S.view==="amatches")html=adminMatches();
    else if(S.view==="ausers")html=adminUsers();
    else if(S.view==="apayments")html=adminPayments();
    else if(S.view==="asettings")html=adminSettings();
    else html=adminDashboard();
  }else{
    switch(S.view){
      case "matches":html=matchesView();break;
      case "mymatches":html=myMatchesView();break;
      case "wallet":html=walletView();break;
      case "results":html=resultsView();break;
      case "leaderboard":html=leaderboardView();break;
      case "profile":html=profileView();break;
      case "rules":html=rulesView();break;
      case "support":html=supportView();break;
      case "privacy":html=privacyView();break;
      case "community":html=communityView();break;
      case "ai":html=aiView();break;
      default:html=homeView();
    }
  }
  app.innerHTML=html;
  document.querySelectorAll("[data-countup]").forEach(function(el){
    var target=Number(el.getAttribute("data-countup"))||0;
    if(!target||(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches)){el.textContent=tk(target);return;}
    var t0=performance.now();
    (function step(now){
      var k=Math.min(1,(now-t0)/650),e=1-Math.pow(1-k,3);
      el.textContent=tk(Math.round(target*e));
      if(k<1&&document.contains(el))requestAnimationFrame(step);
    })(t0);
  });
}
/* Live tick: countdowns + automatic Upcoming -> Live transition. */
setInterval(function(){
  if(document.hidden)return;
  var now=Date.now(),changed=false;
  DB.matches.forEach(function(m){
    if(m.status==="upcoming"&&m.start<=now){m.status="ongoing";changed=true;}
  });
  document.querySelectorAll("[data-countdown]").forEach(function(el){
    var ts=Number(el.getAttribute("data-countdown"));
    el.textContent=ts>now?countdown(ts):"LIVE";
  });
  if(changed&&S.user&&!document.querySelector(".sheet")&&
     ["home","matches","mymatches","results","amatches"].indexOf(S.view)>-1)render();
},1000);
/* Enter submits the form the user is in. */
document.addEventListener("keydown",function(e){
  if(e.key!=="Enter"||!e.target||e.target.tagName!=="INPUT")return;
  var id=e.target.id||"";
  if(id.indexOf("li-")===0){e.preventDefault();doLogin(document.querySelector(".auth-card .btn-red"));}
  else if(id.indexOf("rg-")===0){e.preventDefault();doRegister(document.querySelector(".auth-card .btn-red"));}
  else if(id==="fp-email"){e.preventDefault();doForgot(document.querySelector(".auth-card .btn-red"));}
  else if(id==="dep-trx"||id==="dep-num"){e.preventDefault();submitDeposit(document.querySelector(".sheet .btn-red"));}
  else if(id==="wd-amt"||id==="wd-num"){e.preventDefault();submitWithdraw(document.querySelector(".sheet .btn-red"));}
});
/* Connectivity + broken-image safety nets. */
window.addEventListener("offline",function(){toast(t("offline"));});
window.addEventListener("online",function(){toast(t("online"));});
document.addEventListener("error",function(e){
  var el=e.target;
  if(el&&el.tagName==="IMG"&&el.getAttribute("src")!=="assets/img/logo.webp")el.src="assets/img/logo.webp";
},true);
/* ---------- anti-stretch touch guard ----------
   The phone webview ignores overscroll-behavior when a drag would
   pass a scroll boundary (or when the page is too short to scroll
   at all): the gesture chains to the outer webview and the whole
   page stretches. So swallow those drags here: a touchmove is
   cancelled whenever the scroller under the finger cannot move in
   the drag's direction, when there is no scroller under the finger
   (short page, loader, overlay backdrop, bottom nav), on sideways
   drags (nothing here scrolls horizontally), and on pinch. Normal
   scrolling inside #app / sheet / chat is untouched. */
(function(){
  var lastX=0,lastY=0,tracking=false;
  function scrollerFor(node){
    while(node&&node!==document.body){
      if(node.nodeType===1){
        var st=window.getComputedStyle(node);
        if((st.overflowY==="auto"||st.overflowY==="scroll")&&node.scrollHeight>node.clientHeight+1)return node;
      }
      node=node.parentNode;
    }
    return null;
  }
  document.addEventListener("touchstart",function(e){
    if(e.touches.length!==1){tracking=false;return;}
    tracking=true;
    lastX=e.touches[0].clientX;lastY=e.touches[0].clientY;
    /* Never sit exactly on a boundary when a drag begins: 1px of
       scroll room means the browser gives the gesture to #app
       instead of starting an overscroll stretch. */
    var app=document.getElementById("app");
    if(app){
      var max=app.scrollHeight-app.clientHeight;
      if(max>2){
        if(app.scrollTop>=max)app.scrollTop=max-1;
      }
    }
  },{passive:true});
  document.addEventListener("touchmove",function(e){
    if(e.touches.length>1){e.preventDefault();return;}
    if(!tracking)return;
    var x=e.touches[0].clientX,y=e.touches[0].clientY;
    var dx=x-lastX,dy=y-lastY;
    lastX=x;lastY=y;
    var t=e.target;
    if(t&&t.closest&&t.closest("#loader,.bottomnav")){e.preventDefault();return;}
    var sc=scrollerFor(t);
    if(!sc){e.preventDefault();return;}
    var max=sc.scrollHeight-sc.clientHeight;
    if(dy>0&&sc.scrollTop<=0)e.preventDefault();
    else if(dy<0&&sc.scrollTop>=max-1)e.preventDefault();
    else if(Math.abs(dx)>Math.abs(dy)&&!(t.closest&&t.closest("input,textarea,select")))e.preventDefault();
  },{passive:false});
  document.addEventListener("gesturestart",function(e){e.preventDefault();});
})();
render();
/* First open: keep the veil up until fonts + key artwork are decoded
   and the glass blur has painted beneath it, then reveal. */
(function(){
  var token=++loaderToken;loaderShownAt=Date.now();
  var ready=[(document.fonts&&document.fonts.ready)||Promise.resolve()];
  ["assets/img/bg-purgatory-v9.jpg","assets/img/character-final-v12.webp","assets/img/logo.webp"].forEach(function(src){
    var im=new Image();im.src=src;
    ready.push(im.decode?im.decode().catch(function(){}):Promise.resolve());
  });
  var restore=Promise.resolve();
  if(ZData.configured()){
    restore=ZData.init().then(function(){
      return new Promise(function(res){
        var unsub=ZData.auth.onAuthStateChanged(function(fbUser){
          unsub();
          if(!fbUser){res();return;}
          fetchProfile(fbUser).then(function(profile){
            if(profile.banned){ZData.auth.signOut();res();return;}
            S.user=profile;
            if(profile.email&&CONFIG.adminEmail&&profile.email.toLowerCase()===CONFIG.adminEmail.toLowerCase())S.user.role="admin";
            return ZData.loadAll().then(function(){
              S.view=S.user.role==="admin"?"dashboard":"home";
              try{history.replaceState({view:S.view},"");}catch(e){}
              render();res();
            });
          }).catch(function(){res();});
        });
      });
    }).catch(function(){});
  }
  Promise.race([Promise.all(ready.concat([restore])),new Promise(function(r){setTimeout(r,3200);})])
    .then(function(){hideLoader(token,600);});
})();


/* Pull down to refresh. Done in JS so the page and background never move. */
(function(){
  var y0=0,x0=0,pull=0,on=false,dot=document.createElement("div");
  dot.textContent="↻";
  dot.style.cssText="position:fixed;left:50%;top:0;width:42px;height:42px;margin-left:-21px;border-radius:50%;background:#e8112d;color:#fff;font:700 24px/42px sans-serif;text-align:center;z-index:300;pointer-events:none;transform:translateY(-60px)";
  document.body.appendChild(dot);
  function end(go){
    if(go&&on&&pull>120){on=false;location.reload();return;}
    on=false;pull=0;dot.style.transform="translateY(-60px)";
  }
  document.addEventListener("touchstart",function(e){
    var app=document.getElementById("app");
    on=e.touches.length===1&&app&&app.scrollTop<=0&&!(e.target.closest&&e.target.closest(".overlay,.sheet,.chat-box,#loader,.bottomnav,input,textarea,select"));
    pull=0;if(on){y0=e.touches[0].clientY;x0=e.touches[0].clientX;}
  },{passive:true});
  document.addEventListener("touchmove",function(e){
    if(!on)return;
    if(e.touches.length!==1){end(false);return;}
    pull=e.touches[0].clientY-y0;
    if(Math.abs(e.touches[0].clientX-x0)>Math.abs(pull))pull=0;
    var d=Math.max(0,Math.min(pull,150));
    dot.style.transform="translateY("+(d-60)+"px) rotate("+d*3+"deg)";
  },{passive:true});
  document.addEventListener("touchend",function(){end(true);});
  document.addEventListener("touchcancel",function(){end(false);});
})();
