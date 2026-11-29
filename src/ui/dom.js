// 小さな DOM のヘルパー。UI フレームワークは使わない（憲章 V）。
// 子の決まり（childList）は、要素を作る el() と、中身を入れ替える setChildren() で同じ。
// 中身を入れ替えるときは replaceChildren を直接呼ばず、setChildren を使う（null が「null」の文字にならないように。009）。

/**
 * 要素を作る。属性の on* は addEventListener、それ以外は setAttribute（false / null は付けない）。
 * 子は文字列・数値・要素・配列・null を受け付ける（決まりは childList と同じ）。文字列はテキストとして入るので、
 * HTML として解釈されない。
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
  // 子が多くても引数の数の上限にかからないよう、1 つずつ入れる（名簿の行などは el() の子として渡る）
  for (const c of childList(children)) node.append(c);
  return node;
}

/**
 * 子の並びを、入れる順の要素か文字列の配列に整える（contracts/dom-children.md）。
 * null・undefined・false は飛ばす。配列は中を同じ決まりで、その場に順に入れる。オブジェクト（要素）はそのまま、
 * それ以外は String(c) にする（0 と '' は飛ばさない）。DOM に頼らない。
 * @param {any[]} children
 * @returns {Array<Node | string>}
 */
export function childList(children) {
  const out = [];
  const walk = (list) => {
    for (const c of list) {
      if (c === null || c === undefined || c === false) continue;
      if (Array.isArray(c)) walk(c);
      else if (typeof c === 'object') out.push(c);
      else out.push(String(c));
    }
  };
  walk(children);
  return out;
}

/**
 * 要素の中身を、el() の子と同じ決まりで入れ替える。前の中身はすべて消える。
 * 文字列は DOM がテキストとして入れる（HTML として解釈しない）。
 * @param {{ replaceChildren: (...nodes: Array<Node | string>) => void }} node
 * @param {...any} children
 */
export function setChildren(node, ...children) {
  node.replaceChildren(...childList(children));
}

/** 確認のダイアログ（FR-009） */
export function confirmAction(message) {
  return window.confirm(message);
}
