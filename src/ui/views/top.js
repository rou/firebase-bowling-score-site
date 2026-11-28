// トップ: 新しいイベントを作る（FR-001）。作ったら幹事画面に移る。
// 通信を待つあいだの表示と、作れなかったときの文は specs/002-connection-wait-feedback/contracts/ui-feedback.md。
import { el } from '../dom.js';
import { createEvent, friendlyError, isConnectionError } from '../../data/admin-ops.js';
import { navigate } from '../../router.js';

function today() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function topView(root) {
  const msg = el('p', { class: 'error', role: 'alert' });
  const waiting = el('p', { class: 'note', role: 'status' });
  const name = el('input', { id: 'ev-name', name: 'name', required: true, maxlength: 40, autocomplete: 'off', placeholder: '例: 冬のボウリング大会' });
  const date = el('input', { id: 'ev-date', name: 'date', type: 'date', required: true, value: today() });
  const games = el('input', { id: 'ev-games', name: 'games', type: 'number', inputmode: 'numeric', min: 1, max: 10, required: true, value: '3' });
  const submit = el('button', { class: 'btn btn-primary', type: 'submit' }, 'イベントを作る');

  const form = el('form', { class: 'card stack', onsubmit: async (e) => {
    e.preventDefault();
    if (submit.disabled) return;
    msg.textContent = '';
    submit.disabled = true;
    // すぐ終わるときはちらつかないよう、300ms たっても終わらないときだけ出す
    const showWaiting = setTimeout(() => { waiting.textContent = '通信を待っています…'; }, 300);
    try {
      const id = await createEvent({ name: name.value, date: date.value, gameCount: Number(games.value) });
      if (form.isConnected) navigate('admin', { eventId: id });
    } catch (err) {
      // 画面を移ったあとに結果が来ても、文は書き換えない
      if (!form.isConnected) return;
      msg.textContent = isConnectionError(err)
        ? '通信できないため作れませんでした。電波の良い場所でもう一度お試しください。'
        : friendlyError(err);
      submit.disabled = false;
    } finally {
      clearTimeout(showWaiting);
      waiting.textContent = '';
    }
  } },
    el('label', { for: 'ev-name' }, 'イベント名'), name,
    el('label', { for: 'ev-date' }, '日付'), date,
    el('label', { for: 'ev-games' }, 'ゲーム数（あとで増やせます）'), games,
    el('div', { class: 'row' }, submit),
    waiting,
    msg,
  );

  root.append(
    el('header', { class: 'topbar' }, el('h1', {}, 'ボウリング スコア')),
    el('p', {}, 'ストライク・スペアの計算と、個人・家族のランキングを自動で出します。'),
    el('h2', {}, '新しいイベントを作る'),
    form,
    el('p', { class: 'note' }, '作ったあとに、メンバーとレーンを登録して、参加用の QR コードを配ってください。編集できるのはイベント日の翌日までです。'),
  );
}
