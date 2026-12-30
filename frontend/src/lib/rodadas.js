// Textos y datos de una rodada.

const fecha = (dia) => {
  const [a, m, d] = dia.split('-').map(Number);
  return new Date(a, m - 1, d);
};

const mayuscula = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const escribir = (dia, formato) => new Intl.DateTimeFormat('es-CO', formato).format(fecha(dia));

export const diaLargo = (dia) => mayuscula(escribir(dia, { weekday: 'long', day: 'numeric', month: 'long' }).replace(',', ''));
/** "Sábado 2" */
export const diaTitulo = (dia) => mayuscula(`${diaSemana(dia)} ${fecha(dia).getDate()}`);
export const diaSemana = (dia) => escribir(dia, { weekday: 'long' });

export function hora(valor) {
  const [h, m] = valor.split(':').map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'a. m.' : 'p. m.'}`;
}

export const kilometros = (v) => Number(v).toLocaleString('es-CO', { maximumFractionDigits: 1 });
export const metros = (v) => Math.round(v).toLocaleString('es-CO', { useGrouping: 'always' });

/** Junta las salidas por dia: [{ dia, salidas: [...] }], en el orden en que llegan. */
export function porDia(rodadas) {
  const dias = new Map();
  rodadas.forEach((r) => {
    if (!dias.has(r.dia)) dias.set(r.dia, []);
    dias.get(r.dia).push(r);
  });
  return [...dias].map(([dia, salidas]) => ({ dia, salidas }));
}

export const yaSalio = (rodada) => new Date(`${rodada.dia}T${rodada.hora_inicio}`) < new Date();

export const tituloDe = (rodada) => (rodada.ruta ? nombreCorto(rodada.ruta.nombre) : rodada.titulo);

/** "Ruta del Combeima" se muestra como "Combeima". */
export const nombreCorto = (nombre) => nombre.replace(/^Ruta (del|de la|de los|de las|de) /i, '');

/** "12 de abril", con el año si no es el actual. */
export function fechaCorta(valor) {
  const f = new Date(valor);
  const formato = { day: 'numeric', month: 'long' };
  if (f.getFullYear() !== new Date().getFullYear()) formato.year = 'numeric';
  return f.toLocaleDateString('es-CO', formato);
}

/** "8,2 km, 120 m de subida, dificultad baja" */
export const resumenDe = (ruta) =>
  [`${kilometros(ruta.distancia_km)} km`, ruta.elevacion > 0 && `${metros(ruta.elevacion)} m de subida`, `dificultad ${ruta.dificultad}`]
    .filter(Boolean)
    .join(', ');
