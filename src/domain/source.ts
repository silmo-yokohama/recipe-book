// 仕様: docs/specs/screens.md#料理の詳細
// 出典リンクに出すサイトの名前。

/** 名前を決めてあるサイト。ここにないサイトは住所の名前をそのまま出す */
const SITE_NAMES: Readonly<Record<string, string>> = {
  "youtube.com": "YouTube",
  "youtu.be": "YouTube",
};

/** 先頭から外す住所の部分（www.youtube.com、m.youtube.com など） */
const IGNORED_HOST_PREFIX = /^(www|m)\./;

/** 出典の URL からサイトの名前を出す。URL は読み出しの層で確かめてある前提 */
export function sourceSiteName(url: string): string {
  const host = new URL(url).hostname.replace(IGNORED_HOST_PREFIX, "");
  return SITE_NAMES[host] ?? host;
}
