import uuid
from datetime import date, datetime

from sqlalchemy import Date, DateTime, ForeignKey, Integer, UniqueConstraint, func
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class FaltaAula(Base):
    __tablename__ = "faltas_aulas"
    __table_args__ = (
        UniqueConstraint("disciplina_id", "data", name="uq_falta_disciplina_data"),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    disciplina_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("disciplinas.id", ondelete="CASCADE"),
        index=True,
    )
    data: Mapped[date] = mapped_column(Date, index=True)
    horas: Mapped[int] = mapped_column(Integer)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )
