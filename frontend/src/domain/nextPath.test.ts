import { describe, expect, it } from "vitest";
import { isInvitationNext, nextDestination, safeNextPath, switchAuthPageHref } from "@/domain/nextPath";

describe("safeNextPath", () => {
  it.each(["/menu", "/menu?day=2026-10-12", "/recipes/oyakodon/edit"])("%s はそのまま使う", (path) => {
    expect(safeNextPath(path)).toBe(path);
  });

  it.each<[string | null, string]>([
    ["https://example.com", "ほかのサイトの住所"],
    ["//example.com", "/ が 2 つ続く"],
    ["/\\example.com", "2 文字目が \\"],
    ["menu", "/ で始まらない"],
    ["", "空"],
    [null, "ない"],
  ])("AC-UI-17 %s(%s)は / にする", (raw) => {
    expect(safeNextPath(raw)).toBe("/");
  });
});

describe("nextDestination", () => {
  it("next のパスとクエリに、今の URL のフラグメントを付ける", () => {
    expect(nextDestination("?next=%2Finvite", "#abc")).toBe("/invite#abc");
  });

  it("next がないときは / へ移る", () => {
    expect(nextDestination("", "")).toBe("/");
  });

  it("確かめて / にしたときも、フラグメントはパスの後ろに付けるだけで、ほかのサイトへ移る先にならない", () => {
    expect(nextDestination("?next=%2F%2Fexample.com", "#abc")).toBe("/#abc");
  });
});

describe("switchAuthPageHref", () => {
  it("next とフラグメントを引き継ぐ", () => {
    expect(switchAuthPageHref("/register", "?next=%2Fmenu", "")).toBe("/register?next=%2Fmenu");
    expect(switchAuthPageHref("/login", "?next=%2Finvite", "#T")).toBe("/login?next=%2Finvite#T");
  });

  it("next がないときは付けない", () => {
    expect(switchAuthPageHref("/register", "", "")).toBe("/register");
  });
});

describe("isInvitationNext", () => {
  it.each([
    ["?next=%2Finvite", true],
    ["?next=%2Fmenu", false],
    ["?next=%2Finvitex", false],
    ["", false],
  ])("%s は %s", (search, expected) => {
    expect(isInvitationNext(search)).toBe(expected);
  });
});
