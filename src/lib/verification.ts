import fs from "node:fs";
import path from "node:path";

// 実機での確認（計画の段階 2）で使う置き場所。
// 文字のファイルは verification/、画像は public/verification/ に置く。
// どちらもビルドのときに同期で読むので、ページは事前に作られた静的なものになる。
const TEXT_DIR = path.join(process.cwd(), "verification");
const IMAGE_DIR = path.join(process.cwd(), "public", "verification");

const TEXT_EXTENSIONS = new Set([".txt", ".md", ".json"]);
const IMAGE_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp"]);

export type VerificationText = {
  name: string;
  content: string;
};

export type VerificationImage = {
  name: string;
  src: string;
  bytes: number;
};

function listFiles(dir: string, extensions: Set<string>): string[] {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter(
      (entry) =>
        entry.isFile() &&
        extensions.has(path.extname(entry.name).toLowerCase()),
    )
    .map((entry) => entry.name)
    .sort();
}

export function readVerificationTexts(): VerificationText[] {
  return listFiles(TEXT_DIR, TEXT_EXTENSIONS).map((name) => ({
    name,
    content: fs.readFileSync(path.join(TEXT_DIR, name), "utf-8"),
  }));
}

export function readVerificationImages(): VerificationImage[] {
  return listFiles(IMAGE_DIR, IMAGE_EXTENSIONS).map((name) => ({
    name,
    src: `/verification/${encodeURIComponent(name)}`,
    bytes: fs.statSync(path.join(IMAGE_DIR, name)).size,
  }));
}
