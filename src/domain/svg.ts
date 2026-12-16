// 仕様: docs/specs/data.md#自由な図の-svg
// 自由な図（AI が描いた SVG）を、画面に埋め込める安全な形に整える。
// 使ってよい要素と属性だけを読み取り、読み取った中身から書き直す。決まりに合わないところがあれば止める。

/** 使ってよい要素 */
const ELEMENTS = new Set([
  "svg",
  "g",
  "defs",
  "marker",
  "path",
  "rect",
  "circle",
  "ellipse",
  "line",
  "polyline",
  "polygon",
  "text",
  "tspan",
  "title",
  "desc",
]);

/** 文字を中に持てる要素。ほかの要素の中は、空白しか置けない */
const TEXT_ELEMENTS = new Set(["text", "tspan", "title", "desc"]);

/** 使ってよい属性。形、色、線、文字の見た目と、矢印の印、読み上げだけ */
const ATTRIBUTES = new Set([
  "id",
  "viewBox",
  "role",
  "aria-label",
  "aria-hidden",
  "x",
  "y",
  "x1",
  "y1",
  "x2",
  "y2",
  "cx",
  "cy",
  "r",
  "rx",
  "ry",
  "dx",
  "dy",
  "width",
  "height",
  "d",
  "points",
  "transform",
  "fill",
  "fill-opacity",
  "fill-rule",
  "stroke",
  "stroke-width",
  "stroke-linecap",
  "stroke-linejoin",
  "stroke-dasharray",
  "stroke-dashoffset",
  "stroke-opacity",
  "opacity",
  "font-size",
  "font-weight",
  "font-family",
  "letter-spacing",
  "text-anchor",
  "dominant-baseline",
  "marker-start",
  "marker-mid",
  "marker-end",
  "refX",
  "refY",
  "markerWidth",
  "markerHeight",
  "markerUnits",
  "orient",
]);

/** いちばん外の svg に残さない属性。大きさは画面の幅に合わせるため */
const ROOT_DROPPED = new Set(["width", "height"]);

/** SVG の名前空間。いちばん外の svg の xmlns は、この値だけを受けて落とす（書き出すときに付け直す） */
const SVG_NAMESPACE = "http://www.w3.org/2000/svg";

/** 印の名前（id）に使える形 */
const ID_NAME = "[A-Za-z][\\w-]*";
const ID = new RegExp(`^${ID_NAME}$`);

/** 属性の値で使える参照。同じ図の中の印（url(#id)）と、アクセントの色（var(--acc)）だけ */
const URL_REFERENCE = new RegExp(`url\\(\\s*#(${ID_NAME})\\s*\\)`, "g");
const ALLOWED_VAR = "var(--acc)";

/** 参照を除いたあとの値で使える関数。色と、形の動かし方だけ */
const ALLOWED_FUNCTIONS = new Set([
  "rgb",
  "rgba",
  "hsl",
  "hsla",
  "translate",
  "rotate",
  "scale",
  "matrix",
  "skewX",
  "skewY",
]);
const FUNCTION_CALL = /([A-Za-z_-][\w-]*)\s*\(/g;

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };

export class SvgError extends Error {}

type Element = {
  name: string;
  attributes: [string, string][];
  children: Node[];
};

type Node = Element | { text: string };

/** 文字の参照（&amp; や &#12354;）を文字に戻す。知らない参照があれば止める */
function decode(raw: string): string {
  return raw.replace(/&([^;\s]*);?/g, (match, body: string) => {
    if (!match.endsWith(";")) throw new SvgError(`閉じていない文字の参照: ${match}`);
    const numeric = /^#(x[0-9a-fA-F]+|[0-9]+)$/.exec(body);
    if (numeric) {
      const code = numeric[1].startsWith("x")
        ? parseInt(numeric[1].slice(1), 16)
        : parseInt(numeric[1], 10);
      if (code === 0 || code > 0x10ffff) throw new SvgError(`読めない文字の参照: ${match}`);
      return String.fromCodePoint(code);
    }
    const named = ENTITIES[body];
    if (named === undefined) throw new SvgError(`読めない文字の参照: ${match}`);
    return named;
  });
}

function escapeText(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function escapeAttribute(value: string): string {
  return escapeText(value).replace(/"/g, "&quot;");
}

const TAG_NAME = /[A-Za-z][\w-]*/y;
const ATTRIBUTE = /\s+([A-Za-z][\w:-]*)\s*=\s*(?:"([^"<]*)"|'([^'<]*)')/y;
const TAG_END = /\s*(\/?)>/y;

/** SVG の文字列を、要素と文字の木に読む。決まりに合わない形があれば止める */
function parse(svg: string): Element {
  const root: Element = { name: "", attributes: [], children: [] };
  const stack: Element[] = [root];
  let position = 0;

  const match = (pattern: RegExp) => {
    pattern.lastIndex = position;
    const result = pattern.exec(svg);
    if (result) position = pattern.lastIndex;
    return result;
  };

  while (position < svg.length) {
    const current = stack[stack.length - 1];
    const next = svg.indexOf("<", position);
    const end = next === -1 ? svg.length : next;
    if (end > position) {
      const text = decode(svg.slice(position, end));
      if (!TEXT_ELEMENTS.has(current.name) && text.trim() !== "") {
        throw new SvgError(`文字を置けないところに文字がある: ${text.trim()}`);
      }
      if (TEXT_ELEMENTS.has(current.name)) current.children.push({ text });
      position = end;
      continue;
    }

    position += 1;
    if (svg[position] === "/") {
      position += 1;
      const name = match(TAG_NAME)?.[0];
      if (!match(/\s*>/y) || name !== current.name || stack.length === 1) {
        throw new SvgError(`閉じるタグが合わない: </${name ?? ""}`);
      }
      stack.pop();
      continue;
    }

    const name = match(TAG_NAME)?.[0];
    if (name === undefined) {
      throw new SvgError(
        `読めないタグがある（コメントや宣言は使えない）: ${svg.slice(position - 1, position + 20)}`,
      );
    }
    if (!ELEMENTS.has(name)) throw new SvgError(`使えない要素: ${name}`);
    if (stack.length === 1 && (name !== "svg" || root.children.length > 0)) {
      throw new SvgError("いちばん外は svg 1 つだけにする");
    }

    const attributes: [string, string][] = [];
    for (let attribute = match(ATTRIBUTE); attribute; attribute = match(ATTRIBUTE)) {
      const [, attributeName, doubleQuoted, singleQuoted] = attribute;
      const value = decode(doubleQuoted ?? singleQuoted);
      if (attributeName === "xmlns" && stack.length === 1) {
        if (value !== SVG_NAMESPACE) throw new SvgError(`使えない xmlns: ${value}`);
        continue;
      }
      if (!ATTRIBUTES.has(attributeName))
        throw new SvgError(`使えない属性: ${name} の ${attributeName}`);
      if (attributes.some(([existing]) => existing === attributeName)) {
        throw new SvgError(`同じ属性が 2 つある: ${name} の ${attributeName}`);
      }
      attributes.push([attributeName, value]);
    }
    const tagEnd = match(TAG_END);
    if (!tagEnd) throw new SvgError(`タグの形が読めない: <${name}`);

    const element: Element = { name, attributes, children: [] };
    current.children.push(element);
    if (tagEnd[1] !== "/") stack.push(element);
  }

  if (stack.length !== 1) throw new SvgError(`閉じていない要素: ${stack[stack.length - 1].name}`);
  const svgRoot = root.children[0];
  if (svgRoot === undefined || "text" in svgRoot) throw new SvgError("svg がない");
  return svgRoot;
}

/** 属性の値を確かめ、図の中の印の名前に頭を付ける（同じページのほかの図と名前が重ならないように） */
function checkValue(name: string, value: string, idPrefix: string): string {
  const withoutReferences = value.replace(URL_REFERENCE, "").split(ALLOWED_VAR).join("");
  const functions = Array.from(withoutReferences.matchAll(FUNCTION_CALL), (call) => call[1]);
  if (
    functions.some((fn) => !ALLOWED_FUNCTIONS.has(fn)) ||
    /expression|javascript:|[<>\\]/i.test(withoutReferences)
  ) {
    throw new SvgError(`使えない値: ${name}="${value}"`);
  }
  if (name === "id") {
    if (!ID.test(value)) throw new SvgError(`使えない id: ${value}`);
    return `${idPrefix}-${value}`;
  }
  return value.replace(URL_REFERENCE, (_, id: string) => `url(#${idPrefix}-${id})`);
}

function serialize(node: Node, idPrefix: string, isRoot: boolean): string {
  if ("text" in node) return escapeText(node.text);
  const attributes = node.attributes
    .filter(([name]) => !(isRoot && ROOT_DROPPED.has(name)))
    .map(([name, value]) => ` ${name}="${escapeAttribute(checkValue(name, value, idPrefix))}"`)
    .join("");
  const xmlns = isRoot ? ` xmlns="${SVG_NAMESPACE}"` : "";
  const children = node.children.map((child) => serialize(child, idPrefix, false)).join("");
  return `<${node.name}${xmlns}${attributes}>${children}</${node.name}>`;
}

/**
 * 自由な図の SVG を、使ってよい要素と属性だけで書き直す。
 * いちばん外の svg には viewBox が要る（画面の幅に合わせて縮めるため）。
 * idPrefix は図ごとに違う文字にする。印の名前（id）とその参照に付ける
 */
export function sanitizeSvg(svg: string, idPrefix: string): string {
  if (!ID.test(idPrefix)) throw new SvgError(`使えない頭の文字: ${idPrefix}`);
  const root = parse(svg.trim());
  if (!root.attributes.some(([name]) => name === "viewBox")) {
    throw new SvgError("いちばん外の svg に viewBox がない");
  }
  return serialize(root, idPrefix, true);
}
