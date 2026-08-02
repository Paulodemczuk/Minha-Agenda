import uuid
from datetime import date, datetime
from typing import TYPE_CHECKING

from sqlalchemy import Date, DateTime, ForeignKey, String, UniqueConstraint, func
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base

if TYPE_CHECKING:
    from app.models.disciplina import Disciplina


class AulaCancelada(Base):
    """Modelo ORM que representa uma exceção de aula cancelada de uma disciplina."""

    __tablename__ = "aulas_canceladas"

    __table_args__ = (
        UniqueConstraint("disciplina_id", "data", name="uq_disciplina_data_cancelada"),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    disciplina_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("disciplinas.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    data: Mapped[date] = mapped_column(
        Date,
        nullable=False,
        index=True,
    )
    motivo: Mapped[str | None] = mapped_column(
        String(200),
        nullable=True,
    )

    disciplina: Mapped["Disciplina"] = relationship(
        "Disciplina",
        back_populates="aulas_canceladas",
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
        return f"<AulaCancelada disciplina_id={self.disciplina_id} data={self.data}>"
