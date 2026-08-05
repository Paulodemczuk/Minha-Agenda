import uuid
from datetime import date, datetime
from typing import TYPE_CHECKING

from sqlalchemy import Date, DateTime, Float, ForeignKey, String, UniqueConstraint, func
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base

if TYPE_CHECKING:
    from app.models.disciplina import Disciplina


class Avaliacao(Base):
    __tablename__ = "avaliacoes"
    __table_args__ = (
        UniqueConstraint(
            "disciplina_id",
            "nome",
            name="uq_avaliacao_disciplina_nome",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )

    disciplina_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("disciplinas.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    disciplina: Mapped["Disciplina"] = relationship(
        "Disciplina", back_populates="avaliacoes"
    )

    nome: Mapped[str] = mapped_column(String(100), nullable=False)
    data_avaliacao: Mapped[date | None] = mapped_column(Date, nullable=True)
    peso: Mapped[float] = mapped_column(Float, nullable=False, default=1.0)
    nota_obtida: Mapped[float | None] = mapped_column(Float, nullable=True)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
        onupdate=func.now(),
    )