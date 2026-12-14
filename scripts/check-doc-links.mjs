// 仕様: docs/README.md#コードと文書の行き来
// 文書の中のリンクと、コードの「仕様:」の行が指す先が実在するかを確かめる。
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/** 見ないフォルダ（根からの道筋）。archive は記録として残すだけで、中のリンクは当時のままにする */
const IGNORED_PATHS = ["docs/archive"];
/** git の外でたどるときに、どの深さでも見ないフォルダ。git の中では .gitignore が決める */
const IGNORED_NAMES_OUTSIDE_GIT = new Set([".git", "node_modules"]);

/** 「仕様:」の行を探すファイル */
const SPEC_REF_EXTENSIONS = new Set([
  ".ts",
  ".tsx",
  ".mts",
  ".cts",
  ".js",
  ".mjs",
  ".cjs",
  ".css",
  ".sql",
  ".yml",
  ".yaml",
]);

/**
 * 語の境目で囲んだ _強調_ と __強調__。snake_case のような語の中の _ は強調ではない。
 * 強調の中に語の中の _ があってもよい（_b_c_ は b_c の強調）
 */
const UNDERSCORE_EMPHASIS = /(^|[^\p{L}\p{N}_])(_{1,2})(\S.*?)(?<=\S)\2(?=$|[^\p{L}\p{N}_])/gu;

/**
 * GitHub と同じ規則で、見出しから節のアンカーを作る。GitHub は表示された文字から作るので、
 * リンク、コード、強調（* と _）の記号を外してから作る。
 * @param {string} heading 見出しの文字（先頭の # は除いたもの）
 */
export function slugify(heading) {
  const text = heading
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    // インラインコードの中の _ は強調ではないので、コードの外だけで外す（split の奇数番目がコード）
    .split(/(`+[^`]*?`+)/)
    .map((part, index) => (index % 2 === 1 ? part : part.replace(UNDERSCORE_EMPHASIS, "$1$3")))
    .join("")
    .replace(/[`*]/g, "")
    .trim()
    .toLowerCase();
  return text.replace(/[^\p{L}\p{M}\p{N}\p{Pc} -]/gu, "").replace(/ /g, "-");
}

/**
 * Markdown のコードブロックを空行に置き換える。行の数は変えない。
 * @param {string} markdown
 */
export function stripFences(markdown) {
  let fence = null;
  return markdown
    .split("\n")
    .map((line) => {
      const match = line.match(/^\s*(```+|~~~+)/);
      if (fence) {
        if (match && match[1][0] === fence[0] && match[1].length >= fence.length) fence = null;
        return "";
      }
      if (match) {
        fence = match[1];
        return "";
      }
      return line;
    })
    .join("\n");
}

/**
 * Markdown のコードブロックとインラインのコードを消す。中のリンクは数えない。
 * @param {string} markdown
 */
export function stripCode(markdown) {
  return stripFences(markdown)
    .split("\n")
    .map((line) => line.replace(/(`+)[^`]*?\1/g, ""))
    .join("\n");
}

/**
 * Markdown の見出しから、その文書にあるアンカーの一覧を作る。同じ見出しには -1、-2 が付く。
 * 見出しの中のインラインコードは、GitHub と同じく記号だけ外して中身を残す（slugify が外す）。
 * @param {string} markdown
 */
export function anchorsOf(markdown) {
  const anchors = new Set();
  const counts = new Map();
  for (const line of stripFences(markdown).split("\n")) {
    const match = line.match(/^#{1,6}\s+(.*?)\s*#*\s*$/);
    if (!match) continue;
    const base = slugify(match[1]);
    const count = counts.get(base) ?? 0;
    counts.set(base, count + 1);
    anchors.add(count === 0 ? base : `${base}-${count}`);
  }
  return anchors;
}

/** インラインのリンク。先は <...> で囲んでもよい。題は "..."、'...'、(...) のどれか */
const INLINE_LINK = /!?\[[^\]]*\]\(\s*(<[^>]*>|[^)\s]+)(?:\s+(?:"[^"]*"|'[^']*'|\([^)]*\)))?\s*\)/g;
/** 参照の形のリンクの定義（[名前]: 先）。[^1]: で始まる脚注の定義は外す */
const LINK_DEFINITION = /^ {0,3}\[(?!\^)[^\]]+\]:\s*(<[^>]*>|\S+)/;

/**
 * Markdown の中の、リポジトリの中を指すリンクを取り出す。インラインの形と、参照の形の定義を見る。
 * 先の道筋に括弧を含むリンク（`a(1).md`）は扱わない。
 * @param {string} markdown
 * @returns {{ target: string, line: number }[]}
 */
export function linksOf(markdown) {
  const links = [];
  stripCode(markdown)
    .split("\n")
    .forEach((line, index) => {
      const definition = line.match(LINK_DEFINITION);
      const targets = definition
        ? [definition[1]]
        : [...line.matchAll(INLINE_LINK)].map((match) => match[1]);
      for (const raw of targets) {
        const target = raw.replace(/^<(.*)>$/, "$1");
        if (target === "" || /^[a-z][a-z0-9+.-]*:/i.test(target)) continue;
        links.push({ target, line: index + 1 });
      }
    });
  return links;
}

/**
 * コードの中の「仕様:」の行が指す先を取り出す。コメントだけの行を見る。指す先はリポジトリの根からの道筋。
 * 行コメント、ブロックコメント、JSX の中のコメント、#、-- と、全角のコロン（仕様：）も受ける。
 * @param {string} source
 * @returns {{ target: string, line: number }[]}
 */
export function specRefsOf(source) {
  const refs = [];
  source.split("\n").forEach((line, index) => {
    const match = line.match(/^\s*(?:\/\/|\{?\/\*|#|--)\s*仕様[:：]\s*(\S+)/);
    if (!match) return;
    const target = match[1].replace(/\*\/\}?$/, "");
    if (target !== "") refs.push({ target, line: index + 1 });
  });
  return refs;
}

/**
 * 1 つのリンクが指す先を確かめ、問題があればその説明を返す。
 * @param {string} root リポジトリの根
 * @param {string} fromFile リンクがあるファイル（根からの道筋）
 * @param {string} target リンクの先
 * @param {"relative" | "root"} base 相対の基準。文書のリンクはファイルの場所、「仕様:」は根。/ で始まるリンクは根
 * @param {(file: string) => Set<string>} getAnchors
 * @returns {string | null}
 */
export function problemOf(root, fromFile, target, base, getAnchors) {
  const [rawPath, rawAnchor] = splitOnce(target, "#");
  const relPath = safeDecode(rawPath);
  const anchor = rawAnchor === undefined ? undefined : safeDecode(rawAnchor);
  const fromRoot = base === "root" || relPath.startsWith("/");
  const fromDir = fromRoot ? "" : path.posix.dirname(fromFile);
  const resolved =
    relPath === ""
      ? fromFile
      : path.posix.normalize(path.posix.join(fromDir, relPath.replace(/^\/+/, "")));

  if (resolved.startsWith("..")) return `リポジトリの外を指している: ${target}`;
  const absolute = path.join(root, resolved);
  if (!existsSync(absolute)) return `指す先がない: ${target}`;
  if (anchor === undefined || anchor === "") return null;
  if (statSync(absolute).isDirectory() || !resolved.endsWith(".md")) {
    return `Markdown 以外に節を指定している: ${target}`;
  }
  if (!getAnchors(resolved).has(anchor)) return `節がない: ${target}`;
  return null;
}

/**
 * リポジトリ全体を確かめ、問題の一覧を返す。
 * @param {string} root
 * @returns {string[]}
 */
export function checkRepository(root) {
  const files = listFiles(root);
  const anchorCache = new Map();
  const getAnchors = (file) => {
    if (!anchorCache.has(file)) {
      anchorCache.set(file, anchorsOf(readFileSync(path.join(root, file), "utf8")));
    }
    return anchorCache.get(file);
  };

  const problems = [];
  for (const file of files) {
    const extension = path.posix.extname(file);
    if (extension === ".md") {
      const text = readFileSync(path.join(root, file), "utf8");
      anchorCache.set(file, anchorsOf(text));
      for (const { target, line } of linksOf(text)) {
        const problem = problemOf(root, file, target, "relative", getAnchors);
        if (problem) problems.push(`${file}:${line} ${problem}`);
      }
    } else if (SPEC_REF_EXTENSIONS.has(extension)) {
      const text = readFileSync(path.join(root, file), "utf8");
      for (const { target, line } of specRefsOf(text)) {
        const problem = problemOf(root, file, target, "root", getAnchors);
        if (problem) problems.push(`${file}:${line} 仕様: の${problem}`);
      }
    }
  }
  return problems;
}

/**
 * 確かめるファイルの一覧（根からの道筋）。git の中では、git が管理するファイルとまだ足していないファイルを
 * .gitignore に従って集める。git の外（テストの一時フォルダなど）では、フォルダをたどる。
 * @param {string} root
 */
export function listFiles(root) {
  const files = gitFiles(root) ?? walkFiles(root);
  return files
    .filter((file) => !IGNORED_PATHS.some((ignored) => file.startsWith(`${ignored}/`)))
    .sort();
}

/** @param {string} root @returns {string[] | null} git の中でなければ null */
function gitFiles(root) {
  const result = spawnSync(
    "git",
    ["-C", root, "ls-files", "-z", "--cached", "--others", "--exclude-standard"],
    { encoding: "utf8" },
  );
  if (result.status !== 0) return null;
  // 消したがまだコミットしていないファイルは --cached に残るので外す
  return result.stdout
    .split("\0")
    .filter((file) => file !== "" && existsSync(path.join(root, file)));
}

/** @param {string} root */
function walkFiles(root) {
  const result = [];
  const walk = (dir) => {
    for (const entry of readdirSync(path.join(root, dir), { withFileTypes: true })) {
      const rel = dir === "" ? entry.name : `${dir}/${entry.name}`;
      if (entry.isDirectory()) {
        if (!IGNORED_NAMES_OUTSIDE_GIT.has(entry.name)) walk(rel);
      } else if (entry.isFile()) {
        result.push(rel);
      }
    }
  };
  walk("");
  return result;
}

function splitOnce(text, separator) {
  const index = text.indexOf(separator);
  return index === -1 ? [text, undefined] : [text.slice(0, index), text.slice(index + 1)];
}

function safeDecode(text) {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  // 引数がなければ、このファイルの 1 つ上（リポジトリの根）を確かめる
  const root = path.resolve(
    process.argv[2] ?? path.join(path.dirname(fileURLToPath(import.meta.url)), ".."),
  );
  const problems = checkRepository(root);
  if (problems.length > 0) {
    console.error(`文書のつながりに ${problems.length} 件の問題があります。`);
    for (const problem of problems) console.error(`- ${problem}`);
    process.exit(1);
  }
  console.log("文書のつながりに問題はありません。");
}
