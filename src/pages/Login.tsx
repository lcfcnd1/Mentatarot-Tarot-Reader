import { FormEvent, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { api } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { Footer } from "../components/layout/Footer";

export function Login() {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { refresh, googleAuth } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string })?.from || "/lecturas";

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      if (mode === "login") await api.login(email, password);
      else await api.register(email, password, name || undefined);
      await refresh();
      navigate(from, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "No pudimos iniciar sesión.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-dvh flex-col bg-surface px-4 py-8">
      <div className="mx-auto w-full max-w-md flex-1">
        <Link to="/" className="font-display text-2xl text-primary">
          MentaTarot
        </Link>
        <h1 className="mt-8 font-display text-3xl text-onSurface">
          {mode === "login" ? "Ingresá" : "Creá tu cuenta"}
        </h1>
        <p className="mt-2 text-sm text-onSurfaceVariant">
          Necesitás una cuenta para guardar tus lecturas y tu historial.
        </p>

        <form onSubmit={onSubmit} className="mt-8 space-y-4">
          {mode === "register" && (
            <input
              className="m3-outlined-field"
              placeholder="Tu nombre (opcional)"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          )}
          <input
            className="m3-outlined-field"
            type="email"
            required
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <input
            className="m3-outlined-field"
            type="password"
            required
            minLength={8}
            placeholder="Contraseña"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          {error && <p className="text-sm text-red-300">{error}</p>}
          <button type="submit" className="m3-filled-button w-full" disabled={loading}>
            {loading ? "Un momento…" : mode === "login" ? "Entrar" : "Registrarme"}
          </button>
        </form>

        {googleAuth && (
          <a href="/api/auth/google" className="m3-outlined-button mt-4 flex w-full">
            Continuar con Google
          </a>
        )}

        <button
          type="button"
          className="mt-6 text-sm text-primary"
          onClick={() => setMode(mode === "login" ? "register" : "login")}
        >
          {mode === "login"
            ? "¿No tenés cuenta? Registrate"
            : "¿Ya tenés cuenta? Ingresá"}
        </button>
      </div>
      <Footer />
    </div>
  );
}