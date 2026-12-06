// 入力画面（FR-010、FR-014〜016b、FR-020a）。レーンを選び、そのレーンのメンバーの投球を入力する。
import { el, setChildren } from '../dom.js';
import { getSession, recordRolls } from '../../data/session.js';
import { gameEntries, lanesOf, isExpired, gameStarted } from '../../data/selectors.js';
import { ensureGameScores } from '../../data/admin-ops.js';
import { createGamePreparer } from '../components/game-preparer.js';
import { undoLast } from '../../data/history.js';
import { nextRoll, applyRoll } from '../../score/bowling.js';
import { nextPlayerInLane } from '../../score/order.js';
import { href, navigate } from '../../router.js';
import { pageHeader, loadingOrMissing, gameTabs } from '../components/page.js';
import { scoreSheet, scrollToCurrent } from '../components/scoresheet.js';
import { markLegend } from '../components/mark-icon.js';
import { createKeypad } from '../components/keypad.js';
import { rankingView } from '../components/ranking-view.js';
import { showToast } from '../components/toast.js';

const laneKey = (eventId) => `bowling:${eventId}:lane`;

/** 今投げる人: 投げている途中のフレームがある人 → いちばん進んでいない人 → 投球順 */
function duePlayer(entries) {
  let best = null;
  for (const e of entries) {
    const n = nextRoll(e.rolls);
    if (n.done) continue;
    const key = [n.ball > 0 ? 0 : 1, n.frame];
    if (!best || key[0] < best.key[0] || (key[0] === best.key[0] && key[1] < best.key[1])) best = { id: e.playerId, key };
  }
  return best ? best.id : null;
}

/** そのレーンで、まだ終わっていないゲームのうち最初のもの。全部終わっていれば最後のゲーム */
function defaultGame(store, laneId) {
  const count = store.state.event.gameCount;
  for (let g = 1; g <= count; g++) {
    if (!gameStarted(store.state, g)) return g;
    const lane = gameEntries(store, g).filter((e) => e.lane === laneId);
    if (lane.length && lane.some((e) => !nextRoll(e.rolls).done)) return g;
  }
  return count;
}

export function inputView(root, route) {
  const eventId = route.eventId;
  const session = getSession(eventId);
  const { store } = session;
  let laneId = route.laneId ?? null;

  // レーンを選ぶ画面: 前に選んだレーンがあれば、そのレーンで開く
  if (!laneId && route.query.get('pick') !== '1') {
    const saved = localStorage.getItem(laneKey(eventId));
    if (saved) {
      const off = store.subscribe((st) => {
        if (!st.event) return;
        queueMicrotask(() => off());
        if (lanesOf(st.event).some((l) => l.id === saved)) navigate('input', { eventId, laneId: saved });
      });
    }
  }

  let game = null;
  let current = null;
  let rankTab = 'players';
  const head = el('div');
  const body = el('div');
  root.append(head, body);

  // ゲームを開いたときの準備（data-model.md の「作る時期」）。描き直しは store の監視から行う
  const preparer = createGamePreparer({
    prepare: (g) => ensureGameScores(eventId, store, g),
    onRetry: () => render(),
    warn: (message) => showToast(message, { kind: 'warn', key: 'input-prepare' }),
  });

  // レーンの表示の骨組み。1 回だけ作り、描き直しでは枠の中身だけを入れ替える。入力パッドは DOM から外さない
  // （押している途中のボタンが外れると click が出ず、投球が記録されない。013 の Issue #23、research.md の R1201）
  const pad = createKeypad({ onPins: (pins) => doRoll(pins), onUndo: () => doUndo() });
  // 要素の並びは前と同じ（body の直下に「レーンを変える」の行・ゲームの番号・split）。変わる所は、その場で入れ替える
  const laneRow = el('div', { class: 'row' },
    el('a', { class: 'btn btn-ghost', href: href('input', { eventId, query: { pick: '1' } }) }, 'レーンを変える'));
  const sheetBox = el('div');
  const sideBox = el('div', { class: 'side' });
  let tabsNode = document.createTextNode('');
  let headNode = document.createTextNode('');
  const padBox = el('div', { class: 'pad', 'aria-label': '入力パッド' },
    headNode,
    pad.el,
    el('p', { class: 'note kbd-hint' }, 'キーボードでも入力できます: 数字・X・/・-（0 本）、Backspace で 1 つ戻す'));
  const split = el('div', { class: 'split' }, el('div', {}, sheetBox, padBox), sideBox);
  /** 前の要素をその場で新しい要素に替える。新しい要素が無ければ空の文字に替える（el() の子が null のときと同じく何も出ない） */
  const swap = (prev, next) => {
    const node = next ?? document.createTextNode('');
    if (prev !== node) prev.replaceWith(node);
    return node;
  };

  const renderPicker = (state, notice = null) => {
    const lanes = lanesOf(state.event);
    setChildren(body,
      notice,
      el('h2', {}, 'レーンを選んでください'),
      lanes.length
        ? el('div', { class: 'row' }, lanes.map((l) => el('a', {
          class: 'btn btn-primary', href: href('input', { eventId, laneId: l.id }), 'data-lane-link': l.id,
          onclick: () => localStorage.setItem(laneKey(eventId), l.id),
        }, `レーン ${l.name}`)))
        : el('p', { class: 'note' }, 'まだレーンがありません。幹事画面でレーンを追加してください。'),
      el('p', { class: 'note' }, '選んだレーンは、この端末に覚えておきます。'));
  };

  const doRoll = (pins) => {
    const state = store.state;
    if (isExpired(state.event)) return;
    const entries = gameEntries(store, game).filter((e) => e.lane === laneId);
    const me = entries.find((e) => e.playerId === current);
    if (!me) return;
    let after;
    try { after = applyRoll(me.rolls, pins); } catch (err) { showToast(err.message, { kind: 'warn' }); return; }
    const before = me.rolls;
    const frameBefore = nextRoll(before);
    recordRolls(session, { docId: me.docId, before, after });
    const n = nextRoll(after);
    if (n.done || n.frame !== frameBefore.frame) {
      const updated = entries.map((e) => (e.playerId === me.playerId ? { ...e, rolls: after } : e));
      current = nextPlayerInLane(updated, me.playerId);
    }
    render();
    const tot = body.querySelector(`[data-total="${CSS.escape(me.playerId)}"]`);
    tot?.animate?.([{ transform: 'scale(1.2)' }, { transform: 'none' }], { duration: 250 });
  };

  const doUndo = () => {
    const r = undoLast({ history: session.history, outbox: session.outbox });
    if (!r) return;
    session.outbox.flush();
    const { playerId, game: g } = (() => {
      const i = r.entry.docId.lastIndexOf('_');
      return { playerId: r.entry.docId.slice(0, i), game: Number(r.entry.docId.slice(i + 1)) };
    })();
    game = g;
    current = playerId;
    render();
  };

  const onKey = (ev) => {
    if (ev.target.closest?.('input, select, textarea') || ev.metaKey || ev.ctrlKey || ev.altKey) return;
    if (!laneId || !current) return;
    const me = gameEntries(store, game).find((e) => e.playerId === current);
    if (!me) return;
    const n = nextRoll(me.rolls);
    const k = ev.key;
    if (k === 'Backspace') { ev.preventDefault(); doUndo(); return; }
    if (n.done) return;
    if (/^[0-9]$/.test(k)) {
      const v = Number(k);
      if (n.maxPins === 10 || v < n.maxPins) { ev.preventDefault(); doRoll(v); }
    } else if ((k === 'x' || k === 'X') && n.maxPins === 10) { ev.preventDefault(); doRoll(10); }
    else if (k === '/' && n.maxPins < 10) { ev.preventDefault(); doRoll(n.maxPins); }
    else if (k === '-') { ev.preventDefault(); doRoll(0); }
  };
  document.addEventListener('keydown', onKey);

  const render = () => {
    const state = store.state;
    setChildren(head, pageHeader(state, 'input'));
    const m = loadingOrMissing(state);
    if (m) { setChildren(body, m); return; }
    const lanes = lanesOf(state.event);
    const lane = lanes.find((l) => l.id === laneId);
    if (!laneId || !lane) {
      document.body.classList.remove('has-pad');
      renderPicker(state, laneId ? el('p', { class: 'error', role: 'alert' }, 'このレーンは見つかりません。ほかのレーンを選んでください。') : null);
      return;
    }
    localStorage.setItem(laneKey(eventId), laneId);
    if (game === null || game > state.event.gameCount) game = defaultGame(store, laneId);

    const expired = isExpired(state.event);
    // オフラインでは試みず、通信が戻ったらやり直す。投球の入力のたびの描き直しではやり直さない（002 の FR-108・FR-109）
    if (state.loaded.players && state.loaded.scores && !expired) preparer.ensure(game);
    const entries = gameEntries(store, game).filter((e) => e.lane === laneId);
    if (!current || !entries.some((e) => e.playerId === current)) current = duePlayer(entries);
    const me = entries.find((e) => e.playerId === current) ?? null;
    const n = me ? nextRoll(me.rolls) : null;
    const allDone = entries.length > 0 && entries.every((e) => nextRoll(e.rolls).done);

    let headLine;
    if (expired) headLine = el('div', { class: 'pad-head' }, el('b', {}, 'このイベントの編集期間は終わりました'));
    else if (!entries.length) headLine = el('div', { class: 'pad-head' }, el('b', {}, 'このレーンにはメンバーが割り当てられていません'));
    else if (allDone) headLine = el('div', { class: 'pad-head' }, el('b', { 'data-testid': 'game-over' }, 'このゲームは終了'));
    else if (me && !n.done) {
      headLine = el('div', { class: 'pad-head', 'data-testid': 'pad-head' },
        el('b', { 'data-current': me.playerId }, me.name),
        el('span', {}, `${n.frame + 1} フレーム ${n.ball + 1} 投目・残り ${n.maxPins} 本`));
    } else if (me) headLine = el('div', { class: 'pad-head' }, el('b', {}, me.name), el('span', {}, 'このゲームは終わりました'));

    pad.update({
      next: me && !allDone ? n : null,
      canUndo: session.history.size() > 0,
      disabled: expired,
    });
    headNode = swap(headNode, headLine);

    setChildren(sheetBox,
      el('div', { class: 'lane-title' }, `レーン ${lane.name}`),
      entries.length
        ? scoreSheet(entries, { currentPlayerId: current, onSelect: (pid) => { current = pid; render(); }, caption: `レーン ${lane.name} のスコア表` })
        : el('p', { class: 'note' }, '幹事画面で、このゲームの割り当てを決めてください。'),
      entries.length ? markLegend() : null);
    setChildren(sideBox, rankingView(store, game, { tab: rankTab, onTab: (t) => { rankTab = t; render(); } }));
    const tabs = gameTabs(state.event.gameCount, game, (g) => { game = g; current = null; render(); });
    if (split.parentNode !== body) {
      tabsNode = tabs ?? document.createTextNode('');
      setChildren(body, laneRow, tabsNode, split);
    } else tabsNode = swap(tabsNode, tabs);
    document.body.classList.add('has-pad');
    requestAnimationFrame(() => scrollToCurrent(body));
  };

  const unsub = store.subscribe(render);
  return () => {
    unsub();
    preparer.dispose();
    document.removeEventListener('keydown', onKey);
    document.body.classList.remove('has-pad');
  };
}
