import os
from functools import wraps

from dotenv import load_dotenv
from flask import Flask, jsonify, render_template, request, session
from werkzeug.security import check_password_hash, generate_password_hash

import db

load_dotenv()

app = Flask(__name__)
app.secret_key = os.getenv("SECRET_KEY", "dev-secret-change-me")


def login_required(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        if "user_id" not in session:
            return jsonify({"error": "No autenticado"}), 401
        return fn(*args, **kwargs)

    return wrapper


@app.route("/")
def index():
    return render_template("index.html")


# --- Auth ---

@app.route("/api/register", methods=["POST"])
def register():
    data = request.get_json(silent=True) or {}
    username = (data.get("username") or "").strip()
    password = data.get("password") or ""

    if len(username) < 3 or len(username) > 50:
        return jsonify({"error": "El usuario debe tener entre 3 y 50 caracteres"}), 400
    if len(password) < 6:
        return jsonify({"error": "La contraseña debe tener al menos 6 caracteres"}), 400

    existing = db.get_user_by_username(username)
    if existing:
        return jsonify({"error": "El usuario ya existe"}), 409

    password_hash = generate_password_hash(password)
    user_id = db.create_user(username, password_hash)
    session["user_id"] = user_id
    session["username"] = username
    return jsonify({"ok": True, "user": {"id": user_id, "username": username}}), 201


@app.route("/api/login", methods=["POST"])
def login():
    data = request.get_json(silent=True) or {}
    username = (data.get("username") or "").strip()
    password = data.get("password") or ""

    user = db.get_user_by_username(username)
    if not user or not check_password_hash(user["password_hash"], password):
        return jsonify({"error": "Usuario o contraseña incorrectos"}), 401

    session["user_id"] = user["id"]
    session["username"] = user["username"]
    return jsonify({"ok": True, "user": {"id": user["id"], "username": user["username"]}})


@app.route("/api/logout", methods=["POST"])
def logout():
    session.clear()
    return jsonify({"ok": True})


@app.route("/api/me")
def me():
    if "user_id" not in session:
        return jsonify({"authenticated": False})
    return jsonify(
        {
            "authenticated": True,
            "user": {"id": session["user_id"], "username": session["username"]},
        }
    )


# --- Tasks ---

@app.route("/api/tasks", methods=["GET"])
@login_required
def get_tasks():
    tasks = db.list_tasks(session["user_id"])
    # Normalizar tipos para JSON
    for t in tasks:
        t["done"] = bool(t["done"])
        if t.get("created_at"):
            t["created_at"] = t["created_at"].isoformat(sep=" ", timespec="seconds")
    return jsonify({"tasks": tasks})


@app.route("/api/tasks", methods=["POST"])
@login_required
def add_task():
    data = request.get_json(silent=True) or {}
    title = (data.get("title") or "").strip()
    description = (data.get("description") or "").strip()

    if not title:
        return jsonify({"error": "El título es obligatorio"}), 400
    if len(title) > 150:
        return jsonify({"error": "El título es demasiado largo (máx. 150)"}), 400

    task = db.create_task(session["user_id"], title, description)
    task["done"] = bool(task["done"])
    if task.get("created_at"):
        task["created_at"] = task["created_at"].isoformat(sep=" ", timespec="seconds")
    return jsonify({"task": task}), 201


@app.route("/api/tasks/<int:task_id>/toggle", methods=["PATCH"])
@login_required
def toggle(task_id):
    ok = db.toggle_task(session["user_id"], task_id)
    if not ok:
        return jsonify({"error": "Tarea no encontrada"}), 404
    return jsonify({"ok": True})


@app.route("/api/tasks/<int:task_id>", methods=["DELETE"])
@login_required
def remove(task_id):
    ok = db.delete_task(session["user_id"], task_id)
    if not ok:
        return jsonify({"error": "Tarea no encontrada"}), 404
    return jsonify({"ok": True})


@app.errorhandler(500)
def server_error(_e):
    return jsonify({"error": "Error interno del servidor"}), 500


if __name__ == "__main__":
    # Verificación temprana de conexión a la base de datos
    try:
        db.init_db()
        print("Conexión a MySQL OK.")
    except Exception as e:
        print("ADVERTENCIA: no se pudo conectar a MySQL al iniciar.")
        print(f"  Detalle: {e}")
        print("  Revisa tu archivo .env y que MySQL esté en ejecución.")

    app.run(debug=True, host="127.0.0.1", port=5000)
