# macOS Keychain 保存失敗時に認証情報を表示しないための修正計画

2026-12-23 作成。ローカル実装・テスト済み。公開と配布後の確認は未実施。Slack は既存の Claude Code 用 manifest のみ更新。

## 問題と確認範囲

Google Drive 0.3.0 で `auth.js status` を実行すると、トークンの更新後に macOS Keychain への保存が失敗した場合、トークンや client secret が標準エラーに出力され、ログに残る可能性がある。

修正前の処理の流れをダミーの認証情報で確認した。

1. `plugins/google-drive/scripts/auth/cli.js` の `getStatus` は接続確認のためアクセストークンを取得する。
2. 更新が必要なときは `auth/token-runtime.js` の `refreshTokenRecord` が更新済みレコードを保存する。
3. `shared/scripts/token-store/mac-keychain.js` の `writeMacTokenRecord` は JSON 全体を `security add-generic-password` の引数に渡す。読み取り・削除と異なり、保存時の例外をそのまま呼び出し元に返す。
4. CLI の `main` が例外の message を標準エラーに出す。コマンド引数を含む失敗を模擬し、ダミー値が保存関数の例外文に残ることを確認した。

Slack 0.4.2 も同じ保存処理を使うため、修正対象に含める。

## 実装順序

1. **回帰テストを先に追加する。** `shared/test/mac-keychain.test.js` で既存の execFileAsync 注入を使い、ダミーの access_token、refresh_token、client_secret を含む失敗を作る。message、cmd、stdout、stderr に別々の目印を置き、現行実装でテストが失敗することを確認する。実際の Keychain や外部 API は使わない。
2. **共通の保存関数で例外を置き換える。** JSON 化からコマンド実行までを try/catch で囲み、失敗時は「macOS Keychain に認証情報を保存できませんでした。サンドボックスの制限とキーチェーンへのアクセス権を確認してください。」という新しい Error を投げる。元の例外や cause、引数、出力は引き継がず、ログにも残さない。成功時の戻り値、保存形式、更新条件は維持する。保存失敗時は処理を中断する。
3. **両プラグインへ反映する。** `node tools/sync-shared.js` を実行し、Google Drive と Slack の `scripts/_shared` の差分が意図した変更だけであることを確認する。
4. **CLI まで検証する。** Google Drive の status で期限切れレコード読み取り、更新成功、保存失敗を順に模擬する。子プロセスで CLI を起動し、終了コード 1、成功表示なし、標準エラーに固定文あり、標準出力・標準エラーに全目印とコマンド本文なしを確認する。両プラグインのログイン保存失敗もテストする。共通テストでは stack と例外の全プロパティにも目印がないことを確認する。
5. **配布する。** パッチ版の候補は Google Drive 0.3.1 と Slack 0.4.3。各プラグインの Claude Code・Codex 用 manifest を揃える。配布物で同じ失敗テストを行い、旧版利用者向けに更新方法と、過去のログには修正が遡及しない旨を案内する。

## 完了条件

- 上記の失敗テストに加え、通常の保存、更新不要の status、読み取り・削除、Windows の既存テストが通る。
- 次のコマンドがすべて成功し、配布版でもダミー値が出力されない。

```sh
node tools/sync-shared.js --check
node --test shared/test/*.test.js plugins/google-drive/scripts/test/*.test.js plugins/slack/scripts/test/*.test.js
git diff --check
```

## 別途扱う事項

- 今回の固定文で防げる範囲は保存失敗時の例外経由の表示。プロセス引数には引き続き値が入る。引数からも除く対応は、Keychain API を直接利用する方法などを既存データとの互換性も含めて別途検討する。
- 今回の計画では OAuth 設定変更、既存ログの削除、認証情報の操作は行わない。
