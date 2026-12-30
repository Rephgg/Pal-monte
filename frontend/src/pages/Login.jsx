import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Marca from '../components/Marca';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(form.email, form.password);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.msg || 'No pudimos entrar. Revisa tu conexión e inténtalo de nuevo.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="entrada">
      <Marca />
      <form onSubmit={onSubmit}>
        <h1>Entrar</h1>
        <label className="campo">Correo<input name="email" type="email" autoComplete="email" required disabled={loading} value={form.email} onChange={onChange} /></label>
        <label className="campo">Contraseña<input name="password" type="password" autoComplete="current-password" required disabled={loading} value={form.password} onChange={onChange} /></label>
        {error && <p className="aviso-error" role="alert">{error}</p>}
        <button type="submit" className="boton" disabled={loading}>{loading ? 'Entrando…' : 'Entrar'}</button>
        <p>¿No tienes cuenta? <Link to="/registro" className="enlace">Crear una</Link></p>
      </form>
    </div>
  );
}
