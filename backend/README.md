# Backend AquaSense

API FastAPI para recibir y consultar telemetría del sensor. La implementación se entrega por fases; esta primera fase deja lista la estructura, la configuración, la base SQLAlchemy, la seguridad base y `GET /health`.

## Requisitos

- Python 3.11 o superior.
- PowerShell y Git para Windows.

## Preparar el entorno (PowerShell)

Desde la raíz del repositorio:

```powershell
cd backend
py -3.11 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
Copy-Item .env.example .env
```

Edita `.env` y sustituye `ADMIN_KEY`, `APP_API_KEY` y los tokens de `DEVICE_TOKENS`. No publiques `.env`.

## Ejecutar

Desde `backend/`:

```powershell
uvicorn app.main:app --port 8000 --reload
```

Abre `http://127.0.0.1:8000/health` y `http://127.0.0.1:8000/docs`.

La prueba inicial de salud se ejecuta con `python -m pytest` desde `backend/`.

La base por defecto es SQLite (`aquasense.db`). Para cambiar de motor, establece `DATABASE_URL` en `.env`; por ejemplo, una URL SQLAlchemy de PostgreSQL con su driver instalado.

## Estado de esta fase

- `GET /health` comprueba que la API y la base estén disponibles.
- Las tablas de tanques, dispositivos y lecturas se crean al iniciar.
- Los routers de lectura, tanques y dispositivos están preparados para las fases siguientes.
- Las cabeceras de administración, app y dispositivo ya tienen validadores base; todavía no hay endpoints de escritura o consulta.

Las lecturas, el vínculo Wokwi, conversión de nivel, semilla y guía de túnel se incorporarán en las fases siguientes.
