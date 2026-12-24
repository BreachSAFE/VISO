// SPDX-FileCopyrightText: 2026 BreachSAFE <https://breachsafe.io>
// SPDX-License-Identifier: LicenseRef-PolyForm-Internal-Use-1.0.0
const fs = require("node:fs");
const { join } = require("node:path");
const { tmpdir } = require("node:os");
const { execFileSync } = require("node:child_process");
const { name, version, license, homepage } = require("../package.json");

// Build both offline installers from the same approved HTML and notices.
// Never package the repository or require a registry login.
module.exports = function installers(assets, html, notices) {
  const dir = fs.mkdtempSync(join(tmpdir(), "viso-pack-"));
  const npm = join(dir, "npm"), python = join(dir, "python");
  const pkg = join(python, "src", "breachsafe_viso");
  try {
    fs.mkdirSync(npm);
    fs.mkdirSync(pkg, { recursive: true });
    for (const target of [npm, python]) {
      for (const file of notices) fs.writeFileSync(join(target, file), assets.get(file));
    }
    for (const target of [npm, pkg]) fs.writeFileSync(join(target, html), assets.get(html));
    fs.copyFileSync("packaging/cli.cjs", join(npm, "cli.cjs"));
    fs.writeFileSync(join(npm, "package.json"), JSON.stringify({
      name, version, license, homepage, private: true, bin: { "breachsafe-viso": "cli.cjs" },
    }));
    execFileSync("npm", ["pack", "--ignore-scripts", "--offline", "--pack-destination", dir], { cwd: npm });
    fs.copyFileSync("packaging/__init__.py", join(pkg, "__init__.py"));
    const project = fs.readFileSync("packaging/pyproject.toml.in", "utf8");
    fs.writeFileSync(join(python, "pyproject.toml"), project.replace("@VERSION@", version));
    execFileSync("uv", ["build", "--wheel", "--offline", "--no-index", "--out-dir", dir], { cwd: python });
    for (const file of ["breachsafe-viso-" + version + ".tgz", "breachsafe_viso-" + version + "-py3-none-any.whl"])
      assets.set(file, fs.readFileSync(join(dir, file)));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
};
