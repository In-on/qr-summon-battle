# QR召喚バトル（Claude Code 向けの最初のメモ）

このフォルダで作業を始めたら、**まず `HANDOFF_TREASURE.md` を全部読む**こと（いちばん新しい引き継ぎ）。
そのあと `HANDOFF_3D.md`（守ること）と `HANDOFF.md`（iPhoneアプリ・サーバー）も読む。

いちばん大事なこと：
- オーナーとは**日本語で、短く、やさしく**話す。わからない点は作る前に質問する。
- **Web版（GitHub Pages = main ブランチ）を壊さない**。大きな変更の前には一言説明してから進める。
- プレイヤーのセーブ（`localStorage` の `qrSummonersV4`、`save` の形）と、QRからモンスターを作る `gen()` を変えない。
- 作業は `feature-treasure` ブランチ。変更したら `#verTag` の番号を1つ上げる。
