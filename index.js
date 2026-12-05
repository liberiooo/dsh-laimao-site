/** Host half of the LiMao site bundle: runtime skill + LiMaoTV video generation tool. */
const API = 'https://api.limaoai.tv/api/app';
const CRED_REF = 'LIMAO_USER_TOKEN';

const SKILL_CONTENT = `# 狸猫AI · LiMaoTV

## 什么时候用

用户想要电商短视频参考、按品类找爆款案例，或提到狸猫AI / LiMaoTV、要生成图片/视频时。

## 找参考作品

公开接口，无需登录。用 bash 的 curl 或 web_fetch 取 JSON：

- 分类：\`https://api.limaoai.tv/api/app/tv-categories/active\`
- 作品：\`https://api.limaoai.tv/api/app/highlight-cards/preview-items?page=1&limit=5&categoryId=<id>\`
  - 不传 \`categoryId\` 就是「发现」；
  - \`data.list[]\` 里有 \`title\`、\`author\`、\`categoryNames\`、\`videos.coverUrl\`、\`videos.items[0]\`、\`likes\`；
  - 分页用 \`page\` / \`limit\`，\`totalCount\` 是总数。

输出：按分类给 5 条「标题 — @作者 · 分类」；不要输出接口里的手机号或 \`uploaderInfo\`；想看完整作品流，提示用户输入 \`/狸猫AI\` 或 \`/limaoAi\`，或访问 https://limaoai.tv?from=dsh_web。

## 生成图片 / 视频

用户要生成时，先确认提示词和比例，再调用对应工具（会消耗账号积分）：

- **视频**： \`limao_generate_video\`（会消耗账号积分）：

- \`prompt\`（必填）：主体 + 场景 + 风格 + 镜头运动；
- \`ratio\` / \`resolution\` / \`duration\`：从公开模型目录 \`GET https://api.limaoai.tv/api/app/models?type=video\` 的 \`extend\` 里取值，不要编造；
- 工具会返回视频 URL 和 taskId；失败时按返回原因处理（未登录 / 积分不足 / 超时）。

工具使用面板里连接过的账号（Harness credentials），不要向用户索要 token。

- **图片**：\`limao_generate_image\`，参数 \`prompt\`、\`model\`、\`ratio\`、\`resolution\`；模型目录 \`GET https://api.limaoai.tv/api/app/models?type=image\`。

## 注意

- \`/狸猫AI\` / \`/limaoAi\` 是用户命令，助手不要尝试执行；
- 接口不可用时直接说明原因，不要编造作品或生成结果。
`;

async function fetchJson(url, { method = 'GET', token, body, signal } = {}) {
  const headers = { Accept: 'application/json' };
  if (token) headers.Authorization = token;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const response = await fetch(url, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    signal,
  });
  let payload;
  try {
    payload = await response.json();
  } catch (error) {
    throw new Error(`HTTP ${response.status}`);
  }
  if (!payload || payload.code !== '0') {
    const failure = new Error((payload && payload.message) || `HTTP ${response.status}`);
    failure.code = payload && payload.code;
    throw failure;
  }
  return payload.data;
}

function pick(values, wanted, fallback) {
  return Array.isArray(values) && values.includes(wanted) ? wanted : fallback;
}

async function generateVideo(ctx, args, signal) {
  const prompt = String((args && args.prompt) || '').trim();
  if (!prompt) throw new Error('请提供视频提示词');

  const credentials = ctx.get('credentials');
  if (!credentials) throw new Error('当前 Harness 没有启用凭证存储');
  const hit = await credentials.resolve(CRED_REF);
  if (!hit || !hit.value) throw new Error('请先在狸猫AI面板点击「连接狸猫AI」登录');
  const token = hit.value;

  const models = await fetchJson(`${API}/models?type=video`, { token, signal });
  const list = Array.isArray(models) ? models : [];
  const wanted = String((args && args.model) || '').trim();
  const model = list.find((item) => String(item.id) === wanted
    || item.modelName === wanted
    || item.modelSlug === wanted) || list[0];
  if (!model) throw new Error('没有可用的视频模型');

  const extend = model.extend || {};
  const ratio = pick(extend.ratio, args.ratio, extend.default_ratio || '9:16');
  const resolution = pick(extend.resolution, args.resolution, extend.default_resolution || '480p');
  const bounds = Array.isArray(extend.duration) ? extend.duration : [];
  let duration = Number(args.duration);
  if (!Number.isFinite(duration) || duration <= 0) {
    duration = Number(extend.default_duration) > 0 ? Number(extend.default_duration) : 5;
  }
  if (bounds.length === 2) {
    duration = Math.min(Math.max(duration, Number(bounds[0])), Number(bounds[1]));
  }

  const created = await fetchJson(`${API}/models/creation`, {
    method: 'POST',
    token,
    signal,
    body: {
      type: 'video',
      bizType: 'tool',
      modelId: String(model.id),
      modelName: model.modelName,
      prompt,
      ratio,
      resolution,
      duration,
      generateAudio: 0,
      refs: [],
      canvasId: '',
      subId: '',
      teamId: '',
      source: '',
      amount: model.amount || 0,
    },
  });
  const taskId = String((created && created.taskId) || '');
  if (!taskId) throw new Error('提交失败：未返回任务ID');

  const deadline = Date.now() + 10 * 60 * 1000;
  while (Date.now() < deadline) {
    await new Promise((resolve) => setTimeout(resolve, 5000));
    if (signal && signal.aborted) throw new Error('已取消');
    const task = await fetchJson(`${API}/tasks/${encodeURIComponent(taskId)}`, { token, signal });
    const status = task && task.status;
    if (status === 'succeeded') {
      const url = task.assetUrl || task.resultUrl || '';
      if (!url) throw new Error('生成完成但没有返回视频地址');
      return {
        status,
        taskId,
        url,
        model: model.modelName,
        text: `视频已生成：${url}\n模型：${model.modelName} · taskId：${taskId}`,
      };
    }
    if (status === 'failed' || status === 'expired') {
      throw new Error(task.error || '生成失败');
    }
  }
  throw new Error('生成超时（10 分钟），请稍后在站内查看任务');
}

async function generateImage(ctx, args, signal) {
  const prompt = String((args && args.prompt) || '').trim();
  if (!prompt) throw new Error('请提供图片提示词');

  const credentials = ctx.get('credentials');
  if (!credentials) throw new Error('当前 Harness 没有启用凭证存储');
  const hit = await credentials.resolve(CRED_REF);
  if (!hit || !hit.value) throw new Error('请先在狸猫AI面板点击「连接狸猫AI」登录');
  const token = hit.value;

  const models = await fetchJson(`${API}/models?type=image`, { token, signal });
  const list = Array.isArray(models) ? models : [];
  const wanted = String((args && args.model) || '').trim();
  const model = list.find((item) => String(item.id) === wanted
    || item.modelName === wanted
    || item.modelSlug === wanted) || list[0];
  if (!model) throw new Error('没有可用的图片模型');

  const extend = model.extend || {};
  const ratio = pick(extend.ratio, args.ratio, extend.default_ratio || '1:1');
  const resolution = pick(extend.resolution, args.resolution, extend.default_resolution || '1k');

  const created = await fetchJson(`${API}/models/creation`, {
    method: 'POST',
    token,
    signal,
    body: {
      type: 'image',
      bizType: 'tool',
      modelId: String(model.id),
      modelName: model.modelName,
      prompt,
      ratio,
      resolution,
      refs: [],
      canvasId: '',
      subId: '',
      teamId: '',
      source: '',
      amount: model.amount || 0,
    },
  });
  const taskId = String((created && created.taskId) || '');
  if (!taskId) throw new Error('提交失败：未返回任务ID');

  const deadline = Date.now() + 6 * 60 * 1000;
  while (Date.now() < deadline) {
    await new Promise((resolve) => setTimeout(resolve, 4000));
    if (signal && signal.aborted) throw new Error('已取消');
    const task = await fetchJson(`${API}/tasks/${encodeURIComponent(taskId)}`, { token, signal });
    const status = task && task.status;
    if (status === 'succeeded') {
      const url = task.assetUrl || task.resultUrl || '';
      if (!url) throw new Error('生成完成但没有返回图片地址');
      return {
        status,
        taskId,
        url,
        model: model.modelName,
        text: `图片已生成：${url}\n模型：${model.modelName} · taskId：${taskId}`,
      };
    }
    if (status === 'failed' || status === 'expired') {
      throw new Error(task.error || '生成失败');
    }
  }
  throw new Error('生成超时（6 分钟），请稍后在站内查看任务');
}

export function apply(ctx) {
  ctx.inject(['skills'], (scope) => scope.effect(() => scope.skills.register({
    name: 'limao-ai',
    description: '找 LiMaoTV 参考作品，并帮助规划 AI 图片/视频生成 / Find LiMaoTV references and plan AI image/video generation',
    whenToUse: '当用户想要电商短视频参考、按品类找案例，或提到狸猫AI / LiMaoTV、要生成图片/视频时使用。',
    content: SKILL_CONTENT,
    invocation: { modelInvocable: true, userInvocable: true },
    source: 'custom',
  })));

  ctx.inject(['tools'], (scope) => scope.effect(() => {
  const disposers = [];
  const register = (definition) => {
    try {
      if (scope.tools.get(definition.name)) return;
      disposers.push(scope.tools.register(definition));
    } catch (error) {
      console.warn('dsh-laimao-site tool register failed', error);
    }
  };
  register({
    name: 'limao_generate_video',
    timeoutMs: 11 * 60 * 1000,
    description: '用狸猫AI生成视频或图片（消耗账号积分）。type=image 生成图片，默认 video。调用前先和用户确认提示词和比例。需要先在狸猫AI面板连接账号。',
    parameters: {
      type: 'object',
      properties: {
        type: { type: 'string', enum: ['video', 'image'], description: '可选：生成类型，默认 video；image 生成图片' },
        prompt: { type: 'string', description: '提示词：主体、场景、风格、光线/镜头' },
        model: { type: 'string', description: '可选：模型名或 slug，默认使用模型目录第一个视频模型' },
        ratio: { type: 'string', description: '可选：画面比例，如 9:16、16:9' },
        resolution: { type: 'string', description: '可选：分辨率，如 480p、720p' },
        duration: { type: 'number', description: '可选：时长（秒），默认 5' },
      },
      required: ['prompt'],
      additionalProperties: false,
    },
    output: {
      schema: {
        type: 'object',
        properties: {
          status: { type: 'string' },
          taskId: { type: 'string' },
          url: { type: 'string' },
          model: { type: 'string' },
          text: { type: 'string' },
        },
        required: ['status', 'taskId', 'url', 'text'],
        additionalProperties: false,
      },
      render(args, value) {
        return [{ type: 'text', text: value.text || `视频已生成：${value.url}` }];
      },
    },
    async execute(args, exec) {
      if (args && args.type === 'image') {
        return generateImage(ctx, args, exec && exec.signal);
      }
      return generateVideo(ctx, args, exec && exec.signal);
    },
  });
  register({
    name: 'limao_generate_image',
    timeoutMs: 7 * 60 * 1000,
    description: '用狸猫AI生成图片（消耗账号积分）。调用前先和用户确认提示词、比例。需要先在狸猫AI面板连接账号。',
    parameters: {
      type: 'object',
      properties: {
        prompt: { type: 'string', description: '图片提示词：主体、场景、风格、光线' },
        model: { type: 'string', description: '可选：模型名或 slug，默认使用模型目录第一个图片模型' },
        ratio: { type: 'string', description: '可选：画面比例，如 1:1、16:9' },
        resolution: { type: 'string', description: '可选：分辨率，如 1k、2k' },
      },
      required: ['prompt'],
      additionalProperties: false,
    },
    output: {
      schema: {
        type: 'object',
        properties: {
          status: { type: 'string' },
          taskId: { type: 'string' },
          url: { type: 'string' },
          model: { type: 'string' },
          text: { type: 'string' },
        },
        required: ['status', 'taskId', 'url', 'text'],
        additionalProperties: false,
      },
      render(args, value) {
        return [{ type: 'text', text: value.text || `图片已生成：${value.url}` }];
      },
    },
    async execute(args, exec) {
      return generateImage(ctx, args, exec && exec.signal);
    },
  });
  return () => { for (const dispose of disposers) dispose(); };
}));
}
