// Button と LinkButton で同じ見た目を使うためのクラスの並び(画面の共通仕様の 3.6)。
// 色の組み合わせは 3.1 の表で使ってよいとしたものだけにしている

export type ButtonVariant = "primary" | "secondary" | "subtle" | "danger";

/** 押せる範囲を 44px 以上にし、キーボードで動かしたときだけ ink の輪郭を出す */
export const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";

const base = `inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-full border-2 px-6 py-2 text-base font-bold transition-colors ${focusRing}`;

const variants: Record<ButtonVariant, string> = {
  // 主: 地が shu。白の文字は shu と shu-deep のどちらの地でも 4.5 以上
  primary: "border-shu bg-shu text-white hover:border-shu-deep hover:bg-shu-deep",
  // 副: 枠が shu。触れたときは、shu-soft の地に shu-deep の文字にする(shu は washi-deep の地で 4.5 未満)
  secondary: "border-shu bg-paper text-shu hover:border-shu-deep hover:bg-shu-soft hover:text-shu-deep",
  // 控えめ: 枠が line-strong
  subtle: "border-line-strong bg-paper text-ink hover:bg-washi-deep",
  // 取り消せない操作: 枠と文字が shu-deep
  danger: "border-shu-deep bg-paper text-shu-deep hover:bg-shu-soft",
};

export function buttonClassName(variant: ButtonVariant): string {
  return `${base} ${variants[variant]}`;
}
