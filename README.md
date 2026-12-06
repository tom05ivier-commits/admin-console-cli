# admin-cli

CLI administrasi **OpenCode Console** untuk Owner/Admin — The SCM Project.
Membedakan perintah baca dan tulis, memeriksa role, dan memberi URL Console
ketika API menolak aksi (403).

- Versi: 1.0.0
- Lisensi: GPL-3.0-only
- Owner: Tomi Vier (CEO/Owner) — The SCM Project

## Pasang

```bash
cd /root/admin-cli
npm link
admin-cli version
```

Atau dari rilis GitHub:

```bash
npm install -g https://github.com/tom05ivier-commits/admin-console-cli/releases/download/v1.0.0/scm-admin-cli-1.0.0.tgz
```

## Perintah baca

```bash
admin-cli whoami
admin-cli orgs
admin-cli members
admin-cli member <userId>
admin-cli invites
admin-cli budget
admin-cli policies
admin-cli settings
admin-cli providers
admin-cli models [filter]
admin-cli scim
admin-cli sso
admin-cli open [halaman]
```

## Perintah tulis (owner/admin)

```bash
admin-cli invite <email> [member|admin]
admin-cli role <userId> <role>
admin-cli remove <userId>
admin-cli revoke-invite <id>
admin-cli set-name <nama>
admin-cli set-key-lifetime <hari>
admin-cli set-budget <dolar>
admin-cli set-min-version <versi>
admin-cli api <METHOD> <path> [json]
```

## Opsi global (semua perintah)

```bash
--json                 # output JSON ringkas
--org <id>             # ganti workspace untuk satu perintah
--dry-run              # tampilkan payload tanpa mengirim
--help / -h            # bantuan umum atau per perintah
--yes                  # diterima untuk perintah destruktif
```

Contoh:
```bash
admin-cli models subq --json
admin-cli set-budget 0 --dry-run
admin-cli invite --help
```

Aksi yang ditolak API (403) akan mencetak URL Console agar diselesaikan Owner
lewat browser. Token tidak pernah disimpan di repo atau dicetak.

## Test

```bash
npm test
```
