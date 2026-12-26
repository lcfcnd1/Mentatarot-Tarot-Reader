import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { Footer } from "./Footer";
import {
  MdNavigationBarEl,
  MdNavigationTabEl,
  MdSymbol,
  MdTextButtonEl,
} from "../../material/mwc";

type NavItem = {
  path: string;
  label: string;
  icon: string;
  activeIcon?: string;
};

const NAV_ITEMS: NavItem[] = [
  { path: "/lecturas", label: "Lecturas", icon: "auto_stories" },
  { path: "/historial", label: "Historial", icon: "history" },
  { path: "/cuenta", label: "Cuenta", icon: "account_circle" },
];

export function AppShell() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const items: NavItem[] = user?.isAdmin
    ? [...NAV_ITEMS, { path: "/admin", label: "Admin", icon: "settings" }]
    : NAV_ITEMS;

  const activeIndex = Math.max(
    0,
    items.findIndex(
      (item) =>
        location.pathname === item.path ||
        location.pathname.startsWith(`${item.path}/`),
    ),
  );

  const goHome = () => navigate("/");

  return (
    <div className="flex min-h-dvh bg-surface">
      <aside className="m3-navigation-rail hidden md:flex">
        <div className="px-2 text-center">
          <p className="m3-title-small text-primary">Menta</p>
          <p className="m3-label-small text-tertiary">Tarot</p>
        </div>
        {items.map((item, index) => {
          const active = index === activeIndex;
          return (
            <MdNavigationTabEl
              key={item.path}
              label={item.label}
              active={active}
              onClick={() => navigate(item.path)}
            >
              <MdSymbol slot="inactive-icon" name={item.icon} />
              <MdSymbol slot="active-icon" name={item.activeIcon ?? item.icon} filled />
            </MdNavigationTabEl>
          );
        })}
        <div className="mt-auto px-1 pb-2">
          <Footer className="m3-label-small" />
        </div>
      </aside>

      <div className="flex min-h-dvh flex-1 flex-col">
        <header className="m3-top-app-bar">
          <MdTextButtonEl className="md:hidden" onClick={goHome}>
            <span className="m3-headline-small text-primary">MentaTarot</span>
          </MdTextButtonEl>
          <span className="m3-title-large hidden text-primary md:inline">MentaTarot</span>
        </header>

        <main className="flex-1 overflow-y-auto px-4 py-6 md:px-8">
          <Outlet />
        </main>

        <MdNavigationBarEl
          className="md:hidden"
          activeIndex={activeIndex}
          onNavigationBarActivated={(e: Event) => {
            const idx = (e as CustomEvent<{ activeIndex: number }>).detail.activeIndex;
            const target = items[idx];
            if (target) navigate(target.path);
          }}
        >
          {items.map((item, index) => (
            <MdNavigationTabEl key={item.path} label={item.label} active={index === activeIndex}>
              <MdSymbol slot="inactive-icon" name={item.icon} />
              <MdSymbol slot="active-icon" name={item.icon} filled />
            </MdNavigationTabEl>
          ))}
        </MdNavigationBarEl>
      </div>
    </div>
  );
}