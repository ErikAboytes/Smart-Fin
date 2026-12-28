// Fecha de hoy en la zona del usuario (YYYY-MM-DD). toISOString() daría el día siguiente por la tarde en México.
export const todayISO = () => new Date().toLocaleDateString('en-CA');
