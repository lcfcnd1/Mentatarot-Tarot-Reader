import { lazy, Suspense } from "react";
import { useLocation } from "react-router-dom";
import { Landing } from "./pages/Landing";

const InnerRoutes = lazy(() => import("./InnerRoutes"));

export default function App() {
  const { pathname } = useLocation();
  if (pathname === "/") return <Landing />;
  return <Suspense fallback={<p role="status">Cargando…</p>}><InnerRoutes /></Suspense>;
}
