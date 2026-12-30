import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Fila from '../components/Fila';
import Volver from '../components/Volver';
import { nombreCorto, resumenDe } from '../lib/rodadas';
import { getFavoritos } from '../services/favoritos';

export default function Favoritos() {
  const { user } = useAuth();
  const [rutas, setRutas] = useState(null);
  const [fallo, setFallo] = useState(false);

  useEffect(() => {
    if (user?.id) getFavoritos(user.id).then(setRutas).catch(() => setFallo(true));
  }, [user?.id]);

  return (
    <div className="pagina">
      <Volver a="/perfil">Perfil</Volver>
      <div className="titulo-pagina">
        <h1>Rutas favoritas</h1>
        <Link to="/rutas" className="enlace">Ver rutas</Link>
      </div>
      {fallo && <p className="apagado">No pudimos cargar tus favoritas. Revisa tu conexión e inténtalo de nuevo.</p>}
      {!rutas && !fallo && <p className="apagado" role="status">Cargando…</p>}
      {rutas?.length === 0 && <p className="apagado">Aún no tienes. Toca el corazón en una ruta para guardarla aquí.</p>}
      <div className="filas">
        {rutas?.map((r) => <Fila key={r.id} a={`/rutas/${r.id}`} ruta={r} titulo={nombreCorto(r.nombre)} texto={resumenDe(r)} />)}
      </div>
    </div>
  );
}
