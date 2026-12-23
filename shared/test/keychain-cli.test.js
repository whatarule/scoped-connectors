"use strict";

const { it } = require("node:test");
const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const path = require("node:path");

const fixture = require.resolve("../fixtures/keychain-failure");
for (const [script, command] of [
  ["google-drive/scripts/auth.js", "status"],
  ["google-drive/scripts/auth.js", "login"],
  ["slack/scripts/slack-auth.js", "login"],
]) {
  it(`${script} ${command} の保存失敗時に認証情報を出力しない`, () => {
    const cli = path.resolve(__dirname, "../../plugins", script);
    const result = spawnSync(process.execPath, ["--require", fixture, cli, command], {
      encoding: "utf8",
      timeout: 10000,
    });
    assert.ifError(result.error);
    assert.equal(result.status, 1);
    assert.equal(result.stdout, "");
    assert.doesNotMatch(result.stderr, /DUMMY_|add-generic-password|Command failed/);
    assert.match(result.stderr, /^エラー: macOS Keychain に認証情報を保存できませんでした。/);
  });
}
