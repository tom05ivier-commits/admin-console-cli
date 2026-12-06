// SPDX-License-Identifier: GPL-3.0-only
// Copyright (C) 2026 Tomi Vier (CEO/Owner) - The SCM Project Authors
//
// Inti HTTP + kredensial + role untuk admin-cli.

import { execFileSync } from "node:child_process"
import { readFileSync, writeFileSync, mkdirSync } from "node:fs"
import { dirname } from "node:path"

export const VERSION = "1.0.0"
export const BASE = "https://opencode.ai/console/api"
export const CONSOLE = "https://opencode.ai/console"
export const ORG_FILE = "/root/identity/admin-cli-org"
export const DEFAULT_ORG = "org_01M6D797XMDAV7ZMG1RGM66B5F"

// Opsi global yang diisi oleh bin/admin-cli.js sebelum perintah dijalankan.
export const options = { json: false, dryRun: false, org: null }

export function token() {
  const out = execFileSync("/root/.opencode/bin/opencode", ["auth", "export"], {
    encoding: "utf8", timeout: 20000, stdio: ["ignore", "pipe", "ignore"],
  })
  const active = JSON.parse(out).find(c => c.integrationID === "opencode" && c.active)
  if (!active?.value?.access) throw new Error("Kredensial OpenCode aktif tidak ditemukan")
  return active.value.access
}

export function orgID() {
  if (process.env.CONSOLE_ORG_ID) return process.env.CONSOLE_ORG_ID.trim()
  try { return readFileSync(ORG_FILE, "utf8").trim() || DEFAULT_ORG } catch { return DEFAULT_ORG }
}

export function saveOrg(id) {
  mkdirSync(dirname(ORG_FILE), { recursive: true })
  writeFileSync(ORG_FILE, id + "\n", { mode: 0o600 })
}

export function request(method, path, body, bearer = token(), raw = false) {
  const args = ["-sS", "--max-time", "30", "-X", method,
    "-H", `Authorization: Bearer ${bearer}`]
  if (path !== "/account/profile") args.push("-H", `x-org-id: ${orgID()}`)
  if (body !== undefined) args.push("-H", "Content-Type: application/json", "--data", body)
  args.push(`${BASE}${path}`)

  if (options.dryRun) {
    console.log(JSON.stringify({ method, path, org: orgID(), body: body ?? null }, null, 2))
    return { code: "dry-run", data: "" }
  }

  let res, code
  try {
    res = execFileSync("curl", ["-sS", "-o", "/tmp/opencode/admin-res.json", "-w", "%{http_code}",
      ...args.slice(1)], { encoding: "utf8", timeout: 35000 })
    code = res.trim()
  } catch (e) {
    const out = e.stdout?.toString?.() ?? ""
    code = out.trim() || "000"
  }
  let data = ""
  try { data = readFileSync("/tmp/opencode/admin-res.json", "utf8") } catch {}
  if (raw) return { code, data }
  if (code.startsWith("2")) {
    try {
      const parsed = JSON.parse(data)
      console.log(options.json ? JSON.stringify(parsed) : JSON.stringify(parsed, null, 2))
    } catch { console.log(data) }
  } else {
    console.log(`HTTP ${code} :: ${data.slice(0, 300)}`)
    console.log(`Buka browser: ${CONSOLE}/${orgID()}/settings`)
  }
  return { code, data }
}

export function role() {
  // Pemeriksaan role selalu nyata, meski perintah utama --dry-run.
  const previous = options.dryRun
  options.dryRun = false
  const { data } = request("GET", "/orgs/current", undefined, token(), true)
  options.dryRun = previous
  try { return JSON.parse(data).role ?? "unknown" } catch { return "unknown" }
}

export function requireAdmin() {
  const r = role()
  if (!["owner", "admin"].includes(r)) {
    throw new Error(`Perlu role owner/admin, saat ini: ${r}`)
  }
  return r
}

export function openBrowser(path = "") {
  const url = `${CONSOLE}/${orgID()}${path}`
  try {
    execFileSync("/data/data/com.termux/files/usr/bin/termux-open", [url], {
      stdio: "ignore", timeout: 15000,
    })
    console.log("Dibuka:", url)
  } catch {
    console.log("Buka manual:", url)
  }
}
