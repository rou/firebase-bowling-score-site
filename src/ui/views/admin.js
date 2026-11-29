// 幹事画面（contracts/ui-screens.md）。イベント・メンバー・家族・レーン・ゲームごとの割り当て・
// ゲームの追加と削除・投球の修正。削除と修正には確認を挟む（FR-009）。
import { el, setChildren, confirmAction } from '../dom.js';
import { getEventStore, scoreId } from '../../data/event-store.js';
import { lanesOf, familiesOf, gameEntries, gameStarted, isExpired } from '../../data/selectors.js';
import * as ops from '../../data/admin-ops.js';
import { pageHeader, loadingOrMissing, gameTabs, deferWhileEditing } from '../components/page.js';
import { showToast } from '../components/toast.js';
import { correctionSection } from './admin-correction.js';
import { createGamePreparer } from '../components/game-preparer.js';

const int = (v, d = 0) => (Number.isFinite(Number(v)) && v !== '' ? Math.trunc(Number(v)) : d);

const SAVE_WAIT = '保存しています… 通信を待っています';

export function adminView(root, route) {
  const eventId = route.eventId;
  const store = getEventStore(eventId);
  let game = Math.max(1, int(route.query.get('game'), 1));

  // ---- 操作の実行（specs/002-connection-wait-feedback/contracts/ui-feedback.md の「幹事画面」） ----
  /** 送信中の操作の key → 送信が終わったら実行する最後の値の操作（入力の欄の操作だけ） */
  const pending = new Map();
  let inFlight = 0;
  let waitTimer = null;
  let closeWait = null;

  const beginWait = () => {
    inFlight += 1;
    // すぐ終わるときはちらつかないよう、300ms たっても終わらないときだけ出す
    if (!waitTimer && !closeWait) {
      waitTimer = setTimeout(() => {
        waitTimer = null;
        if (inFlight > 0) closeWait = showToast(SAVE_WAIT, { key: 'admin-wait' });
      }, 300);
    }
  };
  const endWait = () => {
    inFlight -= 1;
    if (inFlight > 0) return;
    clearTimeout(waitTimer);
    waitTimer = null;
    closeWait?.();
    closeWait = null;
  };
  /** 送信中の key のボタンを押せなくする。描き直しのあとにも呼ぶ。もともと押せないボタンには触らない */
  const markPending = () => {
    root.querySelectorAll('[data-op]').forEach((n) => {
      if (!pending.has(n.dataset.op) || n.disabled) return;
      n.disabled = true;
      n.dataset.pending = '1';
    });
  };
  /** 送信が終わった key のボタンを戻す。描き直すと入力中でない欄の文字が消えるので、描き直さずに戻す（FR-104） */
  const unmarkPending = (key) => {
    root.querySelectorAll('[data-pending]').forEach((n) => {
      if (n.dataset.op !== key) return;
      n.disabled = false;
      delete n.dataset.pending;
    });
  };

  /**
   * 操作を実行し、結果を通知する。
   * - key が送信中なら、ボタンの操作は実行しない（FR-102）
   * - coalesce の操作（入力の欄から保存するもの）は、最後の値の操作を 1 つ覚えておき、送信が終わってから実行する
   * @template T
   * @param {() => Promise<T>} fn
   * @param {string} [okMessage]
   * @param {{ key?: string, coalesce?: boolean }} [opts]
   * @returns {Promise<T | undefined>}
   */
  async function run(fn, okMessage, { key, coalesce = false } = {}) {
    if (key && pending.has(key)) {
      if (coalesce) pending.set(key, { fn, okMessage });
      return undefined;
    }
    if (key) { pending.set(key, null); markPending(); }
    beginWait();
    try {
      const r = await fn();
      if (okMessage) showToast(okMessage, { key: 'admin-ok' });
      return r;
    } catch (err) {
      showToast(ops.friendlyError(err), { kind: 'warn', key: 'admin-err' });
      return undefined;
    } finally {
      endWait();
      if (key) {
        const next = pending.get(key);
        pending.delete(key);
        unmarkPending(key);
        if (next) run(next.fn, next.okMessage, { key, coalesce: true });
      }
    }
  }

  // ボタンで保存するフォームの、打った値。監視の更新で描き直しても消えないようにする（002 の FR-104）。保存できたら消す
  const drafts = new Map();
  /** @template {HTMLInputElement | HTMLSelectElement} N @param {N} node @returns {N} */
  const keepDraft = (node) => {
    if (drafts.has(node.id)) node.value = drafts.get(node.id);
    const remember = () => drafts.set(node.id, node.value);
    node.addEventListener('input', remember);
    node.addEventListener('change', remember);
    return node;
  };

  // ゲームを開いたときに、そのゲームのスコアを作る（data-model.md の「作る時期」、002 の FR-109）
  const preparer = createGamePreparer({
    prepare: (g) => ops.ensureGameScores(eventId, store, g),
    onRetry: () => scheduler.request(),
    warn: (message) => showToast(message, { kind: 'warn', key: 'admin-err' }),
  });
  /** 追加したゲーム。監視に新しいゲーム数が届いてから切り替える */
  let pendingGame = null;

  const head = el('div');
  const body = el('div');
  root.append(head, body);

  const render = () => {
    const state = store.state;
    setChildren(head, pageHeader(state, 'admin'));
    const m = loadingOrMissing(state);
    if (m) { setChildren(body, m); return; }
    if (pendingGame && state.event.gameCount >= pendingGame) { game = pendingGame; pendingGame = null; }
    if (game > state.event.gameCount) game = state.event.gameCount;
    if (state.loaded.players && state.loaded.scores && !isExpired(state.event)) preparer.ensure(game);
    const expired = isExpired(state.event);
    setChildren(body,
      expired ? el('p', { class: 'card error', role: 'alert' }, 'このイベントの編集期間は終わりました。閲覧だけできます。') : null,
      eventSection(state),
      membersSection(state),
      familiesSection(state),
      lanesSection(state),
      assignmentSection(state),
      gamesSection(state),
      correctionSection(store, game, (g) => { game = g; render(); }),
    );
    if (expired) body.querySelectorAll('input, select, button').forEach((n) => { n.disabled = true; });
    markPending();
  };

  // ---- イベント ----
  function eventSection(state) {
    const name = keepDraft(el('input', { id: 'ad-ev-name', maxlength: 40, value: state.event.name }));
    const date = keepDraft(el('input', { id: 'ad-ev-date', type: 'date', value: state.event.date }));
    return el('section', {},
      el('h2', {}, 'イベント'),
      el('form', { class: 'card', onsubmit: async (e) => {
        e.preventDefault();
        const ok = await run(async () => { await ops.updateEvent(eventId, { name: name.value, date: date.value }); return true; },
          '保存しました', { key: 'update-event' });
        if (ok) { drafts.delete('ad-ev-name'); drafts.delete('ad-ev-date'); }
      } },
        el('div', { class: 'form-grid' },
          el('div', {}, el('label', { for: 'ad-ev-name' }, 'イベント名'), name),
          el('div', {}, el('label', { for: 'ad-ev-date' }, '日付'), date)),
        el('p', { class: 'note' }, '日付を変えても、編集できる期限（最初に決めたイベント日の翌日まで）は延びません。'),
        el('div', { class: 'row' }, el('button', { class: 'btn', type: 'submit', 'data-op': 'update-event' }, 'イベントを保存'))),
    );
  }

  // ---- メンバー ----
  function membersSection(state) {
    const fams = familiesOf(state.players);
    const datalist = el('datalist', { id: 'family-list' }, fams.map((f) => el('option', { value: f })));
    const lanes = lanesOf(state.event);
    const laneSelect = (id, value) => el('select', { id },
      el('option', { value: '' }, '割り当て無し'),
      lanes.map((l) => el('option', { value: l.id, selected: l.id === value }, `レーン ${l.name}`)));

    const rows = state.players
      .slice()
      .sort((a, b) => a.family.localeCompare(b.family, 'ja') || a.order - b.order)
      .map((p) => {
        const name = el('input', { id: `pm-name-${p.id}`, maxlength: 20, value: p.name, 'aria-label': `${p.name} の名前` });
        const family = el('input', { id: `pm-fam-${p.id}`, maxlength: 20, value: p.family, list: 'family-list', 'aria-label': `${p.name} の家族` });
        const save = () => {
          if (name.value.trim() === p.name && family.value.trim() === p.family) return;
          if (!name.value.trim() || !family.value.trim()) { showToast('名前と家族を入れてください。', { kind: 'warn' }); return; }
          const fields = { name: name.value, family: family.value };
          run(() => ops.updatePlayer(eventId, p.id, fields), '保存しました', { key: `update-player:${p.id}`, coalesce: true });
        };
        name.addEventListener('change', save);
        family.addEventListener('change', save);
        const hasRolls = [...state.scores.values()].some((s) => s.playerId === p.id && s.rolls.length > 0);
        const del = el('button', { class: 'btn btn-ghost', type: 'button', 'data-op': `delete-player:${p.id}`, onclick: () => {
          const warn = hasRolls ? `「${p.name}」には投球の記録があります。削除すると記録も消えます。削除しますか？` : `「${p.name}」を削除しますか？`;
          if (confirmAction(warn)) run(() => ops.deletePlayer(eventId, store, p.id), '削除しました', { key: `delete-player:${p.id}` });
        } }, '削除');
        return el('li', { 'data-player': p.id },
          el('div', {}, el('label', { for: name.id }, '名前'), name),
          el('div', {}, el('label', { for: family.id }, '家族'), family),
          el('div', {}, el('label', {}, '初期ハンデ'), el('div', {}, String(p.handicap))),
          el('div', {}, el('label', {}, '初期レーン'), el('div', {}, lanes.find((l) => l.id === p.lane) ? `レーン ${lanes.find((l) => l.id === p.lane).name}` : '—')),
          el('div', {}, del));
      });

    const nName = keepDraft(el('input', { id: 'new-name', maxlength: 20, autocomplete: 'off' }));
    const nFam = keepDraft(el('input', { id: 'new-family', maxlength: 20, list: 'family-list', autocomplete: 'off', value: fams[0] ?? '' }));
    const nHc = keepDraft(el('input', { id: 'new-hc', type: 'number', inputmode: 'numeric', min: 0, max: 300, value: '0' }));
    const nLane = keepDraft(laneSelect('new-lane', lanes[0]?.id));
    const addForm = el('form', { class: 'card', onsubmit: async (e) => {
      e.preventDefault();
      if (!nName.value.trim() || !nFam.value.trim()) { showToast('名前と家族を入れてください。', { kind: 'warn' }); return; }
      const hc = int(nHc.value);
      if (hc < 0 || hc > 300) { showToast('ハンデは 0〜300 にしてください。', { kind: 'warn' }); return; }
      const ok = await run(() => ops.addPlayer(eventId, store, {
        name: nName.value, family: nFam.value, handicap: hc, lane: nLane.value || null,
      }), `${nName.value.trim()} を追加しました`, { key: 'add-player' });
      if (ok) { drafts.delete('new-name'); nName.value = ''; nName.focus(); }
    } },
      el('h3', {}, 'メンバーを追加'),
      el('div', { class: 'form-grid' },
        el('div', {}, el('label', { for: 'new-name' }, '名前'), nName),
        el('div', {}, el('label', { for: 'new-family' }, '家族（新しい名前を入れると家族が増えます）'), nFam),
        el('div', {}, el('label', { for: 'new-hc' }, 'ハンデ（ゲーム 1）'), nHc),
        el('div', {}, el('label', { for: 'new-lane' }, 'レーン（ゲーム 1）'), nLane)),
      el('div', { class: 'row' }, el('button', { class: 'btn btn-primary', type: 'submit', 'data-op': 'add-player' }, '追加')));

    return el('section', {},
      el('h2', {}, `メンバー（${state.players.length} 人）`),
      datalist,
      rows.length ? el('ul', { class: 'list members' }, rows) : el('p', { class: 'note' }, 'まだメンバーがいません。'),
      addForm);
  }

  // ---- 家族 ----
  function familiesSection(state) {
    const fams = familiesOf(state.players);
    if (!fams.length) return null;
    return el('section', {},
      el('h2', {}, '家族'),
      el('ul', { class: 'list lanes' }, fams.map((f, i) => {
        const input = el('input', { id: `fam-${i}`, maxlength: 20, value: f, 'aria-label': `${f} の名前` });
        // 続けて変えたときに、2 回目が 1 回目の新しい名前から変えられるよう、対象と今の名前を持っておく
        const ids = state.players.filter((p) => p.family === f).map((p) => p.id);
        let currentName = f;
        input.addEventListener('change', () => {
          const to = input.value.trim();
          if (!to) return;
          run(async () => {
            if (to === currentName) return;
            await ops.renameFamily(eventId, store, currentName, to, ids);
            currentName = to;
          }, '家族の名前を変えました', { key: `rename-family:${f}`, coalesce: true });
        });
        const count = state.players.filter((p) => p.family === f).length;
        return el('li', {}, el('div', {}, el('label', { for: input.id }, `家族の名前（${count} 人）`), input));
      })));
  }

  // ---- レーン ----
  function lanesSection(state) {
    const lanes = lanesOf(state.event);
    const nLane = keepDraft(el('input', { id: 'new-lane-name', maxlength: 10, autocomplete: 'off', placeholder: '例: 12' }));
    return el('section', {},
      el('h2', {}, `レーン（${lanes.length} 本）`),
      lanes.length ? el('ul', { class: 'list lanes' }, lanes.map((l) => {
        const input = el('input', { id: `lane-${l.id}`, maxlength: 10, value: l.name, 'aria-label': `レーン ${l.name} の名前` });
        input.addEventListener('change', () => {
          const to = input.value;
          if (to.trim() && to.trim() !== l.name) run(() => ops.renameLane(eventId, l.id, to), '保存しました', { key: `rename-lane:${l.id}`, coalesce: true });
        });
        const used = ops.laneHasRolls(store, l.id);
        return el('li', { 'data-lane': l.id },
          el('div', {}, el('label', { for: input.id }, 'レーンの名前（番号）'), input),
          el('div', {},
            el('button', { class: 'btn btn-ghost', type: 'button', disabled: used, 'data-op': `delete-lane:${l.id}`,
              'aria-describedby': used ? `lane-used-${l.id}` : false,
              onclick: () => { if (confirmAction(`レーン ${l.name} を削除しますか？ このレーンへの割り当ては「割り当て無し」になります。`)) run(() => ops.deleteLane(eventId, store, l.id), '削除しました', { key: `delete-lane:${l.id}` }); },
            }, '削除'),
            used ? el('p', { class: 'note', id: `lane-used-${l.id}` }, '投球のあるメンバーが割り当てられているため削除できません。先に割り当てを変えてください。') : null));
      })) : el('p', { class: 'note' }, '当日、使うレーンが決まったら追加してください。'),
      el('form', { class: 'row', onsubmit: async (e) => {
        e.preventDefault();
        const ok = await run(() => ops.addLane(eventId, nLane.value), `レーン ${nLane.value.trim()} を追加しました`, { key: 'add-lane' });
        if (ok !== undefined) { drafts.delete('new-lane-name'); nLane.value = ''; }
      } },
        el('label', { for: 'new-lane-name', class: 'visually-hidden' }, '追加するレーンの名前'),
        el('div', { style: 'flex: 1 1 8em' }, nLane),
        el('button', { class: 'btn', type: 'submit', 'data-op': 'add-lane' }, 'レーンを追加')));
  }

  // ---- ゲームごとの割り当て（FR-005、FR-002a） ----
  function assignmentSection(state) {
    const lanes = lanesOf(state.event);
    const entries = gameEntries(store, game);
    const started = gameStarted(state, game);
    const list = entries.map((e) => {
      if (!e.exists) return el('li', {}, el('div', {}, `${e.name}（${e.family}）`), el('div', { class: 'note' }, '準備中…'));
      const lane = el('select', { id: `as-lane-${e.playerId}`, 'aria-label': `${e.name} のレーン` },
        el('option', { value: '' }, 'このゲームは投げない'),
        lanes.map((l) => el('option', { value: l.id, selected: l.id === e.lane }, `レーン ${l.name}`)));
      const order = el('input', { id: `as-order-${e.playerId}`, type: 'number', inputmode: 'numeric', min: 1, max: 99, value: String(e.order + 1), 'aria-label': `${e.name} の投球順` });
      const hc = el('input', { id: `as-hc-${e.playerId}`, type: 'number', inputmode: 'numeric', min: 0, max: 300, value: String(e.handicap), 'aria-label': `${e.name} のハンデ` });
      const g = game;
      const assign = (field, patch) => run(() => ops.setAssignment(eventId, g, e.playerId, patch), undefined,
        { key: `assign:${g}:${e.playerId}:${field}`, coalesce: true });
      lane.addEventListener('change', () => assign('lane', { lane: lane.value || null }));
      order.addEventListener('change', () => {
        const v = int(order.value, 1);
        if (v < 1 || v > 99) { showToast('投球順は 1〜99 にしてください。', { kind: 'warn' }); return; }
        assign('order', { order: v - 1 });
      });
      hc.addEventListener('change', () => {
        const v = int(hc.value);
        if (v < 0 || v > 300) { showToast('ハンデは 0〜300 にしてください。', { kind: 'warn' }); return; }
        assign('handicap', { handicap: v });
      });
      return el('li', { 'data-assign': e.playerId },
        el('div', {}, el('b', {}, e.name), el('small', {}, ` ${e.family}`)),
        el('div', {}, el('label', { for: lane.id }, 'レーン'), lane),
        el('div', {}, el('label', { for: order.id }, '投球順'), order),
        el('div', {}, el('label', { for: hc.id }, 'ハンデ'), hc));
    });
    return el('section', {},
      el('h2', {}, 'ゲームごとの割り当て'),
      gameTabs(state.event.gameCount, game, (g) => { game = g; render(); }),
      el('p', { class: 'note' }, game === 1
        ? 'レーン・投球順・ハンデは、ゲームごとに変えられます。'
        : `はじめて開いたときは、ゲーム ${game - 1} の割り当てとハンデが入ります。変えたところだけ直してください。`),
      !started && state.players.length ? el('p', { class: 'note' }, '準備中…') : null,
      lanes.length === 0 ? el('p', { class: 'note' }, '先にレーンを追加してください。') : null,
      el('ul', { class: 'list assign' }, list));
  }

  // ---- ゲームの追加と削除（FR-006、FR-006a） ----
  function gamesSection(state) {
    const g = state.event.gameCount;
    const locked = ops.lastGameHasRolls(store);
    return el('section', {},
      el('h2', {}, 'ゲーム'),
      el('p', {}, `いまのゲーム数: ${g}`),
      el('div', { class: 'row' },
        el('button', { class: 'btn', type: 'button', disabled: g >= 10, 'data-op': 'add-game', onclick: async () => {
          const n = await run(() => ops.addGame(eventId), 'ゲームを追加しました', { key: 'add-game' });
          if (n) { pendingGame = n; render(); }
        } }, 'ゲームを追加'),
        el('button', { class: 'btn btn-ghost', type: 'button', id: 'delete-last-game', disabled: locked || g <= 1, 'data-op': 'delete-last-game',
          'aria-describedby': 'delete-last-game-note',
          onclick: () => { if (confirmAction(`ゲーム ${g} を削除しますか？`)) run(() => ops.deleteLastGame(eventId, store), `ゲーム ${g} を削除しました`, { key: 'delete-last-game' }); },
        }, `最後のゲーム（ゲーム ${g}）を削除`)),
      el('p', { class: 'note', id: 'delete-last-game-note' }, locked
        ? `ゲーム ${g} には投球が記録されているため、削除できません。`
        : g <= 1 ? 'ゲームは 1 回以上必要です。' : '削除できるのは、投球が記録されていない最後のゲームだけです。'));
  }

  const scheduler = deferWhileEditing(root, render);
  const unsub = store.subscribe(() => scheduler.request());
  return () => {
    unsub();
    scheduler.dispose();
    preparer.dispose();
    // 画面を移っても、送信中の操作の結果は通知で知らせる（spec の Edge Cases）。待つ通知だけは消す
    clearTimeout(waitTimer);
    closeWait?.();
  };
}

export { scoreId };
