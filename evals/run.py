#!/usr/bin/env python3
"""
Pazaryeri Satıcı Asistanı — Değerlendirme Çalıştırıcısı (H1-M5)

Kullanım:
  python evals/run.py --task sample_question --version v1 \
      --dataset evals/sample_question/set-v1.jsonl \
      --provider mock --model mock-v1
"""

from __future__ import annotations

import argparse
import datetime as dt
import importlib.util
import json
import os
import re
import sys
import time
from pathlib import Path
from typing import Any

try:
    import tomllib  # Python 3.11+
except ImportError:
    import tomli as tomllib  # type: ignore

try:
    import jsonschema
except ImportError:
    jsonschema = None  # type: ignore

try:
    import httpx
except ImportError:
    httpx = None  # type: ignore

REPO_ROOT = Path(__file__).resolve().parent.parent

# Yaklaşık 1M token başına USD maliyet tablosu (güncellenebilir)
PRICING_PER_1M: dict[str, tuple[float, float]] = {
    "mock": (0.0, 0.0),
    "anthropic": (1.0, 5.0),
    "openai": (0.5, 2.0),
    "gemini": (0.25, 1.0),
}


def render_template(template: str, variables: dict[str, Any]) -> str:
    def repl(match: re.Match[str]) -> str:
        key = match.group(1)
        val = variables.get(key, "")
        if isinstance(val, (dict, list)):
            return json.dumps(val, ensure_ascii=False, indent=2)
        return str(val)

    return re.sub(r"\{\{(\w+)\}\}", repl, template)


def validate_against_schema(data: Any, schema: dict[str, Any]) -> list[str]:
    if jsonschema is not None:
        validator = jsonschema.Draft202012Validator(schema)
        return [e.message for e in validator.iter_errors(data)]

    # Harici jsonschema paketi yoksa temel doğrulama yedeği
    errors: list[str] = []
    if schema.get("type") == "object":
        if not isinstance(data, dict):
            return ["Çikti bir JSON nesnesi değil."]
        for req in schema.get("required", []):
            if req not in data:
                errors.append(f"Zorunlu alan eksik: {req}")
        props = schema.get("properties", {})
        if schema.get("additionalProperties") is False:
            for k in data:
                if k not in props:
                    errors.append(f"İzin verilmeyen alan: {k}")
        for k, spec in props.items():
            if k not in data:
                continue
            expected_t = spec.get("type")
            val = data[k]
            if expected_t == "string" and not isinstance(val, str):
                errors.append(f"{k} string olmali")
            elif expected_t == "boolean" and not isinstance(val, bool):
                errors.append(f"{k} boolean olmali")
            elif expected_t == "number" and (isinstance(val, bool) or not isinstance(val, (int, float))):
                errors.append(f"{k} number olmali")
            elif expected_t == "array" and not isinstance(val, list):
                errors.append(f"{k} array olmali")
    return errors


def load_scorer(task: str):
    scorer_path = REPO_ROOT / "evals" / "scorers" / f"{task}.py"
    if not scorer_path.exists():
        return None
    spec = importlib.util.spec_from_file_location(f"scorer_{task}", scorer_path)
    if spec is None or spec.loader is None:
        return None
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return getattr(mod, "score", None)


def call_provider(
    provider: str,
    model: str,
    system_prompt: str,
    user_prompt: str,
    record: dict[str, Any],
) -> tuple[dict[str, Any], int, int]:
    if provider == "mock":
        expected = record.get("expected", {})
        if expected.get("kind") == "needs_seller":
            out = {
                "answer": "",
                "confidence": 0.95,
                "used_facts": [],
                "needs_seller": True,
            }
        else:
            facts = expected.get("key_facts", [])
            out = {
                "answer": f"Ürün bilgisine göre: {', '.join(facts)}.",
                "confidence": 0.92,
                "used_facts": facts,
                "needs_seller": False,
            }
        return out, max(20, len(user_prompt) // 4), max(15, len(json.dumps(out)) // 4)

    if httpx is None:
        raise RuntimeError("Gerçek sağlayıcı çağrısı için `pip install -r evals/requirements.txt` gerekli.")

    if provider == "openai":
        api_key = os.environ["OPENAI_API_KEY"]
        resp = httpx.post(
            "https://api.openai.com/v1/chat/completions",
            headers={"Authorization": f"Bearer {api_key}"},
            json={
                "model": model,
                "response_format": {"type": "json_object"},
                "messages": [
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt},
                ],
            },
            timeout=60.0,
        )
        resp.raise_for_status()
        body = resp.json()
        content = body["choices"][0]["message"]["content"]
        usage = body.get("usage", {})
        return json.loads(content), int(usage.get("prompt_tokens", 0)), int(usage.get("completion_tokens", 0))

    if provider == "anthropic":
        api_key = os.environ["ANTHROPIC_API_KEY"]
        resp = httpx.post(
            "https://api.anthropic.com/v1/messages",
            headers={
                "x-api-key": api_key,
                "anthropic-version": "2023-06-01",
            },
            json={
                "model": model,
                "max_tokens": 1024,
                "system": system_prompt,
                "messages": [{"role": "user", "content": user_prompt}],
            },
            timeout=60.0,
        )
        resp.raise_for_status()
        body = resp.json()
        text = body["content"][0]["text"]
        usage = body.get("usage", {})
        return json.loads(text), int(usage.get("input_tokens", 0)), int(usage.get("output_tokens", 0))

    if provider == "gemini":
        api_key = os.environ["GEMINI_API_KEY"]
        resp = httpx.post(
            f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={api_key}",
            json={
                "system_instruction": {"parts": [{"text": system_prompt}]},
                "contents": [{"parts": [{"text": user_prompt}]}],
                "generationConfig": {"responseMimeType": "application/json"},
            },
            timeout=60.0,
        )
        resp.raise_for_status()
        body = resp.json()
        text = body["candidates"][0]["content"]["parts"][0]["text"]
        usage = body.get("usageMetadata", {})
        return (
            json.loads(text),
            int(usage.get("promptTokenCount", 0)),
            int(usage.get("candidatesTokenCount", 0)),
        )

    raise ValueError(f"Desteklenmeyen sağlayıcı: {provider}")


def main() -> int:
    parser = argparse.ArgumentParser(description="Prompt değerlendirme çalıştırıcısı")
    parser.add_argument("--task", required=True, help="Görev adı (ör. question_draft)")
    parser.add_argument("--version", required=True, help="Prompt sürümü (ör. v1)")
    parser.add_argument("--dataset", required=True, help="JSONL değerlendirme seti yolu")
    parser.add_argument("--provider", required=True, choices=["mock", "anthropic", "openai", "gemini"])
    parser.add_argument("--model", required=True, help="Model adı")
    args = parser.parse_args()

    prompt_dir = REPO_ROOT / "prompts" / args.task / args.version
    meta = tomllib.loads((prompt_dir / "meta.toml").read_text(encoding="utf-8"))
    system_prompt = (prompt_dir / "system.md").read_text(encoding="utf-8")
    user_tpl = (prompt_dir / "user.md").read_text(encoding="utf-8")

    schema_path = REPO_ROOT / "contracts" / meta["sema"]
    schema = json.loads(schema_path.read_text(encoding="utf-8"))
    scorer = load_scorer(args.task)

    dataset_path = Path(args.dataset)
    if not dataset_path.is_absolute():
        dataset_path = REPO_ROOT / dataset_path
    records = [
        json.loads(line)
        for line in dataset_path.read_text(encoding="utf-8").splitlines()
        if line.strip()
    ]

    in_rate, out_rate = PRICING_PER_1M.get(args.provider, (0.0, 0.0))
    results: list[dict[str, Any]] = []

    for rec in records:
        user_prompt = render_template(user_tpl, rec)
        t0 = time.perf_counter()
        error_msg = ""
        schema_ok = False
        task_ok = True
        in_tok = 0
        out_tok = 0

        try:
            output, in_tok, out_tok = call_provider(
                args.provider, args.model, system_prompt, user_prompt, rec
            )
            schema_errors = validate_against_schema(output, schema)
            schema_ok = len(schema_errors) == 0
            if not schema_ok:
                error_msg = "; ".join(schema_errors)
            elif scorer is not None:
                scored = scorer(rec, output)
                task_ok = bool(scored.get("passed", False))
                if not task_ok:
                    error_msg = str(scored.get("reason", "Görev puanlamasından geçemedi"))
        except Exception as exc:
            error_msg = f"Çalıştırma hatası: {exc}"
            task_ok = False

        elapsed_ms = (time.perf_counter() - t0) * 1000.0
        cost_usd = (in_tok / 1_000_000.0) * in_rate + (out_tok / 1_000_000.0) * out_rate
        results.append(
            {
                "id": rec.get("id", "?"),
                "schema_ok": schema_ok,
                "passed": schema_ok and task_ok,
                "elapsed_ms": elapsed_ms,
                "in_tok": in_tok,
                "out_tok": out_tok,
                "cost_usd": cost_usd,
                "error": error_msg,
            }
        )

    total = len(results)
    schema_valid = sum(1 for r in results if r["schema_ok"])
    passed_count = sum(1 for r in results if r["passed"])
    avg_ms = sum(r["elapsed_ms"] for r in results) / max(1, total)
    total_tokens = sum(r["in_tok"] + r["out_tok"] for r in results)
    total_cost = sum(r["cost_usd"] for r in results)
    failed = [r for r in results if not r["passed"]]

    today = dt.date.today().isoformat()
    report_dir = REPO_ROOT / "evals" / "reports"
    report_dir.mkdir(parents=True, exist_ok=True)
    report_path = report_dir / f"{args.task}-{args.version}-{args.provider}-{today}.md"

    lines = [
        f"# Değerlendirme Raporu — {args.task} ({args.version})",
        "",
        f"- **Tarih:** {today}",
        f"- **Sağlayıcı / Model:** `{args.provider}` / `{args.model}`",
        f"- **Veri Seti:** `{args.dataset}` ({total} kayıt)",
        f"- **Şema:** `contracts/{meta['sema']}`",
        "",
        "## Özet",
        "",
        "| Metrik | Değer |",
        "|---|---|",
        f"| Toplam kayıt | {total} |",
        f"| Şema geçerliliği | {schema_valid}/{total} ({(schema_valid / max(1, total)) * 100:.1f}%) |",
        f"| Başarı (görev puanı dahil) | {passed_count}/{total} ({(passed_count / max(1, total)) * 100:.1f}%) |",
        f"| Ortalama süre | {avg_ms:.1f} ms |",
        f"| Toplam token | {total_tokens} |",
        f"| Tahmini maliyet | ${total_cost:.6f} |",
        "",
        "## Başarısız Kayıtlar",
        "",
    ]
    if not failed:
        lines.append("Başarısız kayıt yok.")
    else:
        lines.append("| ID | Şema | Hata / Sebep |")
        lines.append("|---|---|---|")
        for f_rec in failed:
            lines.append(f"| `{f_rec['id']}` | {'OK' if f_rec['schema_ok'] else 'HATA'} | {f_rec['error']} |")

    report_path.write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"Rapor oluşturuldu: {report_path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
