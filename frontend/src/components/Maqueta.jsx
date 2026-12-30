import { useEffect, useRef } from 'react';
import { dibujarMaqueta } from '../lib/maqueta';
import { useTema } from '../lib/tema';
import { terrenoDe } from '../lib/terreno';

const sinMovimiento = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Crea el dibujo de un canvas: estado, medidas y cuadros de animacion. */
function crearMotor(lienzo) {
  const x = lienzo.getContext('2d');
  const e = { terreno: null, siguiente: null, giro: -0.75, impulso: 0, sube: 0, avance: 0.5, meta: 0.5, oscuro: false, tomado: null, paso: 0 };
  let cuadro = 0;
  let antes = 0;

  const dibujar = () => {
    if (!e.terreno || !lienzo.width) return;
    const { width: ancho, height: alto } = lienzo;
    const radio = Math.min(ancho * 0.433, alto * 0.5);
    // Centra la montana segun lo alta que sea.
    const cima = (e.paso * 11 * radio) / 312 + radio * 0.12;
    const cy = Math.min(alto - radio * 0.72, alto / 2 + cima / 2);
    dibujarMaqueta(x, e.terreno, { ancho, alto, radio, cy, giro: e.giro, avance: e.avance, sube: e.sube, punto: true, oscuro: e.oscuro });
  };

  const paso = (ahora) => {
    const dt = Math.min(48, Math.max(0, ahora - antes));
    antes = ahora;
    if (e.siguiente) {
      e.sube -= dt / 280;
      if (e.sube <= 0) {
        e.terreno = e.siguiente;
        e.siguiente = null;
        e.sube = 0;
        e.avance = e.meta;
      }
    } else if (e.sube < 1) {
      e.giro += dt * 0.0008 * (1 - e.sube);
      e.sube = Math.min(1, e.sube + dt / 1000);
    }
    const destino = (e.siguiente || e.terreno).paso;
    e.paso = Math.abs(destino - e.paso) < 0.05 ? destino : e.paso + (destino - e.paso) * (1 - Math.exp(-dt / 160));
    const falta = e.meta - e.avance;
    e.avance = Math.abs(falta) < 0.004 ? e.meta : e.avance + falta * (1 - Math.exp(-dt / 330));
    if (!e.tomado) {
      e.giro += e.impulso;
      e.impulso = Math.abs(e.impulso) < 0.0006 ? 0 : e.impulso * 0.94;
    }
    dibujar();
    cuadro = e.siguiente || e.sube < 1 || e.avance !== e.meta || e.paso !== e.terreno.paso || e.impulso || e.tomado ? requestAnimationFrame(paso) : 0;
  };

  const mover = () => {
    if (sinMovimiento()) {
      e.terreno = e.siguiente || e.terreno;
      e.siguiente = null;
      e.sube = 1;
      e.paso = e.terreno.paso;
      e.avance = e.meta;
      e.giro += e.impulso * 6;
      e.impulso = 0;
      dibujar();
    } else if (!cuadro) {
      antes = performance.now();
      cuadro = requestAnimationFrame(paso);
    }
  };

  return {
    e,
    dibujar,
    mover,
    parar: () => {
      cancelAnimationFrame(cuadro);
      cuadro = 0;
    },
  };
}

/**
 * Maqueta grande de una ruta, que se gira con el dedo o con las flechas.
 * `avance` (0 a 1) es la parte del recorrido que aparece hecha.
 */
export default function Maqueta({ ruta, avance = 0.5, descripcion }) {
  const lienzo = useRef(null);
  const motor = useRef(null);
  const { tema } = useTema();

  useEffect(() => {
    const m = crearMotor(lienzo.current);
    motor.current = m;
    const mira = new ResizeObserver(([entrada]) => {
      const escala = Math.min(2, window.devicePixelRatio || 1);
      lienzo.current.width = Math.round(entrada.contentRect.width * escala);
      lienzo.current.height = Math.round(entrada.contentRect.height * escala);
      m.dibujar();
    });
    mira.observe(lienzo.current);
    return () => {
      mira.disconnect();
      m.parar();
    };
  }, []);

  useEffect(() => {
    const { e, dibujar } = motor.current;
    e.oscuro = tema === 'oscuro';
    dibujar();
  }, [tema]);

  useEffect(() => {
    const { e, mover } = motor.current;
    const nuevo = terrenoDe(ruta);
    e.meta = avance;
    if (!e.terreno) {
      e.terreno = nuevo;
      e.paso = nuevo.paso;
      e.avance = avance;
    } else if (nuevo !== (e.siguiente || e.terreno)) {
      e.siguiente = nuevo;
    }
    mover();
  }, [ruta, avance]);

  const tomar = (ev) => {
    const { e, mover } = motor.current;
    e.tomado = ev.clientX;
    e.impulso = 0;
    ev.currentTarget.setPointerCapture(ev.pointerId);
    mover();
  };
  const girar = (ev) => {
    const { e } = motor.current;
    if (e.tomado === null) return;
    e.impulso = (ev.clientX - e.tomado) * -0.008;
    e.giro += e.impulso;
    e.tomado = ev.clientX;
    if (sinMovimiento()) motor.current.dibujar();
  };
  const soltar = () => {
    motor.current.e.tomado = null;
    motor.current.mover();
  };
  const flechas = (ev) => {
    const lado = { ArrowLeft: 1, ArrowRight: -1 }[ev.key];
    if (!lado) return;
    ev.preventDefault();
    motor.current.e.impulso = lado * 0.04;
    motor.current.mover();
  };

  return (
    <canvas
      ref={lienzo}
      className="maqueta"
      tabIndex={0}
      role="img"
      aria-label={`${descripcion}. Se gira con las flechas`}
      onPointerDown={tomar}
      onPointerMove={girar}
      onPointerUp={soltar}
      onPointerCancel={soltar}
      onKeyDown={flechas}
    />
  );
}
