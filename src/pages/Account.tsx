import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { api } from "../lib/api";
import { MdFilledCardEl, MdOutlinedButtonEl } from "../material/mwc";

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
      <h1 className="m3-headline-medium text-primary">Tu cuenta</h1>
      <MdFilledCardEl className="mt-8 space-y-4">
        <div>
          <p className="m3-label-medium text-onSurfaceVariant">Email</p>
          <p className="m3-title-large text-onSurface">{user?.email}</p>
        </div>
        {user?.name && (
          <div>
            <p className="m3-label-medium text-onSurfaceVariant">Nombre</p>
            <p className="m3-title-large text-onSurface">{user.name}</p>
          </div>
        )}
      </MdFilledCardEl>
      <MdOutlinedButtonEl className="mt-8 w-full" onClick={logout}>
        Cerrar sesión
      </MdOutlinedButtonEl>
    </div>
  );
}