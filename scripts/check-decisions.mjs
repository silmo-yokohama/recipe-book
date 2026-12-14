// 仕様: docs/decisions/README.md#決まり
// 決定記録の置き場所、フロントマター、番号、一覧が食い違っていないかを確かめる。
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { listFiles } from "./check-doc-links.mjs";

const DECISIONS_DIR = "docs/decisions";
const INDEX_FILE = `${DECISIONS_DIR}/README.md`;
/** 分類のディレクトリ。README の一覧の見出しにも `spec/` のように同じ名前を書く */
export const CATEGORIES = ["spec", "tech", "ops", "process", "review"];
const STATUSES = new Set(["決定", "一部変更", "置き換え"]);
const KEYS = new Set(["status", "changed_by", "date"]);
const FILE_NAME = /^(\d{4})-[a-z0-9]+(?:-[a-z0-9]+)*\.md$/;
const NUMBER = /^\d{4}$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * 決定記録のフロントマターを読む。値は 1 行で書き、`#` から後ろは注釈として読まない。
 * changed_by は `["0014"]` のような JSON の配列で書く。
 * @param {string} text ファイルの中身
 * @returns {{ data: Record<string, unknown>, body: string } | { error: string }}
 */
export function parseFrontMatter(text) {
  const match = /^---\n([\s\S]*?)\n---\n/.exec(text);
  if (!match) return { error: "先頭にフロントマター（--- で囲んだ行）がありません" };
  /** @type {Record<string, unknown>} */
  const data = {};
  for (const raw of match[1].split("\n")) {
    const line = raw.replace(/\s+#.*$/, "").trim();
    if (line === "") continue;
    const pair = /^([a-z_]+):\s*(.*)$/.exec(line);
    if (!pair) return { error: `フロントマターの行が読めません: ${raw}` };
    const [, key, value] = pair;
    if (!KEYS.has(key)) return { error: `フロントマターに知らない項目があります: ${key}` };
    if (key in data) return { error: `フロントマターの ${key} が 2 回あります` };
    if (key === "changed_by") {
      try {
        data[key] = JSON.parse(value);
      } catch {
        return { error: `changed_by は ["0014"] のような配列で書きます: ${value}` };
      }
    } else {
      data[key] = value;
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
    const row = /^\|\s*\[(\d{4})\]\(([^)]+)\)\s*\|([^|]*)\|([^|]*)\|/.exec(line);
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
  const files = listFiles(root).filter((file) => file.startsWith(`${DECISIONS_DIR}/`));
  /** @type {Map<string, { file: string, category: string, title: string, status: string, changedBy: string[] | undefined }>} */
  const records = new Map();

  for (const file of files) {
    if (file === INDEX_FILE) continue;
    const parts = file.slice(DECISIONS_DIR.length + 1).split("/");
    if (parts.length !== 2) {
      problems.push(`${file} 決定記録は分類のディレクトリ（${CATEGORIES.join("、")}）に置きます`);
      continue;
    }
    const [category, name] = parts;
    if (!CATEGORIES.includes(category)) {
      problems.push(`${file} 知らない分類のディレクトリです（${CATEGORIES.join("、")} のどれか）`);
      continue;
    }
    const nameMatch = FILE_NAME.exec(name);
    if (!nameMatch) {
      problems.push(`${file} ファイル名は「4 けたの番号-英小文字とハイフン.md」にします`);
      continue;
    }
    const number = nameMatch[1];
    if (records.has(number)) {
      problems.push(`${file} 番号 ${number} が ${records.get(number).file} と重なっています`);
      continue;
    }

    const parsed = parseFrontMatter(readFileSync(path.join(root, file), "utf8"));
    if ("error" in parsed) {
      problems.push(`${file}:1 ${parsed.error}`);
      continue;
    }
    const { data, body } = parsed;
    const status = String(data.status ?? "");
    if (!STATUSES.has(status)) {
      problems.push(`${file}:1 status は ${[...STATUSES].join("、")} のどれかにします`);
    }
    if (typeof data.date !== "string" || !isValidDate(data.date)) {
      problems.push(`${file}:1 date は 2026-12-14 のような実在する日付にします`);
    }
    const changedBy = data.changed_by;
    if (status === "決定" && changedBy !== undefined) {
      problems.push(`${file}:1 status が 決定 のときは changed_by を書きません`);
    }
    if ((status === "一部変更" || status === "置き換え") && changedBy === undefined) {
      problems.push(
        `${file}:1 status が ${status} のときは changed_by に変えた記録の番号を書きます`,
      );
    }
    const validChangedBy =
      Array.isArray(changedBy) &&
      changedBy.length > 0 &&
      changedBy.every((item) => typeof item === "string" && NUMBER.test(item));
    if (changedBy !== undefined && !validChangedBy) {
      problems.push(`${file}:1 changed_by は ["0014"] のような、4 けたの番号の文字の配列にします`);
    }

    const title = /^# (\d{4})\. (.+)$/m.exec(body);
    if (!title || title[1] !== number) {
      problems.push(`${file} 最初の見出しは「# ${number}. 題」にします`);
    }
    records.set(number, {
      file,
      category,
      title: title?.[2].trim() ?? "",
      status,
      changedBy: validChangedBy ? changedBy : undefined,
    });
  }

  for (const [number, record] of records) {
    for (const other of record.changedBy ?? []) {
      if (!records.has(other)) {
        problems.push(`${record.file}:1 changed_by の ${other} の記録がありません`);
      } else if (other <= number) {
        problems.push(
          `${record.file}:1 changed_by には、この記録より後の番号を書きます（${other}）`,
        );
      }
    }
  }

  problems.push(...checkIndex(root, records));
  return problems;
}

/**
 * README の一覧が、記録のファイルと食い違っていないかを確かめる。
 * @param {string} root
 * @param {Map<string, { file: string, category: string, title: string, status: string, changedBy: string[] | undefined }>} records
 */
function checkIndex(root, records) {
  const problems = [];
  let text;
  try {
    text = readFileSync(path.join(root, INDEX_FILE), "utf8");
  } catch {
    return records.size > 0 ? [`${INDEX_FILE} 決定記録の一覧がありません`] : [];
  }
  const seen = new Set();
  for (const row of indexRowsOf(text)) {
    const at = `${INDEX_FILE}:${row.line}`;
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
    const expectedTarget = record.file.slice(DECISIONS_DIR.length + 1);
    if (row.target !== expectedTarget) {
      problems.push(`${at} ${row.number} のリンクは ${expectedTarget} にします`);
    }
    if (row.category !== record.category) {
      problems.push(`${at} ${row.number} は「${record.category}/」の見出しの表に置きます`);
    }
    if (row.title !== record.title) {
      problems.push(`${at} ${row.number} の題を記録の見出しと同じにします（${record.title}）`);
    }
    const expectedStatus = statusLabel(record.status, record.changedBy);
    if (row.status !== expectedStatus) {
      problems.push(
        `${at} ${row.number} の状態をフロントマターと同じにします（${expectedStatus}）`,
      );
    }
  }
  for (const [number, record] of records) {
    if (!seen.has(number)) problems.push(`${record.file} ${number} が一覧にありません`);
  }
  return problems;
}

/** @param {string} text YYYY-MM-DD */
function isValidDate(text) {
  if (!DATE.test(text)) return false;
  const date = new Date(`${text}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(text);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  // 引数がなければ、このファイルの 1 つ上（リポジトリの根）を確かめる
  const root = path.resolve(
    process.argv[2] ?? path.join(path.dirname(fileURLToPath(import.meta.url)), ".."),
  );
  const problems = checkDecisions(root);
  if (problems.length > 0) {
    console.error(`決定記録に ${problems.length} 件の問題があります。`);
    for (const problem of problems) console.error(`- ${problem}`);
    process.exit(1);
  }
  console.log("決定記録に問題はありません。");
}
