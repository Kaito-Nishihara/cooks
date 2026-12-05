// 静的に書き出した結果を確かめる(AC-UI-55)。npm run build の最後に走る。
// Next.js のサーバー側の機能(Route Handlers、Server Actions)を使っていないことと、
// 配るための HTML のファイルがそろっていることを見る。
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const root = join(import.meta.dirname, "..");
const problems = [];

function filesUnder(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? filesUnder(path) : [path];
  });
}

const sources = filesUnder(join(root, "src"));

// Route Handlers は app/ の下の route.ts などで書く
for (const file of sources.filter((path) => /[\\/]app[\\/].*route\.(ts|tsx|js|jsx)$/.test(path))) {
  problems.push(`Route Handlers を使っている: ${relative(root, file)}`);
}

// Server Actions は "use server" の宣言で書く
for (const file of sources.filter((path) => /\.(ts|tsx|js|jsx)$/.test(path))) {
  if (/^\s*["']use server["']/m.test(readFileSync(file, "utf8"))) {
    problems.push(`Server Actions を使っている: ${relative(root, file)}`);
  }
}

// 書き出した HTML。見つからないページは、画面を配るコンテナが 404 と一緒に返す
for (const name of ["index.html", "404.html"]) {
  if (!existsSync(join(root, "out", name))) {
    problems.push(`書き出したものに ${name} がない`);
  }
}

if (problems.length > 0) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log("静的な書き出しを確かめた。サーバー側の機能を使っていない。");
