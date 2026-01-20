import { broadcast } from '../ws/broadcast.js';
import { diaActual2L, obtenerIntervalosAgenda, determinarFranjaPorHora } from '../services/agenda/agendaIntervalosService.js';
import { getTurno, getConsultorioFijo, getConsultorioRotativo } from '../services/agenda/agendaService.js';
import { roomKeyAgenda } from '../utils.js';

async function notificarTurno(req, res) {
  const {
    accion,
    turnoID,
    agendaID,
    estado,
    fecha,
    inicioEspera,
    esSobreturno = 0,
    idcli = null,
    nombrePaciente = null,
    nombreTitular
  } = req.body || {};

  console.log('Notificación de turno recibida');

  const errors = [];
  if (!accion) errors.push('accion es requerido');
  if (!Number.isFinite(Number(turnoID))) errors.push('turnoID debe ser numérico');
  if (!Number.isFinite(Number(agendaID))) errors.push('agendaID debe ser numérico');
  if (!estado) errors.push('estado es requerido');
  if (!fecha) errors.push('fecha es requerido');
  if (!nombreTitular) errors.push('nombreTitular es requerido');

  if (errors.length) {
    return res.status(400).json({ errors });
  }

  console.log('Procesando notificación de turno:');

  const payload = {
    accion,
    turnoID: Number(turnoID),
    agendaID: Number(agendaID),
    estado,
    fecha,
    inicioEspera,
    esSobreturno: Number(esSobreturno) || 0,
    idcli: idcli ?? null,
    nombrePaciente: nombrePaciente ?? null,
    nombreTitular
  };

  const room = roomKeyAgenda(agendaID);
  const evento = "'turnos:notificacion'";
  const delivered = broadcast(room, payload, evento);
  return res.json({ status: 'received', delivered });
}

async function llamarPaciente(turnoID) {
    const turno = await getTurno(turnoID);
    if (!turno) {
        console.warn(`Turno con ID ${turnoID} no encontrado`);
        return;
    }

    if(!turno.turneroID) {
        console.warn(`Turno con ID ${turnoID} no tiene turnero asociado`);
        return;
    }

    var consultorioNumero = null;
    var consultorioPiso = null;

    const diaCorriente = diaActual2L();
    const intervalos = await obtenerIntervalosAgenda(turno.agendaID, diaCorriente, turno.fecha);
    const intervalosFinales = intervalos.intervalos_finales;
    
    // De la fecha del turno obtenemos la hora en formato HH:MM
    const date = new Date(turno.fecha);
    const hours = date.getHours().toString().padStart(2, '0');
    const minutes = date.getMinutes().toString().padStart(2, '0');
    const horaTurno = `${hours}:${minutes}`;
    const franja = determinarFranjaPorHora(horaTurno, intervalosFinales);
    const consultorioFijo = await getConsultorioFijo(turno.agendaID, franja);
    if(consultorioFijo) {
        consultorioNumero = consultorioFijo.numero;
        consultorioPiso = consultorioFijo.piso;
    } else {
        console.log(`No se encontró consultorio fijo para agendaID ${turno.agendaID}, franja ${franja}, ${diaCorriente}. Buscando rotativo...`);
        const consultorioRot = await getConsultorioRotativo(turno.agendaID, franja, diaCorriente);
        if(consultorioRot) {
            consultorioNumero = consultorioRot.numero;
            consultorioPiso = consultorioRot.piso;
        }
    }

    const payload = {
        accion: 'llamar',
        turnoID: Number(turnoID),
        agendaID: Number(turno.agendaID),
        nombrePaciente: turno.nombrePaciente,
        documentoPaciente: turno.dni,
        nombreTitular: turno.nombreTitular,
        fecha: turno.fecha,
        consultorioNumero: consultorioNumero,
        consultorioPiso: consultorioPiso
    };

    const room = `turnero:${turno.turneroID}`;
    const evento = "nuevo";
    const delivered = broadcast(room, payload, evento);
}

export { notificarTurno, llamarPaciente };