/* ============================================================
   Z Tour BD — runtime config
   ------------------------------------------------------------
   Fill these from your Firebase project + business details.
   Values can also be injected by your host/build as
   window.__ENV__ = { FIREBASE_API_KEY: "...", ... }
   (see .env.example). A static site cannot read a .env file
   in the browser by itself.
   NEVER put server secrets here (service-account keys, private
   keys, payment PINs). Firebase web config keys are public
   identifiers — your Firestore Security Rules protect data.
   While keys are placeholders the app shows a setup notice
   and honest empty states. No demo accounts or fake data.
   ============================================================ */
(function () {
  var ENV = window.__ENV__ || {};
  function pick(key, fallback) { return ENV[key] || fallback; }
  window.ZTOUR_CONFIG = {
    appName: "Z Tour BD",
    domain: pick("APP_DOMAIN", "https://your-domain.com"),
    downloadUrl: pick("APP_DOWNLOAD_URL", "https://your-domain.com/download"),
    telegram: pick("TELEGRAM_SUPPORT", "@Sapport07Z"),
    telegramUrl: pick("TELEGRAM_URL", "https://t.me/Sapport07Z"),
    /* The Firebase Auth user with this email gets the Admin panel.
       Create it in Firebase Console > Authentication, then set
       the same email here / in ADMIN_EMAIL. No password in code. */
    adminEmail: pick("ADMIN_EMAIL", "admin@your-domain.com"),
    payNumbers: {
      bkash: pick("BKASH_NUMBER", "01XXX-XXXXXX"),
      nagad: pick("NAGAD_NUMBER", "01XXX-XXXXXX")
    },
    firebase: {
      apiKey: pick("FIREBASE_API_KEY", "YOUR_FIREBASE_API_KEY"),
      authDomain: pick("FIREBASE_AUTH_DOMAIN", "YOUR_PROJECT.firebaseapp.com"),
      projectId: pick("FIREBASE_PROJECT_ID", "YOUR_PROJECT_ID"),
      storageBucket: pick("FIREBASE_STORAGE_BUCKET", "YOUR_PROJECT.appspot.com"),
      messagingSenderId: pick("FIREBASE_MESSAGING_SENDER_ID", "YOUR_SENDER_ID"),
      appId: pick("FIREBASE_APP_ID", "YOUR_APP_ID")
    }
  };
})();
