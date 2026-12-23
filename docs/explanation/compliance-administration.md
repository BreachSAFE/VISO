# Compliance administration

A compliance administrator needs to know which controls were reviewed, which evidence still needs work and who will follow up. The same questions apply to governance, workforce, supplier and technical controls.

## Operating model in the standalone viewer

```text
Catalog or resolved profile → controls in scope ───────────┐
Inventory → local field checks ───────────────────────────┤
Manual decision, rationale, reviewer and optional owner ──┤
                                                           ▼
                                      One result per subject and control
                                          ├─ Control table and groups
                                          ├─ Review summary → filtered controls
                                          └─ Draft and attachment ZIP

Inventory checks → OSCAL Assessment Results + linked documents
```

For example, a supplier review may have no machine-readable inventory. Select the relevant controls, remove the sample inventory and begin. Attach the supplier assurance report to the appropriate control. Record the reviewer, explain the missing review period and choose **Needs evidence**. Enter the procurement team as the remediation owner. **Review summary** shows the item as follow-up work. Reopen the control to record the next decision.

The reviewer records the decision. The remediation owner is the person or team expected to resolve a gap. The owner is a local text field. Saving it sends no notification and creates no external task. The viewer keeps the latest saved decision in the tab. Export before closing or refreshing. Use **Save assessment (.zip)** to continue in a new tab. Draft JSON records the latest decisions only.

## Enterprise roadmap

The following capabilities are planned. None is a dependency of the portable viewer.

| Capability | Proposed responsibility | Acceptance boundary |
| --- | --- | --- |
| Bulk policy upload | Import multiple policies into a shared, versioned document library. Capture document owner, effective date, scope and source digest. | Link a specific document version and passage to one or more controls. Superseding a document preserves the previous reference. |
| LLM assistance | Suggest relevant passages and draft rationales from authorized policy versions. | Cite the source and expose gaps or uncertainty. A person accepts or rejects suggestions. A suggestion alone cannot create a finding or a decision. |
| MCP server | Expose scoped retrieval of policies, controls, review results and follow-up work to approved clients. | Use the same review model and access checks as the application. Start with read-only operations. Keep writes explicit and auditable. |
| Remediation integrations | Create and track Jira or ManageEngine work items when a reviewer requests assignment. | Preview the destination, owner and evidence references before sending. Store the external ID, avoid duplicates and keep ticket closure independent of control satisfaction. |

Shared deployment needs durable assessment history, organizational access boundaries and an audit trail. An organization-wide dashboard can then report overdue work, approved exceptions and changes over time from recorded events. A single open tab supplies the current assessment only.

## Implementation boundaries

- The catalog index supplies instructions. Inventory evaluation supplies field results.
- `controlResult()` joins the result and the manual record by subject and control. The table and summary share the same selected scope. Display filters affect neither draft contents nor the summary denominator.
- `reviewDownloads()` serializes the review record and attached bytes. The OSCAL exporter reads the inventory checks separately.
- An enterprise document link should identify a document version and location. Reusing that link across controls avoids copying a policy into every review.
