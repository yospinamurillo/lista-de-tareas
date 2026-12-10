import os
import mysql.connector
from mysql.connector import Error
from dotenv import load_dotenv

load_dotenv()


def get_connection():
    """Crea y devuelve una conexión a MySQL usando variables de entorno."""
    return mysql.connector.connect(
        host=os.getenv("DB_HOST", "localhost"),
        port=int(os.getenv("DB_PORT", "3306")),
        user=os.getenv("DB_USER", "root"),
        password=os.getenv("DB_PASSWORD", ""),
        database=os.getenv("DB_NAME", "tareas_app"),
    )


def init_db():
    """Verifica que la conexión funcione y que las tablas existan."""
    conn = get_connection()
    conn.close()


# --- Usuarios ---

def create_user(username, password_hash):
    conn = get_connection()
    try:
        cur = conn.cursor()
        cur.execute(
            "INSERT INTO users (username, password_hash) VALUES (%s, %s)",
            (username, password_hash),
        )
        conn.commit()
        return cur.lastrowid
    finally:
        conn.close()


def get_user_by_username(username):
    conn = get_connection()
    try:
        cur = conn.cursor(dictionary=True)
        cur.execute(
            "SELECT id, username, password_hash, created_at FROM users WHERE username = %s",
            (username,),
        )
        return cur.fetchone()
    finally:
        conn.close()


# --- Tareas ---

def list_tasks(user_id):
    conn = get_connection()
    try:
        cur = conn.cursor(dictionary=True)
        cur.execute(
            """
            SELECT id, title, description, done, created_at
            FROM tasks
            WHERE user_id = %s
            ORDER BY created_at DESC
            """,
            (user_id,),
        )
        return cur.fetchall()
    finally:
        conn.close()


def create_task(user_id, title, description):
    conn = get_connection()
    try:
        cur = conn.cursor(dictionary=True)
        cur.execute(
            "INSERT INTO tasks (user_id, title, description) VALUES (%s, %s, %s)",
            (user_id, title, description),
        )
        conn.commit()
        new_id = cur.lastrowid
        cur.execute(
            "SELECT id, title, description, done, created_at FROM tasks WHERE id = %s",
            (new_id,),
        )
        return cur.fetchone()
    finally:
        conn.close()


def toggle_task(user_id, task_id):
    conn = get_connection()
    try:
        cur = conn.cursor()
        cur.execute(
            "UPDATE tasks SET done = NOT done WHERE id = %s AND user_id = %s",
            (task_id, user_id),
        )
        conn.commit()
        return cur.rowcount > 0
    finally:
        conn.close()


def delete_task(user_id, task_id):
    conn = get_connection()
    try:
        cur = conn.cursor()
        cur.execute(
            "DELETE FROM tasks WHERE id = %s AND user_id = %s",
            (task_id, user_id),
        )
        conn.commit()
        return cur.rowcount > 0
    finally:
        conn.close()
