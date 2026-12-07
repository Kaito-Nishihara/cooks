import { describe, expect, it } from "vitest";
import { authPageHref } from "@/domain/authPageHref";

describe("authPageHref", () => {
  it("今のパスを next に入れる(AC-NAV-15 のリンク先)", () => {
    expect(authPageHref("/login", "/recipes/oyakodon", "")).toBe("/login?next=%2Frecipes%2Foyakodon");
  });

  it("クエリも next に入れる", () => {
    expect(authPageHref("/register", "/menu", "?day=2026-10-12")).toBe("/register?next=%2Fmenu%3Fday%3D2026-10-12");
  });

  it.each(["/", "/login", "/register"])("%s の上では next を付けない", (pathname) => {
    expect(authPageHref("/login", pathname, "?next=%2Fmenu")).toBe("/login");
  });
});
