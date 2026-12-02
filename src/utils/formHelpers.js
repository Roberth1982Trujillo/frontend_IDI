export const formatOdsNombre = (o) => {
  if (!o) return '';
  const nom = (o.nombre || '').trim();
  if (/^ODS\s*\d+\s*:/i.test(nom)) return nom;
  return o.numero ? `ODS ${o.numero}: ${nom}` : nom;
};

export const formatLineaNombre = (l) => {
  if (!l) return '';
  const nom = (l.nombre || '').trim();
  if (/^Línea\s*\d+\s*:/i.test(nom)) return nom;
  return l.numero ? `${l.numero}. ${nom}` : nom;
};

export const normalizeUrl = (value) => {
  const trimmed = (value || '').trim();
  if (!trimmed) return '';
  if (/^no\s*tiene$/i.test(trimmed)) return trimmed;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
};

export const isAdminRole = (user) =>
  user?.rol === 'ROLE_ADMIN' || user?.rol === 'ADMIN';
