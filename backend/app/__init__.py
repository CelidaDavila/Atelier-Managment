from flask import Flask
from flask_sqlalchemy import SQLAlchemy
from flask_migrate import Migrate

from config import Config

app = Flask(__name__)
app.config.from_object(Config)
db = SQLAlchemy(app)
migrate = Migrate(app, db)

from app.routes import bp
from app.sales import bp as sales_bp
from app.products import bp as products_bp

app.register_blueprint(bp)
app.register_blueprint(sales_bp)
app.register_blueprint(products_bp)
