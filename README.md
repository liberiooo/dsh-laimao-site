# dsh-laimao-site

DeepSeek Harness 插件：把 **狸猫AI（<https://limaoai.tv>）** 装进 Harness——整站内嵌、LiMaoTV 作品流、账号连接与生成工具。

## 功能

- **整站内嵌**：面板默认「整站」，iframe 直接加载 `limaoai.tv`，站内全部页面（创作、任务广场、达人广场、素材、团队、账号等）都能在面板里用。
- **作品流**：切到「作品流」是原生 LiMaoTV 页——分类 Tab、作品流、点击播放；顶部「开始创作」卡片（AI 图片 / AI 视频 / 无限画布 / 复刻）点击后切到整站对应页面。
- **账号连接**：微信扫码 / 手机号登录，token 写入 Harness credentials。
- **生成工具**：`limao_generate_video`（视频，已接）；`limao_generate_image`（图片，代码已实现，注册链路待修）。
- **技能**：`limao-ai`，在 `/` 菜单的技能候选里。
- **命令**：`/狸猫AI`、`/limaoAi` 打开面板。

> 整站 iframe 里的登录是 `limaoai.tv` 自己的会话；面板「连接狸猫AI」的 credentials 只给 API 工具（生成工具）用，两套登录暂时独立。

## 使用

- 侧边栏「狸猫AI」→ 默认整站；顶部切换「整站 / 作品流」。
- 整站工具条：刷新、在浏览器打开；「整站」按钮回官网首页。
- 作品流里的「开始创作」卡片会把整站切到对应工具页。
- 对话框输入 `/狸猫AI` 或 `/limaoAi` 打开面板。

## 登录与凭证

- 微信扫码：`/api/app/wechat-login-url` → 轮询 `/api/app/wechat-login-token`；未绑定手机号走 `/api/app/wechat-bind-phone`。
- 手机号：`/api/sms/send-code` + `/api/app/sms-login`。
- 成功后 `user_token` 写入 Harness credentials（`LIMAO_USER_TOKEN`），不进入对话、不写日志；面板只缓存昵称/积分。
- 「退出」清除 credential 和本地展示缓存。

## 生成工具

- `limao_generate_video`：`prompt`（必填）、`model`、`ratio`、`resolution`、`duration`。
- 读取 `GET /api/app/models?type=video` 校验参数，调用 `POST /api/app/models/creation`，轮询 `GET /api/app/tasks/:id`，返回视频 URL 和 taskId。
- 使用 Harness credentials 里的 token，不向模型/用户暴露。
- 未登录、积分不足、超时都会返回明确错误。

## 数据接口

| 用途 | 接口 |
| --- | --- |
| 作品分类 | `GET https://api.limaoai.tv/api/app/tv-categories/active` |
| 作品流 | `GET https://api.limaoai.tv/api/app/highlight-cards/preview-items?page=1&limit=24[&categoryId=…]` |
| 视频模型 | `GET https://api.limaoai.tv/api/app/models?type=video` |
| 图片模型 | `GET https://api.limaoai.tv/api/app/models?type=image` |
| 模板视频 | `https://res.limaoai.tv/home/1.mp4`、`2.mp4`、`3.mp4` |

## 安装

Plugin Manager 安装本目录：

```
action: install_bundle
target: <本目录绝对路径>
```

安装后插入 `limao-site` 行，侧边栏出现猫头图标。改动 `client.js` 后刷新 Harness 页面；改动 Host 代码需要重载插件。

## 发布

- Apache-2.0，GitHub：<https://github.com/liberiooo/dsh-laimao-site>
- npm：`dsh-laimao-site`
- 收录 dsh-market 的步骤见 [PUBLISH.md](PUBLISH.md)；功能全量盘点见 [FEATURES.md](FEATURES.md)。

## 结构

```
dsh-laimao-site/
├── package.json        # bundle + client 清单
├── cordis.patch.yml    # 插入 limao-site 行
├── index.js            # Host：运行时技能 limao-ai + 生成工具
├── client.js           # 面板 UI：整站内嵌 / 作品流 / 登录
├── icon.png            # 插件市场图标（狸猫AI 猫头）
├── locale/{zh,en}.json # 标题与描述
├── FEATURES.md         # 功能清单与整合规划
└── PUBLISH.md          # 发布到 dsh-market 的步骤
```
