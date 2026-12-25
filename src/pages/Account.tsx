import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { api } from "../lib/api";

export function Account() {
  const { user, refresh } = useAuth();
  const navigate = useNavigate();

  const logout = async () => {
    await api.logout();
    await refresh();
    navigate("/");
  };

  return (
    <div className="mx-auto max-w-md">
      <h1 className="font-display text-3xl text-primary">Tu cuenta</h1>
      <dl className="m3-filled-card mt-8 space-y-4">
        <h2>
          <dt className="text-xs text-onSurfaceVariant">Email</dt>
          <dd className="text-lg text-onSurface">{user?.email}</dd>
        </h2>
        {user?.name && (
          <h2>
            <dt className="text-xs text-onSurfaceVariant">Nombre</dt>
            <dd className="text-lg text-onSurface">{user.name}</dd>
          </h2>
        )}
      </dl>
      <button type="button" className="m3-outlined-button mt-8 w-full" onClick={logout}>
        Cerrar sesión
      </button>
    </div>
  );
}
