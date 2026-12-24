# Nalanyinyun's Library Source

本仓库生成自模板 Fuwari，在原有的基础上进行了少量的修复和新增功能。所有源代码均以相同的 [MIT 许可](./LICENSE)共享；`src/content/` 下的原创文字内容及其翻译（第三方引用、客座文章及单独标明出处的素材除外）采用 [CC BY-NC-SA 4.0](./src/content/LICENSE) 许可，并非宽松许可，在使用本仓库时，请不要忘记删除发表的文章。

收录了我的原创作品，包括博客本身和其它独立发表的内容，如小说、诗歌、散文等。部分内容也会在 Matters 同名发表。

目前本站提供邮件订阅服务，请滑到最底端点击 Email Subscriptions，填写表单之后即可获得新内容的投递。

关于交换友链，见博客内的友情链接的页面，几乎没有什么限制，和我换友链也不用害羞。你可以直接修改文件后 PR 回来，不 PR 的话我也会定时去看，也可以直接通过电子邮件联系我：

nalanyinyun [@] nalanyinyun.work

---

## 多语言支持（i18n）

本站支持 **简体中文（默认）**、**English** 与 **日本語** 三种语言：

- **中文（默认）**：保持原有路径不变（`/`、`/posts/<slug>/`、`/notes/`、`/about/`、`/rss.xml` 等）。
- **English**：挂载于 `/en/` 前缀下（`/en/`、`/en/posts/<slug>/`、`/en/notes/`、`/en/about/`、`/en/rss.xml` 等）。
- **日本語**：挂载于 `/ja/` 前缀下（`/ja/`、`/ja/posts/<slug>/`、`/ja/notes/`、`/ja/about/`、`/ja/rss.xml` 等）。

### 如何添加多语言内容

中文内容继续放在原有目录中，无需改动；英文与日文翻译放在对应语言子目录下即可：

| 内容类型 | 中文（默认） | English | 日本語 |
| :--- | :--- | :--- | :--- |
| **文章** | `src/content/posts/<slug>.md` | `src/content/posts/en/<slug>.md` | `src/content/posts/ja/<slug>.md` |
| **随笔** | `src/content/notes/<name>.md` | `src/content/notes/en/<name>.md` | `src/content/notes/ja/<name>.md` |
| **独立页** | `src/content/spec/{about,linkexchange,privacy}.md` | `src/content/spec/en/{about,linkexchange,privacy}.md` | `src/content/spec/ja/{about,linkexchange,privacy}.md` |

#### 注意事项
1. **Slug 对齐**：文章的英文/日文版请使用与中文版**相同的文件名（slug）**。对齐后，文章页右上角的语言切换器与 SEO `hreflang` 标签会自动关联同一篇文章的不同语言版本；尚未翻译的文章不会生成对应的 `hreflang`，避免出现 404 链接。
2. **独立页回退**：当 `src/content/spec/en/` 或 `src/content/spec/ja/` 下的独立页尚未添加时，页面会自动回退展示中文原文并附带多语言提示。
3. **UI 界面文案**：界面词典位于 `src/i18n/i18nKey.ts` 与 `src/i18n/languages/{zh_CN,en,ja}.ts`，修改或新增 UI 文案时同步更新这三个文件即可。
4. **搜索与 RSS**：Pagefind 会根据页面 `<html lang>` 自动分语言索引；RSS 订阅按语言拆分为 `/rss.xml`、`/en/rss.xml`、`/ja/rss.xml`。
