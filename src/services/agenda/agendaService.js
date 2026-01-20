import { conexion } from '../../db/conexion.js';

async function getTurno(idTurno) {
	const [rows] = await conexion.query(
		`SELECT ait.nombrePaciente, ait.fecha, ait.agendaID, CONCAT(u.uNombre, ' ', u.uApellido) AS nombreTitular, ai.turneroID, c.cDocumento AS dni
			FROM hm_agenda_institucional_turnos ait
			INNER JOIN hm_agenda_institucional ai ON ai.id = ait.agendaID
            LEFT JOIN hm_users u 
                ON ai.titularTipo = 'USER'
               	AND ai.titularID   = u.iduser

            LEFT JOIN hm_areas_equipos equipo
                ON ai.titularTipo = 'EQUIPO'
               	AND ai.titularID   = equipo.id
			INNER JOIN hm_clientes c ON c.idcli = ait.idcli AND ait.idcli IS NOT NULL
			WHERE ait.id = ?
			LIMIT 1`,
		[idTurno]
	);
	return rows[0] || null;
}

async function getConsultorioFijo(agendaID, franja) {
	const [rows] = await conexion.query(
		`SELECT numero, piso
			FROM hm_agenda_institucional_consultorio_fijo
			WHERE agendaID = ? AND franja = ?
			LIMIT 1`,
		[agendaID, franja]
	);
	return rows[0] || null;
}

async function getConsultorioRotativo(agendaID, franja, diaCodigo) {
	const [rows] = await conexion.query(
		`SELECT numero, piso
			FROM hm_agenda_institucional_consultorio_rotativo
			WHERE agendaID = ? AND franja = ? AND dia = ?
			LIMIT 1`,
		[agendaID, franja, diaCodigo]
	);
	return rows[0] || null;
}

export { getTurno, getConsultorioFijo, getConsultorioRotativo };