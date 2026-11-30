# dsh-laimao-site

DeepSeek Harness 面板插件：把 **狸猫AI 官网（<https://limaoai.tv>）** 的首页内容搬进 Harness。

- 侧边栏「狸猫AI 官网」入口，打开后是官网风格的 LiMaoTV 页面。
- 官网品牌信息、快捷入口（无限画布 / AI 图片 / AI 视频 / 艺人广场 / 肖像授权）、三条官网模板视频。
- LiMaoTV 分类 Tab 与作品流实时读取 `api.limaoai.tv` 的公开接口，支持分页、分类筛选、点击播放视频。
- 页脚保留官网公司信息、备案号与协议链接。

数据只读、不登录、不写入；不展示接口返回中的手机号等个人字段，仅使用作品标题、作者昵称、封面、视频地址与点赞数。

## 安装

在 Harness 中使用 Plugin Manager 安装本目录：

```
action: install_bundle
target: <本目录绝对路径>
```

安装后会插入 `limao-site` 这一行，侧边栏出现猫头图标；点开后主区域就是官网内容面板。首次安装或改动 `client.js` 后刷新 Harness 页面即可加载新代码。

## 发布到插件市场

1. 把 `package.json` 的 `license` 改成市场要求的许可证（当前为 `UNLICENSED`）。
2. 确认包名可用（当前 `dsh-laimao-site`），`pnpm pack` 检查 `files` 产物。
3. 发布到市场源后，用户通过市场安装即可；安装逻辑与本地目录一致。

## 数据接口

| 用途 | 接口 |
| --- | --- |
| 作品分类 | `GET https://api.limaoai.tv/api/app/tv-categories/active` |
| 作品流 | `GET https://api.limaoai.tv/api/app/highlight-cards/preview-items?page=1&limit=24[&categoryId=…]` |
| 模板视频 | `https://res.limaoai.tv/home/1.mp4`、`2.mp4`、`3.mp4` |

接口 CORS 允许任意来源，插件在浏览器端直接请求；接口不可用时页面会给出重试与「打开官网」入口。

## 结构

```
dsh-laimao-site/
├── package.json        # bundle + client 清单
├── cordis.patch.yml    # 插入 limao-site 行
├── index.js            # Host 半区（无逻辑）
├── client.js           # 面板 UI（React，经 __ModuleLoader__ 加载）
├── icon.png            # 插件市场图标（狸猫AI 猫头）
└── locale/{zh,en}.json # 标题与描述
```
