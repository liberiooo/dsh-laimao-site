import { readFile } from 'node:fs/promises';
import { basename, extname } from 'node:path';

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

## 生成前先让用户选模型和参数

生成图片/视频前，必须：

1. 调用 \`limao_models\` 获取该类型的模型目录；
2. 用 \`ask_user_question\`（或编号列表）让用户选择：
   - 模型（给出 2-4 个推荐，说明差异）
   - 画面比例
   - 分辨率
   - 视频的时长
3. 用户确认后，再调用 \`limao_generate_image\` / \`limao_generate_video\`，把选择传进去。

不要直接使用默认模型或默认参数。用户明确说「随便/默认」时，可以用默认值，但要先把默认值告诉用户。

## 生成图片 / 视频

用户要生成时，先确认提示词和比例，再调用对应工具（会消耗账号积分）：

- **视频**：\`limao_generate_video\`
  - \`prompt\`（必填）、\`type\`（video/image）、\`model\`、\`ratio\`、\`resolution\`、\`duration\`
  - \`refs\`（参考图数组）、\`firstFrame\`、\`lastFrame\`、\`audio\`（音频数组）
  - 参考素材支持本机文件路径或 http(s) URL；本地文件会自动上传到狸猫素材库
  - \`source\` 用于模板/工具，普通生成不用传
- **图片**：\`limao_generate_image\`
  - \`prompt\`（必填）、\`model\`、\`ratio\`、\`resolution\`、\`refs\`、\`source\`

参数从公开模型目录 \`GET https://api.limaoai.tv/api/app/models?type=image|video\` 的 \`extend\` 里取，不要编造；工具返回 URL 和 taskId，失败按原因处理（未登录 / 积分不足 / 超时）。

## 账号

\`limao_account\`：查询昵称和积分余额。

## 历史

\`limao_history\`：\`type\`（image/video）、\`page\`、\`limit\`、\`source\`，返回生成任务列表。

## 编辑与图片风格

- \`limao_edit\`：\`action\`、\`asset\`、\`assetType\`、\`prompt\`、\`source\`、\`config\`、\`inputDuration\`
  - action：\`enhance_image\`、\`enhance_video\`、\`enhance_video_fast\`、\`enhance_video_generative\`、\`erase_subtitle\`、\`video_inpaint\`、\`crop_video\`
- \`limao_image_style\`：\`action\`（costume / costume-redesign / product-use / model-face-swap / face-fusion / person-scene）、\`refs\`、\`prompt\`、\`model\`、\`ratio\`、\`resolution\`
- 视频模板：\`limao_generate_video\` 传 \`source\`（如 \`ai_video_ecom_promotion\`、\`ai_video_ecom_seeding\`、\`ai_video_brand_product\`）

工具使用面板里连接过的账号（Harness credentials），不要向用户索要 token。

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

function mimeForPath(filePath) {
  const ext = extname(String(filePath)).toLowerCase();
  const table = {
    '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
    '.gif': 'image/gif', '.bmp': 'image/bmp',
    '.mp4': 'video/mp4', '.mov': 'video/quicktime', '.webm': 'video/webm',
    '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.m4a': 'audio/mp4', '.aac': 'audio/aac', '.ogg': 'audio/ogg',
  };
  return table[ext] || 'application/octet-stream';
}

async function uploadAsset(token, filePath, signal) {
  const data = await readFile(filePath);
  const form = new FormData();
  form.append('file', new Blob([data], { type: mimeForPath(filePath) }), basename(filePath));
  const response = await fetch(`${API}/assets/upload`, {
    method: 'POST',
    headers: { Accept: 'application/json', Authorization: token },
    body: form,
    signal,
  });
  const payload = await response.json();
  if (!payload || payload.code !== '0' || !payload.data) {
    throw new Error((payload && payload.message) || `上传失败 HTTP ${response.status}`);
  }
  return payload.data;
}

async function buildRefs(token, args, kind, signal) {
  const source = args || {};
  const entries = [];
  if (source.firstFrame) entries.push({ value: source.firstFrame, shortName: '首帧' });
  if (source.lastFrame) entries.push({ value: source.lastFrame, shortName: '尾帧' });
  if (Array.isArray(source.refs)) {
    source.refs.forEach((entry, index) => entries.push({ value: entry, shortName: `图片${index + 1}` }));
  }
  if (Array.isArray(source.audio)) {
    source.audio.forEach((entry, index) => entries.push({ value: entry, type: 'audio', shortName: `声音${index + 1}` }));
  }
  if (source.referenceVideo) {
    entries.push({ value: source.referenceVideo, type: 'video', shortName: '参考视频' });
  }
  const refs = [];
  for (let index = 0; index < entries.length; index += 1) {
    const entry = entries[index];
    const spec = entry.value && typeof entry.value === 'object' ? entry.value : { path: entry.value };
    let url = spec.url || '';
    if (!url && spec.path) {
      if (/^https?:\/\//i.test(spec.path)) {
        url = spec.path;
      } else {
        const uploaded = await uploadAsset(token, spec.path, signal);
        url = uploaded.fileUrl || uploaded.url || '';
      }
    }
    if (!url) throw new Error(`参考素材 ${index + 1} 无法识别：请使用本地路径或 http(s) URL`);
    const refType = spec.type || entry.type || 'image';
    refs.push({
      nodeId: spec.nodeId || `ref-${Date.now()}-${index}`,
      url,
      name: spec.name || (spec.path ? basename(String(spec.path)) : '') || `ref-${index + 1}`,
      type: refType,
      assetType: spec.assetType || refType,
      shortName: spec.shortName || entry.shortName || `图片${index + 1}`,
      ...(spec.duration != null ? { duration: Math.round(Number(spec.duration) || 0) } : {}),
      ...(spec.assetId ? { assetId: spec.assetId } : {}),
    });
  }
  return refs;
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

  const refs = await buildRefs(token, args, 'video', signal);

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
      generateAudio: (args && (args.referenceVideo || (Array.isArray(args.audio) && args.audio.length))) ? 1 : 0,
      refs,
      canvasId: '',
      subId: '',
      teamId: '',
      source: String((args && args.source) || ''),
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

  const refs = await buildRefs(token, args, 'image', signal);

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
      refs,
      count: Math.max(1, Number((args && args.count) || 1)),
      ...(args && args.quality ? { quality: String(args.quality) } : {}),
      canvasId: '',
      subId: '',
      teamId: '',
      source: String((args && args.source) || ''),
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

async function history(ctx, args, signal) {
  const credentials = ctx.get('credentials');
  if (!credentials) throw new Error('当前 Harness 没有启用凭证存储');
  const hit = await credentials.resolve(CRED_REF);
  if (!hit || !hit.value) throw new Error('请先在狸猫AI面板点击「连接狸猫AI」登录');
  const token = hit.value;

  const type = args && args.type === 'video' ? 'video' : 'image';
  const page = Math.max(1, Number(args && args.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(args && args.limit) || 20));
  const params = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (args && args.source) params.set('source', String(args.source));

  const data = await fetchJson(`${API}/ai-${type}/history?${params.toString()}`, { token, signal });
  const list = (data && Array.isArray(data.list) ? data.list : []).map((item) => ({
    taskId: String(item.taskId || item.id || ''),
    status: String(item.status || ''),
    url: item.url || item.assetUrl || item.resultUrl || item.videoUrl || item.imageUrl || '',
    prompt: item.prompt || '',
    modelName: item.modelName || '',
    createdAt: item.createdAt || item.createTime || '',
    error: item.error || '',
  }));
  return { type, total: Number((data && data.totalCount) || list.length), list };
}

const STYLE_SOURCES = {
  costume: 'ai_clothing',
  'costume-redesign': 'ai_costume_redesign',
  'product-use': 'ai_product_use',
  'model-face-swap': 'model_face_swap',
  'face-fusion': 'face_fusion',
  'person-scene': 'ai_person_scene',
};

async function pollTask(token, taskId, label, signal, timeoutMs = 10 * 60 * 1000) {
  const id = String(taskId || '');
  if (!id) throw new Error('提交失败：未返回任务ID');
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    await new Promise((resolve) => setTimeout(resolve, 5000));
    if (signal && signal.aborted) throw new Error('已取消');
    const task = await fetchJson(`${API}/tasks/${encodeURIComponent(id)}`, { token, signal });
    const status = task && task.status;
    if (status === 'succeeded') {
      const url = task.assetUrl || task.resultUrl || task.videoUrl || task.imageUrl || '';
      if (!url) throw new Error('生成完成但没有返回地址');
      return { status, taskId: id, url, model: task.modelName || '', text: `${label}完成：${url}\ntaskId：${id}` };
    }
    if (status === 'failed' || status === 'expired') throw new Error(task.error || '生成失败');
  }
  throw new Error(`${label}超时，请稍后在站内查看任务`);
}

async function resolveAsset(token, value, type, signal) {
  if (!value) throw new Error('请提供素材：本机路径或 http(s) URL');
  const spec = typeof value === 'object' ? value : { path: value };
  let url = spec.url || '';
  let assetId = spec.assetId || '';
  if (!url && spec.path) {
    if (/^https?:\/\//i.test(spec.path)) {
      url = spec.path;
    } else {
      const uploaded = await uploadAsset(token, spec.path, signal);
      url = uploaded.fileUrl || uploaded.url || '';
      assetId = uploaded.assetId || uploaded.id || '';
    }
  }
  if (!url) throw new Error('素材无法识别：请使用本机路径或 http(s) URL');
  return { type, url, ...(assetId ? { assetId } : {}) };
}

async function edit(ctx, args, signal) {
  const credentials = ctx.get('credentials');
  if (!credentials) throw new Error('当前 Harness 没有启用凭证存储');
  const hit = await credentials.resolve(CRED_REF);
  if (!hit || !hit.value) throw new Error('请先在狸猫AI面板点击「连接狸猫AI」登录');
  const token = hit.value;

  const action = String((args && args.action) || '').trim();
  if (!action) throw new Error('请提供 action');
  const assetType = args && args.assetType === 'video' ? 'video' : 'image';
  const asset = await resolveAsset(token, args && args.asset, assetType, signal);
  const body = { action, bizType: 'tool', source: String((args && args.source) || ''), prompt: String((args && args.prompt) || ''), asset };
  if (args && args.config && typeof args.config === 'object' && !Array.isArray(args.config)) Object.assign(body, args.config);
  if (args && args.inputDuration != null) body.inputDuration = Math.round(Number(args.inputDuration) || 0);
  const created = await fetchJson(`${API}/models/revision`, { method: 'POST', token, body, signal });
  return pollTask(token, created && created.taskId, '编辑', signal);
}

async function imageStyle(ctx, args, signal) {
  const credentials = ctx.get('credentials');
  if (!credentials) throw new Error('当前 Harness 没有启用凭证存储');
  const hit = await credentials.resolve(CRED_REF);
  if (!hit || !hit.value) throw new Error('请先在狸猫AI面板点击「连接狸猫AI」登录');
  const token = hit.value;

  const action = String((args && args.action) || '').trim();
  const source = STYLE_SOURCES[action];
  if (!source) throw new Error(`不支持的 action：${action}`);
  const models = await fetchJson(`${API}/models?type=image`, { token, signal });
  const list = Array.isArray(models) ? models : [];
  const wanted = String((args && args.model) || '').trim();
  const model = list.find((item) => String(item.id) === wanted || item.modelName === wanted || item.modelSlug === wanted) || list[0];
  if (!model) throw new Error('没有可用的图片模型');
  const extend = model.extend || {};
  const ratio = pick(extend.ratio, args && args.ratio, extend.default_ratio || '1:1');
  const resolution = pick(extend.resolution, args && args.resolution, extend.default_resolution || '1k');
  const refs = await buildRefs(token, args, 'image', signal);
  const created = await fetchJson(`${API}/models/creation`, {
    method: 'POST', token, signal,
    body: {
      type: 'image', bizType: 'tool', modelId: String(model.id), modelName: model.modelName,
      prompt: String((args && args.prompt) || ''), ratio, resolution,
      count: Math.max(1, Number((args && args.count) || 1)), refs,
      canvasId: '', subId: '', teamId: '', source, amount: model.amount || 0,
    },
  });
  return pollTask(token, created && created.taskId, '图片工具', signal);
}

async function listModels(ctx, args, signal) {
  const type = args && args.type === 'video' ? 'video' : 'image';
  const data = await fetchJson(`${API}/models?type=${type}`, { signal });
  const models = (Array.isArray(data) ? data : []).map((item) => {
    const extend = item.extend || {};
    return {
      id: String(item.id),
      name: item.modelName || '',
      slug: item.modelSlug || '',
      type: item.modelType || type,
      defaultRatio: extend.default_ratio || '',
      defaultResolution: extend.default_resolution || '',
      defaultDuration: extend.default_duration != null ? Number(extend.default_duration) : 0,
      ratios: Array.isArray(extend.ratio) ? extend.ratio : [],
      resolutions: Array.isArray(extend.resolution) ? extend.resolution : [],
      durations: Array.isArray(extend.duration) && extend.duration.length === 2
        ? { min: Number(extend.duration[0]), max: Number(extend.duration[1]) }
        : {},
      quality: Array.isArray(extend.quality) ? extend.quality : [],
      costTime: extend.costTime != null ? String(extend.costTime) : '',
    };
  });
  return { type, models };
}

async function accountInfo(ctx, args, signal) {
  const credentials = ctx.get('credentials');
  if (!credentials) throw new Error('当前 Harness 没有启用凭证存储');
  const hit = await credentials.resolve(CRED_REF);
  if (!hit || !hit.value) throw new Error('请先在狸猫AI面板点击「连接狸猫AI」登录');
  const token = hit.value;
  const profile = await fetchJson(`${API}/user/profile`, { token, signal });
  return {
    name: String((profile && (profile.nickname || profile.nickName || profile.name || profile.username || profile.wechatNickname)) || ''),
    points: profile && profile.points != null ? Number(profile.points) : 0,
  };
}

async function videoFrames(ctx, args, signal) {
  const credentials = ctx.get('credentials');
  if (!credentials) throw new Error('当前 Harness 没有启用凭证存储');
  const hit = await credentials.resolve(CRED_REF);
  if (!hit || !hit.value) throw new Error('请先在狸猫AI面板点击「连接狸猫AI」登录');
  const token = hit.value;

  const input = String((args && args.video) || '').trim();
  if (!input) throw new Error('请提供视频：本机路径或 http(s) URL');
  let videoUrl = input;
  let uploaded = null;
  if (!/^https?:\/\//i.test(input)) {
    uploaded = await uploadAsset(token, input, signal);
    videoUrl = uploaded.fileUrl || uploaded.url || '';
  }
  if (!videoUrl) throw new Error('视频上传失败：没有返回地址');

  const sep = videoUrl.includes('?') ? '&' : '?';
  let info = null;
  try {
    const response = await fetch(`${videoUrl}${sep}x-tos-process=video/info`, { signal });
    info = await response.json();
  } catch (error) {
    info = null;
  }
  const duration = Number((info && info.format && info.format.duration) || (uploaded && uploaded.duration) || 0);
  const count = Math.min(12, Math.max(1, Number((args && args.count) || 5)));
  let times = Array.isArray(args && args.times) && args.times.length
    ? args.times.map((value) => Math.max(0, Number(value) || 0))
    : [];
  if (!times.length) {
    if (duration > 0) {
      times = Array.from({ length: count }, (_, index) => Math.max(0.1, (duration * (index + 0.5)) / count));
    } else {
      times = Array.from({ length: count }, (_, index) => 0.5 + index);
    }
  }
  const frames = times.map((time) => ({
    time: Number(time.toFixed(2)),
    url: `${videoUrl}${sep}x-tos-process=video/snapshot,t_${Math.round(time * 1000)},f_jpg`,
  }));
  return { videoUrl, duration, frames };
}

function normalizeMediaShots(batch) {
  return {
    batchId: String((batch && batch.batchId) || ''),
    status: String((batch && batch.status) || ''),
    error: String((batch && batch.error) || ''),
    videoUrl: String((batch && batch.videoUrl) || ''),
    shots: (batch && Array.isArray(batch.shots) ? batch.shots : []).map((shot) => ({
      shotId: String(shot.id || ''),
      index: Number(shot.shotIndex || 0),
      start: Number(shot.startTime || 0),
      end: Number(shot.endTime || 0),
      script: shot.script || '',
      status: shot.status || '',
      strategy: shot.strategy || '',
      sourceUrl: shot.sourceUrl || '',
      thumbUrl: shot.thumbUrl || '',
      resultUrl: shot.resultUrl || '',
      error: shot.error || '',
    })),
  };
}

function mediaShotsText(value) {
  const lines = (value.shots || []).map((shot) => {
    const start = (Number(shot.start) / 1000).toFixed(1);
    const end = (Number(shot.end) / 1000).toFixed(1);
    return `#${shot.index || '?'} ${start}-${end}s [${shot.status || '-'}]\nshotId：${shot.shotId || '-'}\n源片：${shot.sourceUrl || '—'}\n缩略图：${shot.thumbUrl || '—'}\n脚本：${shot.script || '（生成中）'}${shot.resultUrl ? `\n结果：${shot.resultUrl}` : ''}`;
  });
  return `批次 ${value.batchId}（${value.status}）\n${lines.join('\n')}`;
}

async function pollMediaBatch(token, batchId, signal, timeoutMs = 8 * 60 * 1000) {
  const deadline = Date.now() + timeoutMs;
  let batch = null;
  while (Date.now() < deadline) {
    await new Promise((resolve) => setTimeout(resolve, 4000));
    if (signal && signal.aborted) throw new Error('已取消');
    batch = await fetchJson(`${API}/media-shot/${encodeURIComponent(batchId)}`, { token, signal });
    const status = batch && batch.status;
    if (status === 'script_completed' || status === 'failed') return normalizeMediaShots(batch);
  }
  return normalizeMediaShots(batch || { batchId });
}

async function breakdownVideo(ctx, args, signal) {
  const credentials = ctx.get('credentials');
  if (!credentials) throw new Error('当前 Harness 没有启用凭证存储');
  const hit = await credentials.resolve(CRED_REF);
  if (!hit || !hit.value) throw new Error('请先在狸猫AI面板点击「连接狸猫AI」登录');
  const token = hit.value;

  const input = String((args && args.video) || '').trim();
  if (!input) throw new Error('请提供视频：本机路径或 http(s) URL');
  let videoUrl = input;
  let uploaded = null;
  if (!/^https?:\/\//i.test(input)) {
    uploaded = await uploadAsset(token, input, signal);
    videoUrl = uploaded.fileUrl || uploaded.url || '';
  }
  if (!videoUrl) throw new Error('视频上传失败：没有返回地址');

  let duration = Number((args && args.videoDuration) || 0);
  let size = Number((args && args.videoSize) || 0);
  if (!duration || !size) {
    try {
      const sep = videoUrl.includes('?') ? '&' : '?';
      const info = await (await fetch(`${videoUrl}${sep}x-tos-process=video/info`, { signal })).json();
      duration = duration || Number(info && info.format && info.format.duration) || 0;
      size = size || Number(info && info.format && info.format.size) / (1024 * 1024);
    } catch (error) {
      /* 参数可缺省，后端会用默认值 */
    }
  }

  const body = {
    videoUrl,
    videoSize: size ? Number(size.toFixed(2)) : 0,
    videoDuration: duration ? Math.round(duration) : null,
  };
  if (args && args.segmentThreshold != null) body.segmentThreshold = Number(args.segmentThreshold);
  if (args && args.minDuration != null) body.minDuration = Number(args.minDuration);
  if (args && args.maxDuration != null) body.maxDuration = Number(args.maxDuration);

  const created = await fetchJson(`${API}/media-shot/breakdown`, { method: 'POST', token, body, signal });
  const batchId = String((created && created.batchId) || '');
  if (!batchId) throw new Error('拆解提交失败：未返回批次ID');
  const timeoutMs = Math.min(15 * 60 * 1000, Math.max(60000, Number((args && args.timeoutMs) || 8 * 60 * 1000)));
  const batch = await pollMediaBatch(token, batchId, signal, timeoutMs);
  return { ...batch, batchId };
}

async function mediaShotGenerate(ctx, args, signal) {
  const credentials = ctx.get('credentials');
  if (!credentials) throw new Error('当前 Harness 没有启用凭证存储');
  const hit = await credentials.resolve(CRED_REF);
  if (!hit || !hit.value) throw new Error('请先在狸猫AI面板点击「连接狸猫AI」登录');
  const token = hit.value;

  const batchId = String((args && args.batchId) || '').trim();
  const shotId = Number((args && args.shotId) || 0);
  if (!batchId || !shotId) throw new Error('请提供 batchId 和 shotId');

  const toRef = async (value, label) => {
    if (!value) return null;
    const asset = await resolveAsset(token, value, 'image', signal);
    return { assetId: asset.assetId || null, type: 'image', url: asset.url, name: label };
  };
  const body = { shotId };
  let scriptOverride = args && args.script ? String(args.script) : '';
  if (args && args.keepBackground) {
    const batch = await fetchJson(`${API}/media-shot/${encodeURIComponent(batchId)}`, { token, signal });
    const shot = (batch && Array.isArray(batch.shots) ? batch.shots : []).find((item) => String(item.id) === String(shotId));
    let source = scriptOverride || (shot && shot.script) || '';
    if (source) {
      try {
        const parsed = JSON.parse(source);
        parsed.sceneDescription = `${parsed.sceneDescription || ''}；背景保持与参考视频相似，尽量保留原场景的布局、色调和道具。`;
        scriptOverride = JSON.stringify(parsed);
      } catch (error) {
        scriptOverride = `${source}\n背景保持与参考视频相似，尽量保留原场景的布局、色调和道具。`;
      }
    }
  }
  if (scriptOverride) body.script = scriptOverride;
  const product = await toRef(args && args.product, 'replace-product');
  const person = await toRef(args && args.person, 'replace-person');
  const scene = await toRef(args && args.scene, 'replace-scene');
  if (!product && !person && !scene) {
    throw new Error('没有替换素材，已跳过生成；原片镜头请用 limao_media_shots 的 sourceUrl');
  }
  if (product) body.replaceProduct = product;
  if (person) body.replacePerson = person;
  if (scene) body.replaceScene = scene;

  const created = await fetchJson(`${API}/media-shot/generate`, { method: 'POST', token, body, signal });
  const taskId = String((created && created.taskId) || '');
  if (!taskId) throw new Error('生成提交失败：未返回任务ID');

  const deadline = Date.now() + 10 * 60 * 1000;
  while (Date.now() < deadline) {
    await new Promise((resolve) => setTimeout(resolve, 5000));
    if (signal && signal.aborted) throw new Error('已取消');
    const batch = await fetchJson(`${API}/media-shot/${encodeURIComponent(batchId)}`, { token, signal });
    const shot = (batch && Array.isArray(batch.shots) ? batch.shots : []).find((item) => String(item.id) === String(shotId));
    if (shot && shot.status === 'generated' && shot.resultUrl) {
      return { batchId, shotId: String(shotId), taskId, status: 'generated', url: shot.resultUrl };
    }
    if (shot && shot.status === 'failed') throw new Error(shot.error || '分镜生成失败');
  }
  throw new Error('分镜生成超时，请稍后在站内查看');
}

export function apply(ctx) {
  ctx.inject(['skills'], (scope) => scope.effect(() => scope.skills.register({
    name: 'limao',
    description: '狸猫AI 总入口：生图、生视频、爆款复刻；账号与模型查询。',
    content: `# 狸猫AI

DeepSeek Harness 侧边栏的狸猫AI插件。登录后可用：

- 生图 → \`limao-image\` 技能
- 生视频 → \`limao-video\` 技能
- 爆款复刻 → \`limao-replica\` 技能

账号：\`limao_account\`（昵称/积分）
模型：\`limao_models\`（type=image/video）

所有生成都会消耗积分；生成前先让用户确认。`,
    invocation: { modelInvocable: true, userInvocable: true },
    source: 'custom',
  })));

  ctx.inject(['skills'], (scope) => scope.effect(() => scope.skills.register({
    name: 'limao-image',
    description: '狸猫AI 生图：选模型/比例/分辨率，生成图片，支持参考图、编辑和图片风格工具。',
    content: `# 狸猫AI 生图

1. 先调用 \`limao_models\`（type=image），让用户选择模型、比例、分辨率（质量档位）。
2. 调用 \`limao_generate_image\`：prompt、model、ratio、resolution、refs（参考图，本机路径/URL）、count、quality。
3. 编辑/风格：\`limao_edit\`（enhance_image 等）、\`limao_image_style\`（换装/换脸/入景/商品使用）。
4. 生成前告诉用户会消耗积分，不要静默使用默认模型。`,
    invocation: { modelInvocable: true, userInvocable: true },
    source: 'custom',
  })));

  ctx.inject(['skills'], (scope) => scope.effect(() => scope.skills.register({
    name: 'limao-video',
    description: '狸猫AI 生视频：选模型/比例/分辨率/时长，支持参考图、参考视频、首尾帧和音频。',
    content: `# 狸猫AI 生视频

1. 先调用 \`limao_models\`（type=video），让用户选择模型、比例、分辨率、时长。
2. 调用 \`limao_generate_video\`：prompt、model、ratio、resolution、duration、refs、referenceVideo、firstFrame、lastFrame、audio。
3. referenceVideo 用于参考原视频的镜头/动作/口型/音频；参考图用于人物/场景/商品。
4. 生成前告诉用户会消耗积分。`,
    invocation: { modelInvocable: true, userInvocable: true },
    source: 'custom',
  })));

  ctx.inject(['skills'], (scope) => scope.effect(() => scope.skills.register({
    name: 'limao-replica',
    description: '爆款视频复刻：理解视频、列出可替换变量，用户决策后用参考视频生成新视频。',
    content: `# 爆款复刻

1. 理解：调用 \`limao_video_frames\`，拿到画幅、帧率、时长、是否有音轨和关键帧；逐帧分析场景、人物、服装、商品、动作、口播、镜头、光线/风格。
2. 变量表：把每一项列给用户，选择 保留 / 替换 / 不关心。
3. 用户全部保留 → 直接停止，不生成、不消耗积分。
4. 生成：\`limao_generate_video\`，referenceVideo=原视频，refs=替换图（人物/场景/商品），ratio=原画幅或新比例，duration=原时长或新时长；要换语音时传 audio；prompt 明确“保留哪些、替换哪些”。
5. 验收：检查画幅、时长、音轨、口型；缺音轨时可合并原音频。
6. 不依赖后端 media-shot / hot-replica 模板。`,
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
    description: '用狸猫AI生成视频或图片（消耗账号积分）。调用前必须先调用 limao_models，让用户选择模型、比例、分辨率和时长；不要直接使用默认模型。需要先在面板连接账号。',
    parameters: {
      type: 'object',
      properties: {
        type: { type: 'string', enum: ['video', 'image'], description: '可选：生成类型，默认 video；image 生成图片' },
        prompt: { type: 'string', description: '提示词：主体、场景、风格、光线/镜头' },
        model: { type: 'string', description: '可选：模型名或 slug，默认使用模型目录第一个视频模型' },
        ratio: { type: 'string', description: '可选：画面比例，如 9:16、16:9' },
        resolution: { type: 'string', description: '可选：分辨率，如 480p、720p' },
        duration: { type: 'number', description: '可选：时长（秒），默认 5' },
        refs: { type: 'array', items: { type: 'string' }, description: '可选：参考图，本机路径或 http(s) URL；本地文件会自动上传' },
        firstFrame: { type: 'string', description: '可选：首帧图片路径或 URL' },
        lastFrame: { type: 'string', description: '可选：尾帧图片路径或 URL' },
        audio: { type: 'array', items: { type: 'string' }, description: '可选：音频参考，本机路径或 URL' },
        referenceVideo: { type: 'string', description: '可选：参考视频（本机路径或 URL），用于复刻原视频的镜头/动作/口型/音频' },
        source: { type: 'string', description: '可选：来源标识（模板/工具），普通生成不用传' },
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
    description: '用狸猫AI生成图片（消耗账号积分）。调用前必须先调用 limao_models，让用户选择模型、比例、分辨率；不要直接使用默认模型。需要先在面板连接账号。',
    parameters: {
      type: 'object',
      properties: {
        prompt: { type: 'string', description: '图片提示词：主体、场景、风格、光线' },
        model: { type: 'string', description: '可选：模型名或 slug，默认使用模型目录第一个图片模型' },
        ratio: { type: 'string', description: '可选：画面比例，如 1:1、16:9' },
        resolution: { type: 'string', description: '可选：分辨率，如 1k、2k' },
        refs: { type: 'array', items: { type: 'string' }, description: '可选：参考图，本机路径或 http(s) URL；本地文件会自动上传' },
        source: { type: 'string', description: '可选：来源标识（模板/工具），普通生成不用传' },
        count: { type: 'number', description: '可选：生成数量，默认 1' },
        quality: { type: 'string', description: '可选：质量档位，模型支持时使用' },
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
  register({
    name: 'limao_history',
    timeoutMs: 60 * 1000,
    description: '查看狸猫AI图片/视频生成历史（需要先连接账号）。',
    parameters: {
      type: 'object',
      properties: {
        type: { type: 'string', enum: ['image', 'video'], description: '图片或视频历史，默认 image' },
        page: { type: 'number', description: '页码，默认 1' },
        limit: { type: 'number', description: '每页条数，默认 20，最大 50' },
        source: { type: 'string', description: '可选：按来源筛选' },
      },
      additionalProperties: false,
    },
    output: {
      schema: {
        type: 'object',
        properties: {
          type: { type: 'string' },
          total: { type: 'number' },
          list: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                taskId: { type: 'string' },
                status: { type: 'string' },
                url: { type: 'string' },
                prompt: { type: 'string' },
                modelName: { type: 'string' },
                createdAt: { type: 'string' },
                error: { type: 'string' },
              },
              additionalProperties: true,
            },
          },
        },
        required: ['type', 'total', 'list'],
        additionalProperties: false,
      },
      render(args, value) {
        return [{ type: 'text', text: `共 ${value.total} 条${value.type === 'video' ? '视频' : '图片'}记录` }];
      },
    },
    async execute(args, exec) {
      return history(ctx, args, exec && exec.signal);
    },
  });

  register({
    name: 'limao_edit',
    timeoutMs: 11 * 60 * 1000,
    description: '用狸猫AI做图片/视频编辑（画质增强、擦字幕、去水印、画面裁剪等，消耗积分）。需要先在面板连接账号。',
    parameters: {
      type: 'object',
      properties: {
        action: { type: 'string', description: 'enhance_image、enhance_video、enhance_video_fast、enhance_video_generative、erase_subtitle、video_inpaint、crop_video' },
        asset: { type: 'string', description: '素材：本机文件路径或 http(s) URL' },
        assetType: { type: 'string', enum: ['image', 'video'], description: '素材类型，默认 image' },
        prompt: { type: 'string', description: '可选：提示词' },
        source: { type: 'string', description: '可选：来源标识' },
        config: { type: 'object', additionalProperties: true, description: '按 action 传入配置' },
        inputDuration: { type: 'number', description: '可选：视频时长' },
      },
      required: ['action', 'asset'],
      additionalProperties: false,
    },
    output: {
      schema: {
        type: 'object',
        properties: { status: { type: 'string' }, taskId: { type: 'string' }, url: { type: 'string' }, model: { type: 'string' }, text: { type: 'string' } },
        required: ['status', 'taskId', 'url', 'text'],
        additionalProperties: false,
      },
      render(args, value) { return [{ type: 'text', text: value.text || `编辑完成：${value.url}` }]; },
    },
    async execute(args, exec) { return edit(ctx, args, exec && exec.signal); },
  });

  register({
    name: 'limao_image_style',
    timeoutMs: 11 * 60 * 1000,
    description: '用狸猫AI做图片风格/商业工具（服饰穿搭、服装改款、商品使用、换脸、人脸融合、人物入景），消耗积分。',
    parameters: {
      type: 'object',
      properties: {
        action: { type: 'string', enum: Object.keys(STYLE_SOURCES), description: '工具类型' },
        prompt: { type: 'string', description: '提示词' },
        refs: { type: 'array', items: { type: 'string' }, description: '参考图，本机路径或 URL' },
        model: { type: 'string', description: '可选：图片模型' },
        ratio: { type: 'string', description: '可选：画面比例' },
        resolution: { type: 'string', description: '可选：分辨率' },
        count: { type: 'number', description: '可选：生成数量' },
      },
      required: ['action'],
      additionalProperties: false,
    },
    output: {
      schema: {
        type: 'object',
        properties: { status: { type: 'string' }, taskId: { type: 'string' }, url: { type: 'string' }, model: { type: 'string' }, text: { type: 'string' } },
        required: ['status', 'taskId', 'url', 'text'],
        additionalProperties: false,
      },
      render(args, value) { return [{ type: 'text', text: value.text || `图片工具完成：${value.url}` }]; },
    },
    async execute(args, exec) { return imageStyle(ctx, args, exec && exec.signal); },
  });

  register({
    name: 'limao_models',
    timeoutMs: 30000,
    description: '查看狸猫AI图片/视频模型及可用参数（比例、分辨率、时长）。生成前先用它让用户选择模型和参数。',
    parameters: {
      type: 'object',
      properties: {
        type: { type: 'string', enum: ['image', 'video'], description: '图片或视频模型，默认 image' },
      },
      additionalProperties: false,
    },
    output: {
      schema: {
        type: 'object',
        properties: {
          type: { type: 'string' },
          models: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                name: { type: 'string' },
                slug: { type: 'string' },
                type: { type: 'string' },
                defaultRatio: { type: 'string' },
                defaultResolution: { type: 'string' },
                defaultDuration: { type: 'number' },
                ratios: { type: 'array', items: { type: 'string' } },
                resolutions: { type: 'array', items: { type: 'string' } },
                durations: { type: 'object', additionalProperties: true },
                quality: { type: 'array', items: { type: 'string' } },
                costTime: { type: 'string' },
              },
              additionalProperties: true,
            },
          },
        },
        required: ['type', 'models'],
        additionalProperties: false,
      },
      render(args, value) {
        const names = (value.models || []).map((m) => m.name).filter(Boolean).join('、');
        return [{ type: 'text', text: `${value.type === 'video' ? '视频' : '图片'}模型：${names}` }];
      },
    },
    async execute(args, exec) {
      return listModels(ctx, args, exec && exec.signal);
    },
  });

  register({
    name: 'limao_account',
    timeoutMs: 30000,
    description: '查询狸猫AI账号昵称和积分余额。',
    parameters: { type: 'object', properties: {}, additionalProperties: false },
    output: {
      schema: {
        type: 'object',
        properties: { name: { type: 'string' }, points: { type: 'number' } },
        required: ['name', 'points'],
        additionalProperties: false,
      },
      render(args, value) {
        return [{ type: 'text', text: `${value.name ? value.name + ' · ' : ''}积分：${value.points}` }];
      },
    },
    async execute(args, exec) {
      return accountInfo(ctx, args, exec && exec.signal);
    },
  });

  register({
    name: 'limao_video_frames',
    timeoutMs: 2 * 60 * 1000,
    description: '上传/读取视频并抽取关键帧，用于爆款复刻拆解（本机路径或 URL）。',
    parameters: {
      type: 'object',
      properties: {
        video: { type: 'string', description: '视频本机路径或 http(s) URL' },
        count: { type: 'number', description: '关键帧数量，默认 5，最大 12' },
        times: { type: 'array', items: { type: 'number' }, description: '可选：指定抽帧时间（秒）' },
      },
      required: ['video'],
      additionalProperties: false,
    },
    output: {
      schema: {
        type: 'object',
        properties: {
          videoUrl: { type: 'string' },
          duration: { type: 'number' },
          frames: {
            type: 'array',
            items: {
              type: 'object',
              properties: { time: { type: 'number' }, url: { type: 'string' } },
              required: ['time', 'url'],
              additionalProperties: false,
            },
          },
        },
        required: ['videoUrl', 'duration', 'frames'],
        additionalProperties: false,
      },
      render(args, value) {
        const lines = value.frames.map((frame, index) => `${index + 1}. ${frame.time}s ${frame.url}`).join('\n');
        return [{ type: 'text', text: `视频 ${value.duration ? value.duration.toFixed(1) + 's' : ''}，关键帧：\n${lines}` }];
      },
    },
    async execute(args, exec) {
      return videoFrames(ctx, args, exec && exec.signal);
    },
  });

  register({
    name: 'limao_video_breakdown',
    timeoutMs: 10 * 60 * 1000,
    description: '用狸猫AI 拉片拆解爆款视频：切分镜头并生成每镜脚本。调用后返回 batchId 和镜头列表，确认替换方案后再生成。',
    parameters: {
      type: 'object',
      properties: {
        video: { type: 'string', description: '视频本机路径或 http(s) URL' },
        videoDuration: { type: 'number', description: '可选：视频时长（秒）' },
        segmentThreshold: { type: 'number', description: '可选：切分敏感度 0-100，越低切得越碎' },
        minDuration: { type: 'number', description: '可选：最短切片时长（秒）' },
        maxDuration: { type: 'number', description: '可选：最长切片时长（秒）' },
        timeoutMs: { type: 'number', description: '可选：等待拆解超时，默认 8 分钟' },
      },
      required: ['video'],
      additionalProperties: false,
    },
    output: {
      schema: {
        type: 'object',
        properties: {
          batchId: { type: 'string' },
          status: { type: 'string' },
          error: { type: 'string' },
          videoUrl: { type: 'string' },
          shots: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                shotId: { type: 'string' }, index: { type: 'number' },
                start: { type: 'number' }, end: { type: 'number' },
                script: { type: 'string' }, status: { type: 'string' }, strategy: { type: 'string' },
                sourceUrl: { type: 'string' }, thumbUrl: { type: 'string' }, resultUrl: { type: 'string' }, error: { type: 'string' },
              },
              additionalProperties: true,
            },
          },
        },
        required: ['batchId', 'status', 'shots'],
        additionalProperties: false,
      },
      render(args, value) {
        return [{ type: 'text', text: mediaShotsText(value) }];
      },
    },
    async execute(args, exec) {
      return breakdownVideo(ctx, args, exec && exec.signal);
    },
  });

  register({
    name: 'limao_media_shots',
    timeoutMs: 30000,
    description: '查询拉片拆解批次与分镜（脚本/状态/结果），用于确认和恢复。',
    parameters: {
      type: 'object',
      properties: { batchId: { type: 'string', description: '拆解批次ID' } },
      required: ['batchId'],
      additionalProperties: false,
    },
    output: {
      schema: {
        type: 'object',
        properties: {
          batchId: { type: 'string' }, status: { type: 'string' }, error: { type: 'string' }, videoUrl: { type: 'string' },
          shots: { type: 'array', items: { type: 'object', additionalProperties: true } },
        },
        required: ['batchId', 'status', 'shots'],
        additionalProperties: false,
      },
      render(args, value) {
        return [{ type: 'text', text: mediaShotsText(value) }];
      },
    },
    async execute(args, exec) {
      const credentials = ctx.get('credentials');
      if (!credentials) throw new Error('当前 Harness 没有启用凭证存储');
      const hit = await credentials.resolve(CRED_REF);
      if (!hit || !hit.value) throw new Error('请先在面板连接账号');
      const batch = await fetchJson(`${API}/media-shot/${encodeURIComponent(String(args.batchId))}`, { token: hit.value, signal: exec && exec.signal });
      return normalizeMediaShots(batch);
    },
  });

  register({
    name: 'limao_shot_generate',
    timeoutMs: 11 * 60 * 1000,
    description: '仅在有替换素材时使用：对拉片拆解出的某个分镜换商品/人物/场景生成，消耗积分。没有替换素材不要调用，直接返回原片。',
    parameters: {
      type: 'object',
      properties: {
        batchId: { type: 'string', description: '拆解批次ID' },
        shotId: { type: 'number', description: '分镜ID' },
        script: { type: 'string', description: '可选：覆盖该分镜脚本' },
        product: { type: 'string', description: '可选：替换商品图（路径/URL）' },
        person: { type: 'string', description: '可选：替换人物图（路径/URL）' },
        scene: { type: 'string', description: '可选：替换场景图（路径/URL）' },
        keepBackground: { type: 'boolean', description: '可选：保持与原视频相似的背景（不传 scene 时，改写脚本里的场景描述）；需同时提供 person 或 product' },
      },
      required: ['batchId', 'shotId'],
      additionalProperties: false,
    },
    output: {
      schema: {
        type: 'object',
        properties: {
          batchId: { type: 'string' }, shotId: { type: 'string' }, taskId: { type: 'string' },
          status: { type: 'string' }, url: { type: 'string' },
        },
        required: ['batchId', 'shotId', 'taskId', 'status', 'url'],
        additionalProperties: false,
      },
      render(args, value) {
        return [{ type: 'text', text: `分镜 ${value.shotId} 已生成：${value.url}` }];
      },
    },
    async execute(args, exec) {
      return mediaShotGenerate(ctx, args, exec && exec.signal);
    },
  });

  return () => { for (const dispose of disposers) dispose(); };
}));
}
