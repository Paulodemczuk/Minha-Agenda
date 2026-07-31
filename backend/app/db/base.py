from sqlalchemy.orm import DeclarativeBase


class Base(DeclarativeBase):
    pass


from app.models.semestre import Semestre  # noqa: E402, F401
