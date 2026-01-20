import { conexion } from '../../db/conexion.js';

async function estaLogueado(ucode) {
    const [rows] = await conexion.query(
        `SELECT *
            FROM hm_users
            WHERE uCodigo = ?`,
        [ucode]
    );
    return (rows[0]?.cantidad || 0) > 0;
}

export { estaLogueado };