import { test } from "node:test";
import assert from "node:assert/strict";
import { cn } from "../src/lib/utils/cn.ts";

test("joins like clsx", () => {
  assert.equal(cn("a", false && "b", null, undefined, 0, ["c", ["d"]], { e: true, f: false }), "a c d e");
});

test("later classes win within a group, other groups stay", () => {
  assert.equal(cn("px-4 py-2 text-sm text-zinc-500", "px-8 text-red-500"), "py-2 text-sm px-8 text-red-500");
  assert.equal(cn("p-4", "px-2"), "p-4 px-2");
  assert.equal(cn("px-2 py-1", "p-4"), "p-4");
  assert.equal(cn("grid-cols-2 grid-rows-3", "grid-cols-4"), "grid-rows-3 grid-cols-4");
  assert.equal(cn("min-w-0 min-h-0", "min-w-full"), "min-h-0 min-w-full");
  assert.equal(cn("border border-zinc-200", "border-2 border-red-500"), "border-2 border-red-500");
  assert.equal(cn("rounded-lg", "rounded-t-none"), "rounded-lg rounded-t-none");
  assert.equal(cn("rounded-t-none", "rounded-xl"), "rounded-xl");
  assert.equal(cn("font-medium font-sans", "font-bold"), "font-sans font-bold");
  assert.equal(cn("shadow-sm shadow-black/10", "shadow-lg"), "shadow-black/10 shadow-lg");
  assert.equal(cn("text-[13px] text-[#333]", "text-[#000]"), "text-[13px] text-[#000]");
  assert.equal(cn("flex hidden"), "hidden");
  assert.equal(cn("relative", "absolute"), "absolute");
  assert.equal(cn("bg-white bg-cover", "bg-primary"), "bg-cover bg-primary");
  assert.equal(cn("ring-2 ring-primary", "ring-0"), "ring-primary ring-0");
});

test("variants are separate, in any order", () => {
  assert.equal(cn("px-4 md:px-6 hover:bg-zinc-100", "md:px-8 dark:hover:bg-zinc-800"), "px-4 hover:bg-zinc-100 md:px-8 dark:hover:bg-zinc-800");
  assert.equal(cn("hover:dark:bg-a", "dark:hover:bg-b"), "dark:hover:bg-b");
  assert.equal(cn("bg-[url(a:b)]", "bg-red-500"), "bg-red-500".length ? "bg-[url(a:b)] bg-red-500" : "");
  assert.equal(cn("-mt-2", "mt-4"), "mt-4");
});
