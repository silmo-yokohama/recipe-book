// 仕様: docs/README.md#コードと文書の行き来
// 検査のスクリプトをコマンドとして動かす部分。根を決めて検査を呼び、問題を出して終了コードを決める。
import path from "node:path";
import { fileURLToPath } from "node:url";

/**
 * 見つかった問題を出し、終了コードを返す。
 * @param {string[]} problems
 * @param {string} subject 何の検査か（例: 文書のつながり）
 * @param {{ log: (text: string) => void, error: (text: string) => void }} [output]
 * @returns {0 | 1}
 */
export function reportProblems(problems, subject, output = console) {
  if (problems.length === 0) {
    output.log(`${subject}に問題はありません。`);
    return 0;
  }
  output.error(`${subject}に ${problems.length} 件の問題があります。`);
  for (const problem of problems) output.error(`- ${problem}`);
  return 1;
}

/**
 * スクリプトが直接動かされたときだけ、検査を動かす。根は引数で受け、なければスクリプトの 1 つ上（リポジトリの根）にする。
 * @param {string} scriptUrl 呼ぶスクリプトの import.meta.url
 * @param {(root: string) => string[]} check
 * @param {string} subject
 * @param {string[]} [argv]
 */
export function runCheck(scriptUrl, check, subject, argv = process.argv) {
  const scriptPath = fileURLToPath(scriptUrl);
  if (argv[1] !== scriptPath) return;
  const root = path.resolve(argv[2] ?? path.join(path.dirname(scriptPath), ".."));
  process.exitCode = reportProblems(check(root), subject);
}
