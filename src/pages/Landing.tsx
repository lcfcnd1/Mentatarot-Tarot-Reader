import { useNavigate } from "react-router-dom";
import { FloatingCards } from "../components/tarot/FloatingCards";
import { Footer } from "../components/layout/Footer";
import { useAuth } from "../context/AuthContext";

export function Landing() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const cta = () => {
    if (user) navigate("/lecturas");
    else navigate("/login");
  };

  return (
    <div className="relative flex h-dvh max-h-dvh flex-col overflow-hidden bg-surface">
      <FloatingCards />
      <div className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 text-center">
        <h1 className="font-display text-5xl font-bold tracking-tight text-primary sm:text-6xl">
          MentaTarot
        </h1>
        <p className="mt-2 text-sm text-tertiary">✦ Tarot Rider-Waite ✦</p>
        <p className="mt-6 max-w-md text-base leading-relaxed text-onSurfaceVariant">
          Dejá que las cartas hablen en tu idioma. Tiradas pensadas para vos, con la
          profundidad del mazo clásico y una voz cálida que acompaña.
        </p>
        <button type="button" className="m3-filled-button mt-10" onClick={cta}>
          Quiero mi lectura
        </button>
      </div>
      <div className="relative z-10 pb-6">
        <Footer />
      </div>
    </div>
  );
}