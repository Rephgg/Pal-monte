import { Link } from 'react-router-dom';

/** Flor de ocobo con el nombre. Es una propuesta inicial de logo. */
export default function Marca() {
  return (
    <Link to="/" className="marca">
      <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
        <g fill="#B3265F">
          <circle cx="12" cy="6" r="4.6" />
          <circle cx="17.7" cy="10.1" r="4.6" />
          <circle cx="15.5" cy="16.9" r="4.6" />
          <circle cx="8.5" cy="16.9" r="4.6" />
          <circle cx="6.3" cy="10.1" r="4.6" />
        </g>
        <circle cx="12" cy="12" r="3" fill="#FFD66B" />
      </svg>
      Pal' Monte
    </Link>
  );
}
