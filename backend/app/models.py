import sqlalchemy.orm as orm
from app import db

class Supplier(db.Model):
    id: orm.Mapped[int] = orm.mapped_column(primary_key=True)
    name: orm.Mapped[str]
    contact: orm.Mapped[str]
    email: orm.Mapped[str]
    phone: orm.Mapped[str]

    def __repr__(self):
        return f'<Supplier {self.name}>'


class Customer(db.Model):
    id: orm.Mapped[int] = orm.mapped_column(primary_key=True)
    name: orm.Mapped[str]
    email: orm.Mapped[str]
    phone: orm.Mapped[str]

