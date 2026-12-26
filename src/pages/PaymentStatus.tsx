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
  const [status, setStatus] = useState<string>("pending");
  const [readingId, setReadingId] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!orderId) return;
    let cancelled = false;
    const poll = async () => {
      try {
        const { order } = await api.order(orderId);
        if (cancelled) return;
        setStatus(order.status);
        if (order.reading_id) setReadingId(order.reading_id);
        if (order.status === "paid" || order.status === "completed") {
          navigate(`/lecturas/tirada/${orderId}`, { replace: true });
        }
      } catch {
        /* retry */
      }
    };
    poll();
    const id = setInterval(poll, 2500);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [orderId, navigate]);

  return (
    <div className="mx-auto max-w-md text-center">
      <h1 className="m3-headline-medium text-primary">Confirmando pago</h1>
      <p className="m3-body-large mt-4 text-onSurfaceVariant">
        Estamos verificando tu pago con Mercado Pago. No cierres esta pantalla.
      </p>
      <MdLinearProgressEl className="mt-8" indeterminate />
      <p className="m3-body-medium mt-6 text-onSurfaceVariant">Estado: {status}</p>
      {readingId && (
        <MdFilledTonalButtonEl
          className="mt-8"
          onClick={() => navigate(`/historial/${readingId}`)}
        >
          Ver lectura
        </MdFilledTonalButtonEl>
      )}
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