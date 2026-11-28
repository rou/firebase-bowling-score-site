// スコア計算の純粋関数（憲章 III）。DOM・Firebase・時刻に依存しない。
// 試作版 prototype/bowling.html の next / analyze / marks の考え方を受け継いでいる。
// 決まり: specs/001-bowling-score-sharing/contracts/score-module.md

export const FRAMES = 10;
export const MAX_ROLLS = 21;

const isPin = (v) => Number.isInteger(v) && v >= 0 && v <= 10;

/**
 * 次に投げる位置を返す。
 * @param {number[]} rolls
 * @returns {{done:false, frame:number, ball:number, maxPins:number} | {done:true}}
 */
export function nextRoll(rolls) {
  let i = 0;
  for (let f = 0; f < FRAMES - 1; f++) {
    if (i >= rolls.length) return { done: false, frame: f, ball: 0, maxPins: 10 };
    if (rolls[i] === 10) { i++; continue; }
    if (i + 1 >= rolls.length) return { done: false, frame: f, ball: 1, maxPins: 10 - rolls[i] };
    i += 2;
  }
  const a = rolls.slice(i);
  const f = FRAMES - 1;
  if (a.length === 0) return { done: false, frame: f, ball: 0, maxPins: 10 };
  if (a.length === 1) return { done: false, frame: f, ball: 1, maxPins: a[0] === 10 ? 10 : 10 - a[0] };
  if (a.length === 2) {
    if (a[0] === 10) return { done: false, frame: f, ball: 2, maxPins: a[1] === 10 ? 10 : 10 - a[1] };
    if (a[0] + a[1] === 10) return { done: false, frame: f, ball: 2, maxPins: 10 };
  }
  return { done: true };
}

/**
 * rolls をフレームごとに分ける（ボーナスは含めない）。
 * @param {number[]} rolls
 * @returns {number[][]} 長さ 10
 */
export function splitFrames(rolls) {
  const frames = [];
  let i = 0;
  for (let f = 0; f < FRAMES - 1; f++) {
    if (i < rolls.length && rolls[i] === 10) { frames.push([10]); i++; }
    else { frames.push(rolls.slice(i, i + 2)); i += 2; }
  }
  frames.push(rolls.slice(i, i + 3));
  return frames;
}

/**
 * フレームごとの投球と累計点を返す。累計点はボーナスがそろうまで null。
 * @param {number[]} rolls
 */
export function analyze(rolls) {
  const frames = [];
  let i = 0;
  let total = 0;
  let blocked = false;
  for (let f = 0; f < FRAMES; f++) {
    const fr = { rolls: [], cumulative: null };
    if (f < FRAMES - 1) {
      if (i < rolls.length) {
        if (rolls[i] === 10) {
          fr.rolls = [10];
          if (!blocked && rolls.length > i + 2) { total += 10 + rolls[i + 1] + rolls[i + 2]; fr.cumulative = total; }
          else blocked = true;
          i += 1;
        } else {
          fr.rolls = rolls.slice(i, i + 2);
          if (fr.rolls.length === 2) {
            const s = rolls[i] + rolls[i + 1];
            if (s === 10) {
              if (!blocked && rolls.length > i + 2) { total += 10 + rolls[i + 2]; fr.cumulative = total; }
              else blocked = true;
            } else if (!blocked) { total += s; fr.cumulative = total; }
          } else blocked = true;
          i += fr.rolls.length;
        }
      } else blocked = true;
    } else {
      const a = rolls.slice(i, i + 3);
      fr.rolls = a;
      const need = a.length >= 2 && (a[0] === 10 || a[0] + a[1] === 10) ? 3 : 2;
      if (!blocked && a.length >= need) { total += a.slice(0, need).reduce((x, y) => x + y, 0); fr.cumulative = total; }
    }
    frames.push(fr);
  }
  return { frames, total };
}

const sym = (v) => (v === 10 ? 'X' : v === 0 ? '-' : String(v));

/**
 * フレームの記号。1〜9 フレーム目は 2 つ、10 フレーム目は 3 つ。
 * @param {number} frameIndex 0〜9
 * @param {number[]} a そのフレームの投球
 */
export function frameMarks(frameIndex, a) {
  if (frameIndex < FRAMES - 1) {
    if (a[0] === 10) return ['', 'X'];
    return [
      a.length > 0 ? sym(a[0]) : '',
      a.length > 1 ? (a[0] + a[1] === 10 ? '/' : sym(a[1])) : '',
    ];
  }
  const m = ['', '', ''];
  if (a.length > 0) m[0] = sym(a[0]);
  if (a.length > 1) m[1] = a[0] === 10 ? sym(a[1]) : a[0] + a[1] === 10 ? '/' : sym(a[1]);
  if (a.length > 2) m[2] = a[0] === 10 && a[1] !== 10 ? (a[1] + a[2] === 10 ? '/' : sym(a[2])) : sym(a[2]);
  return m;
}

/**
 * ルール上ありえる並びかどうか（研究ノート R12: 並びの正しさはここで確かめる）。
 * @param {unknown} rolls
 */
export function isValidRolls(rolls) {
  if (!Array.isArray(rolls) || rolls.length > MAX_ROLLS) return false;
  const acc = [];
  for (const v of rolls) {
    if (!isPin(v)) return false;
    const n = nextRoll(acc);
    if (n.done || v > n.maxPins) return false;
    acc.push(v);
  }
  return true;
}

/**
 * 1 投を足した新しい配列を返す。
 * @param {number[]} rolls
 * @param {number} pins
 */
export function applyRoll(rolls, pins) {
  const n = nextRoll(rolls);
  if (n.done) throw new Error('このゲームは終わっています');
  if (!isPin(pins) || pins > n.maxPins) throw new Error(`倒せるピンは ${n.maxPins} 本までです`);
  return [...rolls, pins];
}
