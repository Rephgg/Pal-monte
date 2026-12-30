import { Link } from 'react-router-dom';
import Icono from './Icono';

export default function Volver({ a, children }) {
  return (
    <Link to={a} className="volver">
      <Icono nombre="atras" tamano={20} />
      {children}
    </Link>
  );
}
