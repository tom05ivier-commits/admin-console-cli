#!/usr/bin/env node
// SPDX-License-Identifier: GPL-3.0-only
// Copyright (C) 2026 Tomi Vier (CEO/Owner) - The SCM Project Authors
//
// admin-cli — administrasi OpenCode Console (Owner/Admin).

import {
  VERSION, BASE, CONSOLE, orgID, saveOrg, request, role, requireAdmin, openBrowser, token, options,
} from "../lib/core.js"

const HELP = `admin-cli v${VERSION} — OpenCode Console Admin CLI

Perintah (baca):
  whoami                 Role + workspace aktif
  orgs                   Daftar workspace
  use <orgID>            Simpan workspace aktif
  members                Member + role
  member <id>            Detail member
  invites                Undangan aktif
  budget                 Budget workspace
  policies               Policy lengkap
  settings               Pengaturan workspace
  providers              Provider model
  models [filter]        Model + harga + status
  scim                   Token SCIM
  sso                    Koneksi SSO
  open [halaman]         Buka Console di browser

Perintah (tulis — butuh owner/admin):
  invite <email> [member|admin]    Kirim undangan
  role <id> <role>                 Ubah role member
  remove <id>                      Hapus member
  revoke-invite <id>               Cabut undangan
  set-name <nama>                  Nama workspace
  set-key-lifetime <hari>          Masa API key (hari)
  set-budget <dolar>               Budget workspace / bulan
  set-min-version <v>              Versi minimal OpenCode
  api <METHOD> <path> [json]       API mentah

Opsi global (bisa di mana saja):
  --json              Output JSON ringkas
  --org <id>          Ganti workspace untuk satu perintah
  --dry-run           Tampilkan payload tanpa mengirim
  --help              Bantuan (bisa setelah perintah)
  --yes               Diterima untuk perintah destruktif

Catatan: aksi yang ditolak API (403) akan menampilkan URL Console
untuk diselesaikan Owner lewat browser.

version | help
`

// Parsing opsi global: bisa muncul sebelum atau sesudah perintah.
const argv = process.argv.slice(2)
const positional = []
for (let i = 0; i < argv.length; i++) {
  const a = argv[i]
  if (a === "--") { positional.push(...argv.slice(i + 1)); break }
  if (a === "--json") { options.json = true; continue }
  if (a === "--dry-run") { options.dryRun = true; continue }
  if (a === "--yes") { continue }
  if (a === "--org") {
    const v = argv[++i]
    if (!v) throw new Error("--org butuh nilai")
    options.org = v
    process.env.CONSOLE_ORG_ID = v
    continue
  }
  if (a.startsWith("--org=")) {
    options.org = a.slice(6)
    process.env.CONSOLE_ORG_ID = options.org
    continue
  }
  if (a === "--help" || a === "-h") { options.help = true; continue }
  positional.push(a)
}

const [cmd = "help", ...args] = positional

if (options.help && cmd !== "help") {
  console.log(`Bantuan untuk: ${cmd}`)
  process.stdout.write(HELP)
  process.exit(0)
}

try {
  switch (cmd) {
    case "help": case "-h": case "--help":
      process.stdout.write(HELP)
      break
    case "version":
      console.log(`admin-cli v${VERSION}`)
      break

    case "whoami": {
      console.log("workspace:", orgID())
      console.log("role     :", role())
      request("GET", "/user")
      request("GET", "/orgs/current")
      break
    }
    case "orgs": request("GET", "/orgs"); break
    case "use":
      if (!args[0]) throw new Error("Pakai: admin-cli use <orgID>")
      saveOrg(args[0]); console.log("Workspace aktif:", args[0]); break
    case "members": request("GET", "/members"); break
    case "member":
      if (!args[0]) throw new Error("Pakai: admin-cli member <userId>")
      request("GET", `/members/${args[0]}`); break
    case "invites": request("GET", "/access/invites"); break
    case "budget": request("GET", "/policies/current-budgets"); break
    case "policies": request("GET", "/policies"); break
    case "settings": request("GET", "/orgs/current"); break
    case "providers": request("GET", "/v1/models"); break
    case "models": {
      const { data } = request("GET", "/policies", undefined, token(), true)
      const filter = (args[0] ?? "").toLowerCase()
      let models = []
      try { models = JSON.parse(data).models ?? [] } catch {}
      for (const m of models) {
        if (filter && !JSON.stringify(m).toLowerCase().includes(filter)) continue
        if (options.json) console.log(JSON.stringify(m))
        else console.log(`${m.modelID} | ${m.name} | price ${m.inputPrice}/${m.outputPrice} | enabled ${m.enabled}`)
      }
      break
    }
    case "scim": request("GET", "/scim/tokens"); break
    case "sso": request("GET", "/sso"); break
    case "open": openBrowser(args[0] ? `/${args[0]}` : "/settings/members"); break

    case "invite": {
      requireAdmin()
      if (!args[0]) throw new Error("Pakai: admin-cli invite <email> [member|admin]")
      const body = JSON.stringify({ email: args[0], role: args[1] ?? "member" })
      request("POST", "/access/invites/batch", body)
      break
    }
    case "role": {
      requireAdmin()
      if (args.length < 2) throw new Error("Pakai: admin-cli role <userId> <member|admin|owner>")
      request("PUT", `/members/${args[0]}/role`, JSON.stringify({ role: args[1] }))
      break
    }
    case "remove": {
      requireAdmin()
      if (!args[0]) throw new Error("Pakai: admin-cli remove <userId>")
      request("DELETE", `/members/${args[0]}`)
      break
    }
    case "revoke-invite": {
      requireAdmin()
      if (!args[0]) throw new Error("Pakai: admin-cli revoke-invite <id>")
      request("DELETE", `/access/invites/${args[0]}`)
      break
    }
    case "set-name": {
      requireAdmin()
      if (!args[0]) throw new Error("Pakai: admin-cli set-name <nama>")
      request("PATCH", "/orgs/settings", JSON.stringify({ name: args.join(" ") }))
      break
    }
    case "set-key-lifetime": {
      requireAdmin()
      const days = Number(args[0])
      if (!Number.isInteger(days) || days < 1 || days > 365) throw new Error("Pakai: 1-365 hari")
      request("PATCH", "/orgs/settings", JSON.stringify({ apiKeyMaxLifetimeDays: days }))
      break
    }
    case "set-budget": {
      requireAdmin()
      const amount = Number(args[0])
      if (!Number.isFinite(amount) || amount < 0) throw new Error("Pakai: angka dolar >= 0")
      const prevDry = options.dryRun
      options.dryRun = false
      const { data } = request("GET", "/policies", undefined, token(), true)
      options.dryRun = prevDry
      let payload = null
      try {
        for (const p of JSON.parse(data).policies ?? []) {
          const r = (p.rules ?? []).find(r => r.kind === "budget")
          if (r) {
            payload = {
              audience: p.audience,
              rule: {
                id: r.id, kind: "budget", period: r.period, scope: r.scope,
                per: r.per, selector: r.selector, limitDollars: amount,
              },
            }
            break
          }
        }
      } catch {}
      if (!payload) throw new Error("Aturan budget tidak ditemukan")
      console.log("Payload:", JSON.stringify(payload))
      request("PUT", "/policies/rules", JSON.stringify(payload))
      break
    }
    case "set-min-version": {
      requireAdmin()
      if (!args[0]) throw new Error("Pakai: admin-cli set-min-version <versi>")
      request("PATCH", "/orgs/settings", JSON.stringify({ minOpenCodeVersion: args[0] }))
      break
    }
    case "api": {
      const method = args[0], path = args[1]
      if (!method || !path) throw new Error("Pakai: admin-cli api <METHOD> <path> [json]")
      request(method.toUpperCase(), path, args[2])
      break
    }
    default:
      throw new Error(`Perintah tidak dikenal: ${cmd}. Jalankan 'admin-cli help'.`)
  }
} catch (err) {
  console.error("ERROR:", err?.stderr?.toString?.() || err?.message || err)
  process.exit(1)
}
