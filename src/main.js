// 起動、ルーティング、Service Worker の登録。
import './firebase.js';
import { startRouter } from './router.js';
import { mountStatusBar } from './ui/components/status-bar.js';
import { topView } from './ui/views/top.js';
import { viewerView } from './ui/views/viewer.js';
import { shareView } from './ui/views/share.js';
import { inputView } from './ui/views/input.js';
import { adminView } from './ui/views/admin.js';
import { el } from './ui/dom.js';
import { getSession } from './data/session.js';

const app = document.getElementById('app');
const statusHost = document.getElementById('status');

const notFound = (root) => {
  root.append(el('h1', {}, 'ページが見つかりません'), el('p', {}, el('a', { href: '#/' }, 'トップに戻る')));
};

let statusUnmount = null;
startRouter(
  { top: topView, viewer: viewerView, share: shareView, input: inputView, admin: adminView, notfound: notFound },
  app,
  (route) => {
    statusUnmount?.();
    statusUnmount = mountStatusBar(statusHost, route.eventId ? getSession(route.eventId) : null);
    document.body.classList.remove('has-pad');
  },
);

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js').catch(() => {});
}
