#!/usr/bin/env node
// Issue そのものの Status（GitHub の Issue statuses。public preview）を、節目の値に進める。
// spec-loop（In progress）と impl-loop（In review）が共有する（008 の FR-711、research.md の R706）。
//
//   node .claude/skills/spec-loop/issue-status.mjs <Issue 番号> "<目標の名前>"
//
// 標準出力に 1 行の JSON を出す（008 の data-model.md の 4）。終了コードは引数の誤りのときだけ 2、
// それ以外（changed・skipped・failed）は 0。ループを止めないため（FR-706）。書き込みは 1 回だけ試す。
// ID はどこにも書かない。毎回、名前と番号から引く（FR-705）。

import { execFileSync } from 'node:child_process';
import { realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

/** 名前を比べるための形: 前後の空白を除き、小文字にする（R703）。 */
export function normalizeName(name) {
  return String(name ?? '').trim().toLowerCase();
}

/**
 * Status を変えるかを決める純粋関数（008 の data-model.md の 3、contracts/issue-status-script.md の判定の表）。
 * @param {{ statuses: {id: string, name: string, open: boolean}[] | null,
 *           issue: { open: boolean, status: string | null, canSet: boolean } }} snapshot
 * @param {string} target 目標の名前（In progress・In review）
 * @returns {{action: 'change', statusId: string, from: string | null, to: string}
 *         | {action: 'skip', reason: string, from: string | null}}
 */
export function decideStatusChange(snapshot, target) {
  const from = snapshot.issue.status ?? null;
  const skip = (reason) => ({ action: 'skip', reason, from });

  if (!Array.isArray(snapshot.statuses) || snapshot.statuses.length === 0) return skip('unavailable');
  if (!snapshot.issue.open) return skip('closed');
  if (!snapshot.issue.canSet) return skip('no-permission');

  // 前後は、開いた Issue の選択肢を表示の順に並べて比べる。閉じた Issue の選択肢は付けない（R704、FR-709）
  const open = snapshot.statuses.filter((s) => s.open);
  const wanted = normalizeName(target);
  const targetIndex = open.findIndex((s) => normalizeName(s.name) === wanted);
  if (targetIndex === -1) return skip('no-option');

  const currentIndex = from === null ? -1 : open.findIndex((s) => normalizeName(s.name) === normalizeName(from));
  if (currentIndex === targetIndex) return skip('already');
  if (currentIndex > targetIndex) return skip('not-forward');

  const to = open[targetIndex];
  return { action: 'change', statusId: to.id, from, to: to.name };
}

const SKIP_MESSAGES = {
  unavailable: () => 'このリポジトリでは Issue の Status が使えないので、変えなかった',
  closed: () => 'Issue が閉じているので、変えなかった',
  'no-permission': () => '今のトークンでは Issue の Status を変えられないので、変えなかった',
  'no-option': (target) => `開いた Issue の Status に「${target}」の選択肢が無いので、変えなかった`,
  already: (target) => `すでに「${target}」なので、変えなかった`,
  'not-forward': (target, from) => `今の「${from}」は「${target}」より先なので、後戻りさせなかった`,
};

/** 飛ばした理由の、記録と報告に使う日本語の 1 文（008 の data-model.md の 4 の message）。 */
export function skipMessage(reason, target, from) {
  const m = SKIP_MESSAGES[reason];
  return m ? m(String(target ?? '').trim(), from) : `変えなかった（${reason}）`;
}

// ここから下は、直接動かしたときだけ使う（gh を呼ぶ部分）

const HINT =
  '権限を足すには `gh auth refresh -h github.com -s repo` を動かす（fine-grained のトークンなら、このリポジトリの Issues を Read and write にする）';

const READ_QUERY = `query($owner: String!, $name: String!, $number: Int!) {
  repository(owner: $owner, name: $name) {
    planningStatuses(first: 50) { nodes { id name category { state } } }
    issue(number: $number) { id state status { name } viewerCanSetStatus }
  }
}`;

const WRITE_MUTATION = `mutation($issueId: ID!, $statusId: ID!) {
  setIssueStatus(input: { issueId: $issueId, statusId: $statusId }) { issue { status { name } } }
}`;

function gh(args) {
  return execFileSync('gh', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
}

// エラーの要点。gh の標準エラーを優先し、無ければメッセージを使う（execFileSync のメッセージはコマンド行を含むので、
// その行は落とす）。Node ID（`I_...`・`IS_...` など）は記録に残さない（FR-705）
function errorText(err) {
  const stderr = String(err?.stderr ?? '').trim();
  const message = String(err?.message ?? '').replace(/^Command failed:.*$/m, '').trim();
  const text = stderr || message || 'エラーの内容が分からない';
  return text.replace(/\b[A-Z]{1,6}_[A-Za-z0-9_-]{4,}\b/g, '<id>').replace(/\s+/g, ' ').trim().slice(0, 300);
}

function isPermissionError(text) {
  return /INSUFFICIENT_SCOPES|FORBIDDEN|Resource not accessible|must have .*permission|not have permission/i.test(text);
}

function graphql(query, vars) {
  const args = ['api', 'graphql', '-f', `query=${query}`];
  for (const [key, value] of Object.entries(vars)) {
    args.push(typeof value === 'number' ? '-F' : '-f', `${key}=${value}`);
  }
  let out;
  try {
    out = JSON.parse(gh(args));
  } catch (err) {
    // GraphQL のエラーでは gh が 0 以外で終わるが、標準出力に応答の JSON を出す。読めればそれを使う
    try {
      out = JSON.parse(err.stdout);
    } catch {
      throw err;
    }
    if (!out?.errors?.length) throw err;
  }
  if (out.errors?.length) {
    const e = new Error(out.errors.map((x) => `${x.type ?? ''} ${x.message}`).join('; '));
    e.graphqlErrors = out.errors;
    e.data = out.data;
    throw e;
  }
  return out.data;
}

function run(number, target) {
  const result = { issue: number, result: 'failed', reason: null, message: '', from: null, to: null, hint: null };
  let repo;
  try {
    const [owner, name] = gh(['repo', 'view', '--json', 'owner,name', '--jq', '.owner.login + "/" + .name'])
      .trim()
      .split('/');
    let data;
    try {
      data = graphql(READ_QUERY, { owner, name, number });
    } catch (err) {
      // Issue が無いときは、GraphQL が NOT_FOUND のエラーを返す
      if (err.graphqlErrors?.some((x) => x.type === 'NOT_FOUND') && !err.data?.repository?.issue) {
        return { ...result, reason: 'not-found', message: `Issue #${number} が見つからなかった` };
      }
      throw err;
    }
    repo = data.repository;
  } catch (err) {
    const text = errorText(err);
    if (isPermissionError(text)) {
      return { ...result, reason: 'no-permission', message: `Status を読めなかった: ${text}`, hint: HINT };
    }
    return { ...result, reason: 'error', message: `Status を読めなかった: ${text}` };
  }

  if (!repo?.issue) return { ...result, reason: 'not-found', message: `Issue #${number} が見つからなかった` };

  const snapshot = {
    statuses: repo.planningStatuses?.nodes?.map((s) => ({ id: s.id, name: s.name, open: s.category?.state === 'OPEN' })) ?? null,
    issue: {
      id: repo.issue.id,
      open: repo.issue.state === 'OPEN',
      status: repo.issue.status?.name ?? null,
      canSet: repo.issue.viewerCanSetStatus === true,
    },
  };
  const decision = decideStatusChange(snapshot, target);
  result.from = decision.from;

  if (decision.action === 'skip') {
    return {
      ...result,
      result: 'skipped',
      reason: decision.reason,
      message: skipMessage(decision.reason, target, decision.from),
      hint: decision.reason === 'no-permission' ? HINT : null,
    };
  }

  try {
    graphql(WRITE_MUTATION, { issueId: snapshot.issue.id, statusId: decision.statusId });
  } catch (err) {
    const text = errorText(err);
    if (isPermissionError(text)) {
      return { ...result, reason: 'no-permission', message: `Status を変えられなかった: ${text}`, hint: HINT };
    }
    return { ...result, reason: 'error', message: `Status を変えられなかった: ${text}` };
  }
  return {
    ...result,
    result: 'changed',
    message: `${decision.from ?? '未設定'} → ${decision.to}`,
    to: decision.to,
  };
}

function main(argv) {
  const [rawNumber, target] = argv;
  const number = Number(String(rawNumber ?? '').replace(/^#/, ''));
  if (!Number.isInteger(number) || number <= 0 || !target || !target.trim()) {
    process.stderr.write('使い方: node .claude/skills/spec-loop/issue-status.mjs <Issue 番号> "<目標の名前>"\n');
    return 2;
  }
  process.stdout.write(`${JSON.stringify(run(number, target))}\n`);
  return 0;
}

const isDirectRun = (() => {
  try {
    return process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
})();

if (isDirectRun) process.exitCode = main(process.argv.slice(2));
