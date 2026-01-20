import express from 'express';
import { notificarTurno } from '../controllers/agendaController.js';

const router = express.Router();

const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

router.post('/notificaciones/turnos', asyncHandler(notificarTurno));

export default router;