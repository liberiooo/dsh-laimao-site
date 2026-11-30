# 狸猫AI 功能清单与插件整合规划

来源：`lmai-front` 路由、`limaoai.tv` 导航与公开接口。目标是把「全部功能」按模块整理进 `dsh-laimao-site`，并区分「插件内原生」「站内跳转」「待接工具」。

## 1. 功能矩阵

### 创作

| 功能 | 站内路径 | 插件现状 |
| --- | --- | --- |
| 新首页 / 创作入口 | `/creation/home` | 面板已有 hero + 「进入工作台」 |
| 无限画布 / 最近 | `/creation/recent` | 快捷入口跳转 |
| AI 图片 | `/creation/ai-image` | 快捷入口 + `limao_generate_image` 工具 |
| AI 视频 | `/creation/ai-video` | 快捷入口 + `limao_generate_video` 工具 |
| 复刻 | `/replica` | 待加导航 |
| 画布编辑器 | `/creation/canvas/:id` | 站内跳转 |
| 视频编辑器 | `/creation/canvas/:id/video-editor` | 站内跳转 |

### 作品与资产

| 功能 | 站内路径 | 插件现状 |
| --- | --- | --- |
| 个人中心 | `/creation/personal` | 待加导航 |
| 收藏 | `/creation/starred` | 待加导航 |
| 素材库 | `/creation/assets` | 待加导航 |
| 创作者中心 | `/creation/creator-center` | 待加导航 |
| 关注 / 粉丝 | `/creation/creator-follows`、`/creator-fans` | 待加导航 |
| 创作者主页 | `/creation/creator-profile/:id` | 站内跳转 |

### 社区

| 功能 | 站内路径 | 插件现状 |
| --- | --- | --- |
| LiMaoTV 作品流 | 首页 | **原生**：分类 + 作品流 + 播放 |
| 艺人广场 | `/expert-square` | 快捷入口跳转 |
| 公开画布 | `/canvas/public/:itemId` | 站内跳转 |

### 任务广场

| 功能 | 站内路径 | 插件现状 |
| --- | --- | --- |
| 创作者任务广场 | `/task-square/creator/square` | 待接 |
| 我的任务 | `/task-square/creator/my-tasks` | 待接 |
| 创作者钱包 | `/task-square/creator/wallet` | 待接 |
| 商家工作台 / 任务 / 钱包 | `/task-square/merchant/*` | 待接 |

### 达人广场

| 功能 | 站内路径 | 插件现状 |
| --- | --- | --- |
| 达人广场首页 | `/expert-square` | 跳转 |
| 认证 / 订单 / 肖像 / 钱包 | `/expert-square/creator/*`、`/merchant/*` | 待接 |

### 账号

| 功能 | 站内路径 | 插件现状 |
| --- | --- | --- |
| 登录 | `/login`、`/quick-login` | **原生**：面板内微信扫码 / 手机号 |
| 积分购买 / 明细 | `/purchase-points` | 待加导航 |
| 认证 | `/certification` | 待加导航 |
| 通知 | `/notifications` | 待加导航 |
| 肖像授权 | `/portrait` | 快捷入口 + 待接 |
| 团队 | `/creation/team/:id` | 待加导航 |

### 导师端与其他

| 功能 | 站内路径 | 插件现状 |
| --- | --- | --- |
| 导师端 H5 | `/mentor/*` | 待接 |
| 关于 / 隐私 / 协议 | `/about`、`/privacy`、`/terms` | 页脚链接 |
| 拉片拆解 / 换脸工具 Demo | `/shot-demo`、`/tool/face-swap` | 站内跳转 |

## 2. 当前插件已具备

- 面板：账号条、hero、快捷入口、模板视频、LiMaoTV 分类 + 作品流 + 播放、页脚
- 登录：微信扫码 / 手机号，token 写 Harness credentials（`LIMAO_USER_TOKEN`）
- 工具：`limao_generate_video`、`limao_generate_image`（图片工具注册问题待修）
- 技能：`limao-ai`（找作品 + 生成规划）
- 页面命令：`/狸猫AI`、`/limaoAi`

## 3. 三种整合方式

| 方式 | 覆盖 | 登录 | 成本 |
| --- | --- | --- | --- |
| A. 功能导航 + 核心工具 | 全部入口可点；账号/积分/作品/生成可用 | 面板登录（API）；站内页面需站内登录 | 低，推荐先做 |
| B. 站内全功能内嵌（iframe/webview） | 全部页面原样 | 站内独立登录 | 中；受 iframe/CSP 限制，主题不统一 |
| C. 原生重做全部页面 | 全部功能体验统一 | 面板登录 | 高，逐页对接 |

> 关键点：面板登录拿到的 token 只对 `api.limaoai.tv` 的 API 工具有效；跳转 `limaoai.tv` 的页面是另一个源，需要站内再登录。要一套登录打通，只能走 B 或 C。

## 4. 建议分期

**Phase 1（建议先做）**

- 面板加「全部功能」宫格：创作 / 资产 / 社区 / 任务 / 账号 分组跳转
- 工具：`limao_account`（昵称、积分）、`limao_works`（按分类查作品）
- 修复 `limao_generate_image` 注册（合并进现有工具或重启清理旧注册）

**Phase 2**

- 任务广场：只读列表 + 详情（需要登录态）
- 达人广场：列表 + 认证/订单入口
- 团队 / 通知 / 认证：先跳转，后接只读工具

**Phase 3**

- 素材库 / 我的作品 / 收藏：原生列表 + 上传
- 画布创建 / 模板套用
- 如确需全功能原生体验，再评估 B/C

## 5. 待确认

1. 优先做 A（导航 + 核心工具）还是直接上 B（整站内嵌）？
2. 任务广场 / 达人广场 / 团队里，哪些需要真正的 API 工具，哪些给入口即可？
3. 登录是否要打通站内页面（需要站点配合改回调 / 内嵌）？
