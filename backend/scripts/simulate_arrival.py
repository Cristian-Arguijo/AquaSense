"""Ensayo de la demostración sin Wokwi (plan B): envía por HTTP la secuencia completa de lecturas.

    nivel bajo -> llegada gradual del agua -> tanque lleno -> consumo -> nivel bajo

Solo usa la biblioteca estándar. Ejemplos (PowerShell, con el backend encendido):

    python scripts/simulate_arrival.py --token token-de-prueba --fast
    python scripts/simulate_arrival.py --token <DEVICE_TOKEN> --interval 3 --link --admin-key <ADMIN_KEY>
    python scripts/simulate_arrival.py --token <DEVICE_TOKEN> --tank-id <ID> --user-token <TOKEN> --fast

Sin --link, el dispositivo ya debe estar vinculado (desde la app, con `seed.py` o con POST /api/devices/link).
El backend promedia las últimas 3 distancias, así que el porcentaje que ve la app va un poco atrás de lo que se envía.
"""

from __future__ import annotations

import argparse
import json
import os
import sys
import time
import urllib.error
import urllib.request

# (etapa, porcentajes que se "miden")
STAGES: list[tuple[str, list[float]]] = [
    ("Nivel bajo", [12, 12, 12]),
    ("Llega el agua (subida gradual)", [18, 27, 36, 45, 54, 63, 72, 81, 90, 98]),
    ("Tanque lleno", [98, 98, 98, 98]),
    ("Consumo", [90, 78, 66, 54, 42, 30, 18, 12]),
    ("Otra vez nivel bajo", [12, 12, 12]),
]


def call(method: str, url: str, headers: dict[str, str], body: dict | None = None) -> tuple[int, object]:
    data = json.dumps(body).encode("utf-8") if body is not None else None
    request = urllib.request.Request(url, data=data, method=method, headers={"Content-Type": "application/json", **headers})
    try:
        with urllib.request.urlopen(request, timeout=10) as response:
            return response.status, json.loads(response.read() or b"null")
    except urllib.error.HTTPError as error:
        try:
            payload = json.loads(error.read() or b"null")
        except json.JSONDecodeError:
            payload = None
        return error.code, payload
    except urllib.error.URLError as error:
        sys.exit(f"No se pudo conectar con {url}: {error.reason}. ¿Está encendido el backend?")


def main() -> None:
    # la consola de Windows en español (cp1252) no imprime todos los símbolos: nunca debe fallar por eso
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(errors="replace")
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--base-url", default="http://localhost:8000", help="URL del backend (también sirve la del túnel)")
    parser.add_argument("--device-id", default="AQS-000123")
    parser.add_argument("--token", default=os.environ.get("DEVICE_TOKEN", "token-de-prueba"), help="token del dispositivo (DEVICE_TOKENS)")
    parser.add_argument("--height", type=float, default=120, help="altura útil del tanque en cm (distancia del sensor al fondo vacío)")
    parser.add_argument("--capacity", type=int, default=1000, help="capacidad en litros (solo con --link)")
    parser.add_argument("--interval", type=float, default=2.0, help="segundos entre lecturas")
    parser.add_argument("--fast", action="store_true", help="modo rápido: 0.2 s entre lecturas")
    parser.add_argument("--link", action="store_true", help="vincula el dispositivo antes de empezar (requiere --admin-key)")
    parser.add_argument("--admin-key", default=os.environ.get("ADMIN_KEY"))
    parser.add_argument("--tank-id", default="tank-demo", help="tanque a vincular con --link / a consultar al final")
    parser.add_argument("--user-token", default=os.environ.get("USER_TOKEN"), help="token de sesión para mostrar las alertas al final")
    parser.add_argument("--app-key", default=os.environ.get("APP_API_KEY"), help="alternativa a --user-token")
    args = parser.parse_args()

    base = args.base_url.rstrip("/")
    interval = 0.2 if args.fast else args.interval

    if args.link:
        if not args.admin_key:
            sys.exit("--link necesita --admin-key (o la variable ADMIN_KEY).")
        status, payload = call("POST", f"{base}/api/devices/link", {"x-admin-key": args.admin_key}, {
            "deviceId": args.device_id, "tankId": args.tank_id, "name": "Tanque de ensayo",
            "capacityLiters": args.capacity, "usableHeightCm": args.height, "lowThresholdPercent": 20,
        })
        print(f"Vínculo: HTTP {status} {payload}")
        if status != 200:
            sys.exit(1)

    total = sum(len(levels) for _, levels in STAGES)
    print(f"Enviando {total} lecturas a {base} cada {interval:g} s (altura {args.height:g} cm)\n")
    sent = 0
    for stage, levels in STAGES:
        print(f"== {stage}")
        for percent in levels:
            distance = round(args.height * (1 - percent / 100), 1)
            status, payload = call("POST", f"{base}/api/readings", {"x-device-token": args.token}, {"deviceId": args.device_id, "distanceCm": distance})
            sent += 1
            if status != 201:
                sys.exit(f"Lectura rechazada (HTTP {status}): {payload}. Revisa el token y que el dispositivo esté vinculado.")
            print(f"  {sent:>2}/{total}  mido {percent:>5.1f} %  distancia {distance:>6.1f} cm  -> backend: {payload['percent']:>5.1f} % · {payload['liters']} L")
            time.sleep(interval)

    credentials = {"x-user-token": args.user_token} if args.user_token else {"x-app-key": args.app_key} if args.app_key else None
    if credentials:
        print("\n== Resultado en el backend")
        _, alerts = call("GET", f"{base}/api/tanks/{args.tank_id}/alerts", credentials)
        _, arrivals = call("GET", f"{base}/api/tanks/{args.tank_id}/arrivals", credentials)
        if isinstance(alerts, list):
            for alert in reversed(alerts):
                print(f"  alerta  {alert['createdAt']}  {alert['type']:<12} {alert['message']}")
        if isinstance(arrivals, list):
            for arrival in arrivals:
                print(f"  llegada {arrival['startedAt']} -> {arrival['endedAt']}  +{arrival['litersGained']} L")
    else:
        print("\nListo. Para ver aquí las alertas al final, añade --tank-id y --user-token (o --app-key).")


if __name__ == "__main__":
    main()
