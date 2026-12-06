#!/usr/bin/env bash
# SPDX-License-Identifier: GPL-3.0-only
# Copyright (C) 2026 Tomi Vier (CEO/Owner) - The SCM Project Authors
#
# Pasang admin-cli dari tarball lokal ke global npm.

set -euo pipefail
DIR="$(cd "$(dirname "$0")" && pwd)"
TARBALL="$DIR/dist/scm-admin-cli-1.0.0.tgz"

if [ ! -f "$TARBALL" ]; then
  echo "Tarball tidak ditemukan. Jalankan: cd $DIR && npm pack --pack-destination ./dist"
  exit 1
fi

echo "Memasang $TARBALL ..."
npm install -g "$TARBALL"

echo ""
echo "Verifikasi:"
admin-cli version
admin-cli help | head -8
