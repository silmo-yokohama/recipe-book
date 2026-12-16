// 仕様: docs/specs/data.md#自由な図の-svg
import { describe, expect, it } from "vitest";
import { sanitizeSvg, SvgError } from "./svg";

const wrap = (inner: string, rootAttributes = ' viewBox="0 0 100 50"') =>
  `<svg${rootAttributes}>${inner}</svg>`;

describe("sanitizeSvg", () => {
  it("使ってよい要素と属性は、そのまま書き直す", () => {
    const svg = wrap('<path d="M0 0L10 10" stroke="currentColor" stroke-width="2"/>');
    expect(sanitizeSvg(svg, "fig")).toBe(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 50"><path d="M0 0L10 10" stroke="currentColor" stroke-width="2"></path></svg>',
    );
  });

  it("いちばん外の svg の幅と高さは落とす", () => {
    const svg = wrap("", ' viewBox="0 0 100 50" width="400" height="200" role="img"');
    expect(sanitizeSvg(svg, "fig")).toBe(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 50" role="img"></svg>',
    );
  });

  it("印の名前と、その参照に頭を付ける", () => {
    const svg = wrap(
      '<defs><marker id="ar"><path d="M0 0"/></marker></defs><path d="M0 0" marker-end="url(#ar)"/>',
    );
    const result = sanitizeSvg(svg, "fig-1");
    expect(result).toContain('<marker id="fig-1-ar">');
    expect(result).toContain('marker-end="url(#fig-1-ar)"');
  });

  it("アクセントの色の var(--acc) は使える", () => {
    expect(sanitizeSvg(wrap('<line stroke="var(--acc)"/>'), "fig")).toContain(
      'stroke="var(--acc)"',
    );
  });

  it("いちばん外の svg の xmlns は、SVG の名前空間なら受けて、付け直す", () => {
    const svg = wrap("", ' xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 50"');
    expect(sanitizeSvg(svg, "fig")).toBe(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 50"></svg>',
    );
  });

  it("色と、形の動かし方の関数は使える", () => {
    const result = sanitizeSvg(
      wrap('<g transform="translate(10 20) rotate(45)"><rect fill="rgb(1, 2, 3)"/></g>'),
      "fig",
    );
    expect(result).toContain('transform="translate(10 20) rotate(45)"');
    expect(result).toContain('fill="rgb(1, 2, 3)"');
  });

  it("文字は読み直して、書き出すときに文字の参照に戻す", () => {
    const svg = wrap('<text x="1" font-size="15">骨 &lt;白&gt; &amp; 皮&#12354;</text>');
    expect(sanitizeSvg(svg, "fig")).toContain(
      '<text x="1" font-size="15">骨 &lt;白&gt; &amp; 皮あ</text>',
    );
  });

  it("前後の空白と、要素のあいだの空白は気にしない", () => {
    const svg = `  <svg viewBox="0 0 1 1">\n  <g>\n <rect x='1' />\n</g>\n</svg>\n`;
    expect(sanitizeSvg(svg, "fig")).toBe(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"><g><rect x="1"></rect></g></svg>',
    );
  });

  it("本番にある形の図を読める", () => {
    const svg =
      '<svg viewBox="0 0 400 200" role="img" aria-label="切り込みの図"><defs><marker id="ar2" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="currentColor"/></marker></defs><rect x="110" y="94" width="160" height="12" rx="6" fill="#f3ecdc" opacity=".75"/><line x1="78" y1="100" x2="252" y2="100" stroke="var(--acc)" stroke-dasharray="9 5"/><path d="M190 40 L190 84" stroke="currentColor" marker-end="url(#ar2)"/><text x="200" y="176" font-size="15" fill="currentColor" text-anchor="middle">骨に沿って1本</text></svg>';
    const result = sanitizeSvg(svg, "fig");
    expect(result).toContain('aria-label="切り込みの図"');
    expect(result).toContain('marker-end="url(#fig-ar2)"');
  });

  it.each([
    ["使えない要素", wrap("<script>alert(1)</script>"), /使えない要素: script/],
    ["外の図を読む要素", wrap('<image href="https://example.com/a.png"/>'), /使えない要素: image/],
    ["中身を差し込む要素", wrap("<foreignObject></foreignObject>"), /使えない要素: foreignObject/],
    ["イベントの属性", wrap('<rect onclick="alert(1)"/>'), /使えない属性: rect の onclick/],
    ["リンクの属性", wrap('<path href="#a"/>'), /使えない属性: path の href/],
    ["名前空間の付いた属性", wrap('<path xlink:href="#a"/>'), /使えない属性: path の xlink:href/],
    ["style の属性", wrap('<rect style="fill:red"/>'), /使えない属性: rect の style/],
    ["外を指す url", wrap('<rect fill="url(https://example.com/a)"/>'), /使えない値/],
    ["文字の参照で隠した url", wrap('<rect fill="&#117;rl(https://x)"/>'), /使えない値/],
    ["ほかの変数", wrap('<rect fill="var(--x)"/>'), /使えない値/],
    ["src() の参照", wrap("<rect fill='src(\"https://example.com/t\")'/>"), /使えない値/],
    ["image() の参照", wrap("<rect fill='image(\"https://example.com/t\")'/>"), /使えない値/],
    ["env() の参照", wrap('<rect fill="env(x)"/>'), /使えない値/],
    [
      "SVG でない xmlns",
      wrap("", ' xmlns="http://example.com/x" viewBox="0 0 1 1"'),
      /使えない xmlns/,
    ],
    [
      "中の要素の xmlns",
      wrap('<g xmlns="http://www.w3.org/2000/svg"/>'),
      /使えない属性: g の xmlns/,
    ],
    [
      "xmlns:xlink",
      wrap("", ' xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 1 1"'),
      /使えない属性: svg の xmlns:xlink/,
    ],
    ["javascript:", wrap('<rect fill="javascript:alert(1)"/>'), /使えない値/],
    ["使えない id", wrap('<g id="a b"/>'), /使えない id/],
    ["コメント", wrap("<!-- memo -->"), /読めないタグ/],
    ["CDATA", wrap("<text><![CDATA[x]]></text>"), /読めないタグ/],
    ["宣言", `<?xml version="1.0"?>${wrap("")}`, /読めないタグ/],
    ["閉じていない要素", '<svg viewBox="0 0 1 1"><g>', /閉じていない要素: g/],
    ["閉じるタグの食い違い", wrap("<g></text>"), /閉じるタグが合わない/],
    ["余分な閉じるタグ", `${wrap("")}</svg>`, /閉じるタグが合わない/],
    ["外が svg でない", '<g viewBox="0 0 1 1"></g>', /いちばん外は svg/],
    ["svg が 2 つ", wrap("") + wrap(""), /いちばん外は svg/],
    ["svg の外の文字", `x${wrap("")}`, /文字を置けないところ/],
    ["図形の中の文字", wrap("<g>文字</g>"), /文字を置けないところ/],
    ["同じ属性が 2 つ", wrap('<rect x="1" x="2"/>'), /同じ属性が 2 つ/],
    ["引用符のない値", wrap("<rect x=1/>"), /タグの形が読めない/],
    ["知らない文字の参照", wrap("<text>&nbsp;</text>"), /読めない文字の参照/],
    ["閉じていない文字の参照", wrap("<text>&amp</text>"), /閉じていない文字の参照/],
    ["viewBox がない", "<svg></svg>", /viewBox がない/],
    ["空", "", /svg がない/],
  ])("%s は止める", (_, svg, message) => {
    expect(() => sanitizeSvg(svg, "fig")).toThrow(SvgError);
    expect(() => sanitizeSvg(svg, "fig")).toThrow(message);
  });

  it("使えない頭の文字は止める", () => {
    expect(() => sanitizeSvg(wrap(""), "1-fig")).toThrow(/使えない頭の文字/);
  });
});
