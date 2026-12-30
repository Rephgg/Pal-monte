import { useCallback, useEffect, useState } from 'react';
import Fila from '../components/Fila';
import Opciones from '../components/Opciones';
import Volver from '../components/Volver';
import { kilometros, metros, nombreCorto } from '../lib/rodadas';
import { getRutas } from '../services/rutas';

const DIFICULTADES = [['todas', 'Todas'], ['baja', 'Baja'], ['media', 'Media'], ['alta', 'Alta']];

export default function Rutas() {
  const [rutas, setRutas] = useState(null);
  const [dificultad, setDificultad] = useState('todas');
  const [fallo, setFallo] = useState(false);

  const cargar = useCallback(
    () =>
      getRutas()
        .then((datos) => {
          setRutas(datos);
          setFallo(false);
        })
        .catch(() => setFallo(true)),
    []
  );

  useEffect(() => {
    cargar();
  }, [cargar]);

  const visibles = (rutas || []).filter((r) => dificultad === 'todas' || r.dificultad === dificultad);

  return (
    <div className="pagina">
      <Volver a="/eventos">Rodadas</Volver>
      <div className="titulo-pagina"><h1>Rutas</h1></div>
      <Opciones nombre="Dificultad" opciones={DIFICULTADES} valor={dificultad} onCambio={setDificultad} />
      {fallo && (
        <>
          <p className="apagado">No pudimos cargar las rutas. Revisa tu conexión e inténtalo de nuevo.</p>
          <button type="button" className="boton corto" onClick={cargar}>Reintentar</button>
        </>
      )}
      {!rutas && !fallo && <p className="apagado" role="status">Cargando rutas…</p>}
      {rutas && !fallo && visibles.length === 0 && <p className="apagado">Aún no hay rutas de esta dificultad.</p>}
      <div className="filas">
        {visibles.map((r) => (
          <Fila key={r.id} a={`/rutas/${r.id}`} ruta={r} titulo={nombreCorto(r.nombre)} texto={`${kilometros(r.distancia_km)} km, ${metros(r.elevacion || 0)} m de subida`} />
        ))}
      </div>
    </div>
  );
}
