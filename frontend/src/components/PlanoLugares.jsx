import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { dibujarMaqueta } from '../lib/maqueta';
import { useTema } from '../lib/tema';
import { terrenoPlano } from '../lib/terreno';

let lienzoTexto;
// Tamano de letra elegido en el celular: 1 es el normal.
const letra = () => Math.min(2, parseFloat(getComputedStyle(document.documentElement).fontSize) / 16);
const anchoDe = (texto) => {
  lienzoTexto ??= document.createElement('canvas').getContext('2d');
  lienzoTexto.font = `700 ${16 * letra()}px Figtree, system-ui, sans-serif`;
  return Math.ceil(lienzoTexto.measureText(texto).width) + 6;
};

const chocan = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/** Pasa las coordenadas a pixeles y acomoda los nombres sin que se tapen. */
function acomodar(lugares, yo, elegido, { ancho, alto }) {
  const todos = [...lugares.map((l) => l.ubicacion), ...(yo ? [yo] : [])];
  const coseno = Math.cos((todos[0].lat * Math.PI) / 180);
  const xs = todos.map((p) => p.lng * coseno);
  const ys = todos.map((p) => -p.lat);
  const medio = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
  const margen = { lado: 74, arriba: 78, abajo: 60 };
  // Cuando estan muy juntos muestra al menos medio kilometro.
  const escala = Math.min(
    (ancho - margen.lado * 2) / Math.max(0.0045, Math.max(...xs) - Math.min(...xs)),
    (alto - margen.arriba - margen.abajo) / Math.max(0.0045, Math.max(...ys) - Math.min(...ys))
  );
  const puntos = todos.map((_, i) => ({
    x: ancho / 2 + (xs[i] - medio[0]) * escala,
    y: (alto + margen.arriba - margen.abajo) / 2 + (ys[i] - medio[1]) * escala,
  }));

  // Los que caen casi encima se separan un poco para poder tocarlos.
  for (let vuelta = 0; vuelta < 24; vuelta++) {
    for (let i = 0; i < lugares.length; i++) {
      for (let j = i + 1; j < lugares.length; j++) {
        const dx = puntos[j].x - puntos[i].x || 0.5;
        const dy = puntos[j].y - puntos[i].y;
        const d = Math.hypot(dx, dy);
        if (d >= 44) continue;
        const e = (44 - d) / 2 / d;
        puntos[i].x -= dx * e;
        puntos[i].y -= dy * e;
        puntos[j].x += dx * e;
        puntos[j].y += dy * e;
      }
    }
  }

  const cajas = puntos.map((p, i) => (i < lugares.length ? { x: p.x - 13, y: p.y - 34, w: 26, h: 34 } : { x: p.x - 9, y: p.y - 9, w: 18, h: 18 }));
  const orden = lugares.map((_, i) => i).sort((a, b) => (lugares[b].id === elegido) - (lugares[a].id === elegido));
  const nombres = {};
  const h = 22 * letra();
  orden.forEach((i) => {
    const { x, y } = puntos[i];
    const w = anchoDe(lugares[i].nombre);
    const subida = (lugares[i].id === elegido ? 42 : 32) + h;
    const lugar = [
      ['arriba', { x: Math.max(6, Math.min(ancho - w - 6, x - w / 2)), y: y - subida, w, h }],
      ['derecha', { x: x + 18, y: y - 8 - h, w, h }],
      ['izquierda', { x: x - 18 - w, y: y - 8 - h, w, h }],
      ['abajo', { x: Math.max(6, Math.min(ancho - w - 6, x - w / 2)), y: y + 4, w, h }],
    ].find(([, c]) => c.x >= 4 && c.x + w <= ancho - 4 && c.y >= 2 && c.y + c.h <= alto - 2 && !cajas.some((o, k) => k !== i && chocan(c, o)));
    if (!lugar) return;
    cajas.push(lugar[1]);
    nombres[lugares[i].id] = lugar[1];
  });
  return { puntos, nombres };
}

/** Plano ilustrativo: los lugares van en su posicion real y el relieve es un dibujo. */
export default function PlanoLugares({ lugares, elegido, onElegir, yo }) {
  const caja = useRef(null);
  const lienzo = useRef(null);
  const [medida, setMedida] = useState(null);
  const { tema } = useTema();

  useLayoutEffect(() => {
    const mira = new ResizeObserver(([{ contentRect: r }]) => setMedida({ ancho: Math.round(r.width), alto: Math.round(r.height) }));
    mira.observe(caja.current);
    return () => mira.disconnect();
  }, []);

  useEffect(() => {
    if (!medida) return;
    const { ancho, alto } = medida;
    const escala = Math.min(2, window.devicePixelRatio || 1);
    lienzo.current.width = ancho * escala;
    lienzo.current.height = alto * escala;
    dibujarMaqueta(lienzo.current.getContext('2d'), terrenoPlano(), {
      ancho: ancho * escala,
      alto: alto * escala,
      radio: Math.hypot(ancho, alto) * 0.6 * escala,
      cy: (alto / 2) * escala,
      giro: 0,
      plano: true,
      inclinacion: 0.95,
      oscuro: tema === 'oscuro',
    });
  }, [medida, tema]);

  const conUbicacion = useMemo(() => lugares.filter((l) => l.ubicacion), [lugares]);
  const plano = medida && conUbicacion.length ? acomodar(conUbicacion, yo, elegido, medida) : null;

  return (
    <div className="plano" ref={caja}>
      <canvas ref={lienzo} aria-hidden="true" />
      {plano && conUbicacion.map((l, i) => {
        const { x, y } = plano.puntos[i];
        const nombre = plano.nombres[l.id];
        return (
          <button key={l.id} type="button" className="pin" style={{ left: x, top: y }} aria-pressed={l.id === elegido} aria-label={l.nombre} onClick={() => onElegir(l.id)}>
            <svg viewBox="0 0 24 30" aria-hidden="true"><path d="M12 28.500S22.500 18.500 22.500 12A10.500 10.500 0 0 0 1.500 12C1.500 18.500 12 28.500 12 28.500Z" /></svg>
            {nombre && <span style={{ left: nombre.x - x + 24, top: nombre.y - y + 44, width: nombre.w }}>{l.nombre}</span>}
          </button>
        );
      })}
      {plano && yo && <span className="yo" style={{ left: plano.puntos[conUbicacion.length].x, top: plano.puntos[conUbicacion.length].y }} role="img" aria-label="Tú estás aquí" />}
      <small>Plano ilustrativo</small>
    </div>
  );
}
