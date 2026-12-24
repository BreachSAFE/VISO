#!/usr/bin/env node
// SPDX-FileCopyrightText: 2026 BreachSAFE <https://breachsafe.io>
// SPDX-License-Identifier: LicenseRef-PolyForm-Internal-Use-1.0.0

const fs = require("node:fs");
const path = require("node:path");

const args = process.argv.slice(2);
if (args.length === 1 && args[0] === "--version") {
  console.log("breachsafe-viso " + require("./package.json").version);
} else if (args.length === 2 && args[0] === "--output" && args[1]) {
  try {
    const html = fs.readFileSync(path.join(__dirname, "BreachSAFE-Compliance-Viewer.html"));
    fs.writeFileSync(args[1], html, { flag: "wx" });
  } catch (error) {
    console.error(error.code === "EEXIST" ? "Refusing to overwrite " + args[1] : error.message);
    process.exitCode = 1;
  }
} else {
  const help = args.length === 1 && args[0] === "--help";
  console.error("Usage: breachsafe-viso --output FILE | --version | --help");
  process.exitCode = help ? 0 : 2;
}
