import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Fila from '../components/Fila';
import Icono from '../components/Icono';
import Maqueta from '../components/Maqueta';
import Resenas from '../components/Resenas';
import Volver from '../components/Volver';
import { diaLargo, hora, nombreCorto, resumenDe } from '../lib/rodadas';
import { getEventos } from '../services/eventos';
import { agregarFavorito, eliminarFavorito, getFavoritos, getRutasRealizadas, registrarRutaRealizada } from '../services/favoritos';
import { crearResena, getRutaById } from '../services/rutas';

/** "2,5" horas se muestra como "2 h 30 min". */
const duracion = (horas) => {
  const total = Math.round(Number(horas) * 60);
  return [Math.floor(total / 60) && `${Math.floor(total / 60)} h`, total % 60 && `${total % 60} min`].filter(Boolean).join(' ');
};

function Registrar({ onGuardar, onCerrar }) {
  const [horas, setHoras] = useState('');
  const [minutos, setMinutos] = useState('');
  const [nota, setNota] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState('');

  const guardar = async (e) => {
    e.preventDefault();
    const tiempo = Number(horas || 0) + Number(minutos || 0) / 60;
    if (!(tiempo > 0)) {
      setError('Escribe cuánto te demoraste.');
      return;
    }
    setEnviando(true);
    setError('');
    try {
      await onGuardar(Number(tiempo.toFixed(2)), nota.trim());
    } catch (err) {
      setError(err.response?.data?.msg || 'No pudimos guardarla. Inténtalo de nuevo.');
      setEnviando(false);
    }
  };

  return (
    <form className="tarjeta" onSubmit={guardar} onChange={() => setError('')}>
      <fieldset className="tiempo">
        <legend>¿Cuánto te demoraste?</legend>
        <label className="campo">Horas<input type="number" inputMode="numeric" min="0" max="48" value={horas} onChange={(e) => setHoras(e.target.value)} /></label>
        <label className="campo">Minutos<input type="number" inputMode="numeric" min="0" max="59" value={minutos} onChange={(e) => setMinutos(e.target.value)} /></label>
      </fieldset>
      <label className="campo">Cómo te fue (opcional)<textarea rows={2} value={nota} onChange={(e) => setNota(e.target.value)} /></label>
      {error && <p className="aviso-error" role="alert">{error}</p>}
      <button type="submit" className="boton" disabled={enviando}>{enviando ? 'Guardando…' : 'Guardar'}</button>
      <button type="button" className="enlace" onClick={onCerrar}>Ahora no</button>
    </form>
  );
}

export default function RutaDetalle() {
  const { ruta_id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [ruta, setRuta] = useState(null);
  const [fallo, setFallo] = useState(false);
  const [salidas, setSalidas] = useState([]);
  const [hecha, setHecha] = useState(false);
  const [favorita, setFavorita] = useState(false);
  const [registrando, setRegistrando] = useState(false);
  const [error, setError] = useState('');

  const cargar = useCallback(() => getRutaById(ruta_id).then(setRuta).catch(() => setFallo(true)), [ruta_id]);

  useEffect(() => {
    cargar();
    getEventos().then((lista) => setSalidas(lista.filter((r) => r.ruta?.id === Number(ruta_id)))).catch(() => {});
  }, [cargar, ruta_id]);

  useEffect(() => {
    if (!user?.id) return;
    const esta = (lista) => lista.some((r) => r.id === Number(ruta_id));
    getRutasRealizadas(user.id).then((l) => setHecha(esta(l))).catch(() => {});
    getFavoritos(user.id).then((l) => setFavorita(esta(l))).catch(() => {});
  }, [user?.id, ruta_id]);

  if (fallo) {
    return (
      <div className="pagina">
        <Volver a="/rutas">Rutas</Volver>
        <p className="apagado">No pudimos abrir esta ruta. Revisa tu conexión; también puede que ya no exista.</p>
      </div>
    );
  }
  if (!ruta) return <p className="pagina apagado" role="status">Cargando…</p>;

  const cambiarFavorita = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    setError('');
    setFavorita(!favorita);
    try {
      await (favorita ? eliminarFavorito : agregarFavorito)(user.id, ruta.id);
    } catch (err) {
      setFavorita(favorita);
      setError(err.response?.data?.msg || 'No pudimos guardar el cambio. Inténtalo de nuevo.');
    }
  };

  const registrar = async (tiempo, nota) => {
    await registrarRutaRealizada(user.id, ruta.id, tiempo, nota);
    setHecha(true);
    setRegistrando(false);
  };

  return (
    <div className="pagina detalle">
      <div className="detalle-montana">
        <Volver a="/rutas">Rutas</Volver>
        <Maqueta ruta={ruta} avance={hecha ? 1 : 0.5} descripcion={`Maqueta de ${ruta.nombre}`} />
      </div>
      <div className="detalle-texto">
        <h1>{nombreCorto(ruta.nombre)}</h1>
        <p className="destacado">{resumenDe(ruta)}</p>
        {ruta.descripcion && <p>{ruta.descripcion}</p>}
        <dl className="datos">
          {ruta.zona && <div><dt>Zona</dt><dd>{ruta.zona}</dd></div>}
          {Number(ruta.tiempo_estimado) > 0 && <div><dt>Tiempo</dt><dd>{duracion(ruta.tiempo_estimado)}, más o menos</dd></div>}
          {ruta.tipo_bici && <div><dt>Bici</dt><dd>{ruta.tipo_bici}</dd></div>}
          {ruta.superficie && <div><dt>Piso</dt><dd>{ruta.superficie}</dd></div>}
        </dl>

        {hecha && <p className="boton va" role="status">Ya subiste esta ruta</p>}
        {!hecha && !registrando && <button type="button" className="boton" onClick={() => (user ? setRegistrando(true) : navigate('/login'))}>Ya la hice</button>}
        {registrando && <Registrar onGuardar={registrar} onCerrar={() => setRegistrando(false)} />}
        <div className="acciones">
          <button type="button" className="enlace" aria-pressed={favorita} onClick={cambiarFavorita}>
            <Icono nombre="corazon" tamano={22} lleno={favorita} />
            {favorita ? 'En tus favoritas' : 'Guardar en favoritas'}
          </button>
        </div>
        {error && <p className="aviso-error" role="alert">{error}</p>}

        {salidas.length > 0 && (
          <section className="bloque">
            <h2>Próximas salidas</h2>
            {salidas.map((r) => <Fila key={r.id} a={`/eventos/${r.id}`} ruta={ruta} titulo={diaLargo(r.dia)} texto={hora(r.hora_inicio)} etiqueta={r.inscrito ? 'Vas' : ''} />)}
          </section>
        )}

        <Resenas
          resenas={ruta.resenas}
          promedio={ruta.promedio_calificacion}
          puedeOpinar={!!user && !ruta.resenas.some((r) => r.usuario === user.nombre)}
          onEnviar={(datos) => crearResena({ ...datos, id_usuario: user.id, id_ruta: ruta.id }).then(cargar)}
        />
      </div>
    </div>
  );
}
