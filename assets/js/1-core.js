"use strict";
/* ================= Z Tour BD — production build =================
   Data layer: Firebase Auth + Firestore (see ZData below).
   Add real keys in CONFIG (production folder: assets/js/config.js
   + .env.example) and the app goes live. Until then every list is
   an honest empty state — no placeholder accounts or fake data. */
/* Config lives in assets/js/config.js (see .env.example). */
var CONFIG=window.ZTOUR_CONFIG;
var DB=null;
function seedDB(){
  return {
    lang:"en",
    payNumbers:{bkash:CONFIG.payNumbers.bkash,nagad:CONFIG.payNumbers.nagad},
    notices:[],
    users:[],
    categories:[
      {id:"br",name:"BR MATCH",sub:"Solo • Duo • Squad",subBn:"সোলো • ডুও • স্কোয়াড",icon:"parachute",hue:"linear-gradient(150deg,#1d8fd1,#0d4d73 55%,#123a2a)"},
      {id:"brs",name:"BR SURVIVAL",sub:"Last man standing",subBn:"শেষ পর্যন্ত টিকে থাকো",icon:"flame",hue:"linear-gradient(150deg,#8c2b12,#4d1408 55%,#1c1d24)"},
      {id:"pro",name:"PROLEAGUE",sub:"Pro players only",subBn:"শুধু প্রো প্লেয়ারদের জন্য",icon:"trophy",hue:"linear-gradient(150deg,#8a6a10,#4d3a05 55%,#14213d)"},
      {id:"cs",name:"CLASH SQUAD",sub:"4 vs 4",subBn:"৪ বনাম ৪",icon:"users",hue:"linear-gradient(150deg,#a30d22,#4d0812 55%,#1c1d24)"},
      {id:"lw",name:"LONE WOLF",sub:"1 vs 1",subBn:"১ বনাম ১",icon:"moon",hue:"linear-gradient(150deg,#3a3f4a,#14151c 60%,#3d0a14)"},
      {id:"cs2",name:"CS 2 VS 2",sub:"Duo clash",subBn:"ডুও ক্ল্যাশ",icon:"swords",hue:"linear-gradient(150deg,#7a1030,#2b0a3d 60%,#0d2b4d)"},
      {id:"cs1",name:"CS 1 VS 1",sub:"Solo clash",subBn:"সোলো ক্ল্যাশ",icon:"target",hue:"linear-gradient(150deg,#4a4f5a,#1a1c22 60%,#0d2b3d)"},
      {id:"lw2",name:"LONE WOLF 2 VS 2",sub:"2 vs 2",subBn:"২ বনাম ২",icon:"moon",hue:"linear-gradient(150deg,#5e1f6e,#2b0a3d 55%,#4d0812)"},
      {id:"lw1",name:"LONE WOLF 1 VS 1",sub:"1 vs 1",subBn:"১ বনাম ১",icon:"shield",hue:"linear-gradient(150deg,#0d4d73,#3d0a2b 60%,#1c1d24)"},
      {id:"custom",name:"CUSTOM",sub:"Custom room",subBn:"কাস্টম রুম",icon:"grid",hue:"linear-gradient(150deg,#3d1a6e,#14103d 55%,#0d3d4d)"},
      {id:"free",name:"FREE MATCH",sub:"No entry fee",subBn:"কোনো এন্ট্রি ফি নেই",icon:"gift",hue:"linear-gradient(150deg,#a35c08,#5e2b05 55%,#4d0812)",wide:true}
    ],
    matches:[],
    results:{},
    payments:[],
    txs:[],
    leaderboard:[],
    activity:[],
    notifs:[]
  };
}
DB=seedDB();
var S={user:null,view:"login",authMode:"login",cat:null,matchTab:"upcoming",myTab:"upcoming",
  resultTab:"mine",lbTab:"all",walletAmt:200,walletMethod:"bkash",txFilter:"all",
  adminTab:"dashboard",adminMatchTab:"ongoing",adminUserTab:"all",adminPayTab:"deposit",
  selUser:null,userSearch:"",chat:[],faqOpen:-1,prizeOpen:{},editMatch:null,resultMatch:null,
  notifRead:false,scrollPos:{},busy:{}};

