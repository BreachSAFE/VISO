#!/usr/bin/env bash
# SPDX-FileCopyrightText: 2026 BreachSAFE <https://www.breachsafe.io>
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
set -euo pipefail
cd "$(dirname "$0")/.."
tmp=$(mktemp -d)
trap 'rm -r "$tmp"' EXIT
opa check --strict policies/inventory.rego
opa build -t wasm -e inventory/assess -o "$tmp/bundle.tar.gz" policies/inventory.rego
tar -xzf "$tmp/bundle.tar.gz" -C "$tmp"
cp "$tmp/policy.wasm" policies/inventory.wasm
