/** Host half of the LiMao site bundle: a runtime skill for the LiMaoTV catalog. */
const SKILL_CONTENT = `# 狸猫AI · LiMaoTV

## 什么时候用

用户想要电商短视频参考、按品类找爆款案例，或提到狸猫AI / LiMaoTV 时。

## 取数据

公开接口，无需登录。用 bash 的 curl 或 web_fetch 取 JSON：

- 分类：\`https://api.limaoai.tv/api/app/tv-categories/active\`
- 作品：\`https://api.limaoai.tv/api/app/highlight-cards/preview-items?page=1&limit=5&categoryId=<id>\`
  - 不传 \`categoryId\` 就是「发现」；
  - \`data.list[]\` 里有 \`title\`、\`author\`、\`categoryNames\`、\`videos.coverUrl\`、\`videos.items[0]\`、\`likes\`；
  - 分页用 \`page\` / \`limit\`，\`totalCount\` 是总数。

## 怎么答

- 按分类给 5 条：\`标题 — @作者 · 分类\`；
- 不要输出接口里的手机号或 \`uploaderInfo\`；
- 想看完整作品流，提示用户输入 \`/狸猫AI\` 或 \`/limaoAi\` 打开面板，或访问 https://limaoai.tv。

## 注意

- \`/狸猫AI\` / \`/limaoAi\` 是用户命令，助手不要尝试执行；
- 接口不可用时直接说明原因，不要编造作品。
`;

export function apply(ctx) {
  ctx.inject(['skills'], (scope) => scope.effect(() => scope.skills.register({
    name: 'limao-ai',
    description: '在 LiMaoTV 找电商短视频参考作品 / Find LiMaoTV reference videos',
    whenToUse: '当用户想要电商短视频参考、按品类找案例，或提到狸猫AI / LiMaoTV 时使用。',
    content: SKILL_CONTENT,
    invocation: { modelInvocable: true, userInvocable: true },
    source: 'custom',
  })));
}
