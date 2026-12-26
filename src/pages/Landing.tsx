import { useNavigate } from "react-router-dom";
import { FloatingCards } from "../components/tarot/FloatingCards";
import "../components/tarot/landing-hero.css";
import { Footer } from "../components/layout/Footer";
import { useAuth } from "../context/AuthContext";
import { createComponent } from "@lit/react";
import * as React from "react";
import { MdFilledButton } from "@material/web/button/filled-button.js";
const MdFilledButtonEl = createComponent({react: React, tagName: "md-filled-button", elementClass: MdFilledButton});

export function Landing() {
  const navigate = useNavigate();
  const { user, loading } = useAuth();

  const cta = () => {
    if (user) navigate("/lecturas");
    else navigate("/login");
  };

  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden bg-surface">
      <div className="landing-hero-copy flex flex-1 flex-col items-center justify-center px-6 text-center">
        <div className="relative w-full">
          <FloatingCards />
          <h1>MentaTarot</h1>
        </div>
        <p className="landing-hero-sub m3-label-large mt-2 text-tertiary">✦ Tarot Rider-Waite ✦</p>
        <p className="landing-hero-body m3-body-large mt-6 max-w-md text-onSurfaceVariant">
          Dejá que las cartas hablen en tu idioma. Tiradas pensadas para vos, con la
          profundidad del mazo clásico y una voz cálida que acompaña.
        </p>
        <MdFilledButtonEl className="mt-10" disabled={loading} onClick={cta}>
          Quiero mi lectura
        </MdFilledButtonEl>
      </div>
      <div className="relative z-10 pb-6">
        <Footer />
      </div>
    </div>
  );
}