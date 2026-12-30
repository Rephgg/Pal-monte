import { useEffect, useRef } from 'react';
import { dibujarMaqueta } from '../lib/maqueta';
import { useTema } from '../lib/tema';
import { terrenoDe } from '../lib/terreno';

/** Maqueta pequena y quieta, para reconocer una ruta en una lista. */
export default function Miniatura({ ruta, ancho = 104, alto = 80, vacia = false }) {
  const lienzo = useRef(null);
  const { tema } = useTema();

  useEffect(() => {
    dibujarMaqueta(lienzo.current.getContext('2d'), terrenoDe(ruta), {
      ancho: ancho * 2,
      alto: alto * 2,
      radio: ancho * 0.84,
      cy: alto * 1.27,
      vacia,
      oscuro: tema === 'oscuro',
    });
  }, [ruta, ancho, alto, vacia, tema]);

  return <canvas ref={lienzo} className="miniatura" width={ancho * 2} height={alto * 2} style={{ width: ancho, height: alto }} aria-hidden="true" />;
}
