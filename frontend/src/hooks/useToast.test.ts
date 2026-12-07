// 通知の数の決まり(画面の共通仕様の 3.6)
import { describe, expect, it } from "vitest";
import { addToast, type ToastItem } from "@/hooks/useToast";

const success = (id: string): ToastItem => ({ id, tone: "success", message: id });
const error = (id: string): ToastItem => ({ id, tone: "error", message: id });
const ids = (items: ToastItem[]): string[] => items.map((item) => item.id);

describe("addToast", () => {
  it("3 つまでは、そのまま足す", () => {
    expect(ids(addToast([success("a"), error("b")], success("c")))).toEqual(["a", "b", "c"]);
  });

  it("4 つ目が来たら、一番古い成功の通知を消す", () => {
    expect(ids(addToast([error("a"), success("b"), success("c")], error("d")))).toEqual(["a", "c", "d"]);
  });

  it("成功の通知がないときは、一番古いものを消す", () => {
    expect(ids(addToast([error("a"), error("b"), error("c")], error("d")))).toEqual(["b", "c", "d"]);
  });
});
