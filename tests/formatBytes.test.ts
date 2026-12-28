import { test } from "node:test";
import assert from "node:assert/strict";
import { formatBytes } from "../src/lib/components/formatBytes.ts";

test("formatBytes keeps its plain output by default", () => {
  assert.equal(formatBytes(0), "0 B");
  assert.equal(formatBytes(1023), "1023 B");
  assert.equal(formatBytes(1024), "1 KB");
  assert.equal(formatBytes(1048575), "1024 KB");
  assert.equal(formatBytes(1258291), "1.2 MB");
  assert.equal(formatBytes(2 * 1048576), "2.0 MB");
  assert.equal(formatBytes(1500 * 1048576), "1500.0 MB");
});

test("formatBytes gives the same output for the default locale", () => {
  for (const b of [0, 1023, 1024, 1048575, 1258291, 2 * 1048576, 1500 * 1048576]) {
    assert.equal(formatBytes(b, { lang: "en", digits: "latn" }), formatBytes(b));
  }
});

test("formatBytes uses the locale's digits and decimal separator", () => {
  assert.equal(formatBytes(1258291, { lang: "fa", digits: "arabext" }), "۱٫۲ MB");
  assert.equal(formatBytes(460 * 1024, { lang: "fa", digits: "arabext" }), "۴۶۰ KB");
  assert.equal(formatBytes(1258291, { lang: "ar", digits: "arab" }), "١٫٢ MB");
  assert.equal(formatBytes(1258291, { lang: "fr", digits: "latn" }), "1,2 MB");
});
