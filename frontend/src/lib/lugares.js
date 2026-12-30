// Horarios, distancias y enlaces de los comercios.
import { hora } from './rodadas';

const DIAS = ['', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];

/** { abierto: true | false | null, estado, detalle }. Sin horario por dia usa el texto del comercio. */
export function estadoDe({ horarios = [], horario }, ahora = new Date()) {
  if (horarios.length === 0) return { abierto: null, estado: 'Horario:', detalle: horario || 'sin confirmar' };

  const hoy = ahora.getDay() || 7;
  const reloj = `${String(ahora.getHours()).padStart(2, '0')}:${String(ahora.getMinutes()).padStart(2, '0')}:00`;
  const abierto = horarios.find((h) => h.dia === hoy && h.abre <= reloj && reloj < h.cierra);
  if (abierto) return { abierto: true, estado: 'Abierto', detalle: `hasta las ${hora(abierto.cierra)}` };

  for (let k = 0; k <= 7; k++) {
    const dia = ((hoy - 1 + k) % 7) + 1;
    const turno = horarios.find((h) => h.dia === dia && (k > 0 || h.abre > reloj));
    if (turno) {
      const cuando = k === 0 ? 'hoy' : k === 1 ? 'mañana' : `el ${DIAS[dia]}`;
      return { abierto: false, estado: 'Cerrado', detalle: `abre ${cuando} a las ${hora(turno.abre)}` };
    }
  }
  return { abierto: false, estado: 'Cerrado', detalle: '' };
}

/** Junta los dias seguidos con el mismo horario: [["Lunes a sábado", "8:00 a. m. a 6:00 p. m."]]. */
export function semanaDe(horarios) {
  const grupos = [];
  horarios.forEach(({ dia, abre, cierra }) => {
    const horas = `${hora(abre)} a ${hora(cierra)}`;
    const ultimo = grupos[grupos.length - 1];
    if (ultimo && ultimo.horas === horas && ultimo.hasta === dia - 1) ultimo.hasta = dia;
    else grupos.push({ desde: dia, hasta: dia, horas });
  });
  return grupos.map(({ desde, hasta, horas }) => {
    const nombre = desde === hasta ? DIAS[desde] : desde === 1 && hasta === 7 ? 'todos los días' : `${DIAS[desde]} a ${DIAS[hasta]}`;
    return [nombre.charAt(0).toUpperCase() + nombre.slice(1), horas];
  });
}

/** Metros en linea recta entre dos ubicaciones. */
export function metrosEntre(a, b) {
  const rad = Math.PI / 180;
  const h = Math.sin(((b.lat - a.lat) * rad) / 2) ** 2
    + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lng - a.lng) * rad) / 2) ** 2;
  return 12742000 * Math.asin(Math.sqrt(h));
}

/** "650 m" o "1,8 km" */
export const distancia = (m) => (m < 950
  ? `${Math.max(50, Math.round(m / 50) * 50)} m`
  : `${(m / 1000).toLocaleString('es-CO', { maximumFractionDigits: 1 })} km`);

/** Abre la navegacion del celular, con la ruta en bicicleta. */
export const comoLlegar = ({ ubicacion, direccion }) => {
  const destino = ubicacion ? `${ubicacion.lat},${ubicacion.lng}` : direccion || '';
  return `https://www.google.com/maps/dir/?api=1&travelmode=bicycling&destination=${encodeURIComponent(destino)}`;
};
