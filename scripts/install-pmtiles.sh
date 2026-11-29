#!/usr/bin/env bash
# Installs the pmtiles command-line tool (github.com/protomaps/go-pmtiles) into /usr/local/bin.
# Uses GH_TOKEN for the API when set (unauthenticated calls from shared runners get rate-limited)
# and falls back to a pinned release.
set -euo pipefail
auth=()
[ -n "${GH_TOKEN:-}" ] && auth=(-H "Authorization: Bearer $GH_TOKEN")
url=$(curl -sfL "${auth[@]}" https://api.github.com/repos/protomaps/go-pmtiles/releases/latest \
  | grep -io '"browser_download_url": *"[^"]*linux_\(x86_64\|amd64\)\.tar\.gz"' | head -1 | cut -d'"' -f4 || true)
[ -n "$url" ] || url=https://github.com/protomaps/go-pmtiles/releases/download/v1.28.0/go-pmtiles_1.28.0_Linux_x86_64.tar.gz
echo "pmtiles: $url"
curl -sfL "$url" | sudo tar -xz -C /usr/local/bin pmtiles
pmtiles version || true
