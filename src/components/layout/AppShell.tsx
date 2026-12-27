import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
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
};

const NAV_ITEMS: NavItem[] = [
  { path: "/lecturas", label: "Lecturas", icon: "auto_stories" },
  { path: "/historial", label: "Historial", icon: "history" },
  { path: "/cuenta", label: "Cuenta", icon: "account_circle" },
  { path: "/ayuda", label: "Ayuda", icon: "help" },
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
    <div className="flex h-dvh flex-col bg-surface">
      <header className="m3-top-app-bar">
        <MdTextButtonEl className="md:hidden" onClick={goHome}>
          <span className="m3-headline-small text-primary">MentaTarot</span>
        </MdTextButtonEl>
        <span className="m3-title-large hidden text-primary md:inline">MentaTarot</span>
      </header>

      <main key={location.pathname} className="min-h-0 flex-1 overflow-y-auto px-4 py-6 md:px-8">
        <Outlet />
      </main>

      <MdNavigationBarEl
        className="shrink-0"
        activeIndex={activeIndex}
        onNavigationBarActivated={(e: Event) => {
          const idx = (e as CustomEvent<{ activeIndex: number }>).detail.activeIndex;
          const target = items[idx];
          if (target && idx !== activeIndex) navigate(target.path);
        }}
      >
        {items.map((item, index) => (
          <MdNavigationTabEl
            key={item.path}
            label={item.label}
            active={index === activeIndex}
            onClick={() => {
              if (index === activeIndex && location.pathname !== item.path) navigate(item.path);
            }}
          >
            <MdSymbol slot="inactive-icon" name={item.icon} />
            <MdSymbol slot="active-icon" name={item.icon} filled />
          </MdNavigationTabEl>
        ))}
      </MdNavigationBarEl>
    </div>
  );
}
