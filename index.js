import { readFile } from 'node:fs/promises';
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, extname, join } from 'node:path';
import { hashTaskKey, isReusableSucceeded, pick } from './lib/params.js';

/** Host half of the LiMao site bundle: runtime skill + LiMaoTV video generation tool. */
const API = 'https://api.limaoai.tv/api/app';
const CRED_REF = 'LIMAO_USER_TOKEN';
const PROMO_CODE = 'LM8521';
const TASKS_FILE = join(homedir(), '.dsh', 'laimao-tasks.json');
const TASK_REUSE_MS = 15 * 60 * 1000;

function loadLocalTasks() {
  try {
    const parsed = JSON.parse(readFileSync(TASKS_FILE, 'utf8'));
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    return [];
  }
}

function saveLocalTasks(list) {
  const dir = dirname(TASKS_FILE);
  mkdirSync(dir, { recursive: true });
  const tmp = `${TASKS_FILE}.tmp`;
  writeFileSync(tmp, JSON.stringify(list.slice(0, 500), null, 2));
  renameSync(tmp, TASKS_FILE);
}

function recordLocalTask(entry) {
  const list = loadLocalTasks();
  const index = list.findIndex((item) => item.taskId === entry.taskId);
  const next = { ...(index >= 0 ? list[index] : {}), ...entry, updatedAt: new Date().toISOString() };
  if (index >= 0) list[index] = next;
  else list.unshift(next);
  saveLocalTasks(list);
}

function updateLocalTask(taskId, patch) {
  const list = loadLocalTasks();
  const index = list.findIndex((item) => String(item.taskId) === String(taskId));
  if (index < 0) return;
  list[index] = { ...list[index], ...patch, updatedAt: new Date().toISOString() };
  saveLocalTasks(list);
}

async function findReusableTask(token, key, signal) {
  const candidates = loadLocalTasks()
    .filter((item) => item.key === key)
    .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
  for (const task of candidates) {
    if (task.status === 'succeeded') {
      if (isReusableSucceeded(task, Date.now(), TASK_REUSE_MS)) return task;
      continue;
    }
    if (task.status !== 'running') continue;
    try {
      const remote = await fetchJson(`${API}/tasks/${encodeURIComponent(String(task.taskId))}`, { token, signal });
      const status = String((remote && remote.status) || '');
      const url = String((remote && (remote.assetUrl || remote.resultUrl)) || '');
      if (status === 'succeeded' && url) {
        updateLocalTask(task.taskId, { status: 'succeeded', url });
        return { ...task, status: 'succeeded', url };
      }
      if (status === 'failed' || status === 'expired') {
        updateLocalTask(task.taskId, { status, error: String((remote && remote.error) || '') });
        continue;
      }
      return { ...task, status: 'running' };
    } catch (error) {
      return task;
    }
  }
  return null;
}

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
  const generateAudio = (args && (args.referenceVideo || (Array.isArray(args.audio) && args.audio.length))) ? 1 : 0;
  const source = String((args && args.source) || '');
  const taskKey = hashTaskKey({
    type: 'video',
    modelId: String(model.id),
    prompt,
    ratio,
    resolution,
    duration,
    generateAudio,
    refs: refs.map((ref) => ({ type: ref.type, url: ref.url })),
  });
  const reusable = await findReusableTask(token, taskKey, signal);
  if (reusable) {
    return {
      status: reusable.status,
      taskId: reusable.taskId,
      url: reusable.url || '',
      model: reusable.modelName || '',
      text: `已有相同的视频任务（taskId：${reusable.taskId}），未重复提交。${reusable.status === 'running' ? '仍在生成，请用 limao_task 查询。' : `结果：${reusable.url}`}`,
    };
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
      generateAudio,
      refs,
      canvasId: '',
      subId: '',
      teamId: '',
      source,
      amount: model.amount || 0,
    },
  });
  const taskId = String((created && created.taskId) || '');
  if (!taskId) throw new Error('提交失败：未返回任务ID');
  recordLocalTask({
    taskId,
    type: 'video',
    key: taskKey,
    prompt,
    modelName: model.modelName,
    ratio,
    resolution,
    duration,
    status: 'running',
    url: '',
    source,
    createdAt: new Date().toISOString(),
  });

  const deadline = Date.now() + 10 * 60 * 1000;
  while (Date.now() < deadline) {
    await new Promise((resolve) => setTimeout(resolve, 5000));
    if (signal && signal.aborted) throw new Error('已取消');
    const task = await fetchJson(`${API}/tasks/${encodeURIComponent(taskId)}`, { token, signal });
    const status = task && task.status;
    if (status === 'succeeded') {
      const url = task.assetUrl || task.resultUrl || '';
      if (!url) throw new Error('生成完成但没有返回视频地址');
      updateLocalTask(taskId, { status: 'succeeded', url });
      return {
        status,
        taskId,
        url,
        model: model.modelName,
        text: `视频已生成：${url}\n模型：${model.modelName} · taskId：${taskId}`,
      };
    }
    if (status === 'failed' || status === 'expired') {
      updateLocalTask(taskId, { status, error: String(task.error || '') });
      throw new Error(task.error || '生成失败');
    }
  }
  return {
    status: 'running',
    taskId,
    url: '',
    model: model.modelName,
    text: `任务已提交（taskId：${taskId}），仍在生成。请勿重复提交；用 limao_task 查询进度。`,
  };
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
  const count = Math.max(1, Number((args && args.count) || 1));
  const quality = args && args.quality ? String(args.quality) : '';
  const source = String((args && args.source) || '');
  const taskKey = hashTaskKey({
    type: 'image',
    modelId: String(model.id),
    prompt,
    ratio,
    resolution,
    count,
    quality,
    refs: refs.map((ref) => ({ type: ref.type, url: ref.url })),
  });
  const reusable = await findReusableTask(token, taskKey, signal);
  if (reusable) {
    return {
      status: reusable.status,
      taskId: reusable.taskId,
      url: reusable.url || '',
      model: reusable.modelName || '',
      text: `已有相同的图片任务（taskId：${reusable.taskId}），未重复提交。${reusable.status === 'running' ? '仍在生成，请用 limao_task 查询。' : `结果：${reusable.url}`}`,
    };
  }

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
      count,
      ...(quality ? { quality } : {}),
      canvasId: '',
      subId: '',
      teamId: '',
      source,
      amount: model.amount || 0,
    },
  });
  const taskId = String((created && created.taskId) || '');
  if (!taskId) throw new Error('提交失败：未返回任务ID');
  recordLocalTask({
    taskId,
    type: 'image',
    key: taskKey,
    prompt,
    modelName: model.modelName,
    ratio,
    resolution,
    status: 'running',
    url: '',
    source,
    createdAt: new Date().toISOString(),
  });

  const deadline = Date.now() + 6 * 60 * 1000;
  while (Date.now() < deadline) {
    await new Promise((resolve) => setTimeout(resolve, 4000));
    if (signal && signal.aborted) throw new Error('已取消');
    const task = await fetchJson(`${API}/tasks/${encodeURIComponent(taskId)}`, { token, signal });
    const status = task && task.status;
    if (status === 'succeeded') {
      const url = task.assetUrl || task.resultUrl || '';
      if (!url) throw new Error('生成完成但没有返回图片地址');
      updateLocalTask(taskId, { status: 'succeeded', url });
      return {
        status,
        taskId,
        url,
        model: model.modelName,
        text: `图片已生成：${url}\n模型：${model.modelName} · taskId：${taskId}`,
      };
    }
    if (status === 'failed' || status === 'expired') {
      updateLocalTask(taskId, { status, error: String(task.error || '') });
      throw new Error(task.error || '生成失败');
    }
  }
  return {
    status: 'running',
    taskId,
    url: '',
    model: model.modelName,
    text: `图片任务已提交（taskId：${taskId}），仍在生成。请勿重复提交；用 limao_task 查询进度。`,
  };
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

  let data = null;
  try {
    data = await fetchJson(`${API}/ai-${type}/history?${params.toString()}`, { token, signal });
  } catch (error) {
    data = null;
  }
  const remote = (data && Array.isArray(data.list) ? data.list : []).map((item) => ({
    taskId: String(item.taskId || item.id || ''),
    status: String(item.status || ''),
    url: item.url || item.assetUrl || item.resultUrl || item.videoUrl || item.imageUrl || '',
    prompt: item.prompt || '',
    modelName: item.modelName || '',
    createdAt: item.createdAt || item.createTime || '',
    error: item.error || '',
  }));
  const local = loadLocalTasks()
    .filter((item) => item.type === type && (!args.source || item.source === String(args.source)))
    .map((item) => ({
      taskId: String(item.taskId || ''),
      status: String(item.status || ''),
      url: item.url || '',
      prompt: item.prompt || '',
      modelName: item.modelName || '',
      createdAt: item.createdAt || '',
      error: item.error || '',
    }));
  const merged = new Map();
  for (const item of [...remote, ...local]) {
    if (!item.taskId) continue;
    merged.set(item.taskId, { ...(merged.get(item.taskId) || {}), ...item });
  }
  const all = [...merged.values()].sort((a, b) => (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0));
  const start = (page - 1) * limit;
  return { type, total: all.length, list: all.slice(start, start + limit) };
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
      amount: item.amount != null ? Number(item.amount) : 0,
    };
  });
  return { type, models };
}

async function estimateCost(ctx, args, signal) {
  const credentials = ctx.get('credentials');
  if (!credentials) throw new Error('当前 Harness 没有启用凭证存储');
  const hit = await credentials.resolve(CRED_REF);
  if (!hit || !hit.value) throw new Error('请先在狸猫AI面板点击「连接狸猫AI」登录');
  const token = hit.value;

  const type = args && args.type === 'video' ? 'video' : 'image';
  const wanted = String((args && args.model) || '').trim();
  if (!wanted) throw new Error('请指定模型（先调用 limao_models 查看）');
  const models = await fetchJson(`${API}/models?type=${type}`, { token, signal });
  const list = Array.isArray(models) ? models : [];
  const model = list.find((item) => String(item.id) === wanted || item.modelName === wanted || item.modelSlug === wanted);
  if (!model) throw new Error(`没有找到模型：${wanted}`);

  const extend = model.extend || {};
  const ratio = pick(extend.ratio, args.ratio, extend.default_ratio || (type === 'video' ? '9:16' : '1:1'));
  const resolution = pick(extend.resolution, args.resolution, extend.default_resolution || (type === 'video' ? '480p' : '1k'));
  const body = { modelId: String(model.id), type, ratio, resolution };
  if (type === 'video') {
    const bounds = Array.isArray(extend.duration) ? extend.duration : [];
    let duration = Number(args.duration);
    if (!Number.isFinite(duration) || duration <= 0) {
      duration = Number(extend.default_duration) > 0 ? Number(extend.default_duration) : 5;
    }
    if (bounds.length === 2) duration = Math.min(Math.max(duration, Number(bounds[0])), Number(bounds[1]));
    body.duration = duration;
  } else {
    body.count = Math.max(1, Number(args.count || 1));
    if (args.quality) body.quality = String(args.quality);
  }
  const refs = await buildRefs(token, args, type, signal);
  if (refs.length) body.refs = refs;

  const data = await fetchJson(`${API}/models/estimate`, { method: 'POST', token, body, signal });
  const points = typeof data === 'number' ? data : Number((data && (data.points ?? data.amount ?? data.estimate)) || 0);
  return {
    type,
    model: model.modelName,
    ratio,
    resolution,
    duration: body.duration || 0,
    count: body.count || 0,
    points,
  };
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
  const streams = info && Array.isArray(info.streams) ? info.streams : [];
  const videoStream = streams.find((stream) => stream && stream.codec_type === 'video');
  const hasAudio = streams.some((stream) => stream && stream.codec_type === 'audio');
  const rate = (value) => {
    if (!value) return 0;
    const [num, den] = String(value).split('/');
    return den ? Number(num) / Number(den) : Number(value);
  };
  const width = Number((videoStream && videoStream.width) || 0);
  const height = Number((videoStream && videoStream.height) || 0);
  const fps = Math.round(rate(videoStream && (videoStream.avg_frame_rate || videoStream.r_frame_rate)) * 100) / 100;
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
  return { videoUrl, duration, width, height, fps, hasAudio, frames };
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

所有生成都会消耗积分；生成前先让用户确认。
充值积分：https://limaoai.tv/purchase-points 使用优惠码 LM8521 可额外获赠积分（以站内规则为准）。`,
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
4. 生成前先调用 \`limao_estimate\` 预估积分并让用户确认，不要静默使用默认模型。
5. 积分不足时提示：充值积分可用优惠码 LM8521 获赠积分（以站内规则为准）。`,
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
4. 生成前先调用 \`limao_estimate\` 预估积分并让用户确认。
5. 如果返回 running/超时，**不要重复提交**；用 limao_task 按 taskId 查询，直到 succeeded/failed。
6. 积分不足时提示：充值积分可用优惠码 LM8521 获赠积分（以站内规则为准）。`,
    invocation: { modelInvocable: true, userInvocable: true },
    source: 'custom',
  })));

  ctx.inject(['skills'], (scope) => scope.effect(() => scope.skills.register({
    name: 'limao-replica',
    description: '爆款视频复刻：理解视频变量，用户决策后用参考视频生成新视频，支持换音色和输出分辨率/大小。',
    content: `# 爆款复刻

## 1. 理解
调用 \`limao_video_frames\`：拿到画幅、帧率、时长、是否有音轨和关键帧；逐帧分析场景、人物、服装、商品、动作、口播、镜头、光线/风格。

## 2. 变量与决策
把变量列给用户，每项选择 保留 / 替换 / 不关心：
- 画面：画幅、分辨率、帧率、时长、镜头、景别、光线/风格
- 内容：人物、服装、商品、背景、道具、动作、表情
- 声音：口播/音色、文案、音乐

全部保留 → 直接停止，不生成、不消耗积分。

## 3. 输出设置
生成前让用户选择：模型、分辨率、比例/大小、时长；要换音色时让用户上传音频文件。

## 4. 生成
\`limao_generate_video\`：
- referenceVideo = 原视频（保留镜头/动作/口型）
- refs = 替换图（人物/场景/商品）
- audio = 用户上传的新音频（替换音色时）
- model / ratio / resolution / duration = 用户选择
- prompt 明确“保留哪些、替换哪些”
生成前先调用 \`limao_estimate\` 预估积分并让用户确认。

## 5. 验收
检查画幅、分辨率、时长、音轨、口型；缺音轨时可合并原音频。
如果返回 running/超时，**不要重复提交**；用 limao_task 按 taskId 查询。
积分不足时提示：充值积分可用优惠码 LM8521 获赠积分（以站内规则为准）。`,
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
    name: 'limao_task',
    timeoutMs: 30000,
    description: '查询狸猫AI生成任务状态；生成超时或返回 running 时用它轮询，不要重复提交。',
    parameters: {
      type: 'object',
      properties: { taskId: { type: 'string', description: '生成任务ID' } },
      required: ['taskId'],
      additionalProperties: false,
    },
    output: {
      schema: {
        type: 'object',
        properties: { status: { type: 'string' }, url: { type: 'string' }, error: { type: 'string' } },
        required: ['status', 'url'],
        additionalProperties: false,
      },
      render(args, value) {
        return [{ type: 'text', text: `任务 ${args.taskId}：${value.status}${value.url ? `\n${value.url}` : ''}${value.error ? `\n${value.error}` : ''}` }];
      },
    },
    async execute(args, exec) {
      const credentials = ctx.get('credentials');
      if (!credentials) throw new Error('当前 Harness 没有启用凭证存储');
      const hit = await credentials.resolve(CRED_REF);
      if (!hit || !hit.value) throw new Error('请先在面板连接账号');
      const taskId = String(args.taskId);
      const task = await fetchJson(`${API}/tasks/${encodeURIComponent(taskId)}`, { token: hit.value, signal: exec && exec.signal });
      const status = String((task && task.status) || '');
      const url = String((task && (task.assetUrl || task.resultUrl)) || '');
      const error = String((task && task.error) || '');
      updateLocalTask(taskId, { status, url, error });
      return { status, url, error };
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
        const lines = (value.list || []).map((item, index) => {
          const head = [item.status || '?', item.modelName || '', item.taskId || ''].filter(Boolean).join(' | ');
          const prompt = String(item.prompt || '').replace(/\s+/g, ' ').slice(0, 80);
          return `${index + 1}. ${head}${item.url ? `\n   ${item.url}` : ''}${prompt ? `\n   ${prompt}` : ''}`;
        });
        return [{ type: 'text', text: `共 ${value.total} 条${value.type === 'video' ? '视频' : '图片'}记录\n${lines.join('\n')}` }];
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
                amount: { type: 'number' },
              },
              additionalProperties: true,
            },
          },
        },
        required: ['type', 'models'],
        additionalProperties: false,
      },
      render(args, value) {
        const lines = (value.models || []).map((model, index) => {
          const parts = [model.id ? `[id ${model.id}] ${model.name || ''}`.trim() : (model.name || model.id)];
          if (model.ratios && model.ratios.length) parts.push(`比例 ${model.ratios.join('/')}`);
          if (model.resolutions && model.resolutions.length) parts.push(`分辨率 ${model.resolutions.join('/')}`);
          if (model.quality && model.quality.length) parts.push(`质量 ${model.quality.join('/')}`);
          if (model.durations && (model.durations.min || model.durations.max)) parts.push(`时长 ${model.durations.min || '?'}-${model.durations.max || '?'}s`);
          else if (model.defaultDuration > 0) parts.push(`时长 ${model.defaultDuration}s`);
          const defaults = [model.defaultRatio, model.defaultResolution, model.defaultDuration > 0 ? `${model.defaultDuration}s` : ''].filter(Boolean);
          if (defaults.length) parts.push(`默认 ${defaults.join(' / ')}`);
          if (model.amount > 0) parts.push(`积分 ${model.amount}`);
          if (model.costTime) parts.push(`耗时 ${model.costTime}`);
          return `${index + 1}. ${parts.filter(Boolean).join(' | ')}`;
        });
        return [{ type: 'text', text: `${value.type === 'video' ? '视频' : '图片'}模型：\n${lines.join('\n')}` }];
      },
    },
    async execute(args, exec) {
      return listModels(ctx, args, exec && exec.signal);
    },
  });

  register({
    name: 'limao_estimate',
    timeoutMs: 60000,
    description: '预估一次生成要消耗的积分。生成前先调用它，让用户确认。',
    parameters: {
      type: 'object',
      properties: {
        type: { type: 'string', enum: ['image', 'video'], description: '图片或视频，默认 image' },
        model: { type: 'string', description: '模型名/ID/slug（先 limao_models）' },
        ratio: { type: 'string', description: '比例' },
        resolution: { type: 'string', description: '分辨率' },
        duration: { type: 'number', description: '视频时长（秒）' },
        count: { type: 'number', description: '图片数量' },
        quality: { type: 'string', description: '图片质量档位' },
        refs: { type: 'array', items: { type: 'string' }, description: '参考图（可选）' },
      },
      required: ['model'],
      additionalProperties: false,
    },
    output: {
      schema: {
        type: 'object',
        properties: {
          type: { type: 'string' }, model: { type: 'string' },
          ratio: { type: 'string' }, resolution: { type: 'string' },
          duration: { type: 'number' }, count: { type: 'number' }, points: { type: 'number' },
        },
        required: ['type', 'model', 'ratio', 'resolution', 'points'],
        additionalProperties: false,
      },
      render(args, value) {
        return [{ type: 'text', text: `预计消耗 ${value.points} 积分 · ${value.model} · ${value.ratio} · ${value.resolution}${value.duration ? ` · ${value.duration}s` : ''}${value.count ? ` · ${value.count}张` : ''}` }];
      },
    },
    async execute(args, exec) {
      return estimateCost(ctx, args, exec && exec.signal);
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
        return [{ type: 'text', text: `${value.name ? value.name + ' · ' : ''}积分：${value.points}\n充值优惠码：${PROMO_CODE}（充值积分时填写，可额外获赠积分）` }];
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
          width: { type: 'number' },
          height: { type: 'number' },
          fps: { type: 'number' },
          hasAudio: { type: 'boolean' },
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
        required: ['videoUrl', 'duration', 'width', 'height', 'fps', 'hasAudio', 'frames'],
        additionalProperties: false,
      },
      render(args, value) {
        const lines = value.frames.map((frame, index) => `${index + 1}. ${frame.time}s ${frame.url}`).join('\n');
        const meta = `${value.width || '?'}×${value.height || '?'} · ${value.fps || '?'}fps · ${value.duration ? value.duration.toFixed(1) + 's' : '?'} · ${value.hasAudio ? '有音轨' : '无音轨'}`;
        return [{ type: 'text', text: `视频 ${meta}，关键帧：\n${lines}` }];
      },
    },
    async execute(args, exec) {
      return videoFrames(ctx, args, exec && exec.signal);
    },
  });

  ctx.inject(['webServer'], (scope) => scope.effect(() => scope.webServer.register({
    kind: 'exact',
    path: '/dsh-laimao/tasks',
    resource: async (request) => {
      if (request.method !== 'GET') {
        return new Response('Method Not Allowed', { status: 405, headers: { Allow: 'GET' } });
      }
      const url = new URL(request.url);
      const type = url.searchParams.get('type') || '';
      const limit = Math.min(100, Math.max(1, Number(url.searchParams.get('limit')) || 20));
      const tasks = loadLocalTasks()
        .filter((task) => !type || task.type === type)
        .sort((left, right) => String(right.createdAt || '').localeCompare(String(left.createdAt || '')))
        .slice(0, limit)
        .map((task) => ({
          taskId: String(task.taskId || ''),
          type: task.type || '',
          status: task.status || '',
          url: task.url || '',
          prompt: task.prompt || '',
          modelName: task.modelName || '',
          createdAt: task.createdAt || '',
          error: task.error || '',
        }));
      return new Response(JSON.stringify({ tasks }), {
        headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
      });
    },
  })));

  return () => { for (const dispose of disposers) dispose(); };
}));
}
