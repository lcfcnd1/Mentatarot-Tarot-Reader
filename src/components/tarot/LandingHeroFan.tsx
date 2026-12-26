import { lazy, Suspense, useEffect, useState } from "react";
import { TarotFanFallback2D } from "./TarotFanFallback2D";
import { canUseWebGL } from "./drawRiderWaiteCardBack";

const TarotFanScene3D = lazy(() =>
  import("./TarotFanScene3D").then((m) => ({ default: m.TarotFanScene3D })),
);

export function LandingHeroFan() {
  const [webgl, setWebgl] = useState<boolean | null>(null);

  useEffect(() => {
    setWebgl(canUseWebGL());
  }, []);

  if (webgl === null) {
    return <TarotFanFallback2D />;
  }

  if (!webgl) {
    return <TarotFanFallback2D />;
  }

  return (
    <Suspense fallback={<TarotFanFallback2D />}>
      <TarotFanScene3D />
    </Suspense>
  );
}