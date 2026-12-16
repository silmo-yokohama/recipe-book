// 仕様: docs/specs/data.md#食品成分表
// 食品成分表のスクリプトをコマンドとして動かす部分。直接動かされたときだけ main を呼び、失敗を終了コードにする。
import { fileURLToPath } from "node:url";

/**
 * @param {string} scriptUrl 呼ぶスクリプトの import.meta.url
 * @param {(args: string[], output: { log: (text: string) => void }) => void} main
 * @param {string[]} [argv]
 * @param {{ log: (text: string) => void, error: (text: string) => void }} [output]
 */
export function runCli(scriptUrl, main, argv = process.argv, output = console) {
  if (argv[1] !== fileURLToPath(scriptUrl)) return;
  try {
    main(argv.slice(2), output);
  } catch (error) {
    output.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
