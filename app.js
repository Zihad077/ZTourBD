// DEMO DATA LAYER (localStorage). FIREBASE: replace load/save and the actions with Firestore + Cloud Functions.
const PAY={bKash:'01XXXXXXXXX',Nagad:'01XXXXXXXXX'}, MIN_WD=100;
const CATS=['BR MATCH','BR SURVIVAL','PROLEAGUE MATCH','CLASH SQUAD','LONE WOLF','CS 2 VS 2','CS 1 VS 1','LONE WOLF 2 VS 2','LONE WOLF 1 VS 1','CUSTOM','FREE MATCH'];
const mk=(id,cat,min,fee)=>({id,cat,mode:'Solo',map:'Bermuda',time:Date.now()+min*6e4,fee,prize:fee*30,kill:10,slots:48,joined:[],room:'8472916',pass:'ZTBD2026',results:null});
const seed=()=>({users:[{name:'Demo Player',email:'demo@ztour.bd',pw:'demo123',uid:'284756391',dep:500,win:200},{name:'Admin',email:'admin@ztour.bd',pw:'admin123',uid:'0',dep:0,win:0,admin:1}],matches:[mk(1,'BR MATCH',8,20),mk(2,'CLASH SQUAD',180,50),mk(3,'FREE MATCH',300,0)],tx:[],notice:'Room ID & Password 10 minutes before match.',me:null,ro:false,lang:'en'});
let D=JSON.parse(localStorage.getItem('ztbd')||'null')||seed(), cat='';
const save=()=>localStorage.setItem('ztbd',JSON.stringify(D));
const me=()=>D.users.find(u=>u.email===D.me);
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const T=(en,bn)=>D.lang==='bn'?bn:en;
const need=(ok,msg)=>{if(!ok)throw msg};
const player=()=>{need(!D.ro,'Demo mode: actions are off');const u=me();need(u&&!u.banned,'Account blocked');return u};
const admin=()=>need(me()&&me().admin,'Admin only');
const log=(email,type,amt,status,extra={})=>D.tx.unshift({id:Date.now()+Math.random(),email,type,amt,status,...extra});
const A={
 login(f){const u=D.users.find(u=>(u.email===f.email)&&u.pw===f.pw);need(u,'Wrong email or password');need(!u.banned,'Account banned');D.me=u.email;D.ro=false},
 register(f){need(/^\S+@\S+\.\S+$/.test(f.email)&&f.pw.length>=6&&/^\d{5,15}$/.test(f.uid)&&/^\w{3,}$/.test(f.name),'Check: username, email, password 6+, UID numbers');need(!D.users.some(u=>u.email===f.email||u.uid===f.uid),'Email or UID already used');D.users.push({...f,dep:0,win:0});D.me=f.email;D.ro=false},
 demo(){D.me='demo@ztour.bd';D.ro=true},
 join(id){const u=player(),m=D.matches.find(m=>m.id==id);need(!m.results&&m.time>Date.now(),'Match closed');need(!m.joined.includes(u.email),'Already joined');need(m.joined.length<m.slots,'Slot full');need(u.dep+u.win>=m.fee,'Low balance. Please deposit');const d=Math.min(u.dep,m.fee);u.dep-=d;u.win-=m.fee-d;m.joined.push(u.email);log(u.email,'entry',m.fee,'approved')},
 deposit(f){const u=player(),a=+f.amt,t=f.trx.trim().toUpperCase();need(a>=50&&a<=5000,'Amount ৳50-৳5000');need(/^[A-Z0-9]{6,}$/.test(t),'Wrong TrxID');need(!D.tx.some(x=>x.trx===t),'TrxID already used');log(u.email,'deposit',a,'pending',{trx:t,via:f.via})},
 withdraw(f){const u=player(),a=+f.amt,held=D.tx.filter(x=>x.email===u.email&&x.type==='withdraw'&&x.status==='pending').reduce((s,x)=>s+x.amt,0);need(a>=MIN_WD,'Minimum ৳'+MIN_WD);need(a<=u.win-held,'Not enough winning balance');need(/^01\d{9}$/.test(f.num),'Wrong number');log(u.email,'withdraw',a,'pending',{num:f.num,via:f.via})},
 review(id,ok){admin();const x=D.tx.find(x=>x.id==id);need(x&&x.status==='pending','Already done');const u=D.users.find(u=>u.email===x.email);if(ok){if(x.type==='deposit')u.dep+=x.amt;else{need(u.win>=x.amt,'Not enough balance');u.win-=x.amt}}x.status=ok?'approved':'rejected'},
 create(f){admin();need(+f.fee>=0&&+f.slots>1&&+f.prize>=0&&f.time,'Fill all fields');D.matches.push({...mk(Date.now(),f.cat,0,+f.fee),mode:f.mode,map:f.map,time:+new Date(f.time),prize:+f.prize,kill:+f.kill||0,slots:+f.slots,room:f.room,pass:f.pass})},
 result(f){admin();const m=D.matches.find(m=>m.id==f.id);need(m&&!m.results,'Already published');const rows=m.joined.map((e,i)=>({email:e,kills:+f['k'+i]||0,prize:+f['p'+i]||0}));need(rows.length&&rows.every(r=>r.kills>=0&&r.prize>=0),'No players or bad value');rows.forEach(r=>{const u=D.users.find(u=>u.email===r.email),p=r.prize+r.kills*m.kill;r.total=p;u.win+=p;if(p)log(r.email,'prize',p,'approved')});m.results=rows},
 notice(f){admin();D.notice=f.text},
 ban(e){admin();const u=D.users.find(u=>u.email===e);need(!u.admin,'No');u.banned=!u.banned},
 logout(){D.me=null},
 lang(){D.lang=D.lang==='en'?'bn':'en'}
};
function act(n,...a){try{A[n](...a);save();if(n==='login'||n==='register'||n==='demo')location.hash=me().admin?'admin':'home';else if(n!=='lang'&&n!=='logout')alert(T('Done','হয়েছে'))}catch(e){alert(e)}draw()}
const send=(n,el)=>{act(n,Object.fromEntries(new FormData(el)));return false};
const form=(n,fields,btn)=>`<form class="c" onsubmit="return send('${n}',this)">${fields}<button class="r">${btn}</button></form>`;
const inp=(n,p,t='text')=>`<input name="${n}" placeholder="${p}" type="${t}">`;
const sel=(n,a)=>`<select name="${n}">${a.map(x=>`<option>${x}</option>`).join('')}</select>`;
function card(m){const u=me(),j=m.joined.includes(u.email),left=m.time-Date.now(),r=m.results&&m.results.find(r=>r.email===u.email);
return `<div class="c"><b>${m.cat} #${String(m.id).slice(-4)}</b><br><small>${m.mode} • ${esc(m.map)} • ${new Date(m.time).toLocaleString()}</small>
<p>${T('Entry','এন্ট্রি')} ৳${m.fee} • ${T('Prize','প্রাইজ')} ৳${m.prize} • ${T('Per kill','প্রতি কিল')} ৳${m.kill}</p><progress value="${m.joined.length}" max="${m.slots}"></progress><small>${m.joined.length}/${m.slots}${left>0?' • '+Math.ceil(left/6e4)+' min':''}</small>
${m.results?`<details><summary>${T('View Result','ফলাফল')}</summary>${m.results.map((r,i)=>`<p>${esc(D.users.find(u=>u.email===r.email).name)}: ${r.kills} kills, ৳${r.total}</p>`).join('')}</details>`:j?(left<=6e5?`<p>Room: <b>${esc(m.room)}</b> • Pass: <b>${esc(m.pass)}</b></p>`:`<p>${T('Joined. Room shows 10 min before.','জয়েন হয়েছে। ১০ মিনিট আগে রুম দেখাবে।')}</p>`):left>0?`<button class="r" onclick="confirm('Join? ৳${m.fee}')&&act('join',${m.id})">${T('Join Now','জয়েন করুন')}</button>`:''}</div>`}
const list=a=>a.map(card).join('')||'<p><small>—</small></p>';
function draw(){const u=me(),p=u?location.hash.slice(1)||'home':'login',$=s=>document.querySelector(s);
$('header').innerHTML=`<span><b class="z">Z</b> <b>TOUR BD</b></span><span>${u?`<a href="#wallet">৳${u.dep+u.win}</a> `:''}<button onclick="act('lang')">${T('বা | English','বাংলা | EN')}</button></span>`;
$('nav').innerHTML=u?[['home','Home','হোম'],['my','Matches','ম্যাচ'],['wallet','Wallet','ওয়ালেট'],['results','Results','ফলাফল'],['profile','Profile','প্রোফাইল']].map(x=>`<a class="${p===x[0]?'on':''}" href="#${x[0]}">${T(x[1],x[2])}</a>`).join(''):'';
let h='';
if(!u)h=`<div class="hero"><h1>${T('Welcome Back','স্বাগতম')}</h1>${form('login',inp('email','Email')+inp('pw','Password','password'),'LOGIN')}<details class="c"><summary>${T('Create Account','অ্যাকাউন্ট খুলুন')}</summary>${form('register',inp('name','Username')+inp('email','Email')+inp('pw','Password','password')+inp('uid','Free Fire UID'),'Register')}</details><button onclick="act('demo')">Demo Mode</button><small>18+ • <a href="https://t.me/Sapport07Z">Telegram @Sapport07Z</a></small></div>`;
else if(p==='home')h=`<h2>${esc(u.name)}</h2><div class="c">📢 ${esc(D.notice)}</div><div class="g">${CATS.map((c,i)=>`<a class="c" href="#cat" onclick="cat=${i}"><b>${c}</b><br><small>${D.matches.filter(m=>m.cat===c&&!m.results).length} open</small></a>`).join('')}</div>`;
else if(p==='cat'){const a=D.matches.filter(m=>m.cat===CATS[cat||0]),n=Date.now();h=`<h2>${CATS[cat||0]}</h2><h3>Upcoming</h3>${list(a.filter(m=>!m.results&&m.time>n))}<h3>Ongoing</h3>${list(a.filter(m=>!m.results&&m.time<=n))}<h3>Completed</h3>${list(a.filter(m=>m.results))}`}
else if(p==='my')h='<h2>My Matches</h2>'+list(D.matches.filter(m=>m.joined.includes(u.email)));
else if(p==='results')h='<h2>Results</h2>'+list(D.matches.filter(m=>m.results));
else if(p==='wallet')h=`<div class="c"><small>Total</small><h1>৳${u.dep+u.win}</h1>Deposit ৳${u.dep} • Winning ৳${u.win}</div><h3>Deposit</h3><p><small>Send Money: bKash ${PAY.bKash} / Nagad ${PAY.Nagad}</small></p>${form('deposit',sel('via',['bKash','Nagad'])+inp('amt','Amount 50-5000','number')+inp('trx','TrxID'),'Deposit')}<h3>Withdraw</h3>${form('withdraw',sel('via',['bKash','Nagad'])+inp('amt','Amount (min '+MIN_WD+')','number')+inp('num','01XXXXXXXXX'),'Withdraw')}<h3>History</h3>${D.tx.filter(x=>x.email===u.email).map(x=>`<div class="c">${x.type} ৳${x.amt} • ${x.status}</div>`).join('')}`;
else if(p==='profile')h=`<div class="c"><h2>${esc(u.name)}</h2>UID ${esc(u.uid)}</div><a class="c" style="display:block" href="https://t.me/Sapport07Z">Support: Telegram @Sapport07Z</a><details class="c"><summary>Rules</summary>No hacking or team-up (ban). Join on time. Room ID 10 minutes before. Withdraw in 24 hours. 18+ only.</details>${u.admin?'<a class="c" style="display:block" href="#admin">Admin Panel</a>':''}<button class="r" onclick="location.hash='';act('logout')">Logout</button>`;
else if(p==='admin'&&u.admin)h=`<h2>Admin</h2><div class="g"><div class="c">Users<h2>${D.users.length-1}</h2></div><div class="c">Matches<h2>${D.matches.length}</h2></div></div><h3>Payments</h3>${D.tx.filter(x=>x.status==='pending').map(x=>`<div class="c">${esc(x.email)}<br>${x.type} ৳${x.amt} • ${x.via} ${esc(x.trx||x.num)}<div class="g"><button class="r" onclick="act('review',${x.id},true)">Approve</button><button onclick="act('review',${x.id},false)">Reject</button></div></div>`).join('')||'—'}
<h3>Create match</h3>${form('create',sel('cat',CATS)+sel('mode',['Solo','Duo','Squad'])+inp('map','Map')+inp('time','','datetime-local')+inp('fee','Entry fee','number')+inp('prize','Prize pool','number')+inp('kill','Per kill','number')+inp('slots','Slots','number')+inp('room','Room ID')+inp('pass','Room password'),'Publish')}
<h3>Publish result</h3>${D.matches.filter(m=>!m.results&&m.joined.length).map(m=>form('result',`<b>${m.cat} #${String(m.id).slice(-4)}</b><input type="hidden" name="id" value="${m.id}">`+m.joined.map((e,i)=>`<p>${esc(e)}</p><div class="g">${inp('k'+i,'Kills','number')}${inp('p'+i,'Rank prize ৳','number')}</div>`).join(''),'Publish result')).join('')||'—'}
<h3>Users</h3>${D.users.filter(x=>!x.admin).map(x=>`<div class="c">${esc(x.name)} • ৳${x.dep+x.win}<button onclick="act('ban','${esc(x.email)}')">${x.banned?'Unban':'Ban'}</button></div>`).join('')}<h3>Notice</h3>${form('notice',inp('text','Notice'),'Save')}`;
$('main').innerHTML=h}
onhashchange=draw;draw();
