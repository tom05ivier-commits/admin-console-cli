// SPDX-License-Identifier: GPL-3.0-only
import test from "node:test"
import assert from "node:assert/strict"
import { execFileSync, spawnSync } from "node:child_process"

const CLI = "/root/admin-cli/bin/admin-cli.js"

test("version", () => {
  const out = execFileSync(process.execPath, [CLI, "version"], { encoding: "utf8" })
  assert.match(out, /admin-cli v1\.0\.0/)
})

test("help menampilkan perintah admin", () => {
  const out = execFileSync(process.execPath, [CLI, "help"], { encoding: "utf8" })
  assert.match(out, /invite <email>/)
  assert.match(out, /role <id>/)
  assert.match(out, /set-budget/)
})

test("whoami mengembalikan role owner", () => {
  const out = execFileSync(process.execPath, [CLI, "whoami"], {
    encoding: "utf8", timeout: 30000,
  })
  assert.match(out, /role     : owner/)
})

test("--json menghasilkan JSON ringkas", () => {
  const out = execFileSync(process.execPath, [CLI, "budget", "--json"], {
    encoding: "utf8", timeout: 30000,
  })
  assert.match(out.trim(), /^\[/)
})

test("--dry-run tidak mengirim request", () => {
  const out = execFileSync(process.execPath, [CLI, "invite", "test@example.com", "--dry-run"], {
    encoding: "utf8", timeout: 30000,
  })
  assert.match(out, /"method": "POST"/)
  assert.match(out, /\/access\/invites\/batch/)
})

test("bantuan per perintah", () => {
  const out = execFileSync(process.execPath, [CLI, "invite", "--help"], { encoding: "utf8" })
  assert.match(out, /Bantuan untuk: invite/)
})

test("perintah tanpa argumen menampilkan error", () => {
  const r = spawnSync(process.execPath, [CLI, "invite"], { encoding: "utf8" })
  assert.equal(r.status, 1)
  assert.match(r.stderr, /Pakai: admin-cli invite/)
})
