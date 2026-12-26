import { FormEvent, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { api } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { Footer } from "../components/layout/Footer";
import {
  M3FormError,
  M3TextField,
  MdFilledButtonEl,
  MdOutlinedButtonEl,
  MdCircularProgressEl,
  MdTextButtonEl,
} from "../material/mwc";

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
        <Link to="/" className="m3-headline-small text-primary">
          MentaTarot
        </Link>
        <h1 className="m3-headline-medium mt-8 text-onSurface">
          {mode === "login" ? "Ingresá" : "Creá tu cuenta"}
        </h1>
        <p className="m3-body-medium mt-2 text-onSurfaceVariant">
          Necesitás una cuenta para guardar tus lecturas y tu historial.
        </p>

        <form onSubmit={onSubmit} className="mt-8 flex flex-col gap-4">
          {mode === "register" && (
            <M3TextField
              label="Tu nombre (opcional)"
              value={name}
              onValueChange={setName}
            />
          )}
          <M3TextField
            label="Email"
            type="email"
            required
            value={email}
            onValueChange={setEmail}
          />
          <M3TextField
            label="Contraseña"
            type="password"
            required
            value={password}
            onValueChange={setPassword}
            supportingText="Mínimo 8 caracteres"
          />
          <M3FormError message={error} />
          <MdFilledButtonEl className="w-full" disabled={loading} type="submit">
            {loading ? (
              <span className="inline-flex items-center gap-2">
                <MdCircularProgressEl indeterminate />
                Un momento…
              </span>
            ) : mode === "login" ? (
              "Entrar"
            ) : (
              "Registrarme"
            )}
          </MdFilledButtonEl>
        </form>

        {googleAuth && (
          <MdOutlinedButtonEl
            className="mt-4 w-full"
            onClick={() => {
              window.location.href = "/api/auth/google";
            }}
          >
            Continuar con Google
          </MdOutlinedButtonEl>
        )}

        <MdTextButtonEl
          className="mt-6"
          onClick={() => setMode(mode === "login" ? "register" : "login")}
        >
          {mode === "login"
            ? "¿No tenés cuenta? Registrate"
            : "¿Ya tenés cuenta? Ingresá"}
        </MdTextButtonEl>
      </div>
      <Footer />
    </div>
  );
}