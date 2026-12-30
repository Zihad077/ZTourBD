/* ============================================================
   Z Tour BD — Cloud Functions (server-side authority)
   Money, results, bans and roles change ONLY here, inside
   Firestore transactions, after verifying the caller.
   Deploy:  cd functions && npm install
            firebase functions:secrets:set ADMIN_EMAIL   (or set env)
            firebase deploy --only functions,firestore:rules
   Set ADMIN_EMAIL to the same email as config.js adminEmail.
   ============================================================ */
const { onCall, HttpsError } = require("./shim");
const admin = require("firebase-admin");
admin.initializeApp({ credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
const db = admin.firestore();
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || "admin@your-domain.com";

function requireAuth(req) {
  if (!req.auth) throw new HttpsError("unauthenticated", "Login required.");
  return req.auth;
}
async function requireAdmin(req) {
  const auth = requireAuth(req);
  if (auth.token.email === ADMIN_EMAIL) return auth;
  const doc = await db.collection("users").doc(auth.uid).get();
  if (doc.exists && doc.data().role === "admin") return auth;
  throw new HttpsError("permission-denied", "Admin only.");
}
function txLog(t, userId, label, amount, kind) {
  const ref = db.collection("txs").doc("t" + Date.now() + Math.floor(Math.random() * 1e6));
  t.set(ref, { userId, label, amount, kind, time: Date.now() });
}

/* Join a match: checks slot/balance, deducts entry (deposit first),
   adds the player and updates the room-secret access list. */
exports.joinMatch = onCall(async (req) => {
  const auth = requireAuth(req);
  const matchId = String(req.data.matchId || "");
  if (!matchId) throw new HttpsError("invalid-argument", "matchId required.");
  const matchRef = db.collection("matches").doc(matchId);
  const userRef = db.collection("users").doc(auth.uid);
  const secretRef = db.collection("roomSecrets").doc(matchId);
  await db.runTransaction(async (t) => {
    const [mSnap, uSnap, sSnap] = await Promise.all([t.get(matchRef), t.get(userRef), t.get(secretRef)]);
    if (!mSnap.exists) throw new HttpsError("not-found", "Match not found.");
    if (!uSnap.exists) throw new HttpsError("not-found", "Profile not found.");
    const m = mSnap.data(), u = uSnap.data();
    if (u.banned) throw new HttpsError("permission-denied", "Account banned.");
    if (m.status !== "upcoming") throw new HttpsError("failed-precondition", "Match is not open for joining.");
    const joined = m.joined || [];
    if (Date.now() >= Number(m.start)) throw new HttpsError("failed-precondition", "Match already started.");
    if (joined.includes(auth.uid)) throw new HttpsError("already-exists", "Already joined.");
    if ((m.filled || 0) >= m.slots) throw new HttpsError("resource-exhausted", "Slots are full.");
    const entry = Number(m.entry) || 0;
    const dep = Number(u.dep) || 0, win = Number(u.win) || 0;
    if (dep + win < entry) throw new HttpsError("failed-precondition", "Not enough balance.");
    const fromDep = Math.min(dep, entry);
    t.update(userRef, { dep: dep - fromDep, win: win - (entry - fromDep) });
    t.update(matchRef, { filled: (m.filled || 0) + 1, joined: [...joined, auth.uid] });
    if (sSnap.exists) t.update(secretRef, { joined: [...(sSnap.data().joined || []), auth.uid] });
    if (entry > 0) txLog(t, auth.uid, "Match Entry #" + matchId, -entry, "entry");
  });
  return { ok: true };
});

/* Approve/reject a deposit or withdraw request (admin). */
exports.decidePayment = onCall(async (req) => {
  await requireAdmin(req);
  const paymentId = String(req.data.paymentId || "");
  const approve = !!req.data.approve;
  const payRef = db.collection("payments").doc(paymentId);
  await db.runTransaction(async (t) => {
    const pSnap = await t.get(payRef);
    if (!pSnap.exists) throw new HttpsError("not-found", "Payment not found.");
    const p = pSnap.data();
    if (p.status !== "pending") throw new HttpsError("failed-precondition", "Already decided.");
    const userRef = db.collection("users").doc(p.userId);
    const uSnap = await t.get(userRef);
    if (!uSnap.exists) throw new HttpsError("not-found", "User not found.");
    const u = uSnap.data();
    if (approve && p.type === "deposit") {
      t.update(userRef, { dep: (Number(u.dep) || 0) + p.amount });
      txLog(t, p.userId, "Deposit via " + p.method, p.amount, "deposit");
    } else if (approve && p.type === "withdraw") {
      if ((Number(u.win) || 0) < p.amount)
        throw new HttpsError("failed-precondition", "Winning balance too low.");
      t.update(userRef, { win: (Number(u.win) || 0) - p.amount });
      txLog(t, p.userId, "Withdraw via " + p.method, -p.amount, "withdraw");
    }
    t.update(payRef, { status: approve ? "approved" : "rejected", decidedAt: Date.now() });
  });
  return { ok: true };
});

/* Publish top-3 result: credits prizes + stats + leaderboard (admin). */
exports.publishResult = onCall(async (req) => {
  await requireAdmin(req);
  const matchId = String(req.data.matchId || "");
  const picks = Array.isArray(req.data.picks) ? req.data.picks : [];
  if (picks.length !== 3 || new Set(picks.map((x) => x.uid)).size !== 3)
    throw new HttpsError("invalid-argument", "Pick 3 different players.");
  const matchRef = db.collection("matches").doc(matchId);
  const resultRef = db.collection("results").doc(matchId);
  await db.runTransaction(async (t) => {
    const [mSnap, rSnap] = await Promise.all([t.get(matchRef), t.get(resultRef)]);
    if (!mSnap.exists) throw new HttpsError("not-found", "Match not found.");
    if (rSnap.exists) throw new HttpsError("already-exists", "Result already published.");
    const m = mSnap.data();
    if (picks.some((x) => !(m.joined || []).includes(String(x.uid))))
      throw new HttpsError("failed-precondition", "Winner did not join this match.");
    const rows = [];
    const snaps = await t.getAll(...picks.map((x) => db.collection("users").doc(String(x.uid))));
    for (let i = 0; i < 3; i++) {
      const pick = picks[i];
      const kills = Math.max(0, Math.floor(Number(pick.kills) || 0));
      const userRef = db.collection("users").doc(String(pick.uid));
      const uSnap = snaps[i];
      if (!uSnap.exists) throw new HttpsError("not-found", "Winner profile not found.");
      const u = uSnap.data();
      const prize = (Number((m.prizes || [])[i]) || 0) + kills * (Number(m.perKill) || 0);
      rows.push({ name: u.username || "Player", rank: i + 1, kills, prize });
      const stats = {
        win: (Number(u.win) || 0) + prize,
        winnings: (Number(u.winnings) || 0) + prize,
        monthWinnings: (Number(u.monthWinnings) || 0) + prize,
        weekWinnings: (Number(u.weekWinnings) || 0) + prize,
        matches: (Number(u.matches) || 0) + 1,
        kills: (Number(u.kills) || 0) + kills,
      };
      t.update(userRef, stats);
      t.set(db.collection("leaderboard").doc(String(pick.uid)), {
        name: u.username || "Player", kills: stats.kills, matches: stats.matches,
        win: Number(u.winRate) || 0, earn: stats.winnings,
        month: stats.monthWinnings, week: stats.weekWinnings,
      }, { merge: true });
      if (prize > 0) txLog(t, String(pick.uid), "Match Win #" + matchId, prize, "win");
    }
    t.set(resultRef, { rows, matchId, time: Date.now() });
    t.update(matchRef, { status: "completed" });
  });
  return { ok: true };
});

/* Manual balance adjustment with audit reason (admin). */
exports.adjustBalance = onCall(async (req) => {
  await requireAdmin(req);
  const uid = String(req.data.uid || "");
  const amount = Math.floor(Number(req.data.amount) || 0);
  const reason = String(req.data.reason || "").trim();
  if (!uid || !amount || !reason)
    throw new HttpsError("invalid-argument", "uid, amount and reason required.");
  const userRef = db.collection("users").doc(uid);
  await db.runTransaction(async (t) => {
    const uSnap = await t.get(userRef);
    if (!uSnap.exists) throw new HttpsError("not-found", "User not found.");
    const u = uSnap.data();
    let dep = Number(u.dep) || 0, win = Number(u.win) || 0;
    if (amount > 0) win += amount;
    else {
      let rest = -amount;
      const fromWin = Math.min(win, rest); win -= fromWin; rest -= fromWin;
      if (dep < rest) throw new HttpsError("failed-precondition", "Balance too low to deduct.");
      dep -= rest;
    }
    t.update(userRef, { dep, win });
    txLog(t, uid, "Admin adjustment — " + reason, amount, "admin");
  });
  return { ok: true };
});

/* Ban / unban a player (admin). */
exports.setBan = onCall(async (req) => {
  await requireAdmin(req);
  const uid = String(req.data.uid || "");
  if (!uid) throw new HttpsError("invalid-argument", "uid required.");
  await db.collection("users").doc(uid).update({ banned: !!req.data.banned });
  return { ok: true };
});

/* ---- Profile (own account only, uid from auth token) ---- */
exports.createProfile = onCall(async (req) => {
  const auth = requireAuth(req);
  const d = req.data || {};
  const username = String(d.username || "").trim();
  if (!/^[A-Za-z0-9_]{3,20}$/.test(username))
    throw new HttpsError("invalid-argument", "Invalid username.");
  const dup = await db.collection("users").where("username", "==", username).limit(1).get();
  if (!dup.empty && dup.docs[0].id !== auth.uid)
    throw new HttpsError("already-exists", "Username already exists.");
  const profile = {
    first: String(d.first || "").slice(0, 40), last: String(d.last || "").slice(0, 40),
    username, email: auth.token.email || "", uid: String(d.uid || "").slice(0, 15),
    ign: String(d.ign || "").slice(0, 40), role: "player",
    dep: 0, win: 0, matches: 0, winnings: 0, monthWinnings: 0, weekWinnings: 0,
    kills: 0, winRate: 0, level: 1, banned: false,
  };
  // Never overwrite an existing account (would reset money and ban).
  if ((await db.collection("users").doc(auth.uid).get()).exists) return { ok: true };
  await db.collection("users").doc(auth.uid).create(profile);
  await db.collection("leaderboard").doc(auth.uid).set(
    { name: username, kills: 0, matches: 0, win: 0, earn: 0, month: 0, week: 0 });
  return { ok: true };
});
exports.updateProfile = onCall(async (req) => {
  const auth = requireAuth(req);
  const d = req.data || {};
  await db.collection("users").doc(auth.uid).set({
    first: String(d.first || "").slice(0, 40), last: String(d.last || "").slice(0, 40),
    uid: String(d.uid || "").slice(0, 15), ign: String(d.ign || "").slice(0, 40),
  }, { merge: true });
  return { ok: true };
});

/* ---- Payment request (own, pending, validated amount/number) ---- */
exports.createPaymentRequest = onCall(async (req) => {
  const auth = requireAuth(req);
  const d = req.data || {};
  const amount = Math.floor(Number(d.amount) || 0);
  const number = String(d.number || "").replace(/[^0-9]/g, "");
  const type = d.type === "withdraw" ? "withdraw" : "deposit";
  const method = d.method === "nagad" ? "nagad" : "bkash";
  if (amount < 10 || amount > 50000)
    throw new HttpsError("invalid-argument", "Amount must be 10-50000.");
  if (!/^01[3-9][0-9]{8}$/.test(number))
    throw new HttpsError("invalid-argument", "Invalid bKash/Nagad number.");
  const trx = String(d.trx || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 20);
  if (type === "deposit" && !/^[A-Z0-9]{6,20}$/.test(trx))
    throw new HttpsError("invalid-argument", "Invalid TrxID.");
  if (type === "withdraw" && amount < 100)
    throw new HttpsError("invalid-argument", "Minimum withdraw 100.");
  const ref = db.collection("payments").doc();
  await db.runTransaction(async (t) => {
    if (type === "deposit") {
      const old = await t.get(db.collection("payments").where("trx", "==", trx).limit(1));
      const lock = db.collection("trxLocks").doc(trx);
      if (!old.empty || (await t.get(lock)).exists)
        throw new HttpsError("already-exists", "TrxID already used.");
      t.create(lock, { userId: auth.uid });
    } else {
      const userRef = db.collection("users").doc(auth.uid);
      const u = await t.get(userRef);
      const pending = await t.get(db.collection("payments")
        .where("userId", "==", auth.uid).where("type", "==", "withdraw").where("status", "==", "pending"));
      const held = pending.docs.reduce((sum, x) => sum + (Number(x.data().amount) || 0), 0);
      if (!u.exists || u.data().banned || amount > (Number(u.data().win) || 0) - held)
        throw new HttpsError("failed-precondition", "Amount exceeds winning balance.");
      t.update(userRef, { lastWithdrawAt: Date.now() }); // forces parallel requests to retry
    }
    t.set(ref, { userId: auth.uid, type, method, amount, number, trx, status: "pending", time: Date.now() });
  });
  return { ok: true, id: ref.id };
});

/* ---- Admin content (matches, room, notices, settings) ---- */
exports.adminSaveMatch = onCall(async (req) => {
  await requireAdmin(req);
  const m = (req.data && req.data.match) || {};
  const id = String(m.id || "");
  if (!id || !m.title) throw new HttpsError("invalid-argument", "Match id/title required.");
  const clean = {
    cat: String(m.cat || "br"), title: String(m.title).slice(0, 80),
    mode: ["Solo", "Duo", "Squad"].includes(m.mode) ? m.mode : "Solo",
    map: ["Bermuda", "Purgatory", "Kalahari"].includes(m.map) ? m.map : "Bermuda",
    start: Number(m.start) || Date.now(), entry: Math.max(0, Math.floor(Number(m.entry) || 0)),
    prize: Math.max(0, Math.floor(Number(m.prize) || 0)),
    perKill: Math.max(0, Math.floor(Number(m.perKill) || 0)),
    prizes: (Array.isArray(m.prizes) ? m.prizes : [0, 0, 0]).slice(0, 3)
      .map((x) => Math.max(0, Math.floor(Number(x) || 0))),
    slots: Math.min(200, Math.max(2, Math.floor(Number(m.slots) || 48))),
    status: ["draft", "upcoming", "ongoing", "completed"].includes(m.status) ? m.status : "draft",
  };
  const ref = db.collection("matches").doc(id);
  // Joined players are server-owned: admin edits must not overwrite them.
  await db.runTransaction(async (t) => {
    const old = await t.get(ref);
    t.set(ref, old.exists ? clean : { ...clean, filled: 0, joined: [], roomSent: false }, { merge: true });
  });
  return { ok: true };
});
exports.adminDeleteMatch = onCall(async (req) => {
  await requireAdmin(req);
  const id = String(req.data.matchId || "");
  const snap = await db.collection("matches").doc(id).get();
  const d = snap.data() || {};
  if ((d.joined || []).length && d.entry > 0 && d.status !== "completed")
    throw new HttpsError("failed-precondition", "Players paid for this match. Refund them first.");
  await db.collection("matches").doc(id).delete();
  await db.collection("roomSecrets").doc(id).delete().catch(() => {});
  return { ok: true };
});
exports.adminSendRoom = onCall(async (req) => {
  await requireAdmin(req);
  const id = String(req.data.matchId || "");
  const roomId = String(req.data.roomId || "").trim();
  const roomPass = String(req.data.roomPass || "").trim();
  if (!id || !roomId || !roomPass)
    throw new HttpsError("invalid-argument", "Room ID/password required.");
  const mSnap = await db.collection("matches").doc(id).get();
  if (!mSnap.exists) throw new HttpsError("not-found", "Match not found.");
  const m = mSnap.data();
  await db.collection("roomSecrets").doc(id).set({
    matchId: id, roomId, roomPass, joined: m.joined || [],
    releaseAt: (Number(m.start) || Date.now()) - 10 * 60e3,
  });
  await db.collection("matches").doc(id).update({ roomSent: true });
  const nid = "n" + Date.now();
  await db.collection("notifs").doc(nid).set({
    title: "Room ID ready",
    body: (m.title || "Match") + " room details are in My Matches.", time: Date.now(),
  });
  return { ok: true };
});
exports.adminSaveNotice = onCall(async (req) => {
  await requireAdmin(req);
  const id = String(req.data.id || "n" + Date.now());
  const text = String(req.data.text || "").trim().slice(0, 300);
  if (!text) throw new HttpsError("invalid-argument", "Notice text required.");
  await db.collection("notices").doc(id).set({ text, time: Date.now() }, { merge: true });
  return { ok: true };
});
exports.adminDeleteNotice = onCall(async (req) => {
  await requireAdmin(req);
  await db.collection("notices").doc(String(req.data.id || "")).delete();
  return { ok: true };
});
exports.adminSaveSettings = onCall(async (req) => {
  await requireAdmin(req);
  const d = req.data || {};
  const num = (v) => {
    const x = String(v || "").replace(/[^0-9]/g, "");
    return /^01[3-9][0-9]{8}$/.test(x) ? x : "01XXX-XXXXXX";
  };
  await db.collection("settings").doc("app").set({
    payNumbers: { bkash: num(d.payNumbers && d.payNumbers.bkash),
                  nagad: num(d.payNumbers && d.payNumbers.nagad) },
    hiddenCats: Array.isArray(d.hiddenCats) ? d.hiddenCats.map(String).slice(0, 30) : [],
  }, { merge: true });
  return { ok: true };
});
