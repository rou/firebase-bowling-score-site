// URL のハッシュで画面を切り替える（research.md の R10）。
//   #/                         トップ（イベント作成）
//   #/e/{eventId}              閲覧画面（参加用 URL）
//   #/e/{eventId}/share        参加画面（QR コード）
//   #/e/{eventId}/input        入力画面（レーン選択）
//   #/e/{eventId}/input/{lane} 入力画面
//   #/e/{eventId}/admin        幹事画面

/**
 * @param {string} hash 例: '#/e/abc/input/l1?game=2'
 * @returns {{ name: string, eventId?: string, laneId?: string, query: URLSearchParams }}
 */
export function parseHash(hash) {
  const raw = (hash || '').replace(/^#/, '') || '/';
  const [path, qs = ''] = raw.split('?');
  const parts = path.split('/').filter(Boolean).map(decodeURIComponent);
  const query = new URLSearchParams(qs);
  if (parts.length === 0) return { name: 'top', query };
  if (parts[0] === 'e' && parts[1]) {
    const eventId = parts[1];
    if (parts.length === 2) return { name: 'viewer', eventId, query };
    if (parts[2] === 'share') return { name: 'share', eventId, query };
    if (parts[2] === 'admin') return { name: 'admin', eventId, query };
    if (parts[2] === 'input') return { name: 'input', eventId, laneId: parts[3], query };
  }
  return { name: 'notfound', query };
}

/** 画面の URL を作る */
export function href(name, { eventId, laneId, query } = {}) {
  const e = encodeURIComponent(eventId || '');
  let path = '/';
  if (name === 'viewer') path = `/e/${e}`;
  else if (name === 'share') path = `/e/${e}/share`;
  else if (name === 'admin') path = `/e/${e}/admin`;
  else if (name === 'input') path = laneId ? `/e/${e}/input/${encodeURIComponent(laneId)}` : `/e/${e}/input`;
  const qs = query ? new URLSearchParams(query).toString() : '';
  return `#${path}${qs ? `?${qs}` : ''}`;
}

export function navigate(name, opts) {
  location.hash = href(name, opts);
}

/**
 * @param {Record<string, (root: HTMLElement, route: ReturnType<typeof parseHash>) => (void | (() => void))>} views
 * @param {HTMLElement} root
 * @param {(route: ReturnType<typeof parseHash>) => void} [onRoute]
 */
export function startRouter(views, root, onRoute) {
  let unmount = null;
  let current = '';
  const render = () => {
    const route = parseHash(location.hash);
    // 同じ画面の中でクエリだけが変わったときは、画面に任せる
    const key = `${route.name}|${route.eventId || ''}|${route.laneId || ''}`;
    if (key === current && unmount && unmount.onQuery) {
      unmount.onQuery(route.query);
      return;
    }
    current = key;
    if (typeof unmount === 'function') unmount();
    root.replaceChildren();
    onRoute?.(route);
    const view = views[route.name] || views.notfound;
    unmount = view(root, route) || null;
    window.scrollTo(0, 0);
  };
  window.addEventListener('hashchange', render);
  render();
}
