import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { api } from "../lib/api";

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
      <h1 className="font-display text-3xl text-primary">Confirmando pago</h1>
      <p className="mt-4 text-onSurfaceVariant">
        Estamos verificando tu pago con Mercado Pago. No cierres esta pantalla.
      </p>
      <p className="mt-6 text-sm text-onSurfaceVariant">Estado: {status}</p>
      {readingId && (
        <Link to={`/historial/${readingId}`} className="m3-tonal-button mt-8 inline-flex">
          Ver lectura
        </Link>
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
    <div className="mx-auto max-w-md rounded-m3-lg border border-dashed border-tertiary bg-surfaceContainerLow p-6 text-center">
      <h1 className="font-display text-2xl text-tertiary">Modo desarrollo</h1>
      <p className="mt-3 text-sm text-onSurfaceVariant">
        Simulación de pago local. En producción esto no está disponible.
      </p>
      {error && <p className="mt-2 text-red-300">{error}</p>}
      <button type="button" className="m3-filled-button mt-6" onClick={confirm}>
        Simular pago aprobado
      </button>
    </div>
  );
}