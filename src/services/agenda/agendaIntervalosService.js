import { conexion } from '../../db/conexion.js';

const toMinutes = (hhmm) => {
	const [h = '0', m = '0'] = String(hhmm).split(':');
	return Number(h) * 60 + Number(m);
};

const toHHMM = (minutes) => {
	const h = Math.floor(minutes / 60)
		.toString()
		.padStart(2, '0');
	const m = (minutes % 60).toString().padStart(2, '0');
	return `${h}:${m}`;
};

// Aliases estilo PHP
const hmToMinutes = (hhmm = null) => {
	if (!hhmm) return null;
	return toMinutes(String(hhmm).slice(0, 5));
};

const minutesToHm = (mins) => toHHMM(Number(mins));

function diaActual2L() {
	const map = ['DO', 'LU', 'MA', 'MI', 'JU', 'VI', 'SA'];
	const idx = new Date().getDay();
	return map[idx] ?? '';
}

function mergeIntervals(intervals) {
	const sorted = [...intervals]
		.map(([ini, fin]) => [toMinutes(ini), toMinutes(fin)])
		.filter(([ini, fin]) => Number.isFinite(ini) && Number.isFinite(fin) && ini < fin)
		.sort((a, b) => a[0] - b[0]);

	const merged = [];
	for (const [start, end] of sorted) {
		if (!merged.length || start > merged[merged.length - 1][1]) {
			merged.push([start, end]);
		} else {
			merged[merged.length - 1][1] = Math.max(merged[merged.length - 1][1], end);
		}
	}

	return merged.map(([ini, fin]) => [toHHMM(ini), toHHMM(fin)]);
}

function aplicarBloqueos(base, bloqueos) {
	// base y bloqueos en formato [['HH:MM','HH:MM'], ...]; restamos bloqueos del base
	let current = base
		.map(([ini, fin]) => [toMinutes(ini), toMinutes(fin)])
		.filter(([i, f]) => i < f);

	const blocks = bloqueos
		.map(([ini, fin]) => [toMinutes(ini), toMinutes(fin)])
		.filter(([i, f]) => i < f);

	for (const [bStart, bEnd] of blocks) {
		const next = [];
		for (const [s, e] of current) {
			// sin superposición
			if (bEnd <= s || bStart >= e) {
				next.push([s, e]);
				continue;
			}
			// recortes
			if (bStart > s) next.push([s, Math.max(s, bStart)]);
			if (bEnd < e) next.push([Math.min(e, bEnd), e]);
		}
		current = next;
	}

	return current.map(([ini, fin]) => [toHHMM(ini), toHHMM(fin)]);
}

function determinarFranjaPorHora(horaHHmm, intervalosFinales) {
	if (!horaHHmm || !Array.isArray(intervalosFinales)) return null;
	console.log(horaHHmm)
	for (let idx = 0; idx < intervalosFinales.length; idx += 1) {
		const [ini, fin] = intervalosFinales[idx] || [];
		if (!ini || !fin) continue;
		if (horaHHmm >= ini && horaHHmm <= fin) {
			return idx + 1;
		}
	}

	return null;
}

async function obtenerIntervalosAgenda(agendaID, diaCodigo, fechaISO) {
	const [rows] = await conexion.query(
		`SELECT horaInicio, horaFin, modo, efecto, activo
			 FROM hm_agenda_institucional_intervalos
			WHERE agendaID = ? AND dia = ? AND activo = 1
				AND ( (fechaInicioVigencia IS NULL OR DATE(?) >= DATE(fechaInicioVigencia))
							AND (fechaFinVigencia IS NULL OR DATE(?) <= DATE(fechaFinVigencia)) )
			ORDER BY horaInicio ASC`,
		[agendaID, diaCodigo, fechaISO, fechaISO]
	);

	const todos = rows
		.map((row) => ({
			ini: String(row.horaInicio ?? '').slice(0, 5),
			fin: String(row.horaFin ?? '').slice(0, 5),
			modo: String(row.modo ?? '').toUpperCase(),
			efecto: String(row.efecto ?? '').toUpperCase(),
		}))
		.filter((r) => r.ini && r.fin);

	if (!todos.length) {
		return { intervalos_finales: [], clusters: [] };
	}

	const bloqueos = todos.filter((t) => t.modo === 'BLOQUEO');
	const reemplazos = todos.filter((t) => t.modo !== 'BLOQUEO' && t.efecto === 'REEMPLAZA');
	const agrega = todos.filter((t) => t.modo !== 'BLOQUEO' && t.efecto !== 'REEMPLAZA');

	const fuente = reemplazos.length ? reemplazos : agrega;
	const base = mergeIntervals(fuente.map((t) => [t.ini, t.fin]));
	const bloqSimple = bloqueos.map((t) => [t.ini, t.fin]);
	const finales = aplicarBloqueos(base, bloqSimple);

	return {
		intervalos_finales: finales,
		clusters: finales,
	};
}

export { obtenerIntervalosAgenda, determinarFranjaPorHora, diaActual2L };