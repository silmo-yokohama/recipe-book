// 仕様: docs/decisions/README.md#決まり
// 決定記録の置き場所、フロントマター、番号、一覧が食い違っていないかを確かめる。
import { readFileSync } from "node:fs";
import path from "node:path";
import { listFiles } from "./lib/files.mjs";
import { runCheck } from "./lib/run-check.mjs";

const DECISIONS_DIR = "docs/decisions";
const INDEX_FILE = `${DECISIONS_DIR}/README.md`;
/** 分類のディレクトリ。README の一覧の見出しにも `spec/` のように同じ名前を書く */
export const CATEGORIES = ["spec", "tech", "ops", "process", "review"];
/** 記録の状態。一部変更と置き換えには changed_by が要る */
const STATUS = { decided: "決定", partlyChanged: "一部変更", replaced: "置き換え" };
const STATUSES = new Set(Object.values(STATUS));
const KEYS = new Set(["status", "changed_by", "date"]);
/** 記録の番号。4 けた */
const NUMBER = String.raw`\d{4}`;
const FILE_NAME = new RegExp(String.raw`^(${NUMBER})-[a-z0-9]+(?:-[a-z0-9]+)*\.md$`);
const TITLE = new RegExp(String.raw`^# (${NUMBER})\. (.+)$`);
const FIRST_HEADING = /^# .*$/m;
const INDEX_ROW = new RegExp(String.raw`^\|\s*\[(${NUMBER})\]\(([^)]+)\)\s*\|([^|]*)\|([^|]*)\|`);
const ONLY_NUMBER = new RegExp(`^${NUMBER}$`);
const DATE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * @typedef {{
 *   file: string,
 *   relativePath: string,
 *   number: string,
 *   category: string,
 *   title: string | null,
 *   statusLabel: string | null,
 *   changedBy: string[] | undefined,
 * }} DecisionRecord
 * file はリポジトリの根から、relativePath は docs/decisions/ からの道筋。
 * title と statusLabel は、記録の側に問題があって決められないとき null にし、一覧のその欄は確かめない
 */

/**
 * 決定記録のフロントマターを読む。値は 1 行で書き、行頭か空白のあとの `#` から後ろは注釈として読まない。
 * changed_by は `["0014"]` のような JSON の配列で書く。Prettier が長い配列を複数行に折ったものも読む。
 * @param {string} text ファイルの中身
 * @returns {{ data: Record<string, unknown>, body: string } | { error: string }}
 */
export function parseFrontMatter(text) {
  const match = /^---\n([\s\S]*?)\n---\n/.exec(text);
  if (!match) return { error: "先頭にフロントマター（--- で囲んだ行）がありません" };
  /** @type {Record<string, unknown>} */
  const data = {};
  const lines = match[1].split("\n");
  for (let index = 0; index < lines.length; index++) {
    const raw = lines[index];
    const line = withoutComment(raw);
    if (line === "") continue;
    const pair = /^([a-z_]+):\s*(.*)$/.exec(line);
    if (!pair) return { error: `フロントマターの行が読めません: ${raw}` };
    const [, key] = pair;
    let value = pair[2];
    if (!KEYS.has(key)) return { error: `フロントマターに知らない項目があります: ${key}` };
    if (key in data) return { error: `フロントマターの ${key} が 2 回あります` };
    if (key !== "changed_by") {
      data[key] = value;
      continue;
    }
    // 折られた配列は、] の行までをつなぐ
    if (value === "" || (value.startsWith("[") && !value.endsWith("]"))) {
      while (!value.endsWith("]") && index + 1 < lines.length) {
        value += withoutComment(lines[++index]);
      }
    }
    try {
      data[key] = JSON.parse(value.replace(/,\s*]$/, "]"));
    } catch {
      return { error: `changed_by は ["0014"] のような配列で書きます: ${value}` };
    }
  }
  return { data, body: text.slice(match[0].length) };
}

/**
 * 一覧の「状態」の欄に書く文字。例: 一部変更（0014、0017）
 * @param {string} status
 * @param {string[] | undefined} changedBy
 */
export function statusLabel(status, changedBy) {
  return changedBy && changedBy.length > 0 ? `${status}（${changedBy.join("、")}）` : status;
}

/**
 * README の一覧の行を読む。行は「| [番号](分類/ファイル名) | 題 | 状態 | 今の形 |」の形。
 * @param {string} text README の中身
 * @returns {{ number: string, target: string, title: string, status: string, category: string | null, line: number }[]}
 */
export function indexRowsOf(text) {
  const rows = [];
  let category = null;
  text.split("\n").forEach((line, index) => {
    const heading = /^###\s.*`([a-z]+)\/`/.exec(line);
    if (heading) category = heading[1];
    else if (/^#{1,3}\s/.test(line)) category = null;
    const row = INDEX_ROW.exec(line);
    if (row) {
      rows.push({
        number: row[1],
        target: row[2],
        title: row[3].trim(),
        status: row[4].trim(),
        category,
        line: index + 1,
      });
    }
  });
  return rows;
}

/**
 * リポジトリの決定記録を確かめ、見つかった問題を「ファイル:行 内容」の形で返す。
 * @param {string} root リポジトリの根
 */
export function checkDecisions(root) {
  const problems = [];
  /** @type {Map<string, DecisionRecord>} */
  const records = new Map();
  /** 置き場所と番号を確かめた記録のファイル（番号ごと）。中身を読めなかったものも含む */
  const located = new Map();

  for (const file of listFiles(root)) {
    if (!file.startsWith(`${DECISIONS_DIR}/`) || file === INDEX_FILE) continue;
    const place = locateRecord(file, located);
    if ("problem" in place) {
      problems.push(place.problem);
      continue;
    }
    located.set(place.number, file);
    const parsed = parseFrontMatter(readFileSync(path.join(root, file), "utf8"));
    if ("error" in parsed) {
      problems.push(`${file}:1 ${parsed.error}`);
      continue;
    }
    const fields = checkFields(file, place.number, parsed);
    problems.push(...fields.problems);
    records.set(place.number, { ...place, ...fields.record });
  }

  problems.push(...checkChangedByRefs(records, located));
  problems.push(...checkIndex(root, records, located));
  return problems;
}

/**
 * 記録の置き場所、ファイル名、番号の重なりを確かめる。
 * @param {string} file
 * @param {Map<string, string>} located ここまでに置き場所を確かめた記録のファイル（番号ごと）
 * @returns {{ problem: string } | { file: string, relativePath: string, number: string, category: string }}
 */
function locateRecord(file, located) {
  const relativePath = file.slice(DECISIONS_DIR.length + 1);
  const parts = relativePath.split("/");
  if (parts.length !== 2) {
    return {
      problem: `${file} 決定記録は分類のディレクトリ（${CATEGORIES.join("、")}）に置きます`,
    };
  }
  const [category, name] = parts;
  if (!CATEGORIES.includes(category)) {
    return {
      problem: `${file} 知らない分類のディレクトリです（${CATEGORIES.join("、")} のどれか）`,
    };
  }
  const nameMatch = FILE_NAME.exec(name);
  if (!nameMatch) {
    return { problem: `${file} ファイル名は「4 けたの番号-英小文字とハイフン.md」にします` };
  }
  const number = nameMatch[1];
  const same = located.get(number);
  if (same) return { problem: `${file} 番号 ${number} が ${same} と重なっています` };
  return { file, relativePath, number, category };
}

/**
 * フロントマターの項目と、最初の見出しを確かめる。
 * @param {string} file
 * @param {string} number
 * @param {{ data: Record<string, unknown>, body: string }} parsed
 */
function checkFields(file, number, { data, body }) {
  const problems = [];
  const status = String(data.status ?? "");
  const validStatus = STATUSES.has(status);
  if (!validStatus) {
    problems.push(`${file}:1 status は ${[...STATUSES].join("、")} のどれかにします`);
  }
  if (typeof data.date !== "string" || !isValidDate(data.date)) {
    problems.push(`${file}:1 date は 2026-12-14 のような実在する日付にします`);
  }
  const changedBy = checkChangedBy(file, status, data.changed_by);
  problems.push(...changedBy.problems);
  const title = TITLE.exec(FIRST_HEADING.exec(body)?.[0] ?? "");
  if (!title || title[1] !== number) {
    problems.push(`${file} 最初の見出しは「# ${number}. 題」にします`);
  }
  return {
    problems,
    record: {
      title: title ? title[2].trim() : null,
      statusLabel: validStatus && changedBy.ok ? statusLabel(status, changedBy.value) : null,
      changedBy: changedBy.value,
    },
  };
}

/**
 * changed_by の形と、status との組み合わせを確かめる。
 * @param {string} file
 * @param {string} status
 * @param {unknown} changedBy
 * @returns {{ problems: string[], ok: boolean, value: string[] | undefined }}
 *   value は形の正しい、重なりのない番号の配列。ok は status との組み合わせまで正しいとき true
 */
function checkChangedBy(file, status, changedBy) {
  const problems = [];
  if (status === STATUS.decided && changedBy !== undefined) {
    problems.push(`${file}:1 status が ${STATUS.decided} のときは changed_by を書きません`);
  }
  if ((status === STATUS.partlyChanged || status === STATUS.replaced) && changedBy === undefined) {
    problems.push(`${file}:1 status が ${status} のときは changed_by に変えた記録の番号を書きます`);
  }
  const wellFormed =
    Array.isArray(changedBy) &&
    changedBy.length > 0 &&
    changedBy.every((item) => typeof item === "string" && ONLY_NUMBER.test(item));
  if (changedBy !== undefined && !wellFormed) {
    problems.push(`${file}:1 changed_by は ["0014"] のような、4 けたの番号の文字の配列にします`);
  }
  const unique = wellFormed && new Set(changedBy).size === changedBy.length;
  if (wellFormed && !unique) {
    problems.push(`${file}:1 changed_by に同じ番号が重なっています`);
  }
  return {
    problems,
    ok: problems.length === 0,
    value: unique ? /** @type {string[]} */ (changedBy) : undefined,
  };
}

/**
 * changed_by が、この記録より後の、ある記録を指しているかを確かめる。
 * @param {Map<string, DecisionRecord>} records
 * @param {Map<string, string>} located 置き場所を確かめた記録のファイル（番号ごと）。中身を読めなかったものも含む
 */
function checkChangedByRefs(records, located) {
  const problems = [];
  for (const [number, record] of records) {
    for (const other of record.changedBy ?? []) {
      if (!located.has(other)) {
        problems.push(`${record.file}:1 changed_by の ${other} の記録がありません`);
      } else if (other <= number) {
        problems.push(
          `${record.file}:1 changed_by には、この記録より後の番号を書きます（${other}）`,
        );
      }
    }
  }
  return problems;
}

/**
 * README の一覧が、記録のファイルと食い違っていないかを確かめる。
 * @param {string} root
 * @param {Map<string, DecisionRecord>} records
 * @param {Map<string, string>} located 置き場所を確かめた記録のファイル（番号ごと）。中身を読めなかった記録の行は確かめない
 */
function checkIndex(root, records, located) {
  let text;
  try {
    text = readFileSync(path.join(root, INDEX_FILE), "utf8");
  } catch {
    return records.size > 0 ? [`${INDEX_FILE} 決定記録の一覧がありません`] : [];
  }
  const problems = [];
  const seen = new Set();
  for (const row of indexRowsOf(text)) {
    const at = `${INDEX_FILE}:${row.line}`;
    if (located.has(row.number) && !records.has(row.number)) continue;
    const record = records.get(row.number);
    if (!record) {
      problems.push(`${at} ${row.number} の記録がありません`);
      continue;
    }
    if (seen.has(row.number)) {
      problems.push(`${at} ${row.number} が一覧に 2 回あります`);
      continue;
    }
    seen.add(row.number);
    if (row.target !== record.relativePath) {
      problems.push(`${at} ${row.number} のリンクは ${record.relativePath} にします`);
    }
    if (row.category !== record.category) {
      problems.push(`${at} ${row.number} は「${record.category}/」の見出しの表に置きます`);
    }
    if (record.title !== null && row.title !== record.title) {
      problems.push(`${at} ${row.number} の題を記録の見出しと同じにします（${record.title}）`);
    }
    if (record.statusLabel !== null && row.status !== record.statusLabel) {
      problems.push(
        `${at} ${row.number} の状態をフロントマターと同じにします（${record.statusLabel}）`,
      );
    }
  }
  for (const [number, record] of records) {
    if (!seen.has(number)) problems.push(`${record.file} ${number} が一覧にありません`);
  }
  return problems;
}

/** 行から `#` の注釈を外す。行頭か空白のあとの # から後ろを外し、値の中の前に空白のない # は残す */
function withoutComment(line) {
  return line.replace(/(?:^|\s+)#.*$/, "").trim();
}

/** @param {string} text YYYY-MM-DD */
function isValidDate(text) {
  if (!DATE.test(text)) return false;
  const date = new Date(`${text}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(text);
}

runCheck(import.meta.url, checkDecisions, "決定記録");
