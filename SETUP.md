# マーケットプレイスのセットアップ

## 登録

```sh
# Claude Code
claude plugin marketplace add whatarule/scoped-connectors

# Codex
codex plugin marketplace add whatarule/scoped-connectors
```

## macOS での認証情報のエラー表示に関する更新

Google Drive 0.3.1、Slack 0.4.3 で、Keychain への保存に失敗した際に認証情報がエラー文に含まれる問題を修正しました。更新しても、過去の会話やログに記録された値は消えません。

Claude Code ではマーケットプレイスを更新し、利用中のプラグインの行だけを実行してから Claude Code を再起動してください。

```sh
claude plugin marketplace update scoped-connectors
claude plugin update google-drive@scoped-connectors
claude plugin update slack@scoped-connectors
```

Codex では `codex plugin marketplace upgrade scoped-connectors` でカタログを更新し、`/plugins` で利用中のプラグインに上記の版以降が適用されていることを確認してください。

## 参考: 削除

```sh
# Claude Code
claude plugin marketplace remove scoped-connectors

# Codex
codex plugin marketplace remove scoped-connectors
```
