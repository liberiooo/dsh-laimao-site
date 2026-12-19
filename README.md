# dsh-laimao-site

DeepSeek Harness 插件：把 **狸猫AI（<https://limaoai.tv>）** 的账号、生成与编辑能力装进 Harness。

## 面板

- **工具页**：账号状态、开始创作入口、插件注册的 agent 工具列表。
- **整站入口**：一键在 DSH 右侧内置浏览器打开 `limaoai.tv`；「开始创作」卡片打开 AI 图片 / AI 视频 / 无限画布，爆款复刻卡片打开新对话并填入 `/limao-replica`。
- **账号连接**：手机号验证码、手机号 + 密码、手动凭证三种方式，token 写入 Harness credentials；微信扫码暂时隐藏（OAuth 回调会跳站内并消费一次性 token，后续用 loopback 方案再接）。
- **技能/命令**：`limao`、`limao-image`、`limao-video`、`limao-replica` 四个技能；`/狸猫AI`、`/limaoAi` 命令。

## 充值优惠

在狸猫AI 充值积分（<https://limaoai.tv/purchase-points>）时填写优惠码 **LM8521**，可额外获赠积分（以站内规则为准）。

## Agent 工具

### 生成

- `limao_generate_image`：`prompt`、`model`、`ratio`、`resolution`、`refs`、`source`、`count`
- `limao_generate_video`：`prompt`、`type`（video/image）、`model`、`ratio`、`resolution`、`duration`、`refs`、`firstFrame`、`lastFrame`、`audio`、`source`
- 参考素材支持本机路径或 http(s) URL；本地文件会自动上传到狸猫素材库（`/app/assets/upload`）后提交

### 账号与模型

- `limao_account`：昵称与积分余额
- `limao_models`：图片/视频模型及可用比例、分辨率、时长

### 历史

- `limao_history`：`type`（image/video）、`page`、`limit`、`source`

### 图片工具

- `limao_image_style`：`action` = `costume` / `costume-redesign` / `product-use` / `model-face-swap` / `face-fusion` / `person-scene`，配合 `refs`、`prompt`、`model`、`ratio`、`resolution`
- `limao_edit`：`action` = `enhance_image`（画质增强）

### 视频工具

- `limao_edit`：
  - 画质增强：`enhance_video` / `enhance_video_fast` / `enhance_video_generative`
  - 字幕擦擦：`erase_subtitle`
  - 水印擦擦：`video_inpaint`
  - 画面裁剪：`crop_video`
  - `config` 透传对应字段：`enhance`、`subtitleLocation`、`eraseMode`、`eraseModelVersion`、`watermarkLocation`、`inpaintingBackend`、`cropVideo`
- 模板视频：`limao_generate_video` 传 `source`（如 `ai_video_ecom_promotion`、`ai_video_ecom_seeding`、`ai_video_brand_product`）

## 登录与凭证

- **手机号验证码**：`/api/sms/send-code` + `/api/app/sms-login`
- **手机号 + 密码**：`/api/app/login`
- **手动凭证**：从站内 `localStorage.user_token` 复制后粘贴
- 成功后 `user_token` 写入 Harness credentials（`LIMAO_USER_TOKEN`），不进入对话、不写日志；面板只缓存昵称/积分用于展示
- 「退出」清除 credential 和本地展示缓存

## 数据接口

| 用途 | 接口 |
| --- | --- |
| 图片模型 | `GET https://api.limaoai.tv/api/app/models?type=image` |
| 视频模型 | `GET https://api.limaoai.tv/api/app/models?type=video` |
| 生成 | `POST https://api.limaoai.tv/api/app/models/creation` |
| 编辑 | `POST https://api.limaoai.tv/api/app/models/revision` |
| 素材上传 | `POST https://api.limaoai.tv/api/app/assets/upload` |
| 图片历史 | `GET https://api.limaoai.tv/api/app/ai-image/history` |
| 视频历史 | `GET https://api.limaoai.tv/api/app/ai-video/history` |
| 任务 | `GET https://api.limaoai.tv/api/app/tasks/:id` |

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
- 功能清单见 [FEATURES.md](FEATURES.md)；收录 dsh-market 的步骤见 [PUBLISH.md](PUBLISH.md)。

## 结构

```
dsh-laimao-site/
├── package.json        # bundle + client 清单
├── cordis.patch.yml    # 插入 limao-site 行
├── index.js            # Host：技能 + 生成/编辑/历史工具
├── client.js           # 面板 UI：工具页 / 登录 / 整站入口
├── icon.png            # 插件市场图标
├── locale/{zh,en}.json # 标题与描述
├── FEATURES.md         # 功能清单与规划
└── PUBLISH.md          # 市场收录步骤
```
