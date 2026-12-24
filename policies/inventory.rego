# SPDX-FileCopyrightText: 2026 BreachSAFE <https://www.breachsafe.io>
# SPDX-License-Identifier: LicenseRef-PolyForm-Internal-Use-1.0.0
package inventory

import rego.v1

# Evidence tests on projected CycloneDX records. None is an overall control verdict.
present(value) if {
	is_string(value)
	trim_space(value) != ""
}

coverage(n, total) := {"matched": n, "total": total, "pass": n == total}

identity(rows) := coverage(count(refs), count(rows)) if {
	refs := {row[1] |
		some row in rows
		present(row[0])
		present(row[1])
	}
}

results["software-identity"] := identity(input.software) if {
	count(input.software) > 0
}

results["asset-identity"] := identity(input.crypto) if {
	count(input.crypto) > 0
}

results["software-version"] := coverage(count(valid), count(input.software)) if {
	count(input.software) > 0
	valid := [1 | some row in input.software; present(row[2])]
}

has_suite(names) if {
	some name in names
	present(name)
}

results["tls-inventory"] := coverage(count(valid), count(input.tls)) if {
	count(input.tls) > 0
	valid := [1 |
		some row in input.tls
		present(row[0])
		present(row[1])
		has_suite(row[2])
	]
}

results["software-supplier"] := coverage(count(valid), count(input.software)) if {
	count(input.software) > 0
	valid := [1 | some row in input.software; present(row[3])]
}

# Build the reference index once. Duplicate references cannot identify an asset.
by_ref[ref] contains i if {
	some i, row in input.crypto
	ref := row[1]
	present(ref)
}

identified(ref) if count(by_ref[ref]) == 1

missing_metadata contains "subject name" if not present(input.subject)
missing_metadata contains "timestamp" if not is_number(input.collected)

dated_subject if count(missing_metadata) == 0

annotations := [note[0] |
	some note in input.notes
	present(note[0])
	note[0] in input.tools
	is_number(note[1])
	count({ref | some ref in note[2]; identified(ref)}) > 0
]

default attributed := false

attributed if {
	dated_subject
	count(annotations) > 0
}

results["discovery-record"] := {"pass": attributed, "authors": annotations} if count(input.crypto) > 0

linked := {ref | some ref in input.provides; identified(ref)}
named := [1 | some name in input.algorithms; present(name)]
typed := [1 | some p in input.protocols; present(p[1])]

default associated := false

associated if {
	present(input.subject)
	count(linked) == count(input.crypto)
	count(named) == count(input.algorithms)
	count(named) > 0
	count(typed) == count(input.protocols)
	count(typed) > 0
}

results["subject-inventory"] := {
	"pass": associated, "matched": count(linked), "total": count(input.crypto),
	"named": count(named), "typed": count(typed),
} if count(input.crypto) > 0

results["certificate-dates"] := coverage(count(valid), count(input.certificates)) if {
	count(input.certificates) > 0
	valid := [1 |
		some interval in input.certificates
		is_number(interval[0])
		is_number(interval[1])
		interval[0] < interval[1]
	]
}

complete := [1 |
	some p in input.protocols
	identified(p[0])
	present(p[1])
	present(p[2])
]

default documented := false

documented if {
	dated_subject
	count(complete) == count(input.protocols)
}

results["cbom-protocols"] := {
	"pass": documented, "matched": count(complete), "total": count(input.protocols),
	"missing": missing_metadata,
} if count(input.protocols) > 0

assess := results
