import type { NextConfig } from "next";

// 静的に書き出し、nginx で配る(「共通設計: 実行環境」)。サーバー側の機能は使わない
const nextConfig: NextConfig = {
  output: "export",
  // 書き出した画像を、画面を配るコンテナがそのまま返せるようにする。画像の変換にはサーバーが要る
  images: { unoptimized: true },
  reactStrictMode: true,
};

export default nextConfig;
