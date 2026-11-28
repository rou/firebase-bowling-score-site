// 投球の修正（FR-007、contracts/score-module.md）。
import { splitFrames, isValidRolls, FRAMES } from './bowling.js';

const complete = (f, i) => (i < FRAMES - 1 ? f[0] === 10 || f.length === 2 : false);

/**
 * frameIndex のフレームの投球を newFrameRolls に差し替え、ほかのフレームはそのまま残して組み立て直す。
 * @param {number[]} rolls
 * @param {number} frameIndex 0〜9
 * @param {number[]} newFrameRolls
 * @returns {number[]}
 */
export function replaceFrame(rolls, frameIndex, newFrameRolls) {
  if (!Number.isInteger(frameIndex) || frameIndex < 0 || frameIndex >= FRAMES) throw new Error('フレームの番号が正しくありません');
  const frames = splitFrames(rolls);
  for (let i = 0; i < frameIndex; i++) {
    if (!complete(frames[i], i)) throw new Error(`${i + 1} フレーム目がまだ終わっていないため、${frameIndex + 1} フレーム目は直せません`);
  }
  frames[frameIndex] = [...newFrameRolls];
  const out = frames.flat();
  if (!isValidRolls(out)) throw new Error('この投球の組み合わせはありえません');
  // 差し替えたフレームの後ろが、前と同じ形で残っているかを確かめる（ずれていないこと）
  const check = splitFrames(out);
  for (let i = 0; i < FRAMES; i++) {
    const want = frames[i];
    if (check[i].length !== want.length || check[i].some((v, k) => v !== want[k])) {
      throw new Error('この投球の組み合わせはありえません');
    }
  }
  return out;
}
