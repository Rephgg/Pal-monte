import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Marca from '../components/Marca';
import { useAuth } from '../context/AuthContext';
import { registro } from '../services/auth';

export default function Registro() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    nombre: '',
    email: '',
    password: '',
    telefono: '',
    nivel: 'principiante'
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await registro(form);
      await login(form.email, form.password);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.msg || 'No pudimos crear tu cuenta. Inténtalo de nuevo.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="entrada">
      <Marca />
      <form onSubmit={onSubmit}>
        <h1>Crear cuenta</h1>
        <label className="campo">Nombre<input name="nombre" autoComplete="name" required disabled={loading} value={form.nombre} onChange={onChange} /></label>
        <label className="campo">Correo<input name="email" type="email" autoComplete="email" required disabled={loading} value={form.email} onChange={onChange} /></label>
        <label className="campo">
          Contraseña
          <input name="password" type="password" autoComplete="new-password" required minLength={6} disabled={loading} value={form.password} onChange={onChange} />
          <small>Mínimo 6 letras o números</small>
        </label>
        <label className="campo">Teléfono (opcional)<input name="telefono" type="tel" autoComplete="tel" disabled={loading} value={form.telefono} onChange={onChange} /></label>
        <label className="campo">
          Nivel
          <select name="nivel" value={form.nivel} onChange={onChange} disabled={loading}>
            <option value="principiante">Principiante</option>
            <option value="intermedio">Intermedio</option>
            <option value="avanzado">Avanzado</option>
          </select>
        </label>
        {error && <p className="aviso-error" role="alert">{error}</p>}
        <button type="submit" className="boton" disabled={loading}>{loading ? 'Creando…' : 'Crear cuenta'}</button>
        <p>¿Ya tienes cuenta? <Link to="/login" className="enlace">Entrar</Link></p>
      </form>
    </div>
  );
}
