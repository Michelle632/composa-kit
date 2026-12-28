// Run: npm test. South Asia & MENA kit helpers.
import { test } from "node:test";
import assert from "node:assert/strict";
import { applyMask, cnicError, formatCnic, formatCurrency, formatHijri, formatIban, formatLakh, formatNumber, formatPhone, formatTrend, fromDigits, hijriParts, isValidPhone, pkIbanError, toDigits, toE164, weekStartFor } from "../src/lib/utils/locale.ts";

test("digit styles round-trip", () => {
  assert.equal(toDigits("1,234.5", "arab"), "١٬٢٣٤٫٥");
  assert.equal(toDigits("2024", "arabext"), "۲۰۲۴");
  assert.equal(fromDigits("۰۳۰۰-١٢٣"), "0300-123");
});

test("lakh/crore grouping and compact", () => {
  assert.equal(formatNumber(12345678, { grouping: "indian" }), "1,23,45,678");
  assert.equal(formatNumber(12345678), "12,345,678");
  assert.equal(formatLakh(150000), "1.5 lakh");
  assert.equal(formatLakh(20000000), "2 crore");
  assert.equal(formatLakh(25000), "25,000");
  assert.equal(formatLakh(250000, { digits: "arabext" }), "۲٫۵ lakh");
});

test("trend percentages use the locale's digits", () => {
  assert.equal(formatTrend(9.4, { lang: "ar", digits: "arab" }).replace(/\u061c/g, ""), "٩٫٤٪");
  assert.equal(formatTrend(12.5, { lang: "ar", digits: "arab" }).replace(/\u061c/g, ""), "١٣٪");
  assert.equal(formatTrend(3, { lang: "ur", digits: "latn" }).replace(/\u200e/g, ""), "3.0%");
});

test("trend percentages read as before without a locale", () => {
  for (const v of [0, 0.04, -3, 1.45, 2.25, 9.94, 9.96, 10, 12.4, 12.5, -99.5, 1234.5]) {
    assert.equal(formatTrend(v), `${Math.abs(v).toFixed(Math.abs(v) < 10 ? 1 : 0)}%`);
  }
});

test("currency symbols and placement", () => {
  assert.equal(formatCurrency(150000, "PKR"), "Rs 1,50,000");
  assert.equal(formatCurrency(150000, "PKR", { lang: "ar", digits: "latn" }), "Rs 1,50,000");
  assert.equal(formatCurrency(20000000, "INR", { compact: true }), "₹2 crore");
  assert.equal(formatCurrency(1250, "AED"), "AED 1,250.00");
  assert.equal(formatCurrency(1250, "SAR", { lang: "ar" }), "١٬٢٥٠٫٠٠ ر.س");
  assert.equal(formatCurrency(999, "BDT"), "৳999");
});

test("phone masks, validation and E.164", () => {
  assert.equal(formatPhone("03001234567", "PK"), "0300-1234567");
  assert.equal(formatPhone("+92 300 1234567", "PK"), "0300-1234567");
  assert.equal(formatPhone("0092300", "PK"), "0300");
  assert.ok(isValidPhone("۰۳۰۰۱۲۳۴۵۶۷", "PK"));
  assert.ok(!isValidPhone("0400123456", "PK"));
  assert.equal(toE164("0300-1234567", "PK"), "+923001234567");
  assert.equal(toE164("98765 43210", "IN"), "+919876543210");
  assert.equal(toE164("+971 50 123 4567", "AE"), "+971501234567");
  assert.equal(toE164("0512345678", "SA"), "+966512345678");
  assert.equal(toE164("123", "SA"), null);
  assert.equal(applyMask("12", "##-##"), "12");
});

test("CNIC format check", () => {
  assert.equal(formatCnic("3520212345671"), "35202-1234567-1");
  assert.equal(formatCnic("35202"), "35202");
  assert.equal(cnicError("35202-1234567-1"), null);
  assert.ok(cnicError("95202-1234567-1"));
  assert.ok(cnicError("35202-12345"));
});

test("PK IBAN with checksum", () => {
  assert.equal(pkIbanError("PK36SCBL0000001123456702"), null);
  assert.equal(formatIban("pk36scbl0000001123456702"), "PK36 SCBL 0000 0011 2345 6702");
  assert.equal(pkIbanError("PK36 SCBL 0000 0011 2345 6702"), null);
  assert.match(pkIbanError("PK37SCBL0000001123456702")!, /check digits/);
  assert.match(pkIbanError("GB82WEST12345698765432")!, /starts with PK/);
  assert.match(pkIbanError("PK36SCBL00000011234567")!, /24/);
});

test("Hijri dates (Umm al-Qura)", () => {
  // 1 March 2025 = 1 Ramadan 1446
  assert.deepEqual(hijriParts(new Date(2025, 2, 1, 12)), { day: 1, month: 9, year: 1446 });
  assert.match(formatHijri(new Date(2025, 2, 1, 12)), /1446/);
  assert.match(formatHijri(new Date(2025, 2, 1, 12), { lang: "ar" }), /١٤٤٦/);
  assert.equal(weekStartFor("PK"), 1);
  assert.equal(weekStartFor("SA"), 0);
  assert.equal(weekStartFor("EG"), 6);
});
