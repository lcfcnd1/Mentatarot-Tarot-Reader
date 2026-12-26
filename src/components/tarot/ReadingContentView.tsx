import { MdFilledCardEl } from "../../material/mwc";

export type ReadingContentData = {
  titulo: string;
  intro: string;
  cartas: Array<{
    posicion: string;
    carta: string;
    orientacion: string;
    interpretacion: string;
  }>;
  cierre: string;
};

type Props = {
  readingName?: string;
  content: ReadingContentData;
  editable?: boolean;
  onChange?: (content: ReadingContentData) => void;
};

export function ReadingContentView({ readingName, content, editable, onChange }: Props) {
  const patch = (partial: Partial<ReadingContentData>) => {
    if (!onChange) return;
    onChange({ ...content, ...partial });
  };

  const patchCard = (index: number, interpretacion: string) => {
    if (!onChange) return;
    const cartas = content.cartas.map((c, i) =>
      i === index ? { ...c, interpretacion } : c,
    );
    onChange({ ...content, cartas });
  };

  return (
    <article className="space-y-6">
      {readingName && (
        <p className="m3-body-medium text-onSurfaceVariant">{readingName}</p>
      )}
      {editable ? (
        <>
          <label className="block">
            <span className="m3-label-large text-onSurfaceVariant">Título</span>
            <textarea
              className="m3-body-large mt-1 w-full rounded-lg border border-outlineVariant bg-surface p-3 text-primary"
              rows={2}
              value={content.titulo}
              onChange={(e) => patch({ titulo: e.target.value })}
            />
          </label>
          <label className="block">
            <span className="m3-label-large text-onSurfaceVariant">Introducción</span>
            <textarea
              className="m3-body-large mt-1 w-full rounded-lg border border-outlineVariant bg-surface p-3"
              rows={4}
              value={content.intro}
              onChange={(e) => patch({ intro: e.target.value })}
            />
          </label>
        </>
      ) : (
        <>
          <h1 className="m3-display-small text-primary">{content.titulo}</h1>
          <p className="m3-body-large text-onSurfaceVariant">{content.intro}</p>
        </>
      )}
      {content.cartas.map((block, i) => (
        <MdFilledCardEl key={`${block.posicion}-${i}`}>
          <h2 className="m3-title-large text-tertiary">
            {block.posicion} — {block.carta}{" "}
            <span className="m3-body-small text-onSurfaceVariant">({block.orientacion})</span>
          </h2>
          {editable ? (
            <textarea
              className="m3-body-large mt-3 w-full rounded-lg border border-outlineVariant bg-surface p-3 leading-relaxed"
              rows={5}
              value={block.interpretacion}
              onChange={(e) => patchCard(i, e.target.value)}
            />
          ) : (
            <p className="m3-body-large mt-3 leading-relaxed text-onSurface">
              {block.interpretacion}
            </p>
          )}
        </MdFilledCardEl>
      ))}
      {editable ? (
        <label className="block">
          <span className="m3-label-large text-onSurfaceVariant">Cierre</span>
          <textarea
            className="m3-body-large mt-1 w-full rounded-lg border border-outlineVariant bg-surface p-3"
            rows={3}
            value={content.cierre}
            onChange={(e) => patch({ cierre: e.target.value })}
          />
        </label>
      ) : (
        <p className="m3-body-large text-center text-onSurfaceVariant">{content.cierre}</p>
      )}
    </article>
  );
}