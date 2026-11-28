// 小さな DOM のヘルパー。UI フレームワークは使わない（憲章 V）。

/**
 * 要素を作る。属性の on* は addEventListener、それ以外は setAttribute（false / null は付けない）。
 * 子は文字列・数値・要素・配列・null を受け付ける。文字列はテキストとして入るので、HTML として解釈されない。
 * @param {string} tag
 * @param {Record<string, any>} [attrs]
 * @param {...any} children
 * @returns {HTMLElement}
 */
export function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === false || v === null || v === undefined) continue;
    if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2), v);
    else if (k === 'class') node.className = v;
    else if (k === 'value') node.value = v;
    else if (k === 'dataset') Object.assign(node.dataset, v);
    else node.setAttribute(k, v === true ? '' : String(v));
  }
  append(node, children);
  return node;
}

function append(node, children) {
  for (const c of children) {
    if (c === null || c === undefined || c === false) continue;
    if (Array.isArray(c)) append(node, c);
    else if (c instanceof Node) node.append(c);
    else node.append(document.createTextNode(String(c)));
  }
}

/** 確認のダイアログ（FR-009） */
export function confirmAction(message) {
  return window.confirm(message);
}
