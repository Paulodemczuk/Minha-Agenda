import uuid
from datetime import date, datetime

from sqlalchemy import Date, DateTime, String, func
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class Feriado(Base):
    """Modelo ORM que representa um feriado ou recesso acadêmico."""

    __tablename__ = "feriados"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    data: Mapped[date] = mapped_column(
        Date,
        unique=True,
        index=True,
        nullable=False,
    )
    nome: Mapped[str] = mapped_column(
        String(100),
        nullable=False,
    )
    tipo: Mapped[str] = mapped_column(
        String(30),
        default="nacional",
        nullable=False,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
        onupdate=func.now(),
    )

    def __repr__(self) -> str:
        return f"<Feriado {self.data} - {self.nome}>"
