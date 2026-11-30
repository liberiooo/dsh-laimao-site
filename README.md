# dsh-laimao-site

DeepSeek Harness 面板插件：把 **狸猫AI（<https://limaoai.tv>）** 的 LiMaoTV 内容搬进 Harness。

- 侧边栏「狸猫AI」入口，打开后是 LiMaoTV 页面。
- 快捷入口（无限画布 / AI 图片 / AI 视频 / 艺人广场 / 肖像授权）、三条模板视频。
- LiMaoTV 分类 Tab 与作品流实时读取 `api.limaoai.tv` 的公开接口，支持分页、分类筛选、点击播放视频。
- 页脚保留公司信息、备案号与协议链接。

数据只读、不登录、不写入；不展示接口返回中的手机号等个人字段，仅使用作品标题、作者昵称、封面、视频地址与点赞数。

## 使用

- **页面**：侧边栏猫头图标「狸猫AI」，打开 LiMaoTV 面板。
- **对话框内**：在任意会话输入 `/狸猫AI` 或 `/limaoAi`，直接打开 LiMaoTV 面板（客户端命令，不经过模型；中文命令名不会进入 Host 的 ASCII 命令解析）。
- **技能**：插件注册运行时技能 `limao-ai`，会出现在 `/` 菜单的技能候选里；调用后助手按内置说明用公开接口按分类找 LiMaoTV 参考作品。

## 安装

在 Harness 中使用 Plugin Manager 安装本目录：

```
action: install_bundle
target: <本目录绝对路径>
```

安装后会插入 `limao-site` 这一行，侧边栏出现猫头图标；点开后主区域就是 LiMaoTV 面板。首次安装或改动 `client.js` 后刷新 Harness 页面即可加载新代码。

## 发布到插件市场

本包已按 **Apache-2.0** 发布，GitHub 仓库为 <https://github.com/liberiooo/dsh-laimao-site>，npm 包为 `dsh-laimao-site`。

收录到 dsh-market 的步骤写在 [PUBLISH.md](PUBLISH.md)：仓库满 1 天后向 awesome-dsh-plugin 提 PR。

## 数据接口

| 用途 | 接口 |
| --- | --- |
| 作品分类 | `GET https://api.limaoai.tv/api/app/tv-categories/active` |
| 作品流 | `GET https://api.limaoai.tv/api/app/highlight-cards/preview-items?page=1&limit=24[&categoryId=…]` |
| 模板视频 | `https://res.limaoai.tv/home/1.mp4`、`2.mp4`、`3.mp4` |

接口 CORS 允许任意来源，插件在浏览器端直接请求；接口不可用时页面会给出重试与「打开 limaoai.tv」入口。

## 结构

```
dsh-laimao-site/
├── package.json        # bundle + client 清单
├── cordis.patch.yml    # 插入 limao-site 行
├── index.js            # Host 半区（运行时技能 limao-ai）
├── client.js           # 面板 UI（React，经 __ModuleLoader__ 加载）
├── icon.png            # 插件市场图标（狸猫AI 猫头）
└── locale/{zh,en}.json # 标题与描述
```
