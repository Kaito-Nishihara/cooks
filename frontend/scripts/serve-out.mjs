// ブラウザのテストのために、書き出した out/ を配る小さなサーバー。
// 画面を配るコンテナ(nginx)と同じく、/menu には menu.html か menu/index.html を返し、
// どれもないパスには 404.html を状態 404 で返す(画面設計: 画面の一覧と遷移の 8 章)。
import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";

// 2 つ目の引数で、配るディレクトリを替えられる。見本帳のテストは storybook-static/ を配る
const port = Number(process.argv[2] ?? 4173);
const root = join(import.meta.dirname, "..", process.argv[3] ?? "out");
const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
};

function resolve(pathname) {
  // ../ で out/ の外を読ませない
  const safe = normalize(decodeURIComponent(pathname)).replace(/^(\.\.[/\\])+/, "");
  for (const candidate of [safe, `${safe}.html`, join(safe, "index.html")]) {
    const path = join(root, candidate);
    if (path.startsWith(root) && existsSync(path) && statSync(path).isFile()) return path;
  }
  return null;
}

createServer((request, response) => {
  const { pathname } = new URL(request.url ?? "/", "http://localhost");
  const path = resolve(pathname);
  const status = path ? 200 : 404;
  const file = path ?? join(root, "404.html");
  response.writeHead(status, { "Content-Type": types[extname(file)] ?? "application/octet-stream" });
  // 読み取りの失敗で、サーバーごと落ちないようにする。落ちると、残りのテストがすべて接続の失敗になる
  createReadStream(file)
    .on("error", (error) => {
      console.error(`読めなかった: ${pathname} ${error.code ?? error.message}`);
      response.destroy(error);
    })
    .pipe(response);
}).listen(port, "127.0.0.1", () => console.log(`out/ を http://127.0.0.1:${port}/ で配っている`));
