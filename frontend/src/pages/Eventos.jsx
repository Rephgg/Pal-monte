import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Fila from '../components/Fila';
import { diaLargo, hora, kilometros, porDia, tituloDe } from '../lib/rodadas';
import { getEventos } from '../services/eventos';

const etiquetaDe = (r) => (r.inscrito ? 'Vas' : r.cupo_actual >= r.cupo_max ? 'Lleno' : '');

export default function Eventos() {
  const [rodadas, setRodadas] = useState(null);
  const [fallo, setFallo] = useState(false);

  const cargar = useCallback(
    () =>
      getEventos()
        .then((datos) => {
          setRodadas(datos);
          setFallo(false);
        })
        .catch(() => setFallo(true)),
    []
  );

  useEffect(() => {
    cargar();
  }, [cargar]);

  return (
    <div className="pagina" aria-busy={!rodadas && !fallo}>
      <div className="titulo-pagina">
        <h1>Rodadas</h1>
        <Link to="/rutas" className="enlace">Ver rutas</Link>
      </div>
      {fallo && (
        <>
          <p className="apagado">No pudimos cargar las rodadas. Revisa tu conexión e inténtalo de nuevo.</p>
          <button type="button" className="boton corto" onClick={cargar}>Reintentar</button>
        </>
      )}
      {!rodadas && !fallo && <p className="apagado" role="status">Cargando rodadas…</p>}
      {!fallo && rodadas?.length === 0 && <p className="apagado">Aún no hay rodadas programadas.</p>}
      {!fallo && rodadas && porDia(rodadas).map(({ dia, salidas }) => (
        <section key={dia} className="bloque">
          <h2>{diaLargo(dia)}</h2>
          <div className="filas">
            {salidas.map((r) => (
              <Fila
                key={r.id}
                a={`/eventos/${r.id}`}
                ruta={r.ruta}
                titulo={tituloDe(r)}
                texto={`${hora(r.hora_inicio)}${r.ruta ? `, ${kilometros(r.ruta.distancia_km)} km` : ''}`}
                etiqueta={etiquetaDe(r)}
              />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
