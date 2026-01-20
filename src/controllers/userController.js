import { estaLogueado } from '../services/user/userService.js';

async function verificarAutenticacion(ucode) {
    const logueado = await estaLogueado(ucode);
    return logueado;
}

export { verificarAutenticacion };