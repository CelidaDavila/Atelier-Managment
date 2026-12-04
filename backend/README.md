### Start the backend

\---

python -m venv my_env
.\my_env\Scripts\python.exe -m pip install Flask Flask-SQLAlchemy Flask-Migrate

.\my_env\Scripts\python.exe -m flask --app app db upgrade

.\my_env\Scripts\python.exe -m flask --app app run --port 5000

\---

Create the virtual environment and install dependencies on your first run. 

The database migration command initializes the local SQLite database and applies any pending migrations.

Leave the backend running at `http://127.0.0.1:5000`.
