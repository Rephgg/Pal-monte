import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Maqueta from '../components/Maqueta';
import Volver from '../components/Volver';
import { diaLargo, diaSemana, hora, resumenDe, tituloDe, yaSalio } from '../lib/rodadas';
import { cancelarInscripcion, getEventoById, inscribirEvento } from '../services/eventos';

export default function EventoDetalle() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { evento_id } = useParams();
  const [rodada, setRodada] = useState(null);
  const [fallo, setFallo] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    getEventoById(evento_id).then(setRodada).catch(() => setFallo(true));
  }, [evento_id]);

  if (fallo) {
    return (
      <div className="pagina">
        <Volver a="/eventos">Rodadas</Volver>
        <p className="apagado">No pudimos abrir esta rodada. Revisa tu conexión; también puede que ya no exista.</p>
      </div>
    );
  }
  if (!rodada) return <p className="pagina apagado" role="status">Cargando…</p>;

  const { ruta, inscrito, asistentes } = rodada;
  const lleno = rodada.cupo_actual >= rodada.cupo_max;
  const salio = yaSalio(rodada);

  const cambiar = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    setEnviando(true);
    setError('');
    try {
      await (inscrito ? cancelarInscripcion : inscribirEvento)(rodada.id, user.id);
      setRodada({
        ...rodada,
        inscrito: !inscrito,
        cupo_actual: rodada.cupo_actual + (inscrito ? -1 : 1),
        asistentes: inscrito ? asistentes.filter((a) => a.id !== user.id) : [...asistentes, { id: user.id, nombre: user.nombre }],
      });
    } catch (err) {
      setError(err.response?.data?.msg || 'No pudimos guardar el cambio. Inténtalo de nuevo.');
    } finally {
      setEnviando(false);
    }
  };

  const motivo = rodada.cancelado ? 'Rodada cancelada' : salio ? 'Ya salió' : lleno ? 'Cupo lleno' : '';

  return (
    <div className="pagina detalle">
      <div className="detalle-montana">
        <Volver a="/eventos">Rodadas</Volver>
        <Maqueta ruta={ruta} avance={inscrito ? 1 : 0.5} descripcion={`Maqueta de ${ruta ? ruta.nombre : rodada.titulo}`} />
      </div>
      <div className="detalle-texto">
        <h1>{tituloDe(rodada)}</h1>
        <p className="destacado">{diaLargo(rodada.dia)}, {hora(rodada.hora_inicio)}</p>
        {inscrito
          ? <p className="boton va" role="status">Vas el {diaSemana(rodada.dia)}</p>
          : <button type="button" className="boton" onClick={cambiar} disabled={enviando || !!motivo}>{motivo || (enviando ? 'Guardando…' : 'Unirme')}</button>}
        {error && <p className="aviso-error" role="alert">{error}</p>}
        <div className="acciones">
          {inscrito && !salio && <button type="button" className="enlace" onClick={cambiar} disabled={enviando}>{enviando ? 'Cancelando…' : 'Cancelar mi cupo'}</button>}
          {ruta && <Link to={`/rutas/${ruta.id}`} className="enlace">Ver la ruta</Link>}
        </div>
        <dl className="datos">
          <div><dt>Encuentro</dt><dd>{rodada.lugar}</dd></div>
          {ruta && <div><dt>Ruta</dt><dd>{resumenDe(ruta)}</dd></div>}
          {rodada.organizador && <div><dt>Organiza</dt><dd>{rodada.organizador}</dd></div>}
          <div><dt>Cupos</dt><dd>Van {rodada.cupo_actual} de {rodada.cupo_max}</dd></div>
        </dl>
        {rodada.descripcion && <p>{rodada.descripcion}</p>}

        {asistentes.length > 0 && (
          <section className="bloque">
            <h2>Quiénes van</h2>
            <p className="apagado">
              {asistentes.map((a) => a.nombre).join(', ')}
              {rodada.cupo_actual > asistentes.length && ` y ${rodada.cupo_actual - asistentes.length} más`}.
            </p>
          </section>
        )}
      </div>
    </div>
  );
}
