import { useNavigate } from "react-router-dom";
import { LandingHeroFan } from "../components/tarot/LandingHeroFan";
import "../components/tarot/landing-hero.css";
import { Footer } from "../components/layout/Footer";
import { useAuth } from "../context/AuthContext";
import { MdFilledButtonEl } from "../material/mwc";

export function Landing() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const cta = () => {
    if (user) navigate("/lecturas");
    else navigate("/login");
  };

  return (
    <div className="relative flex h-dvh max-h-dvh flex-col overflow-hidden bg-surface">
      <LandingHeroFan />
      <div className="landing-hero-glow" aria-hidden />
      <div className="landing-hero-copy flex flex-1 flex-col items-center justify-center px-6 text-center">
        <h1 className="m3-display-small text-primary sm:m3-display-medium">MentaTarot</h1>
        <p className="landing-hero-sub m3-label-large mt-2 text-tertiary">✦ Tarot Rider-Waite ✦</p>
        <p className="landing-hero-body m3-body-large mt-6 max-w-md text-onSurfaceVariant">
          Dejá que las cartas hablen en tu idioma. Tiradas pensadas para vos, con la
          profundidad del mazo clásico y una voz cálida que acompaña.
        </p>
        <MdFilledButtonEl className="mt-10" onClick={cta}>
          Quiero mi lectura
        </MdFilledButtonEl>
      </div>
      <div className="relative z-10 pb-6">
        <Footer />
      </div>
    </div>
  );
}