# SPDX-FileCopyrightText: 2026 BreachSAFE <https://www.breachsafe.io>
# SPDX-License-Identifier: LicenseRef-PolyForm-Internal-Use-1.0.0

FROM --platform=$BUILDPLATFORM openpolicyagent/opa:1.23.3-static@sha256:897ef5d4b6620fdefbf24cc2bcb82d1fddc66d0f89235f4ca723710b722323a2 AS policy

# Expose only the pinned compiler to the Linux verification job.
FROM scratch AS compiler
COPY --from=policy /opa /opa

FROM --platform=$BUILDPLATFORM node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f AS build
WORKDIR /build
COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts --no-audit --no-fund
COPY --from=compiler /opa /usr/local/bin/opa
COPY policies/ policies/
COPY src/ src/
COPY scripts/package.cjs scripts/
COPY docs/ docs/
COPY LICENSE NOTICE ./
COPY LICENSES/*.txt LICENSES/
COPY oscal/ oscal/
# Check the evidence bundle and catalog set before copying the portable HTML.
RUN npm run package

FROM busybox:stable-musl@sha256:3c6ae8008e2c2eedd141725c30b20d9c36b026eb796688f88205845ef17aa213
LABEL org.opencontainers.image.title="BreachSAFE VISO" \
      org.opencontainers.image.description="Offline control reviews, evidence and OSCAL assessment results" \
      org.opencontainers.image.source="https://github.com/BreachSAFE/VISO" \
      org.opencontainers.image.url="https://breachsafe.io"
WORKDIR /usr/share/doc/compliance-viewer
COPY --from=build --chmod=0444 /build/release/LICENSE /build/release/NOTICE /build/release/Apache-2.0.txt ./
WORKDIR /www
COPY --from=build --chmod=0444 /build/release/BreachSAFE-Compliance-Viewer.html ./index.html
USER 65532:65532
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=5s CMD ["wget", "-q", "-T", "3", "--spider", "http://127.0.0.1:8080/"]
ENTRYPOINT ["httpd", "-f", "-p", "8080", "-h", "/www"]
