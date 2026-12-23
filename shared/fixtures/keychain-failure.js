"use strict";

// CLI の子プロセスだけで OS と OAuth の入出力を差し替える。
const path = require("node:path");
const scripts = path.dirname(process.argv[1]);
const drive = path.basename(process.argv[1]) === "auth.js";
const auth = drive ? path.join(scripts, "auth") : scripts;
const store = require(path.join(auth, "token-store"));
const record = {
  version: 1,
  client_id: "dummy-client",
  client_secret: "DUMMY_SECRET",
  access_token: "DUMMY_ACCESS",
  refresh_token: "DUMMY_REFRESH",
  expires_at: 1,
};

const options = {
  platform: "darwin",
  async execFileAsync(command, args) {
    if (args[0] === "find-generic-password") return { stdout: JSON.stringify(record) };
    if (args[0] !== "add-generic-password") throw new Error("unexpected operation");
    throw new Error(`Command failed: ${command} ${args.join(" ")}`);
  },
};
const { readTokenRecord, writeTokenRecord, describeTokenStore } = store;
store.readTokenRecord = () => readTokenRecord(options);
store.writeTokenRecord = (value) => writeTokenRecord(value, options);
store.describeTokenStore = () => describeTokenStore(options);

if (drive) {
  const runtime = require(path.join(auth, "token-runtime"));
  record.scope = runtime.READONLY_SCOPES.join(" ");
  global.fetch = async (url) => {
    if (url !== runtime.TOKEN_URI) throw new Error("unexpected request");
    return { ok: true, json: async () => ({ access_token: "DUMMY_NEW", expires_in: 3600 }) };
  };
}

// ブラウザ認証を省略し、ログインで得たレコードの保存から実行する。
const oauth = require(path.join(auth, "oauth-login"));
oauth.parseArgs = () => ({});
oauth.login = () => store.writeTokenRecord(record);
