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
  assert.equal(formatBytes(460 * 1024, { lang: "fa", digits: "arabext" }), "۴۶۰ kB");
  // French puts a narrow no-break space before the unit.
  assert.equal(formatBytes(1258291, { lang: "fr", digits: "latn" }), "1,2\u202fMo");
});

test("formatBytes writes the unit in the active language", () => {
  assert.equal(formatBytes(512, { lang: "ar", digits: "arab" }), "٥١٢ بايت");
  assert.equal(formatBytes(460 * 1024, { lang: "ar", digits: "arab" }), "٤٦٠ كيلوبايت");
  assert.equal(formatBytes(1258291, { lang: "ar", digits: "arab" }), "١٫٢ م.ب");
  assert.equal(formatBytes(1500 * 1048576, { lang: "ar", digits: "arab" }), "١٥٠٠٫٠ م.ب");
  assert.equal(formatBytes(460 * 1024, { lang: "ur", digits: "arabext" }), "۴۶۰ kB");
  assert.equal(formatBytes(1258291, { lang: "ur", digits: "arabext" }), "۱٫۲ MB");
});

test("formatBytes keeps the plain unit for English", () => {
  assert.equal(formatBytes(1258291, { lang: "en" }), "1.2 MB");
  assert.equal(formatBytes(512, { lang: "en-GB" }), "512 B");
  assert.equal(formatBytes(1048575, { lang: "en-US" }), "1024 KB");
});
