window.__ModuleLoader__.load({
  id: 'dsh-laimao-site',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const { useState, useEffect, useMemo, useRef } = React;

    const SITE = 'https://limaoai.tv';
    const API = 'https://api.limaoai.tv/api/app';
    const API_BASE = 'https://api.limaoai.tv/api';
    const SMS_ENDPOINT = `${API_BASE}/sms/send-code`;
    const CRED_REF = 'LIMAO_USER_TOKEN';
    const PROFILE_KEY = 'limao_profile';
    const PHONE_RE = /^1[3-9]\d{9}$/;
    const PANEL_ID = 'limao-site';
    const CAT_MARK = 'data:image/png;base64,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';

    const TEMPLATES = [
      { title: '口播复刻', desc: '替换人货场复刻同款口播种草视频', src: 'https://res.limaoai.tv/home/1.mp4' },
      { title: '动作复刻', desc: '复刻原视频动作与镜头表现', src: 'https://res.limaoai.tv/home/2.mp4' },
      { title: '人脸融合', desc: '融合多张人脸，生成全新虚拟形象', src: 'https://res.limaoai.tv/home/3.mp4' },
    ];

    const TEXT = {
      zh: {
        workspace: '进入工作台',
        eyebrow: '狸猫AI · LiMaoTV 实时作品流',
        title: '专业Ai电商视频创作工具',
        desc: '集合全球顶尖模型，为数字化团队打造，从灵感到成片，激发创作无限可能',
        newCanvas: '新建画布',
        quick: [
          { label: '无限画布', path: '/creation/recent' },
          { label: 'AI 图片', path: '/creation/ai-image' },
          { label: 'AI 视频', path: '/creation/ai-video' },
          { label: '艺人广场', path: '/expert-square' },
          { label: '肖像授权', path: '/portrait' },
        ],
        tvSub: '电商短视频灵感库，看看大家正在拍什么',
        viewOnSite: '查看全部',
        discover: '发现',
        loading: '正在加载作品',
        loadingShort: '加载中…',
        loadError: '暂时无法加载作品',
        retry: '重试',
        openSite: '打开 limaoai.tv',
        loadMore: '加载更多',
        noMore: '已经到底了',
        close: '关闭',
        badge: '复刻后',
        empty: '这个分类下还没有作品',
        footerDesc: '专业Ai电商视频创作工具，集合全球顶尖模型，为数字化团队打造，从灵感到成片，激发创作无限可能',
        rights: '© 2026 杭州莱茂信息科技有限公司 保留所有权利',
        icp: '浙ICP备2026039658号-2',
        terms: '用户协议',
        privacy: '隐私政策',
        about: '关于我们',
        workCount: (n) => `共 ${n} 个作品`,
        likes: (n) => `${n} 赞`,
      },
      en: {
        workspace: 'Open workspace',
        eyebrow: 'LiMao · live LiMaoTV feed',
        title: 'Professional AI e-commerce video studio',
        desc: 'Top models in one place, built for digital teams. From an idea to a finished film, create without limits.',
        newCanvas: 'New canvas',
        quick: [
          { label: 'Canvas', path: '/creation/recent' },
          { label: 'AI image', path: '/creation/ai-image' },
          { label: 'AI video', path: '/creation/ai-video' },
          { label: 'Talent square', path: '/expert-square' },
          { label: 'Portrait license', path: '/portrait' },
        ],
        tvSub: 'Short-form e-commerce inspiration from the LiMao community',
        viewOnSite: 'View all',
        discover: 'Discover',
        loading: 'Loading works',
        loadingShort: 'Loading…',
        loadError: 'Works are unavailable right now',
        retry: 'Retry',
        openSite: 'Open limaoai.tv',
        loadMore: 'Load more',
        noMore: 'No more works',
        close: 'Close',
        badge: 'After remix',
        empty: 'No works in this category yet',
        footerDesc: 'Professional AI e-commerce video creation. Top models in one place, from idea to finished film.',
        rights: '© 2026 Hangzhou Laimao Information Technology Co., Ltd.',
        icp: 'Zhejiang ICP No. 2026039658-2',
        terms: 'Terms',
        privacy: 'Privacy',
        about: 'About',
        workCount: (n) => `${n} works`,
        likes: (n) => `${n} likes`,
      },
    };

    function isZh(ctx) {
      try {
        const locale = ctx.get('locale');
        const active = locale && locale.getLocale && locale.getLocale().active;
        return !active || String(active).toLowerCase().startsWith('zh');
      } catch (error) {
        return true;
      }
    }

    function useLocaleVersion(ctx) {
      const [, bump] = useState(0);
      useEffect(() => {
        const locale = ctx.get('locale');
        if (!locale || typeof locale.subscribe !== 'function') return undefined;
        return locale.subscribe(() => bump((value) => value + 1));
      }, []);
    }

    async function fetchJson(url, signal) {
      const response = await fetch(url, {
        signal,
        headers: { Accept: 'application/json' },
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const payload = await response.json();
      if (!payload || payload.code !== '0') {
        throw new Error((payload && payload.message) || 'Request failed');
      }
      return payload.data;
    }

    function feedUrl(categoryId, page) {
      const params = [`page=${page}`, 'limit=24'];
      if (categoryId) params.push(`categoryId=${encodeURIComponent(categoryId)}`);
      return `${API}/highlight-cards/preview-items?${params.join('&')}`;
    }

    function coverOf(work) {
      return (work && work.videos && work.videos.coverUrl) || '';
    }

    function videoOf(work) {
      const items = work && work.videos && work.videos.items;
      return Array.isArray(items) && items.length ? items[0] : '';
    }

    function likesOf(work) {
      const value = Number(work && (work.likes ?? work.virtualLikeCount));
      return Number.isFinite(value) ? value : 0;
    }

    function formatCount(value) {
      const number = Number(value) || 0;
      if (number >= 10000) return `${(number / 10000).toFixed(1).replace(/\.0$/, '')}万`;
      return String(number);
    }

    function readCachedAccount() {
      try {
        const raw = window.localStorage.getItem(PROFILE_KEY);
        return raw ? JSON.parse(raw) : null;
      } catch (error) {
        return null;
      }
    }

    function accountOf(payload) {
      const data = payload || {};
      const source = data.userProfile || data.appUser || data;
      const name = source.nickname || source.username || source.displayName || source.name || '';
      const points = source.points ?? source.pointBalance ?? null;
      return { name, points };
    }

    async function postJson(url, body) {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(body),
      });
      const payload = await response.json();
      if (!payload || payload.code !== '0') {
        throw new Error((payload && payload.message) || `HTTP ${response.status}`);
      }
      return payload.data;
    }

    async function readProfile(token) {
      try {
        const response = await fetch(`${API}/profile`, {
          headers: { Accept: 'application/json', Authorization: token },
        });
        const payload = await response.json();
        if (!payload || payload.code !== '0' || !payload.data) return null;
        const data = payload.data;
        return {
          name: data.nickname || data.username || data.displayName || '',
          points: data.points ?? data.pointBalance ?? null,
        };
      } catch (error) {
        return null;
      }
    }

    const styles = `
.li-page {
  height: 100%;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: var(--dsw-alias-bg-base);
  color: var(--dsw-alias-label-primary);
}
.li-modebar {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 16px;
  border-bottom: 1px solid var(--dsw-alias-border-l1);
  background: var(--dsw-alias-bg-base);
}
.li-mode-btn {
  height: 28px;
  padding: 0 12px;
  border-radius: 999px;
  border: 1px solid var(--dsw-alias-border-l1);
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  cursor: pointer;
}
.li-mode-btn.is-active { color: var(--dsw-alias-label-primary); border-color: var(--dsw-alias-brand-primary); background: var(--dsw-alias-bg-layer-2); }
.li-scroll { flex: 1; min-height: 0; overflow-y: auto; overscroll-behavior: contain; scrollbar-gutter: stable; }
.li-embed { flex: 1; min-height: 0; background: #0a010c; }
.li-embed-frame { width: 100%; height: 100%; border: 0; display: block; background: #0a010c; }
.li-inner {
  max-width: 1120px;
  margin: 0 auto;
  padding: 22px 28px 40px;
  display: flex;
  flex-direction: column;
  gap: 22px;
}
.li-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 32px;
  padding: 0 14px;
  border-radius: 999px;
  border: 1px solid var(--dsw-alias-border-l1);
  font-size: 12.5px;
  line-height: 1;
  color: var(--dsw-alias-label-primary);
  text-decoration: none;
  background: transparent;
  cursor: pointer;
  transition: background 0.15s ease, border-color 0.15s ease, opacity 0.15s ease;
}
.li-btn:hover { background: var(--dsw-alias-bg-layer-1); border-color: var(--dsw-alias-border-l2); }
.li-btn-primary {
  background: var(--dsw-alias-label-primary);
  border-color: transparent;
  color: var(--dsw-alias-bg-base);
  font-weight: 600;
}
.li-btn-primary:hover { background: var(--dsw-alias-label-primary); opacity: 0.88; }
.li-hero {
  position: relative;
  overflow: hidden;
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 18px;
  padding: 28px;
  background:
    radial-gradient(120% 150% at 0% 0%, rgba(168, 200, 248, 0.16), transparent 58%),
    radial-gradient(90% 130% at 100% 6%, rgba(217, 168, 248, 0.14), transparent 62%),
    var(--dsw-alias-bg-layer-1);
}
.li-eyebrow {
  margin: 0 0 10px;
  font-size: 11.5px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--dsw-alias-label-secondary);
}
.li-hero h1 {
  margin: 0;
  font-size: clamp(22px, 2.6vw, 30px);
  line-height: 1.25;
  letter-spacing: -0.02em;
  font-weight: 700;
  max-width: 720px;
}
.li-hero-desc {
  margin: 10px 0 0;
  max-width: 640px;
  font-size: 13.5px;
  line-height: 1.8;
  color: var(--dsw-alias-label-secondary);
}
.li-hero-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 12px; margin-top: 18px; }
.li-quick { display: flex; flex-wrap: wrap; gap: 8px; }
.li-quick-link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  border-radius: 999px;
  border: 1px solid var(--dsw-alias-border-l1);
  background: color-mix(in srgb, var(--dsw-alias-bg-base) 55%, transparent);
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 1.4;
  text-decoration: none;
  transition: color 0.15s ease, border-color 0.15s ease;
}
.li-quick-link:hover { color: var(--dsw-alias-label-primary); border-color: var(--dsw-alias-border-l2); }
.li-tool-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
.li-tool-card {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 6px;
  padding: 16px;
  border-radius: 14px;
  border: 1px solid var(--dsw-alias-border-l1);
  background: var(--dsw-alias-bg-layer-1);
  color: inherit;
  text-align: left;
  cursor: pointer;
  overflow: hidden;
  transition: border-color 0.15s ease, transform 0.15s ease;
}
.li-tool-card::before { content: ''; position: absolute; inset: 0; pointer-events: none; }
.li-tool-blue::before { background: radial-gradient(120% 120% at 0% 0%, rgba(96, 165, 250, 0.32), transparent 62%); }
.li-tool-pink::before { background: radial-gradient(120% 120% at 0% 0%, rgba(244, 114, 182, 0.28), transparent 62%); }
.li-tool-violet::before { background: radial-gradient(120% 120% at 0% 0%, rgba(167, 139, 250, 0.28), transparent 62%); }
.li-tool-amber::before { background: radial-gradient(120% 120% at 0% 0%, rgba(251, 191, 36, 0.24), transparent 62%); }
.li-tool-card:hover { border-color: var(--dsw-alias-border-l2); transform: translateY(-1px); }
.li-tool-card > * { position: relative; }
.li-tool-icon {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border-radius: 10px;
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-primary);
}
.li-tool-title { font-size: 14px; font-weight: 650; }
.li-tool-desc { font-size: 11.5px; line-height: 1.5; color: var(--dsw-alias-label-secondary); }
.li-tool-arrow { position: absolute; top: 16px; right: 14px; color: var(--dsw-alias-label-secondary); }

.li-shortcuts {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}
.li-shortcut {
  display: flex;
  flex-direction: column;
  min-width: 0;
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 14px;
  overflow: hidden;
  background: var(--dsw-alias-bg-layer-1);
  color: inherit;
  text-decoration: none;
  transition: border-color 0.15s ease, transform 0.15s ease;
}
.li-shortcut:hover { border-color: var(--dsw-alias-border-l2); transform: translateY(-1px); }
.li-shortcut-media {
  position: relative;
  display: block;
  aspect-ratio: 4 / 3;
  overflow: hidden;
  background: var(--dsw-alias-bg-layer-2);
}
.li-shortcut-media video {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.li-shortcut-badge {
  position: absolute;
  left: 8px;
  bottom: 8px;
  padding: 2px 7px;
  border-radius: 999px;
  background: rgba(10, 1, 12, 0.62);
  color: #fff;
  font-size: 10.5px;
  letter-spacing: 0.02em;
  backdrop-filter: blur(6px);
}
.li-shortcut-body { display: flex; flex-direction: column; gap: 3px; padding: 10px 12px 12px; }
.li-shortcut-title { font-size: 13px; font-weight: 600; }
.li-shortcut-desc {
  font-size: 11.5px;
  line-height: 1.5;
  color: var(--dsw-alias-label-secondary);
  display: -webkit-box;
  -webkit-line-clamp: 1;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.li-shortcut-new {
  align-items: center;
  justify-content: center;
  gap: 10px;
  min-height: 100%;
  padding: 18px 12px;
  border-style: dashed;
  background: transparent;
}
.li-shortcut-new .li-new-icon {
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-primary);
}
.li-shortcut-new .li-new-label { font-size: 12.5px; color: var(--dsw-alias-label-secondary); }
.li-section { display: flex; flex-direction: column; gap: 12px; }
.li-section-head { display: flex; align-items: flex-end; justify-content: space-between; gap: 16px; }
.li-section-head h2 { margin: 0; font-size: 18px; letter-spacing: -0.01em; }
.li-section-sub { margin: 4px 0 0; font-size: 12px; color: var(--dsw-alias-label-secondary); }
.li-text-link {
  font-size: 12px;
  color: var(--dsw-alias-label-secondary);
  text-decoration: none;
  white-space: nowrap;
}
.li-text-link:hover { color: var(--dsw-alias-label-primary); }
.li-tabs { display: flex; gap: 8px; flex-wrap: wrap; }
.li-tab {
  padding: 5px 12px;
  border-radius: 999px;
  border: 1px solid var(--dsw-alias-border-l1);
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 1.5;
  cursor: pointer;
  transition: color 0.15s ease, border-color 0.15s ease, background 0.15s ease;
}
.li-tab:hover { color: var(--dsw-alias-label-primary); border-color: var(--dsw-alias-border-l2); }
.li-tab.is-active {
  color: var(--dsw-alias-label-primary);
  border-color: var(--dsw-alias-brand-primary);
  background: var(--dsw-alias-bg-layer-2);
}
.li-feed-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  font-size: 11.5px;
  color: var(--dsw-alias-label-secondary);
}
.li-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(148px, 1fr));
  gap: 12px;
}
.li-card {
  position: relative;
  display: block;
  width: 100%;
  padding: 0;
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 12px;
  overflow: hidden;
  aspect-ratio: 3 / 4;
  background: var(--dsw-alias-bg-layer-1);
  color: #fff;
  text-align: left;
  cursor: pointer;
  transition: border-color 0.15s ease, transform 0.15s ease;
}
.li-card:hover { border-color: var(--dsw-alias-border-l2); transform: translateY(-1px); }
.li-card img { width: 100%; height: 100%; object-fit: cover; display: block; }
.li-card-empty {
  display: grid;
  place-items: center;
  width: 100%;
  height: 100%;
  background: linear-gradient(150deg, rgba(168, 200, 248, 0.22), rgba(217, 168, 248, 0.16));
  color: rgba(255, 255, 255, 0.85);
}
.li-card-shade {
  position: absolute;
  inset: 0;
  background: linear-gradient(180deg, rgba(10, 1, 12, 0) 42%, rgba(10, 1, 12, 0.82) 100%);
  pointer-events: none;
}
.li-card-likes {
  position: absolute;
  top: 8px;
  right: 8px;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 8px;
  border-radius: 999px;
  background: rgba(10, 1, 12, 0.5);
  color: #fff;
  font-size: 10.5px;
  backdrop-filter: blur(6px);
  pointer-events: none;
}
.li-card-meta {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 10px;
  pointer-events: none;
}
.li-card-title {
  font-size: 12px;
  font-weight: 600;
  line-height: 1.4;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.4);
}
.li-card-author { font-size: 10.5px; color: rgba(255, 255, 255, 0.76); }
.li-feed-foot { display: flex; justify-content: center; padding-top: 4px; }
.li-more {
  min-width: 128px;
  height: 32px;
  padding: 0 18px;
  border-radius: 999px;
  border: 1px solid var(--dsw-alias-border-l1);
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-primary);
  font-size: 12px;
  cursor: pointer;
}
.li-more:hover:not(:disabled) { border-color: var(--dsw-alias-border-l2); }
.li-more:disabled { opacity: 0.5; cursor: default; }
.li-status {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 36px 16px;
  border: 1px dashed var(--dsw-alias-border-l1);
  border-radius: 14px;
  color: var(--dsw-alias-label-secondary);
  font-size: 12.5px;
  text-align: center;
}
.li-status .li-btn { margin-top: 2px; }
.li-spinner {
  width: 18px;
  height: 18px;
  border-radius: 50%;
  border: 2px solid var(--dsw-alias-border-l2);
  border-top-color: var(--dsw-alias-label-primary);
  animation: li-spin 0.8s linear infinite;
}
.li-skeleton { aspect-ratio: 3 / 4; border-radius: 12px; background: var(--dsw-alias-bg-layer-1); }
.li-footer {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding-top: 18px;
  border-top: 1px solid var(--dsw-alias-border-l1);
  font-size: 11.5px;
  line-height: 1.7;
  color: var(--dsw-alias-label-secondary);
}
.li-footer-links { display: flex; flex-wrap: wrap; gap: 14px; }
.li-footer a { color: inherit; text-decoration: none; }
.li-footer a:hover { color: var(--dsw-alias-label-primary); }
.li-modal {
  position: fixed;
  inset: 0;
  z-index: 9999;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: rgba(6, 4, 10, 0.66);
  backdrop-filter: blur(6px);
}
.li-modal-box {
  position: relative;
  width: min(880px, 94vw);
  max-height: 88vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border-radius: 16px;
  border: 1px solid var(--dsw-alias-border-l1);
  background: var(--dsw-alias-bg-overlay);
  box-shadow: 0 24px 70px rgba(0, 0, 0, 0.45);
}
.li-modal-video { width: 100%; max-height: 66vh; background: #000; display: block; }
.li-modal-meta { display: flex; flex-direction: column; gap: 4px; padding: 12px 16px 16px; }
.li-modal-title { font-size: 14px; font-weight: 600; }
.li-modal-sub { font-size: 11.5px; color: var(--dsw-alias-label-secondary); }
.li-modal-close {
  position: absolute;
  top: 10px;
  right: 10px;
  z-index: 2;
  display: grid;
  place-items: center;
  width: 30px;
  height: 30px;
  border-radius: 50%;
  border: 1px solid rgba(255, 255, 255, 0.22);
  background: rgba(10, 1, 12, 0.56);
  color: #fff;
  cursor: pointer;
  backdrop-filter: blur(6px);
}
.li-modal-close:hover { background: rgba(10, 1, 12, 0.8); }
.li-account { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
.li-account-status { font-size: 12px; color: var(--dsw-alias-label-secondary); }
.li-account-link {
  display: inline-flex;
  align-items: center;
  border: 0;
  padding: 0;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 1.5;
  text-decoration: none;
  cursor: pointer;
}
.li-account-link:hover { color: var(--dsw-alias-label-primary); }
.li-login-overlay {
  position: fixed;
  inset: 0;
  z-index: 10000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: rgba(6, 4, 10, 0.66);
  backdrop-filter: blur(6px);
}
.li-login-box {
  position: relative;
  width: min(420px, 94vw);
  max-height: 88vh;
  overflow: auto;
  padding: 20px 20px 22px;
  border-radius: 16px;
  border: 1px solid var(--dsw-alias-border-l1);
  background: var(--dsw-alias-bg-overlay);
  box-shadow: 0 24px 70px rgba(0, 0, 0, 0.45);
}
.li-login-title { margin: 0 0 14px; font-size: 16px; }
.li-login-close { top: 12px; right: 12px; }
.li-login-tabs { display: flex; gap: 6px; margin-bottom: 14px; }
.li-login-tab {
  flex: 1;
  height: 32px;
  border-radius: 8px;
  border: 1px solid var(--dsw-alias-border-l1);
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  cursor: pointer;
}
.li-login-tab.is-active { color: var(--dsw-alias-label-primary); border-color: var(--dsw-alias-brand-primary); background: var(--dsw-alias-bg-layer-2); }
.li-login-error { margin: 0 0 10px; font-size: 12px; color: var(--dsw-alias-state-error-primary); }
.li-login-body { display: flex; flex-direction: column; gap: 10px; }
.li-login-hint { margin: 0; font-size: 11.5px; line-height: 1.6; color: var(--dsw-alias-label-secondary); }
.li-qr-wrap { display: flex; flex-direction: column; align-items: center; gap: 8px; }
.li-qr-frame { width: 280px; height: 340px; border: 0; border-radius: 12px; background: #fff; }
.li-input {
  width: 100%;
  height: 36px;
  padding: 0 12px;
  border-radius: 8px;
  border: 1px solid var(--dsw-alias-border-l1);
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-primary);
  font-size: 13px;
  outline: none;
}
.li-input:focus { border-color: var(--dsw-alias-brand-primary); }
.li-input::placeholder { color: var(--dsw-alias-label-secondary); }
.li-code-row { display: flex; gap: 8px; }
.li-code-row .li-input { flex: 1; min-width: 0; }
.li-code-btn {
  flex: 0 0 112px;
  height: 36px;
  border-radius: 8px;
  border: 1px solid var(--dsw-alias-border-l1);
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-primary);
  font-size: 12px;
  cursor: pointer;
}
.li-code-btn:disabled { opacity: 0.5; cursor: default; }
.li-login-submit { width: 100%; justify-content: center; margin-top: 2px; }
@keyframes li-spin { to { transform: rotate(360deg); } }
@media (max-width: 860px) {
  .li-inner { padding: 18px 16px 32px; }
  .li-shortcuts { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .li-tool-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .li-grid { grid-template-columns: repeat(auto-fill, minmax(132px, 1fr)); }
}
@media (prefers-reduced-motion: reduce) {
  .li-spinner { animation: none; }
  .li-shortcut, .li-card { transition: none; }
}
`;

    const ICON_PLUS = h('svg', { viewBox: '0 0 24 24', width: 18, height: 18, fill: 'none', stroke: 'currentColor', strokeWidth: 1.75, strokeLinecap: 'round', 'aria-hidden': 'true' }, h('path', { d: 'M12 5v14M5 12h14' }));
    const ICON_PLAY = h('svg', { viewBox: '0 0 24 24', width: 26, height: 26, fill: 'currentColor', 'aria-hidden': 'true' }, h('path', { d: 'M8 5.5v13l11-6.5z' }));
    const ICON_HEART = h('svg', { viewBox: '0 0 24 24', width: 11, height: 11, fill: 'currentColor', 'aria-hidden': 'true' }, h('path', { d: 'M12 20.3 4.9 13.4a4.6 4.6 0 0 1 6.5-6.5l.6.6.6-.6a4.6 4.6 0 0 1 6.5 6.5z' }));
    const ICON_ARROW = h('svg', { viewBox: '0 0 24 24', width: 12, height: 12, fill: 'none', stroke: 'currentColor', strokeWidth: 1.75, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true' }, h('path', { d: 'M7 17 17 7M9 7h8v8' }));
    const ICON_CLOSE = h('svg', { viewBox: '0 0 24 24', width: 14, height: 14, fill: 'none', stroke: 'currentColor', strokeWidth: 1.75, strokeLinecap: 'round', 'aria-hidden': 'true' }, h('path', { d: 'M6 6l12 12M18 6 6 18' }));


    const ICON_IMAGE = h('svg', { viewBox: '0 0 24 24', width: 20, height: 20, fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true' }, [
      h('rect', { key: 'r', x: 3, y: 4, width: 18, height: 16, rx: 3 }),
      h('circle', { key: 'c', cx: 9, cy: 10, r: 1.6 }),
      h('path', { key: 'p', d: 'M21 16l-5-5-7 7' }),
    ]);
    const ICON_VIDEO = h('svg', { viewBox: '0 0 24 24', width: 20, height: 20, fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true' }, [
      h('rect', { key: 'r', x: 3, y: 5, width: 18, height: 14, rx: 3 }),
      h('path', { key: 'p', d: 'M10 9l5 3-5 3z', fill: 'currentColor', stroke: 'none' }),
    ]);
    const ICON_CANVAS = h('svg', { viewBox: '0 0 24 24', width: 20, height: 20, fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true' }, [
      h('rect', { key: 'a', x: 3, y: 3, width: 7, height: 7, rx: 1.5 }),
      h('rect', { key: 'b', x: 14, y: 3, width: 7, height: 7, rx: 1.5 }),
      h('rect', { key: 'c', x: 3, y: 14, width: 7, height: 7, rx: 1.5 }),
      h('rect', { key: 'd', x: 14, y: 14, width: 7, height: 7, rx: 1.5 }),
    ]);
    const ICON_COPY = h('svg', { viewBox: '0 0 24 24', width: 20, height: 20, fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true' }, [
      h('rect', { key: 'r', x: 9, y: 9, width: 11, height: 11, rx: 2 }),
      h('path', { key: 'p', d: 'M5 15V5a2 2 0 0 1 2-2h10' }),
    ]);

    const TOOLS = [
      { key: 'image', title: 'AI 图片', desc: '商品图、海报、模特图', path: '/creation/ai-image', tone: 'blue', icon: ICON_IMAGE },
      { key: 'video', title: 'AI 视频', desc: '提示词 / 素材生成短视频', path: '/creation/ai-video', tone: 'pink', icon: ICON_VIDEO },
      { key: 'canvas', title: '无限画布', desc: '多节点编排与协作', path: '/creation/recent', tone: 'violet', icon: ICON_CANVAS },
      { key: 'replica', title: '复刻', desc: '复刻爆款视频', path: '/replica', tone: 'amber', icon: ICON_COPY },
    ];

    class PanelBoundary extends React.Component {
      constructor(props) {
        super(props);
        this.state = { error: null };
      }
      static getDerivedStateFromError(error) {
        return { error };
      }
      componentDidCatch(error, info) {
        console.error('dsh-laimao-site panel crashed', error, info);
      }
      render() {
        if (this.state.error) {
          const detail = (this.state.error && (this.state.error.stack || this.state.error.message)) || String(this.state.error);
          return h('div', {
            style: {
              padding: '20px',
              fontFamily: 'monospace',
              fontSize: '12px',
              lineHeight: 1.6,
              whiteSpace: 'pre-wrap',
              color: 'var(--dsw-alias-state-error-primary)',
            },
          }, '狸猫AI 面板渲染失败：\n', String(detail));
        }
        return this.props.children;
      }
    }

    function makePanel(ctx) {
      return function LimaoSitePanel() {
        useLocaleVersion(ctx);
        const L = isZh(ctx) ? TEXT.zh : TEXT.en;

        const [categories, setCategories] = useState([]);
        const [activeCategory, setActiveCategory] = useState('');
        const [works, setWorks] = useState([]);
        const [feedPage, setFeedPage] = useState(1);
        const [feedTotalPage, setFeedTotalPage] = useState(1);
        const [feedTotal, setFeedTotal] = useState(0);
        const [feedLoading, setFeedLoading] = useState(true);
        const [feedError, setFeedError] = useState('');
        const [moreLoading, setMoreLoading] = useState(false);
        const [moreError, setMoreError] = useState('');
        const [playing, setPlaying] = useState(null);
        const [reloadKey, setReloadKey] = useState(0);
        const [account, setAccount] = useState(() => readCachedAccount());
        const [connected, setConnected] = useState(false);
        const [loginOpen, setLoginOpen] = useState(false);
        const [loginTab, setLoginTab] = useState('wechat');
        const [loginError, setLoginError] = useState('');
        const [wechatQr, setWechatQr] = useState(null);
        const [wechatLoading, setWechatLoading] = useState(false);
        const [wechatBind, setWechatBind] = useState(null);
        const [bindPhone, setBindPhone] = useState('');
        const [bindCode, setBindCode] = useState('');
        const [bindSending, setBindSending] = useState(false);
        const [bindCountdown, setBindCountdown] = useState(0);
        const [smsPhone, setSmsPhone] = useState('');
        const [smsCode, setSmsCode] = useState('');
        const [smsSending, setSmsSending] = useState(false);
        const [smsSubmitting, setSmsSubmitting] = useState(false);
        const [smsCountdown, setSmsCountdown] = useState(0);
        const [qrReload, setQrReload] = useState(0);
        const [viewMode, setViewMode] = useState('site');
        const [embedKey, setEmbedKey] = useState(0);
        const [embedUrl, setEmbedUrl] = useState(SITE);

        const moreAbort = useRef(null);

        useEffect(() => {
          const controller = new AbortController();
          fetchJson(`${API}/tv-categories/active`, controller.signal)
            .then((list) => {
              if (controller.signal.aborted) return;
              setCategories(Array.isArray(list) ? list : []);
            })
            .catch(() => {
              /* The feed still works without category tabs. */
            });
          return () => controller.abort();
        }, [reloadKey]);

        useEffect(() => {
          if (moreAbort.current) {
            moreAbort.current.abort();
            moreAbort.current = null;
          }
          const controller = new AbortController();
          setFeedLoading(true);
          setFeedError('');
          setMoreError('');
          setMoreLoading(false);
          setWorks([]);
          setFeedPage(1);
          fetchJson(feedUrl(activeCategory, 1), controller.signal)
            .then((data) => {
              if (controller.signal.aborted) return;
              const list = (data && Array.isArray(data.list)) ? data.list : [];
              setWorks(list);
              setFeedPage(1);
              setFeedTotalPage((data && data.totalPage) || 1);
              setFeedTotal((data && data.totalCount) || 0);
            })
            .catch((error) => {
              if (controller.signal.aborted || error.name === 'AbortError') return;
              setFeedError(error.message || L.loadError);
            })
            .finally(() => {
              if (!controller.signal.aborted) setFeedLoading(false);
            });
          return () => controller.abort();
        }, [activeCategory, reloadKey]);

        useEffect(() => () => {
          if (moreAbort.current) moreAbort.current.abort();
        }, []);

        useEffect(() => {
          if (!playing) return undefined;
          const onKeyDown = (event) => {
            if (event.key === 'Escape') setPlaying(null);
          };
          window.addEventListener('keydown', onKeyDown);
          return () => window.removeEventListener('keydown', onKeyDown);
        }, [playing]);

        function loadMore() {
          if (moreLoading || moreAbort.current || feedPage >= feedTotalPage) return;
          const controller = new AbortController();
          moreAbort.current = controller;
          setMoreLoading(true);
          setMoreError('');
          fetchJson(feedUrl(activeCategory, feedPage + 1), controller.signal)
            .then((data) => {
              if (controller.signal.aborted) return;
              setWorks((previous) => {
                const seen = new Set(previous.map((work) => work.id));
                const incoming = (data && Array.isArray(data.list)) ? data.list : [];
                return previous.concat(incoming.filter((work) => !seen.has(work.id)));
              });
              setFeedPage(feedPage + 1);
              setFeedTotalPage((data && data.totalPage) || feedTotalPage);
            })
            .catch((error) => {
              if (controller.signal.aborted || error.name === 'AbortError') return;
              setMoreError(error.message || L.loadError);
            })
            .finally(() => {
              if (moreAbort.current === controller) moreAbort.current = null;
              if (!controller.signal.aborted) setMoreLoading(false);
            });
        }


        const credentialApi = () => {
          try {
            return ctx.remote && ctx.remote.credentials ? ctx.remote.credentials : null;
          } catch (error) {
            return null;
          }
        };

        useEffect(() => {
          const creds = credentialApi();
          if (!creds) return undefined;
          let active = true;
          creds.describe([CRED_REF]).then((result) => {
            if (!active) return;
            const info = result && result[CRED_REF];
            setConnected(Boolean(info && info.configured));
          }).catch(() => {});
          return () => { active = false; };
        }, []);

        useEffect(() => {
          if (!loginOpen || loginTab !== 'wechat') return undefined;
          let active = true;
          setWechatLoading(true);
          setLoginError('');
          setWechatQr(null);
          fetchJson(`${API}/wechat-login-url`)
            .then((data) => {
              if (active) setWechatQr({ url: data.authorizeUrl, state: data.state });
            })
            .catch((error) => {
              if (active) setLoginError(error.message || '二维码加载失败');
            })
            .finally(() => {
              if (active) setWechatLoading(false);
            });
          return () => { active = false; };
        }, [loginOpen, loginTab, qrReload]);

        useEffect(() => {
          if (!loginOpen || loginTab !== 'wechat' || !wechatQr || wechatBind) return undefined;
          let active = true;
          const timer = setInterval(async () => {
            try {
              const response = await fetch(`${API}/wechat-login-token?state=${encodeURIComponent(wechatQr.state)}`, {
                headers: { Accept: 'application/json' },
              });
              const payload = await response.json();
              if (!active || !payload || payload.code !== '0' || !payload.data) return;
              const data = payload.data;
              if (data.token) {
                try {
                  await finishLogin(data.token, accountOf(data));
                } catch (error) {
                  if (active) setLoginError(error.message || '登录失败');
                }
              } else if (data.phoneBindRequired) {
                setWechatBind({
                  state: wechatQr.state,
                  nickname: (data.appUser && data.appUser.wechatNickname) || '',
                });
              }
            } catch (error) {
              /* keep polling */
            }
          }, 2000);
          const expire = setTimeout(() => {
            if (active) setLoginError('二维码已过期，请刷新');
          }, 120000);
          return () => {
            active = false;
            clearInterval(timer);
            clearTimeout(expire);
          };
        }, [loginOpen, loginTab, wechatQr, wechatBind]);

        useEffect(() => {
          if (smsCountdown <= 0) return undefined;
          const timer = setTimeout(() => setSmsCountdown((value) => value - 1), 1000);
          return () => clearTimeout(timer);
        }, [smsCountdown]);

        useEffect(() => {
          if (bindCountdown <= 0) return undefined;
          const timer = setTimeout(() => setBindCountdown((value) => value - 1), 1000);
          return () => clearTimeout(timer);
        }, [bindCountdown]);

        function closeLogin() {
          setLoginOpen(false);
          setLoginTab('wechat');
          setLoginError('');
          setWechatQr(null);
          setWechatBind(null);
          setBindPhone('');
          setBindCode('');
          setSmsPhone('');
          setSmsCode('');
          setSmsCountdown(0);
          setBindCountdown(0);
        }

        async function finishLogin(token, profile) {
          const creds = credentialApi();
          if (!creds) throw new Error('Harness 凭证服务不可用');
          await creds.set(CRED_REF, token);
          const detailed = await readProfile(token);
          const next = {
            name: (detailed && detailed.name) || (profile && profile.name) || '',
            points: detailed && detailed.points != null ? detailed.points : (profile ? profile.points : null),
          };
          try {
            window.localStorage.setItem(PROFILE_KEY, JSON.stringify(next));
          } catch (error) {
            /* ignore */
          }
          setAccount(next);
          setConnected(true);
          closeLogin();
        }

        async function logout() {
          const creds = credentialApi();
          try {
            if (creds) await creds.unset(CRED_REF);
          } catch (error) {
            /* ignore */
          }
          try {
            window.localStorage.removeItem(PROFILE_KEY);
          } catch (error) {
            /* ignore */
          }
          setConnected(false);
          setAccount(null);
        }

        async function sendCode(phone, scene, setSending, setCountdown) {
          if (!PHONE_RE.test(phone)) {
            setLoginError('请输入正确的手机号');
            return;
          }
          setLoginError('');
          setSending(true);
          try {
            await postJson(SMS_ENDPOINT, { phone, scene });
            setCountdown(60);
          } catch (error) {
            setLoginError(error.message || '验证码发送失败');
          } finally {
            setSending(false);
          }
        }

        async function submitSmsLogin() {
          setLoginError('');
          setSmsSubmitting(true);
          try {
            const data = await postJson(`${API}/sms-login`, { phone: smsPhone, code: smsCode });
            await finishLogin(data.token, accountOf(data));
          } catch (error) {
            setLoginError(error.message || '登录失败');
          } finally {
            setSmsSubmitting(false);
          }
        }

        async function submitBind() {
          if (!wechatBind) return;
          setLoginError('');
          setBindSending(true);
          try {
            const data = await postJson(`${API}/wechat-bind-phone`, {
              state: wechatBind.state,
              phone: bindPhone,
              code: bindCode,
            });
            await finishLogin(data.token, accountOf(data));
          } catch (error) {
            setLoginError(error.message || '绑定失败');
          } finally {
            setBindSending(false);
          }
        }

        const wechatView = h('div', { className: 'li-login-body' }, [
          wechatLoading ? h('p', { key: 'loading', className: 'li-login-hint' }, '正在加载二维码…') : null,
          wechatQr ? h('div', { key: 'qr', className: 'li-qr-wrap' }, [
            h('iframe', { key: 'frame', className: 'li-qr-frame', src: wechatQr.url, title: '微信扫码登录' }),
            h('a', {
              key: 'open',
              className: 'li-account-link',
              href: wechatQr.url,
              target: '_blank',
              rel: 'noopener noreferrer',
            }, '在新标签页打开'),
          ]) : null,
          h('p', { key: 'hint', className: 'li-login-hint' }, '用微信扫码，登录后自动完成'),
          wechatQr ? h('button', {
            key: 'refresh',
            type: 'button',
            className: 'li-account-link',
            onClick: () => setQrReload((value) => value + 1),
          }, '刷新二维码') : null,
        ]);

        const bindView = h('div', { className: 'li-login-body' }, [
          h('p', { key: 'hint', className: 'li-login-hint' }, `${wechatBind && wechatBind.nickname ? `${wechatBind.nickname}，` : ''}该微信还没有绑定手机号`),
          h('input', {
            key: 'phone',
            className: 'li-input',
            placeholder: '手机号',
            value: bindPhone,
            maxLength: 11,
            onChange: (event) => setBindPhone(event.target.value.trim()),
          }),
          h('div', { key: 'code', className: 'li-code-row' }, [
            h('input', {
              key: 'code',
              className: 'li-input',
              placeholder: '验证码',
              value: bindCode,
              maxLength: 6,
              onChange: (event) => setBindCode(event.target.value.trim()),
            }),
            h('button', {
              key: 'send',
              type: 'button',
              className: 'li-code-btn',
              disabled: bindSending || bindCountdown > 0,
              onClick: () => sendCode(bindPhone, 'bind_phone', setBindSending, setBindCountdown),
            }, bindCountdown > 0 ? `${bindCountdown}s` : (bindSending ? '发送中' : '获取验证码')),
          ]),
          h('button', {
            key: 'submit',
            type: 'button',
            className: 'li-btn li-btn-primary li-login-submit',
            disabled: bindSending,
            onClick: submitBind,
          }, bindSending ? '绑定中…' : '绑定并登录'),
        ]);

        const smsView = h('div', { className: 'li-login-body' }, [
          h('input', {
            key: 'phone',
            className: 'li-input',
            placeholder: '手机号',
            value: smsPhone,
            maxLength: 11,
            onChange: (event) => setSmsPhone(event.target.value.trim()),
          }),
          h('div', { key: 'code', className: 'li-code-row' }, [
            h('input', {
              key: 'code',
              className: 'li-input',
              placeholder: '验证码',
              value: smsCode,
              maxLength: 6,
              onChange: (event) => setSmsCode(event.target.value.trim()),
            }),
            h('button', {
              key: 'send',
              type: 'button',
              className: 'li-code-btn',
              disabled: smsSending || smsCountdown > 0,
              onClick: () => sendCode(smsPhone, 'login', setSmsSending, setSmsCountdown),
            }, smsCountdown > 0 ? `${smsCountdown}s` : (smsSending ? '发送中' : '获取验证码')),
          ]),
          h('button', {
            key: 'submit',
            type: 'button',
            className: 'li-btn li-btn-primary li-login-submit',
            disabled: smsSubmitting,
            onClick: submitSmsLogin,
          }, smsSubmitting ? '登录中…' : '登录'),
          h('p', { key: 'hint', className: 'li-login-hint' }, '登录后 token 只保存在 Harness 凭证服务，不会进入对话。'),
        ]);

        const accountStrip = h('div', { className: 'li-account', key: 'account' }, connected
          ? [
              h('span', { key: 'status', className: 'li-account-status' }, account && account.name
                ? `已连接 · ${account.name}${account.points != null ? ` · ${account.points} 积分` : ''}`
                : '已连接狸猫AI账号'),
              h('button', { key: 'logout', type: 'button', className: 'li-account-link', onClick: logout }, '退出'),
            ]
          : [
              h('span', { key: 'hint', className: 'li-account-status' }, '连接后可查看账号与积分'),
              h('button', { key: 'connect', type: 'button', className: 'li-btn li-btn-primary', onClick: () => setLoginOpen(true) }, '连接狸猫AI'),
            ]);

        const loginModal = loginOpen ? h('div', {
          key: 'login',
          className: 'li-login-overlay',
          role: 'presentation',
          onClick: closeLogin,
        }, h('div', {
          className: 'li-login-box',
          role: 'dialog',
          'aria-modal': 'true',
          'aria-label': '连接狸猫AI账号',
          onClick: (event) => event.stopPropagation(),
        }, [
          h('button', {
            key: 'close',
            type: 'button',
            className: 'li-modal-close li-login-close',
            onClick: closeLogin,
            'aria-label': L.close,
          }, ICON_CLOSE),
          h('h3', { key: 'title', className: 'li-login-title' }, '连接狸猫AI账号'),
          h('div', { key: 'tabs', className: 'li-login-tabs' }, [
            h('button', {
              key: 'wechat',
              type: 'button',
              className: `li-login-tab${loginTab === 'wechat' ? ' is-active' : ''}`,
              onClick: () => setLoginTab('wechat'),
            }, '微信扫码'),
            h('button', {
              key: 'sms',
              type: 'button',
              className: `li-login-tab${loginTab === 'sms' ? ' is-active' : ''}`,
              onClick: () => setLoginTab('sms'),
            }, '手机号'),
          ]),
          loginError ? h('p', { key: 'error', className: 'li-login-error' }, loginError) : null,
          loginTab === 'wechat' ? (wechatBind ? bindView : wechatView) : smsView,
        ])) : null;

        const openFeature = (path) => {
          setEmbedUrl(SITE + path);
          setViewMode('site');
          setEmbedKey((value) => value + 1);
        };

        const tabs = useMemo(() => {
          const list = [{ id: '', name: L.discover }];
          categories.forEach((category) => list.push({ id: category.id, name: category.name }));
          return list;
        }, [categories, L]);

        return h('div', { className: 'li-page' }, [
          h('style', { key: 'style' }, styles),
          h('div', { className: 'li-modebar', key: 'modebar' }, [
            h('button', { key: 'site', type: 'button', className: `li-mode-btn${viewMode === 'site' ? ' is-active' : ''}`, onClick: () => { setEmbedUrl(SITE); setViewMode('site'); } }, '整站'),
            h('button', { key: 'native', type: 'button', className: `li-mode-btn${viewMode === 'native' ? ' is-active' : ''}`, onClick: () => setViewMode('native') }, '作品流'),
            h('span', { key: 'spacer', style: { flex: 1 } }),
            viewMode === 'site' ? h('button', { key: 'reload', type: 'button', className: 'li-account-link', onClick: () => setEmbedKey((value) => value + 1) }, '刷新') : null,
            viewMode === 'site' ? h('a', { key: 'open', className: 'li-account-link', href: embedUrl, target: '_blank', rel: 'noopener noreferrer' }, '在浏览器打开') : null,
          ]),

          viewMode === 'site'
            ? h('div', { className: 'li-embed', key: 'embed' },
                h('iframe', {
                  key: `embed-${embedKey}`,
                  className: 'li-embed-frame',
                  src: embedUrl,
                  title: '狸猫AI 站内',
                  allow: 'clipboard-write; fullscreen; autoplay',
                }))
            : h('div', { className: 'li-scroll', key: 'native' },
                h('div', { className: 'li-inner' }, [
            accountStrip,

            h('section', { className: 'li-hero', key: 'hero' }, [
              h('p', { key: 'eyebrow', className: 'li-eyebrow' }, L.eyebrow),
              h('h1', { key: 'title' }, L.title),
              h('p', { className: 'li-hero-desc', key: 'desc' }, L.desc),
              h('div', { className: 'li-hero-actions', key: 'actions' }, [
                h('a', {
                  key: 'workspace',
                  className: 'li-btn li-btn-primary',
                  href: `${SITE}/creation/home`,
                  target: '_blank',
                  rel: 'noopener noreferrer',
                }, L.workspace, ICON_ARROW),
                h('div', { className: 'li-quick', key: 'quick' },
                  L.quick.map((item) => h('a', {
                    key: item.path,
                    className: 'li-quick-link',
                    href: SITE + item.path,
                    target: '_blank',
                    rel: 'noopener noreferrer',
                  }, item.label, ICON_ARROW))),
              ]),
            ]),

            h('section', { className: 'li-section li-tools', key: 'tools' }, [
              h('div', { className: 'li-section-head', key: 'head' }, [
                h('div', { key: 'copy' }, [
                  h('h2', { key: 'title' }, '开始创作'),
                  h('p', { className: 'li-section-sub', key: 'sub' }, '在面板内直接打开站内工具'),
                ]),
              ]),
              h('div', { className: 'li-tool-grid', key: 'grid' },
                TOOLS.map((tool) => h('button', {
                  key: tool.key,
                  type: 'button',
                  className: `li-tool-card li-tool-${tool.tone}`,
                  onClick: () => openFeature(tool.path),
                }, [
                  h('span', { key: 'icon', className: 'li-tool-icon' }, tool.icon),
                  h('span', { key: 'title', className: 'li-tool-title' }, tool.title),
                  h('span', { key: 'desc', className: 'li-tool-desc' }, tool.desc),
                  h('span', { key: 'arrow', className: 'li-tool-arrow' }, ICON_ARROW),
                ]))),
            ]),

            h('section', { className: 'li-shortcuts', key: 'shortcuts' }, [
              h('a', {
                key: 'new-canvas',
                className: 'li-shortcut li-shortcut-new',
                href: `${SITE}/creation/home`,
                target: '_blank',
                rel: 'noopener noreferrer',
              }, [
                h('span', { key: 'icon', className: 'li-new-icon' }, ICON_PLUS),
                h('span', { key: 'label', className: 'li-new-label' }, L.newCanvas),
              ]),
              ...TEMPLATES.map((template) => h('a', {
                key: template.title,
                className: 'li-shortcut',
                href: `${SITE}/creation/home`,
                target: '_blank',
                rel: 'noopener noreferrer',
                'aria-label': `${template.title}：${template.desc}`,
              }, [
                h('span', { key: 'media', className: 'li-shortcut-media' }, [
                  h('video', {
                    key: 'video',
                    src: template.src,
                    autoPlay: true,
                    muted: true,
                    loop: true,
                    playsInline: true,
                    preload: 'metadata',
                  }),
                  h('span', { key: 'badge', className: 'li-shortcut-badge' }, L.badge),
                ]),
                h('span', { key: 'body', className: 'li-shortcut-body' }, [
                  h('span', { key: 'title', className: 'li-shortcut-title' }, template.title),
                  h('span', { key: 'desc', className: 'li-shortcut-desc' }, template.desc),
                ]),
              ])),
            ]),

            h('section', { className: 'li-section', key: 'tv' }, [
              h('div', { className: 'li-section-head', key: 'head' }, [
                h('div', { key: 'copy' }, [
                  h('h2', { key: 'title' }, 'LiMaoTV'),
                  h('p', { className: 'li-section-sub', key: 'sub' }, L.tvSub),
                ]),
                h('a', {
                  key: 'site-link',
                  className: 'li-text-link',
                  href: `${SITE}/creation/home`,
                  target: '_blank',
                  rel: 'noopener noreferrer',
                }, `${L.viewOnSite} ↗`),
              ]),

              h('div', { className: 'li-tabs', key: 'tabs', role: 'tablist' },
                tabs.map((tab) => h('button', {
                  key: tab.id || 'discover',
                  type: 'button',
                  role: 'tab',
                  'aria-selected': activeCategory === tab.id,
                  className: `li-tab${activeCategory === tab.id ? ' is-active' : ''}`,
                  onClick: () => setActiveCategory(tab.id),
                }, tab.name))),

              h('div', { className: 'li-feed-meta', key: 'meta' }, [
                h('span', { key: 'count' }, feedLoading ? L.loading : L.workCount(feedTotal)),
                h('span', { key: 'hint' }, moreError || ''),
              ]),

              feedLoading
                ? h('div', { className: 'li-grid', key: 'skeleton' },
                    Array.from({ length: 8 }, (_, index) => h('div', { key: index, className: 'li-skeleton' })))
                : feedError
                  ? h('div', { className: 'li-status', key: 'error' }, [
                      h('span', { key: 'text' }, L.loadError),
                      h('button', {
                        key: 'retry',
                        type: 'button',
                        className: 'li-btn',
                        onClick: () => setReloadKey((value) => value + 1),
                      }, L.retry),
                      h('a', {
                        key: 'site',
                        className: 'li-text-link',
                        href: `${SITE}/creation/home`,
                        target: '_blank',
                        rel: 'noopener noreferrer',
                      }, `${L.openSite} ↗`),
                    ])
                  : works.length === 0
                    ? h('div', { className: 'li-status', key: 'empty' }, L.empty)
                    : h('div', { className: 'li-grid', key: 'grid' },
                        works.map((work) => {
                          const cover = coverOf(work);
                          return h('button', {
                            key: work.id,
                            type: 'button',
                            className: 'li-card',
                            onClick: () => setPlaying(work),
                            'aria-label': work.title || 'LiMaoTV work',
                          }, [
                            cover
                              ? h('img', { key: 'cover', src: cover, alt: '', loading: 'lazy' })
                              : h('span', { key: 'empty', className: 'li-card-empty' }, ICON_PLAY),
                            h('span', { key: 'shade', className: 'li-card-shade' }),
                            h('span', { key: 'likes', className: 'li-card-likes' }, ICON_HEART, formatCount(likesOf(work))),
                            h('span', { key: 'meta', className: 'li-card-meta' }, [
                              h('span', { key: 'title', className: 'li-card-title' }, work.title || 'LiMaoTV'),
                              h('span', { key: 'author', className: 'li-card-author' }, `@${work.author || 'LiMao'}`),
                            ]),
                          ]);
                        })),

              !feedLoading && !feedError && works.length > 0
                ? h('div', { className: 'li-feed-foot', key: 'foot' },
                    feedPage >= feedTotalPage
                      ? h('span', { className: 'li-section-sub' }, L.noMore)
                      : h('button', {
                          type: 'button',
                          className: 'li-more',
                          disabled: moreLoading,
                          onClick: loadMore,
                        }, moreLoading ? L.loadingShort : L.loadMore))
                : null,
            ]),

            h('footer', { className: 'li-footer', key: 'footer' }, [
              h('span', { key: 'desc' }, L.footerDesc),
              h('span', { key: 'rights' }, L.rights),
              h('a', {
                key: 'icp',
                href: 'https://beian.miit.gov.cn/',
                target: '_blank',
                rel: 'noopener noreferrer',
              }, L.icp),
              h('div', { className: 'li-footer-links', key: 'links' }, [
                h('a', { key: 'terms', href: `${SITE}/terms`, target: '_blank', rel: 'noopener noreferrer' }, L.terms),
                h('a', { key: 'privacy', href: `${SITE}/privacy`, target: '_blank', rel: 'noopener noreferrer' }, L.privacy),
                h('a', { key: 'about', href: `${SITE}/about`, target: '_blank', rel: 'noopener noreferrer' }, L.about),
              ]),
            ]),
          ])),

          loginModal,

          playing
            ? h('div', {
                key: 'modal',
                className: 'li-modal',
                role: 'presentation',
                onClick: () => setPlaying(null),
              }, h('div', {
                className: 'li-modal-box',
                role: 'dialog',
                'aria-modal': 'true',
                'aria-label': playing.title || 'LiMaoTV',
                onClick: (event) => event.stopPropagation(),
              }, [
                h('button', {
                  key: 'close',
                  type: 'button',
                  className: 'li-modal-close',
                  onClick: () => setPlaying(null),
                  'aria-label': L.close,
                }, ICON_CLOSE),
                h('video', {
                  key: 'video',
                  className: 'li-modal-video',
                  src: videoOf(playing),
                  controls: true,
                  autoPlay: true,
                  playsInline: true,
                }),
                h('div', { key: 'meta', className: 'li-modal-meta' }, [
                  h('span', { key: 'title', className: 'li-modal-title' }, playing.title || 'LiMaoTV'),
                  h('span', { key: 'sub', className: 'li-modal-sub' }, [
                    `@${playing.author || 'LiMao'}`,
                    Array.isArray(playing.categoryNames) && playing.categoryNames.length
                      ? ` · ${playing.categoryNames.join(' / ')}`
                      : '',
                    playing.description ? ` · ${playing.description}` : '',
                  ].join('')),
                ]),
              ]))
            : null,
        ]);
      };
    }

    function SidebarIcon(props) {
      const size = (props && props.size) || 20;
      return h('img', {
        src: CAT_MARK,
        width: size,
        height: size,
        alt: '',
        draggable: false,
        style: {
          display: 'block',
          width: `${size}px`,
          height: `${size}px`,
          objectFit: 'contain',
          opacity: props && props.active ? 1 : 0.78,
        },
      });
    }

    return {
      inject: ['slots', 'remote', 'remote.credentials'],
      apply(ctx) {
        const Panel = makePanel(ctx);
        const label = () => (isZh(ctx) ? '狸猫AI' : 'LiMao');

        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist',
          id: PANEL_ID,
          order: 20,
          label,
        }, SidebarIcon));

        ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main',
          key: PANEL_ID,
        }, () => h(PanelBoundary, null, h(Panel))));

        const openPanel = () => {
          const layout = ctx.get('layout');
          if (layout && typeof layout.selectPanel === 'function') layout.selectPanel(PANEL_ID);
        };

        // Client-owned slash commands: `/狸猫AI` and `/limaoAi` both open the panel.
        // The host command registry only accepts lowercase ASCII names, but client
        // contributions match any typed token, so the Chinese spelling works.
        const COMMAND_NAMES = ['狸猫AI', 'limaoAi'];
        ctx.inject(['commandUi'], (scope) => {
          scope.effect(() => {
            const disposers = [];
            for (const name of COMMAND_NAMES) {
              try {
                disposers.push(scope.commandUi.register({
                  name,
                  label: () => name,
                  description: () => (isZh(ctx) ? '打开狸猫AI' : 'Open LiMao'),
                  available: () => true,
                  ui: { kind: 'action', run: () => openPanel() },
                }));
              } catch (error) {
                console.warn(`dsh-laimao-site: /${name} already registered`, error);
              }
            }
            return () => {
              for (const dispose of disposers) dispose();
            };
          });
        });
      },
    };
  },
});
