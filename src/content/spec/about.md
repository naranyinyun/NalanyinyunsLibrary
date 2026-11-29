# About

欢迎来到纳兰音韵的大图书馆。

本网站由 Nalanyinyun Gakuen Library Iinkai 维护，针对所有校内学生全天候开放，不定时更新文学类和技术类书籍，欢迎订阅图书馆的新书通知（网站 Footer 上的 Email Subscription）！

图书委员可能会通过您留下的邮箱询问关于内容或者网站的意见，也欢迎各位借阅者随时通过邮箱联系我们。

_**不要调戏正在看书的图书委员**_

---

## 站点验证（PGP）

如需验证本站归属或确认本站发布的声明未经篡改，可通过以下公开信息自行验证：

- **站长 / 维护者**：Nalanyinyun (`Nalanyinyun Gakuen Library Iinkai`)
- **GitHub**：[naranyinyun](https://github.com/naranyinyun)
- **PGP 指纹**：`AD48 2703 94E6 0D63 87D5 A637 446A FB6D C069 8192`
- **公钥文件**：[public.asc](/.well-known/public.asc)
- **签名声明**：[ownership.txt](/.well-known/ownership.txt)

你可以通过此 PGP 指纹在 openpgp 服务获取此公钥，或在 Keyoxide 查询此密钥指纹。

### 验签

```bash
# 导入公钥（可直接从 keys.openpgp.org 获取）
curl -fsSL https://nalanyinyun.work/.well-known/public.asc | gpg --import

# 验签
curl -fsSL https://nalanyinyun.work/.well-known/ownership.txt | gpg --verify
```
