import uuid
from datetime import date, datetime
from typing import TYPE_CHECKING

from sqlalchemy import (
    CheckConstraint,
    Date,
    DateTime,
    ForeignKey,
    Integer,
    String,
    Text,
    func,
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base

if TYPE_CHECKING:
    from app.models.disciplina import Disciplina


class Tarefa(Base):
    __tablename__ = "tarefas"
    __table_args__ = (
        CheckConstraint("esforco >= 1 AND esforco <= 5", name="ck_tarefa_esforco"),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )

    titulo: Mapped[str] = mapped_column(String(150), nullable=False)
    descricao: Mapped[str | None] = mapped_column(Text, nullable=True)

    contexto: Mapped[str] = mapped_column(String(20), nullable=False, default="PESSOAL")
    esforco: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    data_limite: Mapped[date | None] = mapped_column(Date, nullable=True, index=True)

    disciplina_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("disciplinas.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    disciplina: Mapped["Disciplina | None"] = relationship("Disciplina")

    projeto_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True),
        nullable=True,
        index=True,
    )
    sprint_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True),
        nullable=True,
        index=True,
    )

    status: Mapped[str] = mapped_column(
        String(20), nullable=False, default="PENDENTE", index=True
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
