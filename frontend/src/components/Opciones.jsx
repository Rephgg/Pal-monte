/** Botones para escoger una sola opcion: [[valor, texto], ...]. */
export default function Opciones({ nombre, opciones, valor, onCambio }) {
  return (
    <div className="opciones" role="group" aria-label={nombre}>
      {opciones.map(([v, texto]) => (
        <button key={v} type="button" aria-pressed={v === valor} onClick={() => onCambio(v)}>{texto}</button>
      ))}
    </div>
  );
}
