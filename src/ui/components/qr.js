// URL の QR コードを SVG で描く（FR-008、research.md の R9）。
// テーマが変わっても読めるように、背景は白にする（.qr のスタイル）。
import qrcode from 'qrcode-generator';
import { el } from '../dom.js';

/** @param {string} text */
export function qrCode(text) {
  const qr = qrcode(0, 'M');
  qr.addData(text);
  qr.make();
  const box = el('div', { class: 'qr', role: 'img', 'aria-label': '参加用 URL の QR コード' });
  // ライブラリが作る SVG（四角形のパスだけ）をそのまま入れる。利用者の入力は含まない
  box.innerHTML = qr.createSvgTag({ cellSize: 6, margin: 2, scalable: true });
  return box;
}
