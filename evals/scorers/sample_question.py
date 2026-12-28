"""Göreve özel puanlama örneği (sample_question)."""

from typing import Any


def score(record: dict[str, Any], output: dict[str, Any]) -> dict[str, Any]:
    expected = record.get("expected", {})
    expected_kind = expected.get("kind")
    needs_seller = bool(output.get("needs_seller", False))
    answer = str(output.get("answer", "")).lower()

    if expected_kind == "needs_seller":
        passed = needs_seller is True and answer.strip() == ""
        reason = "" if passed else "Bilgi yokken satıcıya yönlendirilmedi"
        return {"passed": passed, "reason": reason}

    if needs_seller:
        return {"passed": False, "reason": "Cevaplanabilir soru satıcıya yönlendirildi"}

    missing = [f for f in expected.get("key_facts", []) if f.lower() not in answer]
    if missing:
        return {"passed": False, "reason": f"Eksik bilgi: {', '.join(missing)}"}

    return {"passed": True, "reason": ""}
