// Public settings only, read from Vercel Environment Variables. Never add secrets here.
const KEYS = ["APP_DOMAIN","APP_DOWNLOAD_URL","TELEGRAM_SUPPORT","TELEGRAM_URL","ADMIN_EMAIL","BKASH_NUMBER","NAGAD_NUMBER",
  "FIREBASE_API_KEY","FIREBASE_AUTH_DOMAIN","FIREBASE_PROJECT_ID","FIREBASE_STORAGE_BUCKET","FIREBASE_MESSAGING_SENDER_ID","FIREBASE_APP_ID"];
module.exports = (req, res) => {
  const env = {};
  for (const k of KEYS) if (process.env[k]) env[k] = process.env[k];
  res.setHeader("Content-Type", "application/javascript; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.status(200).send("window.__ENV__=" + JSON.stringify(env).replace(/</g, "\\u003c") + ";");
};
