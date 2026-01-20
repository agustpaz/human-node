function dayKey(value) {
  if (typeof value === 'string' && value.length >= 10) {
    return value.slice(0, 10);
  }
  return new Date().toISOString().slice(0, 10);
}

function roomKeyAgenda(agendaID, dateStr) {
  const id = Number(agendaID);
  if (!Number.isFinite(id)) return null;
  const day = dayKey(dateStr);
  return `agenda:${id}:${day}`;
}


export { dayKey, roomKeyAgenda };