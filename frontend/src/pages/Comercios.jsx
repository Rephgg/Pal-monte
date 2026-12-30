import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Opciones from '../components/Opciones';
import PlanoLugares from '../components/PlanoLugares';
import { comoLlegar, distancia, estadoDe, metrosEntre } from '../lib/lugares';
import { getComercios } from '../services/comercios';

const TIPOS = [['taller', 'Talleres'], ['cafe', 'Cafés'], ['tienda', 'Tiendas'], ['restaurante', 'Comida']];

export default function Comercios() {
  const [params, setParams] = useSearchParams();
  const pedido = params.get('tipo');
  const tipo = TIPOS.some(([v]) => v === pedido) ? pedido : 'taller';
  const [comercios, setComercios] = useState(null);
  const [fallo, setFallo] = useState(false);
  const [elegido, setElegido] = useState(null);
  const [yo, setYo] = useState(null);
  const [aviso, setAviso] = useState('');

  const cargar = useCallback(
    () =>
      getComercios()
        .then((datos) => {
          setComercios(datos);
          setFallo(false);
        })
        .catch(() => setFallo(true)),
    []
  );

  useEffect(() => {
    cargar();
  }, [cargar]);

  // Primero lo mas cercano, o lo que este abierto si no hay ubicacion.
  const lugares = useMemo(
    () =>
      (comercios || [])
        .filter((c) => c.tipo === tipo)
        .map((c) => ({ ...c, lejos: yo && c.ubicacion ? metrosEntre(yo, c.ubicacion) : null, estado: estadoDe(c) }))
        .sort((a, b) => (yo ? (a.lejos ?? Infinity) - (b.lejos ?? Infinity) : (b.estado.abierto ?? 0) - (a.estado.abierto ?? 0))),
    [comercios, tipo, yo]
  );
  const actual = lugares.find((l) => l.id === elegido) || lugares[0];
  const otros = lugares.filter((l) => l !== actual);

  const ubicarme = () => {
    setAviso('');
    if (!navigator.geolocation) {
      setAviso('Tu navegador no permite ver la ubicación.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setYo({ lat: coords.latitude, lng: coords.longitude });
        setElegido(null);
      },
      () => setAviso('No pudimos ver tu ubicación. Revisa el permiso en tu navegador.'),
      { timeout: 10000, maximumAge: 60000 }
    );
  };

  const cercaDeIbague = yo && lugares.some((l) => l.lejos !== null && l.lejos < 30000);
  const lineaDe = (l) => (
    <>
      <b className={l.estado.abierto === false ? 'cerrado' : undefined}>{l.estado.estado}</b> {l.estado.detalle}
      {l.lejos !== null && `, a ${distancia(l.lejos)}`}
    </>
  );

  return (
    <div className="pagina lugares">
      <div className="titulo-pagina">
        <h1>Lugares</h1>
        {!yo && <button type="button" className="enlace" onClick={ubicarme}>Cerca de mí</button>}
      </div>
      <Opciones nombre="Tipo de lugar" opciones={TIPOS} valor={tipo} onCambio={(v) => setParams({ tipo: v }, { replace: true })} />
      {aviso && <p className="aviso-error" role="alert">{aviso}</p>}

      {fallo && (
        <>
          <p className="apagado">No pudimos cargar los lugares. Revisa tu conexión e inténtalo de nuevo.</p>
          <button type="button" className="boton corto" onClick={cargar}>Reintentar</button>
        </>
      )}
      {!comercios && !fallo && <p className="apagado" role="status">Cargando lugares…</p>}
      {comercios && !fallo && !actual && <p className="apagado">Todavía no hay lugares de este tipo.</p>}

      {actual && !fallo && (
        <>
          <PlanoLugares lugares={lugares} elegido={actual.id} onElegir={setElegido} yo={cercaDeIbague ? yo : null} />
          <div className="lugar">
            <div aria-live="polite">
              <h2>{actual.nombre}</h2>
              <p>{lineaDe(actual)}</p>
              <p className="apagado">{actual.direccion}</p>
            </div>
            <div className="par">
              <a className="boton" href={comoLlegar(actual)} target="_blank" rel="noreferrer">Cómo llegar</a>
              {actual.telefono && <a className="boton claro" href={`tel:${actual.telefono}`}>Llamar</a>}
            </div>
            <Link to={`/comercios/${actual.id}`} className="enlace">Ver horario y opiniones</Link>
            {otros.length > 0 && (
              <ul className="otros">
                {otros.map((l) => (
                  <li key={l.id}>
                    <button type="button" onClick={() => setElegido(l.id)}>
                      <strong>{l.nombre}</strong>
                      <span>{lineaDe(l)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}
    </div>
  );
}
