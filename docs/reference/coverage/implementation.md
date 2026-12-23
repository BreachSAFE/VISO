# VISO financial catalog change audit

1. [File and function sizes](#file-and-function-sizes)
2. [Design and test checks](#design-and-test-checks)

## File and function sizes

26 paths and 182 functions. Physical lines include comments and blank lines.
Ranges are inclusive. Nested functions overlap. Vue counts script blocks. Shell and Rego use conventional brace layout.
Bold values flag files over 400 LOC or functions over 50 LOC for review.

| File | LOC | Functions | Function and line range (LOC) |
| --- | ---: | ---: | --- |
| `.dockerignore` | 39 | 0 | — |
| `README.md` | 148 | 0 | — |
| `docs/reference/README.md` | 12 | 0 | — |
| `docs/reference/compliance-viewer.md` | 76 | 0 | — |
| `docs/reference/coverage/README.md` | 75 | 0 | — |
| `docs/reference/coverage/banking.md` | 40 | 0 | — |
| `docs/reference/coverage/candidates.csv` | 9 | 0 | — |
| `docs/reference/coverage/catalogs.csv` | 52 | 0 | — |
| `docs/reference/coverage/europe.md` | 55 | 0 | — |
| `docs/reference/coverage/healthcare.md` | 27 | 0 | — |
| `docs/reference/coverage/references.csv` | 276 | 0 | — |
| `docs/reference/coverage/supplier-government.md` | 38 | 0 | — |
| `docs/reference/oscal-sources.md` | 93 | 0 | — |
| `docs/tutorials/README.md` | 37 | 0 | — |
| `docs/tutorials/ffiec-information-security.json` | **8383** | 0 | — |
| `package.json` | 25 | 0 | — |
| `scripts/audit-catalogs.cjs` | 34 | 12 | `save` 11–15 (5), `encode` 12–12 (1), `map` 13–13 (1), `indexRow` 17–26 (10), `filter` 22–22 (1), `map` 22–22 (1), `map` 24–24 (1), `filter` 24–24 (1), `find` 28–28 (1), `map` 33–34 (2), `map` 33–33 (1), `map` 34–34 (1) |
| `scripts/package.cjs` | 57 | 5 | `main` 12–53 (42), `expectedSample` 18–21 (4), `filter` 28–28 (1), `filter` 29–29 (1), `catch` 54–57 (4) |
| `scripts/sync-financial.cjs` | 39 | 3 | `refresh` 12–37 (26), `fetchFile` 17–21 (5), `map` 25–34 (10) |
| `src/bundled-catalogs.js` | 61 | 6 | `catalogSources` 13–35 (23), `financialCatalogs` 37–51 (15), `flatMap` 41–50 (10), `map` 43–49 (7), `bundledCatalogs` 53–59 (7), `map` 55–58 (4) |
| `src/catalogs/ffiec.json` | 13 | 0 | — |
| `src/catalogs/ncua.json` | 18 | 0 | — |
| `src/financial-catalogs.js` | 26 | 1 | `verifiedCatalog` 15–24 (10) |
| `src/notices/catalogs.txt` | 94 | 0 | — |
| `tests/compliance.spec.js` | **2474** | 147 | `choose` 11–19 (9), `selected` 20–25 (6), `startReview` 26–29 (4), `stageInventory` 30–33 (4), `openExport` 34–37 (4), `revisit` 38–43 (6), `openFiles` 44–56 (13), `assessment` 58–105 (48), `test` 106–151 (46), `filter` 139–139 (1), `map` 140–140 (1), `test` 152–160 (9), `test` 162–178 (17), `test` 180–198 (19), `test` 199–217 (19), `test` 218–255 (38), `on` 223–225 (3), `evaluate` 242–242 (1), `test` 256–312 (**57**), `test` 313–373 (**61**), `filter` 358–358 (1), `find` 359–359 (1), `test` 374–474 (**101**), `on` 381–383 (3), `evaluateAll` 388–388 (1), `map` 388–388 (1), `flatMap` 447–450 (4), `filter` 449–449 (1), `map` 450–450 (1), `map` 452–452 (1), `find` 453–453 (1), `test` 475–520 (46), `open` 479–484 (6), `test` 521–541 (21), `test` 542–556 (15), `test` 558–675 (**118**), `fixture` 564–583 (20), `map` 576–579 (4), `load` 595–603 (9), `filter` 657–657 (1), `filter` 658–658 (1), `find` 659–659 (1), `test` 676–750 (**75**), `test` 751–880 (**130**), `map` 771–771 (1), `file` 773–777 (5), `find` 853–853 (1), `find` 856–856 (1), `map` 858–858 (1), `every` 869–869 (1), `test` 882–925 (44), `evaluate` 907–907 (1), `cbomFile` 927–940 (14), `test` 942–971 (30), `test` 973–994 (22), `test` 996–1019 (24), `drop` 1000–1007 (8), `evaluate` 1002–1006 (5), `test` 1021–1040 (20), `evaluate` 1030–1030 (1), `test` 1042–1049 (8), `test` 1051–1084 (34), `test` 1086–1130 (45), `file` 1090–1094 (5), `test` 1132–1179 (48), `map` 1159–1162 (4), `test` 1181–1206 (26), `test` 1208–1224 (17), `test` 1226–1286 (**61**), `map` 1246–1246 (1), `test` 1288–1300 (13), `test` 1302–1351 (50), `test` 1353–1401 (49), `map` 1364–1364 (1), `map` 1365–1365 (1), `some` 1400–1400 (1), `test` 1403–1470 (**68**), `map` 1407–1411 (5), `readDownload` 1441–1446 (6), `filter` 1450–1450 (1), `forEach` 1454–1458 (5), `every` 1461–1461 (1), `test` 1472–1487 (16), `test` 1489–1519 (31), `on` 1491–1491 (1), `test` 1521–1548 (28), `test` 1550–1576 (27), `find` 1571–1571 (1), `test` 1578–1621 (44), `every` 1619–1619 (1), `test` 1623–1659 (37), `test` 1661–1675 (15), `test` 1677–1727 (**51**), `test` 1729–1791 (**63**), `begin` 1732–1746 (15), `evaluate` 1736–1740 (5), `every` 1781–1781 (1), `filter` 1782–1782 (1), `test` 1793–1813 (21), `test` 1815–1833 (19), `evaluate` 1823–1823 (1), `test` 1835–1844 (10), `test` 1846–1878 (33), `expectSample` 1851–1856 (6), `test` 1880–1886 (7), `test` 1888–1913 (26), `every` 1912–1912 (1), `test` 1915–1983 (**69**), `evaluate` 1957–1957 (1), `map` 1969–1969 (1), `filter` 1970–1970 (1), `map` 1977–1977 (1), `map` 1978–1982 (5), `map` 1979–1979 (1), `test` 1985–2001 (17), `upload` 1990–1993 (4), `test` 2003–2021 (19), `test` 2023–2064 (42), `evaluate` 2033–2033 (1), `drop` 2046–2051 (6), `evaluate` 2046–2051 (6), `test` 2066–2109 (44), `test` 2111–2133 (23), `test` 2135–2145 (11), `test` 2147–2198 (**52**), `summary` 2164–2164 (1), `test` 2200–2218 (19), `test` 2220–2239 (20), `evaluate` 2233–2233 (1), `describe` 2241–2328 (**88**), `startManual` 2242–2249 (8), `openControl` 2251–2258 (8), `test` 2260–2289 (30), `find` 2284–2284 (1), `every` 2287–2287 (1), `test` 2291–2305 (15), `evaluate` 2304–2304 (1), `test` 2307–2327 (21), `test` 2330–2358 (29), `test` 2360–2445 (**86**), `metric` 2386–2386 (1), `evaluate` 2411–2415 (5), `find` 2442–2442 (1), `map` 2444–2444 (1), `test` 2447–2474 (28), `evaluate` 2465–2465 (1), `evaluate` 2473–2473 (1) |
| `tests/dashboard.spec.js` | 156 | 8 | `beforeEach` 8–15 (8), `test` 17–47 (31), `evaluate` 30–30 (1), `test` 49–69 (21), `test` 71–95 (25), `test` 97–121 (25), `test` 123–156 (34), `evaluate` 132–132 (1) |

## Design and test checks

| Risk | Check and remaining limitation |
| --- | --- |
| Duplicate integration | One financial catalog registry drives both sync and packaging. The single-source script was removed. |
| Wrong edition | Each upstream HEAD resolves once. Verify path, edition floor, SHA-256, OSCAL version, count and prompts before writing any files. Repository access remains a trust boundary. |
| Accidental evidence credit | No inventory bindings were added. The FFIEC browser test starts offline, checks all 79 and verifies an indirect SCF relationship with a manual step. |
| Double counting | Subsets share items. SCF relationship rows and unique target counts have separate columns. |
| Old rule replacing a current one | Store effective, compliance and enforcement dates separately in future packs. The dated roadmap requires a fresh source check before implementation. |
| Private data | Package tests require an empty evidence bundle. Review screenshots use synthetic subjects. |
| Fragile counts | Pagination and dashboard tests include the new catalog and exercise a user-added catalog. These counts need updates whenever selections change. |
| Maintenance | The large FFIEC JSON is an upstream artifact. Keep it byte-identical. The existing compliance test file exceeds 2,400 lines. Split by feature when reorganizing the suite. |

The inventory covers changed source and data files before this report. The retired single-source script had 40 lines.
