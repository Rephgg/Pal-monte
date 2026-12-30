# Pal' Monte

Red social para ciclistas de Ibagué: encontrar rutas, comercios y talleres, y organizar
rodadas con otros ciclistas.

**Evidencia SENA:** GA8-220501096-AA1-EV01

## Tecnologías

| Parte | Carpeta | Tecnología | Dirección local |
|---|---|---|---|
| Web | `frontend/` | React + Vite | http://localhost:5173 |
| API | `backend/` | Node.js + Express | http://localhost:3000/api |
| Base de datos | `database/` | MySQL 8 (24 tablas) | puerto 3306 |

La web pide los datos a la API, y la API es la única que habla con la base de datos.

## Requisitos

- Node.js 22.12 o superior (también sirve 20.19)
- MySQL 8 o superior, o XAMPP con MySQL

## Primera vez

### 1. Importar la base de datos

> **Cuidado:** importar el archivo borra los datos que ya tengas en la base `palmonte`.

Con MySQL, desde el símbolo del sistema (CMD) y en la carpeta del proyecto:

```cmd
mysql -u root -p --default-character-set=utf8mb4 < database\palmonte.sql
```

Con XAMPP, abre phpMyAdmin, entra en **Importar** y elige `database/palmonte_xampp.sql`.

### 2. Iniciar la aplicación

Haz doble clic en `start.bat`. La primera vez crea los archivos `.env`, instala las
dependencias y abre la web en el navegador.

Si tu MySQL tiene contraseña, escríbela en `DB_PASSWORD`, dentro de `backend/.env`.

## Inicio manual

En dos terminales distintas:

```cmd
cd backend
npm install
npm run dev
```

```cmd
cd frontend
npm install
npm run dev
```

Antes, copia `backend/.env.example` y `frontend/.env.example` con el nombre `.env` en su
misma carpeta, y cambia `JWT_SECRET` por una clave propia.

## Comandos útiles

Se ejecutan dentro de `backend/`:

| Comando | Qué hace |
|---|---|
| `npm run migrar` | Actualiza la estructura de la base de datos sin borrar información. Se ejecuta solo al iniciar. |
| `npm run datos-demo` | Pone las rodadas de ejemplo en los próximos días, con varias salidas el mismo día. |

## Usuarios de prueba

La contraseña de todos es `123456`. Son solo para desarrollo.

| Correo | Rol |
|---|---|
| `carlos@email.com` | ciclista |
| `mariana@email.com` | ciclista |
| `laura@email.com` | ciclista |
| `andres@email.com` | organizador |
| `pedro@email.com` | administrador |

## Estructura

```
backend/
  src/routes/        Direcciones de la API y permisos
  src/controllers/   Lógica de cada módulo
  src/models/        Consultas a la base de datos
  src/middlewares/   Sesión, permisos y errores
  scripts/           Actualización de la base de datos
  pruebas.http       Peticiones de ejemplo (extensión REST Client)
frontend/
  src/pages/         Pantallas
  src/components/    Piezas compartidas
  src/estilos/       Colores, letras y diseño
  src/lib/           Maquetas de las montañas, modo oscuro y textos
  src/services/      Llamadas a la API
  src/context/       Sesión del usuario
database/            Scripts de la base de datos
```

## Seguridad

- Nunca subas archivos `.env`, tokens ni contraseñas al repositorio.
- Cada usuario solo puede ver y cambiar sus propios datos; el administrador puede gestionar todo.

## Versión en Python

La primera versión del proyecto (HTML y Python con FastAPI) está en la rama
`palmonte-python-u`.
