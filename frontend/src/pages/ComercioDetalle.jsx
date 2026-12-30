import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Resenas from '../components/Resenas';
import Volver from '../components/Volver';
import { comoLlegar, estadoDe, semanaDe } from '../lib/lugares';
import { crearResena, getComercioById } from '../services/comercios';

const TIPOS = { taller: 'Taller', cafe: 'Café', tienda: 'Tienda', restaurante: 'Restaurante' };

export default function ComercioDetalle() {
  const { user } = useAuth();
  const { comercio_id } = useParams();
  const [comercio, setComercio] = useState(null);
  const [fallo, setFallo] = useState(false);

  const cargar = useCallback(() => getComercioById(comercio_id).then(setComercio).catch(() => setFallo(true)), [comercio_id]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  if (fallo) {
    return (
      <div className="pagina angosta">
        <Volver a="/comercios">Lugares</Volver>
        <p className="apagado">No pudimos abrir este lugar. Revisa tu conexión; también puede que ya no exista.</p>
      </div>
    );
  }
  if (!comercio) return <p className="pagina apagado" role="status">Cargando…</p>;

  const { estado, detalle, abierto } = estadoDe(comercio);
  const semana = semanaDe(comercio.horarios);

  return (
    <div className="pagina angosta">
      <Volver a={`/comercios?tipo=${comercio.tipo}`}>Lugares</Volver>
      <div className="titulo-pagina"><h1>{comercio.nombre}</h1></div>
      <p className="destacado"><b className={abierto === false ? 'cerrado' : undefined}>{estado}</b> {detalle}</p>
      <div className="par">
        <a className="boton" href={comoLlegar(comercio)} target="_blank" rel="noreferrer">Cómo llegar</a>
        {comercio.telefono && <a className="boton claro" href={`tel:${comercio.telefono}`}>Llamar</a>}
      </div>
      <dl className="datos">
        <div><dt>Tipo</dt><dd>{TIPOS[comercio.tipo]}{!!comercio.verificado && ', verificado por Pal\' Monte'}</dd></div>
        {comercio.direccion && <div><dt>Dirección</dt><dd>{comercio.direccion}</dd></div>}
        {comercio.telefono && <div><dt>Teléfono</dt><dd>{comercio.telefono}</dd></div>}
        {semana.map(([dias, horas]) => <div key={dias}><dt>{dias}</dt><dd>{horas}</dd></div>)}
      </dl>
      <Resenas
        resenas={comercio.resenas}
        promedio={comercio.promedio_calificacion}
        puedeOpinar={!!user && !comercio.resenas.some((r) => r.usuario === user.nombre)}
        onEnviar={(datos) => crearResena({ ...datos, id_usuario: user.id, id_comercio: comercio.id }).then(cargar)}
      />
    </div>
  );
}
