package inventory

import rego.v1

# Evidence tests on projected CycloneDX records. None is an overall control verdict.
present(value) if {
	is_string(value)
	trim_space(value) != ""
}

coverage(n, total) := {"matched": n, "total": total}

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

# Absence of a subject produces no result. Give a boolean only to concrete tests.
assess := {id: object.union(r, {"pass": r.matched == r.total}) |
	some id, r in results
}
