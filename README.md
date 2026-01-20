# Node HTTP + WebSocket starter

Servidor base con Express y WebSocket para manejar peticiones HTTP y conexiones en tiempo real.

## Requisitos
- Node.js 18 o superior

## Instalación
```bash
npm install
```

## Ejecución
- Desarrollo con recarga: `npm run dev`
- Producción simple: `npm start`

## Endpoints HTTP
- `GET /health` devuelve `{ "status": "ok" }`.
- `POST /broadcast` cuerpo JSON `{ "message": "texto" }` y reenvía a todos los clientes WebSocket conectados.

## WebSocket
- Conectarse al mismo host/puerto del servidor. Ejemplo en el navegador:
```js
const socket = new WebSocket('ws://localhost:3000');
socket.onmessage = (event) => console.log('mensaje', event.data);
socket.onopen = () => socket.send('hola desde el cliente');
```
- Mensajes recibidos por WebSocket se reenvían a todos los clientes como `{ type: 'ws-message', message: '<texto>' }`.
- Mensajes enviados por HTTP `/broadcast` se reenvían como `{ type: 'http-broadcast', message: '<texto>' }`.

## Configuración
- Variable `PORT` opcional en un archivo `.env` (ver `.env.example`). Valor predeterminado: `3000`.

## Subir a GitHub (sin secretos)
- Asegúrate de NO publicar el archivo `.env`. Ya está excluido por [.gitignore](.gitignore) y hay una plantilla en [.env.example](.env.example).
- Pasos:
	1. Inicializa Git en el proyecto.
	2. Crea el primer commit.
	3. Crea un repositorio en GitHub y sube los cambios.

### Comandos (PowerShell en Windows)
```powershell
Push-Location "C:\Human-node"

# Inicializa el repo y verifica que .env esté ignorado
git init
git status

# Crea el primer commit
git add .
git commit -m "Initialize project with .gitignore and env example"

# Conecta con GitHub (opción A: web)
# 1) Crea un repo vacío en GitHub llamado "human-node"
# 2) Reemplaza la URL abajo por la de tu repo
git remote add origin https://github.com/<tu-usuario>/human-node.git
git branch -M main
git push -u origin main

# Conecta con GitHub (opción B: GH CLI, requiere 'gh auth login')
# gh repo create <tu-usuario>/human-node --private --source . --remote origin --push

Pop-Location
```

### Buenas prácticas
- Nunca subas `.env` ni credenciales; usa `.env.example` para compartir el formato.
- Revisa [.gitignore](.gitignore) para confirmar que `node_modules/`, logs y archivos temporales no se suben.
