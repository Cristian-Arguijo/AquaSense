from collections.abc import Generator

from sqlalchemy import create_engine, inspect, text
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.config import settings


class Base(DeclarativeBase):
    """Base de los modelos SQLAlchemy."""


connect_args = {"check_same_thread": False} if settings.database_url.startswith("sqlite") else {}
engine = create_engine(settings.database_url, connect_args=connect_args, pool_pre_ping=True)
SessionLocal = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)


def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def ensure_schema() -> None:
    """Crea las tablas y añade columnas nuevas a bases existentes (el proyecto aún no usa Alembic)."""
    Base.metadata.create_all(bind=engine)
    inspector = inspect(engine)
    if "tanks" in inspector.get_table_names():
        columns = {column["name"] for column in inspector.get_columns("tanks")}
        if "user_id" not in columns:
            with engine.begin() as connection:
                connection.execute(text("ALTER TABLE tanks ADD COLUMN user_id VARCHAR(36)"))
