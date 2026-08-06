import uuid
from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import JSON, DateTime, ForeignKey, String, UniqueConstraint, func
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base

if TYPE_CHECKING:
    from app.models.aula_cancelada import AulaCancelada
    from app.models.avaliacao import Avaliacao
    from app.models.semestre import Semestre


class Disciplina(Base):
    __tablename__ = "disciplinas"
    __table_args__ = (
        UniqueConstraint(
            "semestre_id",
            "nome",
            name="uq_disciplina_semestre_nome",
        ),
        UniqueConstraint("semestre_id", "sigla", name="uq_disciplina_semestre_sigla"),
        UniqueConstraint("semestre_id", "codigo", name="uq_disciplina_semestre_codigo"),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    semestre: Mapped["Semestre"] = relationship(
        "Semestre", back_populates="disciplinas"
    )
    semestre_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("semestres.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    aulas_canceladas: Mapped[list["AulaCancelada"]] = relationship(
        "AulaCancelada",
        back_populates="disciplina",
        cascade="all, delete-orphan",
    )
    avaliacoes: Mapped[list["Avaliacao"]] = relationship(
        "Avaliacao",
        back_populates="disciplina",
        cascade="all, delete-orphan",
    )

    nome: Mapped[str] = mapped_column(String(100), nullable=False)
    sigla: Mapped[str | None] = mapped_column(String(10), nullable=True)
    codigo: Mapped[str | None] = mapped_column(String(20), nullable=True)
    professor: Mapped[str | None] = mapped_column(String(50), nullable=True)
    sala: Mapped[str | None] = mapped_column(String(50), nullable=True)

    cor: Mapped[str] = mapped_column(String(20), nullable=False, default="#006633")


    codigo_horario: Mapped[str | None] = mapped_column(String(30), nullable=True)
    carga_horaria: Mapped[int] = mapped_column(default=30, nullable=False)
    horas_por_encontro: Mapped[int] = mapped_column(default=2, nullable=False)
    limite_faltas_horas: Mapped[int] = mapped_column(default=7, nullable=False)
    faltas_atuais_horas: Mapped[int] = mapped_column(default=0, nullable=False)

    dias_horarios: Mapped[dict | list | None] = mapped_column(
        JSON,
        nullable=True,
        default=list,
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
