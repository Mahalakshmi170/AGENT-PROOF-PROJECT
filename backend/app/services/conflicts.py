def normalise(value: str) -> str:
    return " ".join(str(value).strip().lower().split())


def find_conflicts(items) -> list[dict]:
    pending_by_category: dict[str, list[dict]] = {}
    for item in items or []:
        if item.get("status") != "pending":
            continue
        category = str(item.get("category") or "").strip()
        if not category:
            continue
        pending_by_category.setdefault(category, []).append(item)

    conflicts = []
    for category, recommendations in pending_by_category.items():
        if len(recommendations) < 3:
            continue
        distinct_values = {normalise(rec.get("value", "")) for rec in recommendations}
        distinct_values.discard("")
        if len(distinct_values) <= 1:
            continue
        values = [
            {"agent": rec.get("agent"), "value": rec.get("value")}
            for rec in sorted(recommendations, key=lambda rec: str(rec.get("agent") or ""))
        ]
        conflicts.append({"category": category, "values": values})
    return conflicts
