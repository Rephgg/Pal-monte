import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import Fila from '../components/Fila';
import Volver from '../components/Volver';
import { fechaCorta, kilometros, nombreCorto } from '../lib/rodadas';
import { getRutasRealizadas } from '../services/favoritos';

export default function RutasRealizadas() {
  const { user } = useAuth();
  const [salidas, setSalidas] = useState(null);
  const [fallo, setFallo] = useState(false);

  useEffect(() => {
    if (user?.id) getRutasRealizadas(user.id).then(setSalidas).catch(() => setFallo(true));
  }, [user?.id]);

  return (
    <div className="pagina">
      <Volver a="/perfil">Perfil</Volver>
      <div className="titulo-pagina"><h1>Mis salidas</h1></div>
      {fallo && <p className="apagado">No pudimos cargar tus salidas. Revisa tu conexión e inténtalo de nuevo.</p>}
      {!salidas && !fallo && <p className="apagado" role="status">Cargando…</p>}
      {salidas?.length === 0 && <p className="apagado">Aún no tienes. Entra a una ruta y toca “Ya la hice”.</p>}
      <div className="filas">
        {salidas?.map((r) => (
          <Fila key={`${r.id}-${r.fecha}`} a={`/rutas/${r.id}`} ruta={r} titulo={nombreCorto(r.nombre)} texto={`${fechaCorta(r.fecha)}, ${kilometros(r.distancia_km)} km`} />
        ))}
      </div>
    </div>
  );
}
