import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Icono from '../components/Icono';
import Maqueta from '../components/Maqueta';
import { diaLargo, diaSemana, diaTitulo, hora, porDia, resumenDe, tituloDe, yaSalio } from '../lib/rodadas';
import { cancelarInscripcion, getEventos, inscribirEvento } from '../services/eventos';

function Aviso({ titulo, texto, children }) {
  return (
    <section className="inicio">
      <Maqueta ruta={null} descripcion="Un ocobo en una plaza" />
      <div className="inicio-ficha">
        <h1>{titulo}</h1>
        <p>{texto}</p>
        {children}
      </div>
    </section>
  );
}

const siguiente = (salidas) => salidas.find((r) => !yaSalio(r)) || salidas[0];

export default function Inicio() {
  const { user, loading: cargandoSesion } = useAuth();
  const navigate = useNavigate();

  const [rodadas, setRodadas] = useState(null);
  const [fallo, setFallo] = useState(false);
  const [elegida, setElegida] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState('');

  const cargar = useCallback(
    () =>
      getEventos()
        .then((datos) => {
          setRodadas(datos);
          setFallo(false);
          if (datos.length) setElegida(siguiente(datos).id);
        })
        .catch(() => setFallo(true)),
    []
  );

  useEffect(() => {
    if (!cargandoSesion) cargar();
  }, [cargar, cargandoSesion, user?.id]);

  if (fallo) {
    return (
      <Aviso titulo="Sin conexión" texto="No pudimos cargar las rodadas. Revisa tu conexión e inténtalo de nuevo.">
        <button type="button" className="boton" onClick={cargar}>Reintentar</button>
      </Aviso>
    );
  }

  const rodada = rodadas?.find((r) => r.id === elegida);

  if (!rodadas) {
    return (
      <section className="inicio" aria-busy="true">
        <p className="inicio-cargando" role="status">Cargando rodadas…</p>
      </section>
    );
  }

  if (!rodada) {
    return (
      <Aviso titulo="Aún no hay rodadas" texto="Mientras aparece la próxima, busca una ruta para salir a rodar.">
        <Link to="/rutas" className="boton">Explorar rutas</Link>
      </Aviso>
    );
  }

  const { ruta } = rodada;
  const dias = porDia(rodadas);
  const cualDia = dias.findIndex((d) => d.dia === rodada.dia);
  const { salidas } = dias[cualDia];
  const lleno = rodada.cupo_actual >= rodada.cupo_max;
  const salio = yaSalio(rodada);

  const elegir = (nueva) => {
    setElegida(nueva.id);
    setError('');
  };

  const cambiar = (datos) => setRodadas((lista) => lista.map((r) => (r.id === rodada.id ? { ...r, ...datos } : r)));

  const guardar = async (accion, datos, aviso) => {
    setEnviando(true);
    setError('');
    try {
      await accion(rodada.id, user.id);
      cambiar(datos);
    } catch (err) {
      setError(err.response?.data?.msg || aviso);
    } finally {
      setEnviando(false);
    }
  };

  const unirme = () => {
    if (!user) navigate('/login');
    else guardar(inscribirEvento, { inscrito: true, cupo_actual: rodada.cupo_actual + 1 }, 'No pudimos guardar tu cupo. Inténtalo de nuevo.');
  };
  const cancelar = () =>
    guardar(cancelarInscripcion, { inscrito: false, cupo_actual: rodada.cupo_actual - 1 }, 'No pudimos cancelar tu cupo. Inténtalo de nuevo.');

  const accion = salio ? 'Ya salió' : lleno ? 'Cupo lleno' : enviando ? 'Guardando…' : 'Unirme';

  return (
    <section className="inicio">
      <div className="inicio-cuando">
        <div className="inicio-dia">
          <h2><span aria-hidden="true">{diaTitulo(rodada.dia)}</span><span className="oculto">{diaLargo(rodada.dia)}</span></h2>
          {dias.length > 1 && (
            <>
              <button type="button" onClick={() => elegir(siguiente(dias[cualDia - 1].salidas))} disabled={cualDia === 0} aria-label="Día anterior">
                <Icono nombre="atras" />
              </button>
              <button type="button" onClick={() => elegir(siguiente(dias[cualDia + 1].salidas))} disabled={cualDia === dias.length - 1} aria-label="Día siguiente">
                <Icono nombre="adelante" />
              </button>
            </>
          )}
        </div>
        <div className="inicio-horas" role="group" aria-label={`Salidas del ${diaLargo(rodada.dia).toLowerCase()}`}>
          {salidas.map((r) => (
            <button key={r.id} type="button" aria-pressed={r.id === rodada.id} onClick={() => elegir(r)} aria-label={`${hora(r.hora_inicio)}, ${tituloDe(r)}`}>
              {hora(r.hora_inicio)}
            </button>
          ))}
        </div>
      </div>

      <Maqueta ruta={ruta} avance={rodada.inscrito ? 1 : 0.5} descripcion={`Maqueta de ${ruta ? ruta.nombre : rodada.titulo}`} />

      <div className="inicio-ficha">
        <h1>{tituloDe(rodada)}</h1>
        <p>
          {ruta
            ? `${resumenDe(ruta)}.`
            : rodada.descripcion}{' '}
          Punto de encuentro: {rodada.lugar}.
        </p>
        {rodada.inscrito ? (
          <p className="boton va" role="status">Vas el {diaSemana(rodada.dia)}</p>
        ) : (
          <button type="button" className="boton" onClick={unirme} disabled={enviando || lleno || salio}>{accion}</button>
        )}
        {error && <p className="aviso-error" role="alert">{error}</p>}
        <div className="inicio-pie">
          {rodada.inscrito ? (
            <button type="button" onClick={cancelar} disabled={enviando}>{enviando ? 'Cancelando…' : 'Cancelar mi cupo'}</button>
          ) : (
            <span>Van {rodada.cupo_actual} de {rodada.cupo_max}</span>
          )}
          <Link to={ruta ? `/rutas/${ruta.id}` : `/eventos/${rodada.id}`}>{ruta ? 'Ver la ruta' : 'Ver detalles'}</Link>
        </div>
      </div>
    </section>
  );
}
