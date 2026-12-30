const admin = require("firebase-admin");

module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });
  try {
    const logic = require("../lib/logic");
    const { name, data } = req.body || {};
    if (!Object.prototype.hasOwnProperty.call(logic, name)) return res.status(404).json({ error: "Unknown action" });
    const idToken = String(req.headers.authorization || "").replace("Bearer ", "");
    let auth = null;
    if (idToken) {
      try {
        const token = await admin.auth().verifyIdToken(idToken);
        auth = { uid: token.uid, token };
      } catch (e) { return res.status(401).json({ error: "Please login again." }); }
    }
    res.status(200).json(await logic[name]({ auth, data: data || {} }));
  } catch (e) {
    const known = e.constructor.name === "HttpsError";
    if (!known) console.error(e);
    res.status(known ? 400 : 500).json({ error: known ? e.message : "Server error" });
  }
};
