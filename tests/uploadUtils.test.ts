import { test } from "node:test";
import assert from "node:assert/strict";
import { matchesAccept } from "../src/lib/components/uploadUtils.ts";

test("matchesAccept accepts every file when accept is missing", () => {
  assert.equal(matchesAccept({ name: "a.bin", type: "application/octet-stream" }), true);
  assert.equal(matchesAccept({ name: "a.bin", type: "application/octet-stream" }, ""), true);
});

test("matchesAccept accepts case-insensitive extensions", () => {
  assert.equal(matchesAccept({ name: "a.PNG", type: "image/png" }, ".png,.jpg"), true);
  assert.equal(matchesAccept({ name: "a.JPG", type: "image/jpeg" }, ".png,.jpg"), true);
});

test("matchesAccept accepts MIME types", () => {
  assert.equal(matchesAccept({ name: "a.bin", type: "image/png" }, "image/png"), true);
});

test("matchesAccept accepts MIME wildcards", () => {
  assert.equal(matchesAccept({ name: "a.bin", type: "image/png" }, "image/*"), true);
});

test("matchesAccept trims spaces in the accept list", () => {
  assert.equal(matchesAccept({ name: "a.png", type: "image/png" }, "image/*, .pdf"), true);
  assert.equal(matchesAccept({ name: "a.pdf", type: "application/pdf" }, "image/*, .pdf"), true);
});

test("matchesAccept rejects files that match no item", () => {
  assert.equal(matchesAccept({ name: "a.txt", type: "text/plain" }, ".png,image/*"), false);
});
