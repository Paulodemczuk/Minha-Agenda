"""Registre faltas por disciplina e data sem alterar os totais existentes."""

import sqlalchemy as sa

from alembic import op

revision = "falta_por_aula"
down_revision = "8025399ff988"
branch_labels = None
depends_on = None


def upgrade():
    if not op.get_context().as_sql and sa.inspect(op.get_bind()).has_table(
        "faltas_aulas"
    ):
        return
    op.create_table(
        "faltas_aulas",
        sa.Column("id", sa.UUID(), primary_key=True, nullable=False),
        sa.Column("disciplina_id", sa.UUID(), nullable=False),
        sa.Column("data", sa.Date(), nullable=False),
        sa.Column("horas", sa.Integer(), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(
            ["disciplina_id"], ["disciplinas.id"], ondelete="CASCADE"
        ),
        sa.UniqueConstraint("disciplina_id", "data", name="uq_falta_disciplina_data"),
    )
    op.create_index("ix_faltas_aulas_disciplina_id", "faltas_aulas", ["disciplina_id"])
    op.create_index("ix_faltas_aulas_data", "faltas_aulas", ["data"])


def downgrade():
    op.drop_table("faltas_aulas")
