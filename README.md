# Gestor de Tareas (Flask + MySQL)

Aplicación web sencilla para registrar usuarios y gestionar una lista de tareas (crear, marcar como hecha, eliminar).  
Cumple la práctica solicitada:

- **Frontend:** HTML, CSS y JavaScript (interfaz interactiva, sin recargar la página).
- **Backend:** Python con Flask (API REST + render de la página).
- **Base de datos:** MySQL (usuarios y tareas con relación).
- **Entorno:** uso de entorno virtual de Python (`venv`).

## Estructura

```
tareas_mysql/
├── app.py              # Servidor Flask y rutas de la API
├── db.py               # Conexión y consultas a MySQL
├── schema.sql          # Script para crear la base de datos y tablas
├── requirements.txt    # Dependencias de Python
├── .env.example        # Plantilla de variables de entorno
├── .gitignore
├── templates/
│   └── index.html      # Página principal
└── static/
    ├── styles.css      # Estilos
    └── app.js          # Lógica del frontend (fetch a la API)
```

## Requisitos previos

- Python 3.10+ (probado con 3.12+)
- MySQL Server 8.0+ en ejecución
- Git (para subir el proyecto a GitHub)

## 1. Clonar o copiar el proyecto

```bash
git clone https://github.com/TU_USUARIO/tareas_mysql.git
cd tareas_mysql
```

> Si aún no lo has subido a GitHub, simplemente entra a la carpeta del proyecto:
> `cd tareas_mysql`

## 2. Crear y activar el entorno virtual

**Windows (PowerShell):**
```powershell
python -m venv .venv
.venv\Scripts\Activate.ps1
```

**Windows (CMD):**
```bat
python -m venv .venv
.venv\Scripts\activate.bat
```

**macOS / Linux:**
```bash
python3 -m venv .venv
source .venv/bin/activate
```

Cuando el entorno esté activo verás `(.venv)` al inicio de la terminal.

## 3. Instalar las dependencias

```bash
pip install -r requirements.txt
```

## 4. Crear la base de datos en MySQL

Abre tu cliente de MySQL y ejecuta el script:

```bash
mysql -u root -p < schema.sql
```

O copia y pega el contenido de `schema.sql` en MySQL Workbench / phpMyAdmin.

Esto crea la base de datos `tareas_app` con las tablas `users` y `tasks`.

## 5. Configurar las variables de entorno

Copia la plantilla y edita los valores:

**Windows (PowerShell):**
```powershell
Copy-Item .env.example .env
```

**macOS / Linux:**
```bash
cp .env.example .env
```

Edita `.env` con tus datos reales:

```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=tu_clave_real
DB_NAME=tareas_app
SECRET_KEY=una-clave-secreta-larga-y-aleatoria
```

## 6. Ejecutar la aplicación

```bash
python app.py
```

Abre el navegador en: **http://127.0.0.1:5000**

## 7. Uso

1. Crea una cuenta (usuario + contraseña).
2. Inicia sesión.
3. Agrega tareas con título y descripción opcional.
4. Marca tareas como hechas o elimínalas.
5. Filtra por **Todas / Pendientes / Hechas**.

Los datos se guardan en MySQL, así que persisten al cerrar el navegador o reiniciar el servidor.

## Subir a GitHub

Desde la carpeta del proyecto (con el entorno virtual ya creado, que será ignorado por `.gitignore`):

```bash
git init
git add .
git commit -m "Initial commit: gestor de tareas Flask + MySQL"
git branch -M main
git remote add origin https://github.com/TU_USUARIO/tareas_mysql.git
git push -u origin main
```

> Reemplaza `TU_USUARIO/tareas_mysql` por el nombre real de tu repositorio.
> Crea el repositorio vacío en GitHub antes de hacer `git push`.

## Notas

- Las contraseñas se guardan con hash (`werkzeug.security`), no en texto plano.
- El archivo `.env` **no** se sube a GitHub (está en `.gitignore`). Comparte solo `.env.example`.
- Si MySQL no está en ejecución o las credenciales son incorrectas, la app mostrará un aviso al iniciar y los endpoints devolverán error hasta que se corrija la conexión.
