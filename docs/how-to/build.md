<!-- SPDX-FileCopyrightText: 2026 BreachSAFE <https://www.breachsafe.io>
     SPDX-License-Identifier: LicenseRef-PolyForm-Internal-Use-1.0.0 -->

# Build and verify VISO

Use the regular build for an empty assessment. Keep sample evidence in a separate demo.

## Table of contents

1. [Build the standalone HTML](#build-the-standalone-html)
2. [Test and package](#test-and-package)
3. [Install from a release file](#install-from-a-release-file)
4. [Test a local image](#test-a-local-image)
5. [Publish a tested image](#publish-a-tested-image)

[Handbook](../README.md) · [Architecture](../../ARCHITECTURE.md) · [Run the published image](../../README.md#quick-start)

| Goal | Output |
| --- | --- |
| Local review | `dist/index.html` with a clean assessment |
| Rehearsal | `dist/demo.html` with sample data |
| Distribution | `release/` with a clean HTML file and separate practice files |

## Build the standalone HTML

From the repository root, use Node.js 24, npm and the [OPA compiler used by the Dockerfile](../../Dockerfile) on your PATH. The browser needs none of those tools.

```sh
npm ci --ignore-scripts
npm run build
```

Open `dist/index.html` in a browser. Alternatively, `npm start` uses Python 3 to serve the build on localhost port 5180. Stop any other VISO preview using that port first.

For a rehearsal, `npm run build -- --demo` writes `dist/demo.html` with a labeled sample inventory and editable reviewer and rationale values. The reviewer still chooses each decision. Keep any [private prepared copy](prepare-private-copy.md) outside the checkout.

## Test and package

```sh
npx playwright install chromium firefox webkit
npm test
npm run package
(cd release && shasum -a 256 -c SHA256SUMS)
```

[Packaging](../../scripts/package.cjs) compares the HTML with a clean render, rejects embedded examples or evidence, and checks the complete catalog list. It also embeds the tour’s images and fonts. Open both HTML files offline in a folder without the source tree.

| Release file | Check |
| --- | --- |
| `BreachSAFE-Compliance-Viewer.html` | **About & licenses** contains the application terms, attribution and component notices. |
| `BreachSAFE-VISO-tour.html` | Switch between the four examples and check that each screenshot loads. |
| `LICENSE`, `NOTICE`, `Apache-2.0.txt` | The full text of each must match the embedded copy. |
| `VISO-financial-OSCAL.zip` | Extract both folders together. Verify the internal `SHA256SUMS` and the two linked CSVs. |
| `BreachSAFE-VISO-<version>.zip` | Includes the viewer, tour, financial sources, examples and legal files. |
| Four example JSON files | Use only the synthetic inputs on the packaging allowlist. |
| `SHA256SUMS` | Verify every listed file after download. |

Run `reuse lint` from the repository root to check file attribution. [REUSE.toml](../../REUSE.toml) separates BreachSAFE contributions from upstream materials. The [application license](../../LICENSE) allows internal business use and prohibits redistribution. Only the rights holder or an authorized distributor may publish VISO. Verify third-party redistribution permissions separately, including catalog data and the container runtime.

## Install from a release file

The [GitHub release](https://github.com/BreachSAFE/VISO/releases/tag/v0.9.5) includes two optional installers for the same offline HTML. Use either one in a fresh directory. Both refuse to overwrite an existing file.

**Python 3.14 or later** in a virtual environment

```sh
python -m pip install --no-index --no-deps ./breachsafe_viso-0.9.5-py3-none-any.whl
breachsafe-viso --output viso.html
```

Run `breachsafe-viso` without arguments to open the bundled viewer in the default browser.

For **Node.js and npm**, install the tarball in an empty project.

```sh
npm install --offline --ignore-scripts --no-audit --no-fund ./breachsafe-viso-0.9.5.tgz
npx --offline --yes=false @breachsafe/viso --output viso.html
```

Open `viso.html` in your browser. Neither installer needs a package registry. To build both artifacts, use a clean release directory with the [uv](https://docs.astral.sh/uv/) build backend available locally, then run `npm run package:all`. This command builds both packages without publishing them and includes them in `SHA256SUMS`.

## Test a local image

Docker supplies Node and OPA during the build. Use a local image name to keep the candidate separate from the public `latest` tag.

```sh
docker build --pull -t viso-local .
docker run --rm --read-only --cap-drop=ALL --security-opt=no-new-privileges \
  -p 127.0.0.1:5180:8080 viso-local
```

Open [VISO](http://127.0.0.1:5180/). Start a manual review with no inventory, save it, and reopen it in a new tab. Then [check a sample inventory](assess-cbom.md) and [verify both ZIPs](verify-exports.md).

## Publish a tested image

Authorized BreachSAFE release maintainers publish a versioned multi-platform image first. With a builder configured for both platforms, run from the approved release checkout. Confirm that `package.json` matches the approved release tag without its leading `v`.

```sh
version=$(node -p "require('./package.json').version")
image=breachsafe/viso
docker buildx build --platform linux/amd64,linux/arm64 \
  --label "org.opencontainers.image.version=$version" --push -t "$image:$version" .
docker buildx imagetools inspect "$image:$version"
```

Compare the served HTML with the GitHub asset for that release. After verifying the release and both platforms, promote the verified index by digest. Keep development builds off `latest`.

```sh
docker buildx imagetools create -t breachsafe/viso:latest "breachsafe/viso@${digest:?set digest to the approved sha256 index digest}"
docker buildx imagetools inspect breachsafe/viso:latest
```

Confirm both tags report the same index digest and follow the [quick start](../../README.md#quick-start) in a fresh tab. Keep the [Docker Hub overview](../../README-containers.md) synchronized with the published image.
