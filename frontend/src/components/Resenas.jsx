import { useState } from 'react';
import { fechaCorta } from '../lib/rodadas';
import Icono from './Icono';

const NOTAS = [1, 2, 3, 4, 5];

function Nota({ valor }) {
  return (
    <span className="nota" role="img" aria-label={`${valor} de 5`}>
      {NOTAS.map((n) => <Icono key={n} nombre="estrella" tamano={18} lleno={n <= valor} />)}
    </span>
  );
}

/** Opiniones de una ruta o un comercio, con el formulario para dejar la propia. */
export default function Resenas({ resenas = [], promedio, puedeOpinar, onEnviar }) {
  const [abierto, setAbierto] = useState(false);
  const [nota, setNota] = useState(0);
  const [comentario, setComentario] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState('');

  const enviar = async (e) => {
    e.preventDefault();
    if (!nota) {
      setError('Escoge de 1 a 5 estrellas.');
      return;
    }
    setEnviando(true);
    setError('');
    try {
      await onEnviar({ calificacion: nota, comentario: comentario.trim() });
      setAbierto(false);
    } catch (err) {
      setError(err.response?.data?.msg || 'No pudimos guardar tu opinión. Inténtalo de nuevo.');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <section className="bloque">
      <div className="titulo-pagina">
        <h2>Opiniones</h2>
        {puedeOpinar && !abierto && <button type="button" className="enlace" onClick={() => setAbierto(true)}>Dejar la mía</button>}
      </div>
      {resenas.length > 0
        ? <p className="promedio"><strong>{Number(promedio).toLocaleString('es-CO', { maximumFractionDigits: 1 })}</strong> de 5, con {resenas.length === 1 ? '1 opinión' : `${resenas.length} opiniones`}</p>
        : <p className="apagado">Todavía nadie ha opinado.</p>}

      {abierto && (
        <form className="tarjeta" onSubmit={enviar} onChange={() => setError('')}>
          <fieldset className="estrellas">
            <legend>Tu calificación</legend>
            {NOTAS.map((n) => (
              <label key={n}>
                <input type="radio" name="nota" value={n} checked={nota === n} onChange={() => setNota(n)} />
                <Icono nombre="estrella" tamano={30} lleno={n <= nota} />
                <span className="oculto">{n === 1 ? '1 estrella' : `${n} estrellas`}</span>
              </label>
            ))}
          </fieldset>
          <label className="campo">
            Cuéntanos cómo te fue (opcional)
            <textarea rows={3} value={comentario} onChange={(e) => setComentario(e.target.value)} />
          </label>
          {error && <p className="aviso-error" role="alert">{error}</p>}
          <button type="submit" className="boton" disabled={enviando}>{enviando ? 'Guardando…' : 'Publicar opinión'}</button>
          <button type="button" className="enlace" onClick={() => setAbierto(false)}>Ahora no</button>
        </form>
      )}

      <ul className="resenas">
        {resenas.map((r) => (
          <li key={r.id}>
            <strong>{r.usuario || 'Anónimo'}</strong>
            <Nota valor={r.calificacion} />
            {r.comentario && <p>{r.comentario}</p>}
            <small>{fechaCorta(r.fecha)}</small>
          </li>
        ))}
      </ul>
    </section>
  );
}
