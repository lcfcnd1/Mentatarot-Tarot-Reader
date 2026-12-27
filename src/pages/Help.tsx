import {
  MdFilledCardEl,
  MdOutlinedCardEl,
  MdSymbol,
} from "../material/mwc";

const WHATSAPP_URL = "https://wa.me/543426397163";

const STEPS: { icon: string; title: string; body: string }[] = [
  {
    icon: "auto_stories",
    title: "Elegí tu lectura",
    body: "En la sección Lecturas vas a ver el catálogo de lecturas disponibles. Cada una indica qué incluye, cuántas cartas se tiran y su precio, así podés elegir la que mejor se ajuste a lo que querés consultar.",
  },
  {
    icon: "edit_note",
    title: "Completá tus datos y tu consulta",
    body: "Cada lectura tiene su propio formulario. Completá tus datos y contanos tu consulta con tus palabras: esa información orienta la tirada para que la interpretación sea personal y cercana a tu situación.",
  },
  {
    icon: "payments",
    title: "Confirmá tu pago con Mercado Pago",
    body: "El pago se realiza de forma segura a través de Mercado Pago. Una vez que el pago queda acreditado, tu lectura se habilita automáticamente.",
  },
  {
    icon: "style",
    title: "Recibí tu lectura Rider-Waite",
    body: "Vas a ver las cartas de tu tirada tal como salieron, la interpretación detallada de cada una, una lectura integrada de todas las cartas en conjunto y un cierre con el resumen.",
  },
  {
    icon: "history",
    title: "Consultá tus lecturas cuando quieras",
    body: "Todas tus lecturas quedan guardadas en tu cuenta, en la sección Historial. Desde ahí podés volver a leerlas cuando quieras y descargarlas en PDF.",
  },
];

export function Help() {
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="m3-headline-medium text-primary">Ayuda</h1>
      <p className="m3-body-large mt-3 text-onSurfaceVariant">
        Te contamos, paso a paso, cómo pedir tu lectura en MentaTarot.
      </p>

      <ol className="mt-8 space-y-4">
        {STEPS.map((step, index) => (
          <li key={step.title}>
            <MdOutlinedCardEl className="flex gap-4">
              <div
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primaryContainer text-onPrimaryContainer"
                aria-hidden
              >
                <span className="m3-title-medium">{index + 1}</span>
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <MdSymbol name={step.icon} className="text-tertiary" />
                  <h2 className="m3-title-large text-onSurface">{step.title}</h2>
                </div>
                <p className="m3-body-medium mt-2 text-onSurfaceVariant">{step.body}</p>
              </div>
            </MdOutlinedCardEl>
          </li>
        ))}
      </ol>

      <MdFilledCardEl className="mt-8 text-center">
        <h2 className="m3-title-large text-onSurface">¿Tenés alguna duda?</h2>
        <p className="m3-body-medium mt-2 text-onSurfaceVariant">
          Escribinos por WhatsApp y te ayudamos con lo que necesites.
        </p>
        <div className="mt-5">
          <a
            className="m3-whatsapp-button"
            href={WHATSAPP_URL}
            target="_blank"
            rel="noopener noreferrer"
          >
            <MdSymbol name="chat" />
            Escribinos por WhatsApp
          </a>
        </div>
      </MdFilledCardEl>
    </div>
  );
}
