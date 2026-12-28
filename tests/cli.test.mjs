// Run: npm test. composa CLI: diff3 merge and the add/status/diff/update flow against an in-memory registry.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { merge3, splitLines as S } from "../scripts/cli/diff3.mjs";
import { add, context, diff, init, starHint, status, update, STAR_REPO } from "../scripts/cli/index.mjs";

test("merge3: one-sided, both-sided and identical changes", () => {
  const base = S("a\nb\nc\nd\ne");
  assert.deepEqual(merge3(base, S("a\nB\nc\nd\ne"), S("a\nb\nc\nD\ne\nf")), { lines: S("a\nB\nc\nD\ne\nf"), conflicts: 0 });
  assert.deepEqual(merge3(base, S("a\nX\nc\nd\ne"), S("a\nX\nc\nd\ne")).conflicts, 0);
  const m = merge3(base, S("a\nX\nc\nd\ne"), S("a\nY\nc\nd\ne"));
  assert.equal(m.conflicts, 1);
  assert.deepEqual(m.lines, ["a", "<<<<<<< yours", "X", "||||||| base", "b", "=======", "Y", ">>>>>>> upstream", "c", "d", "e"]);
  assert.deepEqual(merge3([], S("x"), S("y")).conflicts, 1);
  assert.deepEqual(merge3(S("a\nb"), S("a"), S("a\nb")).lines, ["a"]);
});

/** Registry with versioned items: versions[name][version] = { files: { target: content }, changelog? } */
function fakeRegistry(versions) {
  const latest = (n) => Object.keys(versions[n]).sort().pop();
  const item = (n, v) => ({ name: n, version: v, files: Object.entries(versions[n][v]).map(([target, content]) => ({ target, content })) });
  return async (url) => {
    const p = url.replace("https://reg.test/r/", "");
    let m = /^v\/([\w-]+)\/([\d.]+)\.json$/.exec(p), body = null;
    if (m && versions[m[1]]?.[m[2]]) body = item(m[1], m[2]);
    else if ((m = /^([\w-]+)\.json$/.exec(p)) && versions[m[1]]) body = { ...item(m[1], latest(m[1])), changelog: { "1.1.0": "Better focus ring" } };
    return body ? new Response(JSON.stringify(body)) : new Response("nope", { status: 404 });
  };
}

const T = "@components/composa/components/Button.tsx", T2 = "@components/composa/components/Extra.tsx";
const V1 = "export function Button() {\n  const a = 1;\n  return <button className=\"x\">ok</button>;\n}\n// end";
const V2 = "export function Button() {\n  const a = 1;\n  return <button className=\"x focus-visible:ring\">ok</button>;\n}\n// end";

async function setup(v2 = V2, extra = {}) {
  const cwd = mkdtempSync(join(tmpdir(), "composa-"));
  writeFileSync(join(cwd, "package.json"), JSON.stringify({ dependencies: { vite: "7" } }));
  const versions = { button: { "1.0.0": { [T]: V1, ...extra.v1 } } };
  const logs = [];
  const mk = () => context({ cwd, fetchImpl: fakeRegistry(versions), registry: "https://reg.test/r", log: (s) => logs.push(s), gitDirty: () => false });
  await add(mk(), ["button"]);
  versions.button["1.1.0"] = { [T]: v2, ...extra.v2 };
  const file = join(cwd, "components/composa/components/Button.tsx");
  return { cwd, mk, file, logs, done: () => rmSync(cwd, { recursive: true, force: true }) };
}

test("add writes files, config and lockfile", async () => {
  const s = await setup();
  assert.equal(readFileSync(s.file, "utf8"), V1);
  const lock = JSON.parse(readFileSync(join(s.cwd, "composa.lock.json"), "utf8"));
  assert.equal(lock.components.button.version, "1.0.0");
  assert.equal(JSON.parse(readFileSync(join(s.cwd, "composa.json"), "utf8")).framework, "vite");
  s.done();
});

test("upstream-only change: status says update available, update applies it cleanly", async () => {
  const s = await setup();
  assert.equal((await status(s.mk(), { quiet: true }))[0].state, "upstream-changed");
  const [r] = await update(s.mk(), ["button"]);
  assert.equal(r.conflicts, 0);
  assert.equal(readFileSync(s.file, "utf8"), V2);
  assert.equal((await status(s.mk(), { quiet: true }))[0].state, "up-to-date");
  s.done();
});

test("local-only change: status says modified, update keeps the edit", async () => {
  const s = await setup(V1);
  const edited = V1.replace("const a = 1;", "const a = 2;");
  writeFileSync(s.file, edited);
  const [st] = await status(s.mk(), { quiet: true });
  assert.equal(st.state, "locally-modified"); // 1.1.0 has the same content, but it is a newer version
  await update(s.mk(), ["button"]);
  assert.equal(readFileSync(s.file, "utf8"), edited);
  s.done();
});

test("both changed in different places: clean three-way merge; --dry-run writes nothing", async () => {
  const s = await setup();
  const edited = V1.replace("// end", "// end, mine");
  writeFileSync(s.file, edited);
  assert.equal((await status(s.mk(), { quiet: true }))[0].state, "conflict-risk");
  const dry = await update(s.mk(), ["button"], { dryRun: true });
  assert.equal(dry[0].actions[0].kind, "merged");
  assert.equal(readFileSync(s.file, "utf8"), edited);
  await update(s.mk(), ["button"]);
  assert.equal(readFileSync(s.file, "utf8"), V2.replace("// end", "// end, mine"));
  s.done();
});

test("true conflict: markers written, nothing lost", async () => {
  const s = await setup();
  writeFileSync(s.file, V1.replace('className="x"', 'className="x mine"'));
  const d = await diff(s.mk(), "button", { json: true });
  assert.deepEqual([d.files[0].local, d.files[0].upstream], ["modified", "changed"]);
  const [r] = await update(s.mk(), ["button"]);
  assert.equal(r.conflicts, 1);
  const out = readFileSync(s.file, "utf8");
  assert.ok(out.includes("<<<<<<< yours") && out.includes('className="x mine"') && out.includes("focus-visible:ring") && out.includes(">>>>>>> upstream"));
  s.done();
});

test("deleted files: yours is not restored; removed upstream is deleted only if unchanged; new upstream file added", async () => {
  const s = await setup(V2, { v1: { [T2]: "old extra" }, v2: { "@components/composa/components/New.tsx": "new file" } });
  rmSync(s.file);
  const [r] = await update(s.mk(), ["button"]);
  const kinds = Object.fromEntries(r.actions.map((a) => [a.target.split("/").pop(), a.kind]));
  assert.deepEqual(kinds, { "Button.tsx": "skipped", "Extra.tsx": "delete", "New.tsx": "add" });
  assert.ok(!existsSync(s.file) && !existsSync(join(s.cwd, "components/composa/components/Extra.tsx")));
  assert.equal(readFileSync(join(s.cwd, "components/composa/components/New.tsx"), "utf8"), "new file");
  s.done();
});

test("update refuses a dirty git tree unless --force", async () => {
  const s = await setup();
  const ctx = { ...s.mk(), dirty: () => true };
  await assert.rejects(update(ctx, ["button"]), /uncommitted/);
  await update(ctx, ["button"], { force: true });
  assert.equal(readFileSync(s.file, "utf8"), V2);
  s.done();
});

test("init --ai writes Cursor rules and VS Code MCP config", async () => {
  const dir = mkdtempSync(join(tmpdir(), "composa-"));
  try {
    writeFileSync(join(dir, "package.json"), JSON.stringify({ dependencies: { vite: "7" } }));
    init(context({ cwd: dir, log: () => {} }), { ai: true });
    assert.match(readFileSync(join(dir, ".cursor/rules/composa.mdc"), "utf8"), /composa-kit/);
    assert.deepEqual(JSON.parse(readFileSync(join(dir, ".vscode/mcp.json"), "utf8")).servers.composa.args, ["-y", "composa-kit", "mcp"]);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test("star hint: one line in a real terminal, silent otherwise", () => {
  const lines = [];
  starHint({ log: (s) => lines.push(s) }, { interactive: true });
  assert.equal(lines.length, 1);
  assert.ok(lines[0].includes(STAR_REPO));
  starHint({ log: (s) => lines.push(s) }, { interactive: false });
  assert.equal(lines.length, 1);
});
