# dsh-laimao-site

DeepSeek Harness 插件：把 **狸猫AI（<https://limaoai.tv>）** 的账号与生成能力装进 Harness。

## 功能

- **工具面板**：账号状态、开始创作入口、插件注册的 agent 工具列表。
- **整站入口**：一键在 DSH 右侧内置浏览器打开 `limaoai.tv`，浏览全部站内功能；「开始创作」卡片会直接打开 AI 图片 / AI 视频 / 无限画布 / 复刻页面。
- **账号连接**：手机号验证码、手机号 + 密码、手动凭证三种方式，token 写入 Harness credentials。
- **生成工具**：
  - `limao_generate_image`：`prompt`、`model`、`ratio`、`resolution`
  - `limao_generate_video`：`prompt`、`type`（video/image）、`model`、`ratio`、`resolution`、`duration`
- **技能**：`limao-ai`，在 `/` 菜单的技能候选里。
- **命令**：`/狸猫AI`、`/limaoAi` 打开面板。

> 微信扫码登录暂时隐藏：微信 OAuth 回调会跳到站内页面并消费一次性 token，插件拿不到；后续用本地回调（loopback）方案再接。

## 登录

- **手机号验证码**：`/api/sms/send-code` + `/api/app/sms-login`
- **手机号 + 密码**：`/api/app/login`（站内同一接口）
- **手动凭证**：从站内 `localStorage.user_token` 复制后粘贴
- 成功后 `user_token` 写入 Harness credentials（`LIMAO_USER_TOKEN`），不进入对话、不写日志；面板只缓存昵称/积分。
- 「退出」清除 credential 和本地展示缓存。

## 生成工具

- 读取公开模型目录校验参数：`GET /api/app/models?type=image|video`
- 提交 `POST /api/app/models/creation`，轮询 `GET /api/app/tasks/:id`
- 返回 URL 和 taskId；未登录、积分不足、超时都会返回明确错误
- 使用 Harness credentials 里的 token，不向模型/用户暴露

## 数据接口

| 用途 | 接口 |
| --- | --- |
| 图片模型 | `GET https://api.limaoai.tv/api/app/models?type=image` |
| 视频模型 | `GET https://api.limaoai.tv/api/app/models?type=video` |
| 登录 | `POST https://api.limaoai.tv/api/app/login`、`/sms-login` |
| 短信 | `POST https://api.limaoai.tv/api/sms/send-code` |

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
- 功能全量盘点见 [FEATURES.md](FEATURES.md)；收录 dsh-market 的步骤见 [PUBLISH.md](PUBLISH.md)。

## 结构

```
dsh-laimao-site/
├── package.json        # bundle + client 清单
├── cordis.patch.yml    # 插入 limao-site 行
├── index.js            # Host：运行时技能 limao-ai + 生成工具
├── client.js           # 面板 UI：工具页 / 账号登录 / 整站入口
├── icon.png            # 插件市场图标（狸猫AI 猫头）
├── locale/{zh,en}.json # 标题与描述
├── FEATURES.md         # 功能清单与整合规划
└── PUBLISH.md          # 发布到 dsh-market 的步骤
```
