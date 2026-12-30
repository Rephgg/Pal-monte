import { Link } from 'react-router-dom';
import Miniatura from './Miniatura';

/** Renglon de una lista con la montana de la ruta: titulo, texto y una etiqueta opcional. */
export default function Fila({ a, ruta, titulo, texto, etiqueta }) {
  return (
    <Link to={a} className="fila">
      <Miniatura ruta={ruta} />
      <span className="fila-texto">
        <strong>{titulo}</strong>
        {texto}
      </span>
      {etiqueta && <b>{etiqueta}</b>}
    </Link>
  );
}
