// 参加画面: 閲覧用 URL の QR コードと URL（FR-008）。
import { el, setChildren } from '../dom.js';
import { getEventStore } from '../../data/event-store.js';
import { pageHeader, loadingOrMissing } from '../components/page.js';
import { qrCode } from '../components/qr.js';
import { href } from '../../router.js';

export function viewerUrl(eventId) {
  return `${location.origin}${location.pathname}${href('viewer', { eventId })}`;
}

export function shareView(root, route) {
  const store = getEventStore(route.eventId);
  const url = viewerUrl(route.eventId);
  const msg = el('p', { role: 'status' });
  const urlText = el('p', { class: 'url', id: 'share-url' }, url);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      msg.textContent = 'URL をコピーしました。LINE などで送ってください。';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(urlText);
      const sel = getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
      msg.textContent = 'URL を選択しました。コピーして送ってください。';
    }
  };

  const body = el('section', { class: 'stack' },
    el('h2', {}, '参加用の QR コード'),
    el('p', {}, 'スマホのカメラで読み取ると、スコアとランキングが見られます。'),
    qrCode(url),
    urlText,
    el('div', { class: 'row' }, el('button', { class: 'btn btn-primary', type: 'button', onclick: copy }, 'URL をコピー')),
    msg,
    el('h2', {}, 'レーンの端末で開く'),
    el('p', {}, 'レーンに置くタブレットやスマホでは、同じ URL を開いてから「入力する」を選んでください。'),
    el('p', {}, el('a', { class: 'btn', href: href('input', { eventId: route.eventId }) }, '入力画面を開く')),
  );

  const head = el('div');
  const status = el('div');
  root.append(head, status, body);
  return store.subscribe((state) => {
    setChildren(head, pageHeader(state, 'share'));
    const m = loadingOrMissing(state);
    setChildren(status, m && state.eventMissing ? m : null);
  });
}
