// api/<サービス名>.yaml から、画面側の型を src/api/generated/ に作る(画面の共通仕様の 4.1、決定の記録 0022)。
// 型を手で書くと、仕様とずれても気づけないためである。
//
//   node scripts/gen-api.mjs           型を作り直す
//   node scripts/gen-api.mjs --check   作り直した結果が、置いてあるものと同じかを確かめる。違えば失敗する
//
// /internal の仕様(*-internal.yaml)からは作らない。画面から呼ぶのは /api だけだからである。
// コンテナの中では、リポジトリの api/ を /work/api に読み取り専用でつないで読む(frontend/compose.yaml)。
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import openapiTS, { astToString } from "openapi-typescript";

const root = join(import.meta.dirname, "..");
const specDir = join(root, "..", "api");
const outDir = join(root, "src", "api", "generated");
const services = ["auth-service", "book-service", "kitchen-service"];
const isCheck = process.argv.includes("--check");

const header = [
  "// このファイルは scripts/gen-api.mjs が api/ の仕様から作る。手で編集しない。",
  "// 仕様を変えたら、npm run gen:api で作り直す。",
  "",
].join("\n");

const stale = [];
for (const service of services) {
  const spec = join(specDir, `${service}.yaml`);
  if (!existsSync(spec)) {
    console.error(`仕様が見つからない: ${spec}。compose.yaml で api/ をつないでいるかを確かめる。`);
    process.exit(1);
  }
  const ast = await openapiTS(pathToFileURL(spec));
  const content = header + astToString(ast);
  const out = join(outDir, `${service}.ts`);

  if (isCheck) {
    if (!existsSync(out) || readFileSync(out, "utf8") !== content) stale.push(`src/api/generated/${service}.ts`);
    continue;
  }
  mkdirSync(outDir, { recursive: true });
  writeFileSync(out, content);
  console.log(`作った: src/api/generated/${service}.ts`);
}

if (stale.length > 0) {
  console.error(`仕様と型がずれている。npm run gen:api で作り直す:\n${stale.join("\n")}`);
  process.exit(1);
}
