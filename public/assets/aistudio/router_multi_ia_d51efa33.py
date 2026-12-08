#!/usr/bin/env python3
"""Router multi-IA para Mar de Vidrio (solo librería estándar de Python).

Prueba los proveedores en orden y usa el primero que responda:
  - ollama   : modelo LOCAL (http://localhost:11434)
  - openai   : cualquier API compatible con OpenAI (OpenAI, Groq, DeepSeek...)
  - anthropic: Claude
Un proveedor online se salta solo si no tiene su clave en el entorno.

Uso:
  python3 router_multi_ia.py ask "Hola, ¿quién eres?"
  python3 router_multi_ia.py ask "Hola" --local     # solo IAs locales
  python3 router_multi_ia.py providers              # estado de cada proveedor
  python3 router_multi_ia.py serve [--port 8787]    # POST /chat para tus Forjas

Claves (solo las que uses):
  export ANTHROPIC_API_KEY=...  GROQ_API_KEY=...  DEEPSEEK_API_KEY=...
"""
import json
import os
import sys
import urllib.request
from http.server import BaseHTTPRequestHandler, HTTPServer

HERE = os.path.dirname(os.path.abspath(__file__))


def _post(url, payload, headers, timeout):
    req = urllib.request.Request(
        url, json.dumps(payload).encode(),
        {"Content-Type": "application/json", **headers})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.loads(r.read())


def _key(cfg):
    env = cfg.get("key_env")
    if not env:
        return ""
    key = os.environ.get(env, "")
    if not key:
        raise RuntimeError(f"falta la variable {env}")
    return key


def call_ollama(cfg, messages):
    d = _post(cfg.get("url", "http://localhost:11434").rstrip("/") + "/api/chat",
              {"model": cfg["model"], "messages": messages, "stream": False},
              {}, cfg.get("timeout", 120))
    return d["message"]["content"]


def call_openai(cfg, messages):
    d = _post(cfg["url"].rstrip("/") + "/chat/completions",
              {"model": cfg["model"], "messages": messages},
              {"Authorization": "Bearer " + _key(cfg)}, cfg.get("timeout", 60))
    return d["choices"][0]["message"]["content"]


def call_anthropic(cfg, messages):
    system = "\n".join(m["content"] for m in messages if m["role"] == "system")
    payload = {"model": cfg["model"], "max_tokens": cfg.get("max_tokens", 1000),
               "messages": [m for m in messages if m["role"] != "system"]}
    if system:
        payload["system"] = system
    d = _post("https://api.anthropic.com/v1/messages", payload,
              {"x-api-key": _key(cfg), "anthropic-version": "2023-06-01"},
              cfg.get("timeout", 60))
    return "".join(b.get("text", "") for b in d["content"] if b["type"] == "text")


KINDS = {"ollama": call_ollama, "openai": call_openai, "anthropic": call_anthropic}


def load_config(path=None):
    path = path or os.path.join(HERE, "config.json")
    with open(path, encoding="utf-8") as f:
        return json.load(f)["providers"]


def route(messages, providers, prefer=None, local_only=False):
    """Devuelve {'provider', 'text', 'errors'}. Lanza RuntimeError si todos fallan."""
    order = list(providers)
    if prefer:
        order.sort(key=lambda p: p["name"] != prefer)  # estable: prefer primero
    errors = {}
    for p in order:
        if p.get("enabled", True) is False:
            continue
        if local_only and p["kind"] != "ollama":
            continue
        try:
            text = KINDS[p["kind"]](p, messages)
            return {"provider": p["name"], "text": text, "errors": errors}
        except Exception as e:  # noqa: BLE001 - queremos seguir con el siguiente
            errors[p["name"]] = f"{type(e).__name__}: {e}"
    raise RuntimeError("ningún proveedor respondió: " + json.dumps(errors, ensure_ascii=False))


def status(providers):
    out = []
    for p in providers:
        env = p.get("key_env")
        out.append({"name": p["name"], "kind": p["kind"], "model": p["model"],
                    "clave_ok": (not env) or bool(os.environ.get(env))})
    return out


def make_handler(providers):
    class H(BaseHTTPRequestHandler):
        def _send(self, code, obj):
            body = json.dumps(obj, ensure_ascii=False).encode()
            self.send_response(code)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Access-Control-Allow-Origin", "*")
            self.send_header("Access-Control-Allow-Headers", "Content-Type")
            self.end_headers()
            self.wfile.write(body)

        def do_OPTIONS(self):
            self._send(204, {})

        def do_GET(self):
            self._send(200, status(providers) if self.path == "/providers" else {"ok": True})

        def do_POST(self):
            if self.path != "/chat":
                return self._send(404, {"error": "usa POST /chat"})
            try:
                n = int(self.headers.get("Content-Length", 0))
                data = json.loads(self.rfile.read(n) or b"{}")
                msgs = data.get("messages") or [{"role": "user", "content": data["prompt"]}]
                self._send(200, route(msgs, providers, data.get("prefer"), data.get("local_only", False)))
            except Exception as e:  # noqa: BLE001
                self._send(502, {"error": str(e)})

        def log_message(self, *a):
            pass
    return H


def main(argv):
    if len(argv) < 2 or argv[1] not in ("ask", "providers", "serve"):
        print(__doc__)
        return 1
    providers = load_config(os.environ.get("MDV_CONFIG"))
    if argv[1] == "providers":
        print(json.dumps(status(providers), indent=2, ensure_ascii=False))
    elif argv[1] == "ask":
        prompt = " ".join(a for a in argv[2:] if not a.startswith("--"))
        r = route([{"role": "user", "content": prompt}], providers, local_only="--local" in argv)
        print(f"[{r['provider']}] {r['text']}")
        for k, v in r["errors"].items():
            print(f"  (saltado {k}: {v})", file=sys.stderr)
    else:
        port = int(argv[argv.index("--port") + 1]) if "--port" in argv else 8787
        print(f"Router en http://127.0.0.1:{port}  (POST /chat, GET /providers)")
        HTTPServer(("127.0.0.1", port), make_handler(providers)).serve_forever()
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
