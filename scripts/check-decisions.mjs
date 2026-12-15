// 仕様: docs/decisions/README.md#決まり
// 決定記録の書き方の正本は、共通の決まり https://github.com/silmo-yokohama/ai-review/blob/v1/rules/docs.md#決定記録
// 決定記録が README の決まりと共通の書き方のとおりかを確かめる。
import { readFileSync } from "node:fs";
import path from "node:path";
import { listFiles } from "./lib/files.mjs";
import { runCheck } from "./lib/run-check.mjs";

const DECISIONS_DIR = "docs/decisions";
const INDEX_FILE = `${DECISIONS_DIR}/README.md`;
/** 分野のフォルダ。README の一覧の見出しにも `spec/` のように同じ名前を書く */
export const CATEGORIES = ["spec", "tech", "ops", "process", "review"];
/** フロントマターの項目。どれも 1 行で書き、すべて要る */
const KEY = { status: "状態", date: "日付", changes: "変えた記録" };
const KEYS = new Set(Object.values(KEY));
/** 記録の番号。4 けた */
const NUMBER = String.raw`\d{4}`;
const FILE_NAME = new RegExp(String.raw`^(${NUMBER})-[a-z0-9]+(?:-[a-z0-9]+)*\.md$`);
const TITLE = new RegExp(String.raw`^# (${NUMBER})\. (.+)$`);
const FIRST_HEADING = /^# .*$/m;
const INDEX_ROW = new RegExp(String.raw`^\|\s*\[(${NUMBER})\]\(([^)]+)\)\s*\|([^|]*)\|([^|]*)\|`);
/** 状態の語。一部変更と置き換えには、この記録を変えた新しい記録の番号を（）に書く */
const STATUS_WORD = { decided: "決定", partlyChanged: "一部変更", replaced: "置き換え" };
/** 状態の番号を囲む文字と、番号を区切る文字 */
const STATUS_OPEN = "（";
const STATUS_CLOSE = "）";
const STATUS_SEPARATOR = "、";
/**
 * 状態の文字を作る。知らせの例文に使い、STATUS と同じ形になる。
 * @param {string} word STATUS_WORD のどれか
 * @param {string[]} numbers この記録を変えた新しい記録の番号。決定なら空
 */
const statusText = (word, numbers = []) =>
  numbers.length === 0
    ? word
    : `${word}${STATUS_OPEN}${numbers.join(STATUS_SEPARATOR)}${STATUS_CLOSE}`;
/** @param {string} text 正規表現に埋め込む文字 */
const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const STATUS = new RegExp(
  String.raw`^(?:${escapeRegExp(STATUS_WORD.decided)}|(?:${escapeRegExp(STATUS_WORD.partlyChanged)}|${escapeRegExp(STATUS_WORD.replaced)})${escapeRegExp(STATUS_OPEN)}(${NUMBER}(?:${escapeRegExp(STATUS_SEPARATOR)}${NUMBER})*)${escapeRegExp(STATUS_CLOSE)})$`,
);
/** 変えた記録。なし、または、この記録が変えた古い記録の番号を区切り文字で並べる */
const NONE = "なし";
const CHANGES_SEPARATOR = ",";
const CHANGES = new RegExp(
  String.raw`^${NUMBER}(?:${escapeRegExp(CHANGES_SEPARATOR)}\s*${NUMBER})*$`,
);
const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** @typedef {"changedBy" | "changes"} RefName */

/**
 * @typedef {{
 *   file: string,
 *   relativePath: string,
 *   number: string,
 *   category: string,
 *   title: string | null,
 *   status: string | null,
 *   changedBy: string[] | null,
 *   changes: string[] | null,
 * }} DecisionRecord
 * file はリポジトリの根から、relativePath は docs/decisions/ からの道筋。
 * changedBy は状態に書いた、この記録を変えた新しい記録。changes は変えた記録に書いた、この記録が変えた古い記録。
 * title、status、changedBy、changes は、記録の側に問題があって決められないとき null にし、ほかの記録や一覧と比べない
 */

/**
 * 決定記録のフロントマターを読む。項目は「名前: 値」の 1 行で書く。
 * @param {string} text ファイルの中身
 * @returns {{ data: Record<string, string>, body: string } | { error: string }}
 */
export function parseFrontMatter(text) {
  const match = /^---\n([\s\S]*?)\n---\n/.exec(text);
  if (!match) return { error: "先頭にフロントマター（--- で囲んだ行）がありません" };
  /** @type {Record<string, string>} */
  const data = {};
  for (const raw of match[1].split("\n")) {
    const line = raw.trim();
    if (line === "") continue;
    const pair = /^([^\s:]+):\s*(.*)$/.exec(line);
    if (!pair) return { error: `フロントマターの行が読めません: ${raw}` };
    const [, key, value] = pair;
    if (!KEYS.has(key)) return { error: `フロントマターに知らない項目があります: ${key}` };
    if (key in data) return { error: `フロントマターの ${key} が 2 回あります` };
    data[key] = value.trim();
  }
  return { data, body: text.slice(match[0].length) };
}

/**
 * 状態から、この記録を変えた新しい記録の番号を読む。
 * @param {string} status
 * @returns {string[] | null} 決定なら空の配列。形が違えば null
 */
export function changedByOf(status) {
  const match = STATUS.exec(status);
  if (!match) return null;
  return match[1] ? match[1].split(STATUS_SEPARATOR) : [];
}

/**
 * 変えた記録から、この記録が変えた古い記録の番号を読む。
 * @param {string} changes
 * @returns {string[] | null} なしなら空の配列。形が違えば null
 */
export function changesOf(changes) {
  if (changes === NONE) return [];
  if (!CHANGES.test(changes)) return null;
  return changes.split(CHANGES_SEPARATOR).map((item) => item.trim());
}

/**
 * 番号でほかの記録を指す項目。同じつながりを、古い記録の状態と新しい記録の変えた記録の両側に書く。
 * 名前は DecisionRecord の項目の名前、back は向こう側で同じつながりを書く項目の名前。
 * newer は、この記録より後の番号を書くか（状態）、前の番号を書くか（変えた記録）。
 * list は番号の並べ方、replacement は今の値が番号のない語（決定、なし）のときに置き換える値。
 * @type {Record<RefName, { key: string, parse: (text: string) => string[] | null, newer: boolean, format: string, back: RefName, list: (numbers: string[]) => string, replacement: (numbers: string[]) => string }>}
 */
const REFS = {
  changedBy: {
    key: KEY.status,
    parse: changedByOf,
    newer: true,
    format: `${KEY.status} は ${[
      statusText(STATUS_WORD.decided),
      statusText(STATUS_WORD.partlyChanged, ["0014"]),
      statusText(STATUS_WORD.replaced, ["0014", "0017"]),
    ].join("、")} のどれかの形にします`,
    back: "changes",
    list: (numbers) => numbers.join(STATUS_SEPARATOR),
    replacement: (numbers) =>
      [STATUS_WORD.partlyChanged, STATUS_WORD.replaced]
        .map((word) => statusText(word, numbers))
        .join(" か "),
  },
  changes: {
    key: KEY.changes,
    parse: changesOf,
    newer: false,
    format: `${KEY.changes} は ${NONE} か、${["0003", "0007"].join(`${CHANGES_SEPARATOR} `)} のように「${CHANGES_SEPARATOR}」で区切った 4 けたの番号にします`,
    back: "changedBy",
    list: (numbers) => numbers.join(`${CHANGES_SEPARATOR} `),
    replacement: (numbers) => numbers.join(`${CHANGES_SEPARATOR} `),
  },
};

/**
 * 片側だけのつながりの直し方。今の値が番号のない語（決定、なし）なら語を置き換え、番号があれば書き足す。
 * 足りない番号はまとめて 1 件にする。別々に置き換えると、後の値が前の値を上書きするため。
 * @param {(typeof REFS)[RefName]} field 直す側の項目
 * @param {string[]} refs 直す側に今書いてある番号
 * @param {string[]} numbers 足りない番号
 */
function linkFix({ key, list, replacement }, refs, numbers) {
  return refs.length === 0
    ? `${key} を ${replacement(numbers)} にします`
    : `${key} に ${list(numbers)} を書きます`;
}

/** REFS を項目の名前と一緒に回すための一覧 */
const REF_ENTRIES = /** @type {[RefName, (typeof REFS)[RefName]][]} */ (Object.entries(REFS));

/**
 * README の一覧の行を読む。行は「| [番号](分野/ファイル名) | 題 | 状態 | 今の形 |」の形。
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

  problems.push(...checkLinks(records, located));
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
      problem: `${file} 決定記録は分野のフォルダ（${CATEGORIES.join("、")}）に置きます`,
    };
  }
  const [category, name] = parts;
  if (!CATEGORIES.includes(category)) {
    return {
      problem: `${file} 知らない分野のフォルダです（${CATEGORIES.join("、")} のどれか）`,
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
 * @param {{ data: Record<string, string>, body: string }} parsed
 */
function checkFields(file, number, { data, body }) {
  const problems = [];
  for (const key of KEYS) {
    if (!(key in data)) problems.push(`${file}:1 フロントマターに ${key} がありません`);
  }
  const date = data[KEY.date];
  if (date !== undefined && !isValidDate(date)) {
    problems.push(`${file}:1 ${KEY.date} は 2026-12-14 のような実在する日付にします`);
  }
  /** @type {Record<RefName, string[] | null>} */
  const refs = { changedBy: null, changes: null };
  for (const [name, field] of REF_ENTRIES) {
    const result = readRefs(file, number, field, data[field.key]);
    problems.push(...result.problems);
    refs[name] = result.value;
  }
  const title = TITLE.exec(FIRST_HEADING.exec(body)?.[0] ?? "");
  if (!title || title[1] !== number) {
    problems.push(`${file} 最初の見出しは「# ${number}. 題」にします`);
  }
  return {
    problems,
    record: {
      title: title ? title[2].trim() : null,
      // 状態の形が誤っていれば、一覧の状態とは比べない
      status: refs.changedBy ? data[KEY.status] : null,
      ...refs,
    },
  };
}

/**
 * 状態か変えた記録の番号を読み、形、重なり、前後を確かめる。
 * 状態にはこの記録より後の番号を、変えた記録には前の番号を書く。
 * @param {string} file
 * @param {string} number この記録の番号
 * @param {(typeof REFS)[RefName]} field
 * @param {string | undefined} text フロントマターの値。ないときは何も確かめない（ないことは別に知らせる）
 * @returns {{ problems: string[], value: string[] | null }} value は問題がないときだけの番号の配列
 */
function readRefs(file, number, { key, parse, newer, format }, text) {
  if (text === undefined) return { problems: [], value: null };
  const numbers = parse(text);
  if (numbers === null) return { problems: [`${file}:1 ${format}`], value: null };
  const problems = [];
  if (new Set(numbers).size !== numbers.length) {
    problems.push(`${file}:1 ${key} に同じ番号が重なっています`);
  }
  for (const other of numbers) {
    if (newer ? other <= number : other >= number) {
      problems.push(
        `${file}:1 ${key} には、この記録より${newer ? "後" : "前"}の番号を書きます（${other}）`,
      );
    }
  }
  return { problems, value: problems.length === 0 ? numbers : null };
}

/**
 * 状態と変えた記録が指す記録があるか、両側の書き方が合っているかを確かめる。
 * 古い記録の状態が新しい記録を指していれば、新しい記録の変えた記録も古い記録を指す。逆も同じ。
 * @param {Map<string, DecisionRecord>} records
 * @param {Map<string, string>} located 置き場所を確かめた記録のファイル（番号ごと）。中身を読めなかったものも含む
 */
function checkLinks(records, located) {
  /** @type {(string | { file: string, back: RefName, refs: string[], key: string, other: string, numbers: string[] })[]} */
  const problems = [];
  /** 同じ記録の同じ項目への知らせを 1 件にまとめるための置き場（最初に見つけた位置に出す） */
  const missing = new Map();
  for (const [number, record] of records) {
    for (const [name, { key, back }] of REF_ENTRIES) {
      for (const other of record[name] ?? []) {
        if (!located.has(other)) {
          problems.push(`${record.file}:1 ${key} の ${other} の記録がありません`);
          continue;
        }
        // 向こうの記録が読めないか、向こうの項目の形が誤っていれば、そちらの知らせに任せる
        const theirs = records.get(other);
        const backRefs = theirs?.[back];
        if (theirs && backRefs && !backRefs.includes(number)) {
          const id = `${other} ${back}`;
          const found = missing.get(id);
          if (found) {
            found.numbers.push(number);
          } else {
            const entry = {
              file: theirs.file,
              back,
              refs: backRefs,
              key,
              other,
              numbers: [number],
            };
            missing.set(id, entry);
            problems.push(entry);
          }
        }
      }
    }
  }
  return problems.map((problem) =>
    typeof problem === "string"
      ? problem
      : `${problem.file}:1 ${linkFix(REFS[problem.back], problem.refs, problem.numbers)}` +
        `（${problem.numbers.join("、")} の ${problem.key} が ${problem.other} を指しています）`,
  );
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
    if (record.status !== null && row.status !== record.status) {
      problems.push(`${at} ${row.number} の状態をフロントマターと同じにします（${record.status}）`);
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

runCheck(import.meta.url, checkDecisions, "決定記録");
