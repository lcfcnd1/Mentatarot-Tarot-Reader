import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api } from "../lib/api";
import { ClientReadingView } from "../components/reading/ClientReadingView";
import type { ReadingCardView, ReadingContentView } from "../lib/reading-display";
import { resolveCardImage } from "@shared/card-images";
import { MdTextButtonEl } from "../material/mwc";

export function HistoryList() {
  const navigate = useNavigate();
  const [items, setItems] = useState<Awaited<ReturnType<typeof api.readings>>["readings"]>([]);
  const [orders, setOrders] = useState<Awaited<ReturnType<typeof api.orders>>["orders"]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const labels: Record<string,string> = {
    pending:"Verificar pago", rejected:"Pago rechazado", paid:"Iniciar lectura",
    failed:"Reintentar sin pagar", generating:"Consultar progreso",
  };

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const [history, purchases] = await Promise.all([api.readings(),api.orders()]);
      setItems(history.readings);
      setOrders(purchases.orders);
    } catch {
      setError("No pudimos cargar el historial.");
    } finally { setLoading(false); }
  };
  useEffect(() => { void load(); }, []);

  async function toggle(id: string, value: boolean) {
    try {
      await api.favorite(id, value);
      setItems(prev => prev.map(r => r.id === id ? {...r, favorite:Number(value)} : r)
        .sort((a,b) => b.favorite-a.favorite || b.created_at.localeCompare(a.created_at)));
    } catch { setError("No pudimos guardar el cambio."); }
  }

  return (
    <div className="space-y-6">
      <h1 className="m3-headline-medium text-primary">Tu historial</h1>
      {loading && <p role="status">Cargando pedidos y lecturas…</p>}
      {error && <p role="alert">{error} <button onClick={load}>Reintentar</button></p>}
      {!!orders.length && <section>
        <h2 className="m3-title-large text-tertiary">Mis pedidos</h2>
        {orders.map(o => <button key={o.id} className="block text-left w-full py-4"
          onClick={() => navigate(`/pago/estado?order=${o.id}`)}>
          {o.name} · $ {o.price_ars.toLocaleString("es-AR")} · {o.created_at.slice(0,10)}
          <span className="block text-primary">{labels[o.status]} →</span>
        </button>)}
      </section>}
      <h2 className="m3-title-large text-tertiary">Lecturas guardadas</h2>
      {items.map(r => <div key={r.id} className="flex items-center gap-3">
        <button className="flex-1 text-left" onClick={() => navigate(`/historial/${r.id}`)}>
          {r.reading_name}
          <span className="block text-onSurfaceVariant">{new Date(r.created_at.replace(" ","T")+"Z").toLocaleString("es-AR")}</span>
        </button>
        <button className="p-3 text-2xl text-tertiary" aria-label={`Favorita · ${r.reading_name}`}
          aria-pressed={!!r.favorite} onClick={() => toggle(r.id,!r.favorite)}>{r.favorite ? "★" : "☆"}</button>
      </div>)}
      {!loading && !error && !items.length && <p>Todavía no tenés lecturas guardadas.</p>}
    </div>
  );
}

export function HistoryDetail() {
  const { readingId } = useParams<{ readingId: string }>();
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [pdfError, setPdfError] = useState(false);
  const [data, setData] = useState<{
    reading_name: string;
    cards: ReadingCardView[];
    content: ReadingContentView;
  } | null>(null);

  useEffect(() => {
    if (!readingId) return;
    let active = true;
    setData(null);
    setError("");
    api.reading(readingId).then((r) => { if (active) setData(r.reading as typeof data); })
      .catch(() => { if (active) setError("No pudimos cargar la lectura."); });
    return () => { active = false; };
  }, [readingId]);

  if (error) return <p role="alert">{error} <button onClick={() => window.location.reload()}>Reintentar</button></p>;
  if (!data) {
    return <p className="m3-body-large text-onSurfaceVariant">Cargando lectura…</p>;
  }

  const { content, cards: savedCards } = data;
  async function download() {
    setPdfError(false);
    try {
      const { jsPDF } = await import("jspdf");
      const doc = new jsPDF();
      let y = 24;
      function paragraph(text: string, heading = false) {
        doc.setFont("times", heading ? "bold" : "normal").setFontSize(heading ? 17 : 12);
        doc.setTextColor(heading ? "#165448" : "#253832");
        for (const line of doc.splitTextToSize(text, 166)) {
          if (y > 275) { doc.addPage(); y = 24; }
          doc.text(line, 22, y);
          y += heading ? 9 : 6;
        }
        y += 4;
      }
      async function cardThumbDataUrl(name: string, id?: string): Promise<string | null> {
        const src = resolveCardImage({ name, id });
        if (!src) return null;
        const res = await fetch(src);
        if (!res.ok) return null;
        const blob = await res.blob();
        return await new Promise((resolve) => {
          const reader = new FileReader();
          reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : null);
          reader.readAsDataURL(blob);
        });
      }
      paragraph("MentaTarot", true);
      paragraph(content.titulo, true);
      paragraph(content.intro);
      for (let i = 0; i < content.cartas.length; i++) {
        const card = content.cartas[i]!;
        const drawn = savedCards[i];
        const thumb = await cardThumbDataUrl(drawn?.name ?? card.carta, drawn?.id);
        if (thumb) {
          if (y > 240) { doc.addPage(); y = 24; }
          doc.addImage(thumb, "WEBP", 22, y, 28, 48);
          y += 52;
        }
        paragraph(`${card.posicion} — ${card.carta} (${card.orientacion})`, true);
        paragraph(card.interpretacion);
      }
      paragraph(content.cierre);
      doc.save("MentaTarot.pdf");
    } catch { setPdfError(true); }
  }
  return (
    <div className="space-y-4">
      <div className="mx-auto flex max-w-3xl flex-wrap gap-2">
        <MdTextButtonEl onClick={() => navigate("/historial")}>← Historial</MdTextButtonEl>
        <MdTextButtonEl onClick={download}>Descargar PDF</MdTextButtonEl>
      </div>
      {pdfError && <p role="alert">No pudimos crear el PDF. Volvé a intentar.</p>}
      <p className="m3-body-medium mx-auto max-w-3xl text-onSurfaceVariant">{data.reading_name}</p>
      <ClientReadingView cards={data.cards} content={content} skipDraw />
    </div>
  );
}