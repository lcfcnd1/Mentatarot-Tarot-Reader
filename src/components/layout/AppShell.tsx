import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { Footer } from "./Footer";

const navClass = ({ isActive }: { isActive: boolean }) =>
  `flex min-h-12 min-w-12 flex-col items-center justify-center gap-1 rounded-m3-md px-3 text-xs ${
    isActive ? "bg-primaryContainer text-onPrimaryContainer" : "text-onSurfaceVariant"
  }`;

export function AppShell() {
  const { user } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="flex min-h-dvh bg-surface">
      <aside className="hidden w-[88px] flex-col border-r border-outlineVariant bg-surfaceContainerLow md:flex">
        <SidebarMark className="px-3 py-6" />
        <nav className="flex flex-1 flex-col gap-2 px-2">
          <NavLink to="/lecturas" className={railLink}>
            Lecturas
          </NavLink>
          <NavLink to="/historial" className={railLink}>
            Historial
          </NavLink>
          <NavLink to="/cuenta" className={railLink}>
            Cuenta
          </NavLink>
          {user?.isAdmin && (
            <NavLink to="/admin" className={railLink}>
              Admin
            </NavLink>
          )}
        </nav>
        <div className="p-3">
          <Footer />
        </div>
      </aside>

      <div className="flex min-h-dvh flex-1 flex-col">
        <header className="sticky top-0 z-10 flex min-h-14 items-center border-b border-outlineVariant bg-surfaceContainerLow px-4 md:px-6">
          <button
            type="button"
            className="font-display text-2xl font-semibold text-primary md:hidden"
            onClick={() => navigate("/")}
          >
            MentaTarot
          </button>
          <span className="hidden font-display text-xl font-semibold text-primary md:inline">
            MentaTarot
          </span>
        </header>

        <main className="flex-1 overflow-y-auto px-4 py-6 md:px-8">
          <Outlet />
        </main>

        <nav className="sticky bottom-0 flex border-t border-outlineVariant bg-surfaceContainerLow md:hidden">
          <NavLink to="/lecturas" className={navClass}>
            <span aria-hidden>✦</span>
            Lecturas
          </NavLink>
          <NavLink to="/historial" className={navClass}>
            <span aria-hidden>☽</span>
            Historial
          </NavLink>
          <NavLink to="/cuenta" className={navClass}>
            <span aria-hidden>◎</span>
            Cuenta
          </NavLink>
          {user?.isAdmin && (
            <NavLink to="/admin" className={navClass}>
              <span aria-hidden>⚙</span>
              Admin
            </NavLink>
          )}
        </nav>
      </div>
    </div>
  );
}

function railLink({ isActive }: { isActive: boolean }) {
  return `rounded-m3-md px-3 py-3 text-center text-sm ${
    isActive
      ? "bg-primaryContainer font-semibold text-onPrimaryContainer"
      : "text-onSurfaceVariant hover:bg-surfaceContainerHigh"
  }`;
}

function SidebarMark({ className }: { className?: string }) {
  return (
    <div className={className}>
      <p className="font-display text-xl font-bold text-primary">MentaTarot</p>
      <p className="text-[10px] text-tertiary">✦ Tarot Rider-Waite ✦</p>
    </div>
  );
}