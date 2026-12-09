# About

納蘭音韻の大図書館へようこそ。

本サイトは **Nalanyinyun Gakuen Library Iinkai** によって運営されており、校内のすべての学生に向けて 24 時間開放されています。文学や技術に関する書籍を不定期で更新していますので、ぜひフッターの **Email Subscription** から新着通知をご購読ください。

図書委員から、ご登録いただいたメールアドレス宛てにコンテンツやサイトについてのご意見を伺うことがあります。また、閲覧者の皆様からのメールでのご連絡もいつでも歓迎しております。

_**読書中の図書委員にちょっかいを出さないでください。**_

---

## サイト検証（PGP）

本サイトの所有権を確認したり、本サイトで公開された声明が改ざんされていないことを検証したりする場合は、以下の公開情報をご確認いただけます：

- **管理人 / 運営者**：Nalanyinyun (`Nalanyinyun Gakuen Library Iinkai`)
- **GitHub**：[naranyinyun](https://github.com/naranyinyun)
- **PGP フィンガープリント**：`AD48 2703 94E6 0D63 87D5 A637 446A FB6D C069 8192`
- **公開鍵ファイル**：[public.asc](/.well-known/public.asc)
- **署名済み声明**：[ownership.txt](/.well-known/ownership.txt)

上記の PGP フィンガープリントを使って OpenPGP サーバーから公開鍵を取得するか、Keyoxide にてこの鍵のフィンガープリントを照会できます。

### 署名検証

```bash
# 公開鍵をインポート（keys.openpgp.org からも取得可能）
curl -fsSL https://nalanyinyun.work/.well-known/public.asc | gpg --import

# 署名を検証
curl -fsSL https://nalanyinyun.work/.well-known/ownership.txt | gpg --verify
```
