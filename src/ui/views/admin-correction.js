// 幹事画面の「投球の修正」（FR-007、FR-009）。フレームをタップして、入力パッドと同じボタンで打ち直す。
import { el, confirmAction } from '../dom.js';
import { getSession, recordRolls } from '../../data/session.js';
import { gameEntries, isExpired } from '../../data/selectors.js';
import { splitFrames, nextRoll, frameMarks } from '../../score/bowling.js';
import { replaceFrame } from '../../score/edit.js';
import { scoreSheet } from '../components/scoresheet.js';
import { keypad } from '../components/keypad.js';
import { gameTabs } from '../components/page.js';
import { showToast } from '../components/toast.js';

// 画面を描き直しても、打ち直しの途中の状態を残す
const editing = new Map();

/**
 * @param {any} store
 * @param {number} game
 * @param {(g: number) => void} onGame
 */
export function correctionSection(store, game, onGame) {
  const session = getSession(store.eventId);
  const state = store.state;
  const key = store.eventId;
  let ed = editing.get(key) ?? null; // { playerId, game, frame, buf }
  if (ed && ed.game !== game) { ed = null; editing.delete(key); }
  const entries = gameEntries(store, game).filter((e) => e.exists);
  const rerender = () => store.refresh();

  const startEdit = (playerId, frame) => {
    const e = entries.find((x) => x.playerId === playerId);
    const frames = splitFrames(e.rolls);
    for (let i = 0; i < frame; i++) {
      const f = frames[i];
      if (!(f[0] === 10 || f.length === 2)) { showToast(`${i + 1} フレーム目がまだ終わっていないため、${frame + 1} フレーム目は直せません。`, { kind: 'warn' }); return; }
    }
    editing.set(key, { playerId, game, frame, buf: [] });
    rerender();
  };

  let editor = null;
  if (ed) {
    const e = entries.find((x) => x.playerId === ed.playerId);
    if (!e) { editing.delete(key); ed = null; }
    else {
      const prefix = splitFrames(e.rolls).slice(0, ed.frame).flat();
      const n = nextRoll([...prefix, ...ed.buf]);
      const frameDone = n.done || n.frame !== ed.frame;
      const cancel = () => { editing.delete(key); rerender(); };
      const save = () => {
        let after;
        try { after = replaceFrame(e.rolls, ed.frame, ed.buf); } catch (err) { showToast(err.message, { kind: 'warn' }); return; }
        const marks = frameMarks(ed.frame, ed.buf).filter(Boolean).join(' ');
        if (!confirmAction(`${e.name} のゲーム ${game}・${ed.frame + 1} フレーム目を「${marks}」に直しますか？`)) return;
        recordRolls(session, { docId: e.docId, before: e.rolls, after, recordHistory: false });
        editing.delete(key);
        showToast('直しました。点数とランキングは計算し直されます。', { key: 'admin-ok' });
        rerender();
      };
      editor = el('div', { class: 'card edit-box', 'data-testid': 'correction-editor' },
        el('p', {}, el('b', {}, `${e.name}・${ed.frame + 1} フレーム目を打ち直し中: `),
          ed.buf.length ? frameMarks(ed.frame, ed.buf).filter(Boolean).join(' ') : '（1 投目から入れてください）'),
        keypad({
          next: frameDone ? { done: true } : n,
          onPins: (p) => { ed.buf = [...ed.buf, p]; editing.set(key, ed); rerender(); },
          onUndo: () => { ed.buf = ed.buf.slice(0, -1); editing.set(key, ed); rerender(); },
          canUndo: ed.buf.length > 0,
        }),
        el('div', { class: 'row' },
          el('button', { class: 'btn btn-primary', type: 'button', disabled: !frameDone, 'data-testid': 'correction-save', onclick: save }, '保存'),
          el('button', { class: 'btn', type: 'button', onclick: cancel }, 'やめる')));
    }
  }

  return el('section', {},
    el('h2', {}, '投球の修正'),
    gameTabs(state.event.gameCount, game, onGame),
    el('p', { class: 'note' }, '直したいフレームをタップしてください。保存の前に確認が出ます。'),
    entries.length
      ? scoreSheet(entries, {
        onFrame: isExpired(state.event) ? undefined : startEdit,
        selectedFrame: ed ? { playerId: ed.playerId, frame: ed.frame } : null,
        caption: `ゲーム ${game} の修正用のスコア表`,
      })
      : el('p', { class: 'note' }, 'このゲームにはまだメンバーがいません。'),
    editor);
}
