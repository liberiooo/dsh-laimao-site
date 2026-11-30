# 发布到 dsh-market

dsh-market 没有后台上传入口：市场里的列表来自精选目录 [awesome-dsh-plugin](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin)，上架 = 给那个仓库提一个 PR，往 `data/plugins/<owner>__<repo>.yml` 加一条。

## 硬性要求

- **公开 GitHub 仓库**，`package.json` 里声明 `dsh.bundle`（本包已满足），仓库里是真实可运行的代码。
- 仓库**创建满 1 天**（CI 自动检查，所以今天建的仓库最早明天才能提 PR）。
- 仓库加 `dsh-plugin` topic。
- 把包发布到 npm（强烈建议）：市场优先用 npm 包一键安装，否则只能走 GitHub 源码安装。
- 仓库包名建议与 npm 包名一致，便于市场解析版本。

## 一次性准备

在能登录 GitHub / npm 的终端执行：

```sh
gh auth login
npm login --registry=https://registry.npmjs.org
```

> 本机 `~/.npmrc` 当前指向 `registry.npmmirror.com`（只读镜像，不能发布），所以 publish 时必须显式指定官方 registry。

## 1. 建独立仓库并推送

本包现在位于 `laimao-ai/dsh-laimao-site`（monorepo 内）。发布时复制成独立仓库，避免嵌套 `.git`：

```sh
cp -R dsh-laimao-site ~/dsh-laimao-site-publish
cd ~/dsh-laimao-site-publish

git init
git add .
git commit -m "feat: add LiMao TV panel for DeepSeek Harness"
git branch -M main

# <owner> 换成公司组织或个人账号
gh repo create liberiooo/dsh-laimao-site --public --source=. --push
gh repo edit --add-topic dsh-plugin
```

## 2. 发布 npm 包（建议）

```sh
npm publish --access public --registry=https://registry.npmjs.org
```

发布前确认：

- `package.json` 的 `license` 已改成实际许可证（见下）。
- `npm pack --dry-run` 的产物只含 `client.js / index.js / cordis.patch.yml / locale/*.json / icon.png / README.md`。
- `dsh-laimao-site` 这个名字在 npm 上未被占用（本次查询是 404，可用）。

## 3. 给 awesome-dsh-plugin 提 PR

Fork 并克隆后，新增 `data/plugins/liberiooo__dsh-laimao-site.yml`：

```yaml
url: https://github.com/liberiooo/dsh-laimao-site
name: liberiooo/dsh-laimao-site
category: ui
description:
  en: Adds a LiMao TV panel to the sidebar for browsing limaoai.tv works by category, playing them inline, and opening the LiMao AI workspace.
  zh: 在侧边栏加入 LiMaoTV 面板：按分类浏览 limaoai.tv 作品、就地播放，并可进入狸猫AI 创作工作台。
icon: https://raw.githubusercontent.com/liberiooo/dsh-laimao-site/main/icon.png
```

```sh
gh repo fork awesome-dsh-plugin/awesome-dsh-plugin --clone
cd awesome-dsh-plugin
mkdir -p data/plugins
# 写入上面的 YAML
git checkout -b add-dsh-laimao-site
git add data/plugins/liberiooo__dsh-laimao-site.yml
git commit -m "Add dsh-laimao-site"
git push -u origin add-dsh-laimao-site
gh pr create --title "Add dsh-laimao-site" --body "Adds a LiMao TV official-site panel (category: ui)."
```

PR 合并后（通常一天内），目录站和 dsh-market 会自动收录。

## 许可证

已按 **Apache-2.0** 发布：`LICENSE` 已加入包内，`package.json` 的 `license` 为 `Apache-2.0`。

## 网络注意

本机当前无法直连 `github.com`（DNS 解析到 `57.155.223.240` 后连接超时），而 `api.github.com`、`registry.npmjs.org` 正常。`gh auth login` 的网页授权依赖 `github.com/login/device`，所以需要先开代理/VPN，或在能访问 github.com 的环境里完成登录；登录后其余步骤（建仓库、PR、publish）在本机就能跑。
