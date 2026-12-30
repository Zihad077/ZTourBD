class HttpsError extends Error { constructor(code, msg) { super(msg); this.code = code; } }
module.exports = { HttpsError, onCall: (fn) => fn };
