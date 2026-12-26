import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { api } from "../lib/api";
import {
  MdFilledButtonEl,
  MdFilledTonalButtonEl,
  MdOutlinedCardEl,
  MdLinearProgressEl,
  M3FormError,
} from "../material/mwc";

export function PaymentStatus() {
  const [params] = useSearchParams();
  const orderId = params.get("order");
  const failedReturn = params.get("resultado") === "fallido";
  const [message, setMessage] = useState("");
  const [retry, setRetry] = useState(0);
  const navigate = useNavigate();

  useEffect(() => {
    if (!orderId || !/^[a-zA-Z0-9_-]+$/.test(orderId)) { setMessage("Falta el número de pedido."); return; }
    let cancelled = false;
    let timer: number;
    const until = Date.now() + 125000;
    setMessage("");
    const poll = async () => {
      try {
        const { order } = await api.order(orderId);
        if (cancelled) return;
        if (order.status === "rejected") {
          setMessage("Mercado Pago rechazó o canceló el pago. Podés volver al catálogo.");
          return;
        }
        if (["paid", "completed", "failed"].includes(order.status)) {
          navigate(`/lecturas/tirada/${order.id}`, { replace: true });
          return;
        }
        if (failedReturn && order.status === "pending" && !retry) {
          setMessage("El pago no se completó. Podés consultar el estado de nuevo o volver al catálogo.");
          return;
        }
        if (Date.now() >= until) {
          setMessage("Seguimos esperando la confirmación. Revisá Mis pedidos antes de volver a pagar.");
          return;
        }
        timer = window.setTimeout(poll, 2500);
      } catch (err) {
        if (!cancelled) setMessage(err instanceof Error ? err.message : "No pudimos consultar el pedido.");
      }
    };
    poll();
    return () => { cancelled = true; clearTimeout(timer); };
  }, [orderId, navigate, retry, failedReturn]);

  return (
    <div className="mx-auto max-w-md text-center space-y-6">
      <h1 className="m3-headline-medium text-primary">Estado del pedido</h1>
      <p role="status">{message || "Estamos verificando tu pedido. Podés retomarlo desde el historial."}</p>
      {!message && <MdLinearProgressEl indeterminate />}
      {message && orderId && <MdFilledButtonEl onClick={() => setRetry(n => n+1)}>Volver a consultar</MdFilledButtonEl>}
      <MdFilledTonalButtonEl onClick={() => navigate("/historial")}>Mis pedidos</MdFilledTonalButtonEl>
      <MdFilledTonalButtonEl onClick={() => navigate("/lecturas")}>Catálogo</MdFilledTonalButtonEl>
    </div>
  );
}

export function MockPayment() {
  const [params] = useSearchParams();
  const orderId = params.get("order");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const confirm = async () => {
    if (!orderId) return;
    try {
      await api.mockPay(orderId);
      navigate(`/pago/estado?order=${orderId}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error");
    }
  };

  return (
    <MdOutlinedCardEl className="mx-auto max-w-md text-center">
      <h1 className="m3-headline-small text-tertiary">Modo desarrollo</h1>
      <p className="m3-body-medium mt-3 text-onSurfaceVariant">
        Simulación de pago local. En producción esto no está disponible.
      </p>
      <M3FormError message={error} />
      <MdFilledButtonEl className="mt-6" onClick={confirm}>
        Simular pago aprobado
      </MdFilledButtonEl>
    </MdOutlinedCardEl>
  );
}