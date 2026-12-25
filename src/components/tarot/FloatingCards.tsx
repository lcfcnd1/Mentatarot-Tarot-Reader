import "./floating-cards.css";

const CARD_IDS = [0, 1, 2, 3, 4, 5, 6, 7];

export function FloatingCards() {
  return (
    <div className="floating-cards" aria-hidden>
      {CARD_IDS.map((id) => (
        <div key={id} className={`floating-card card-${id}`}>
          <div className="card-inner">
            <div className="card-back" />
          </div>
        </div>
      ))}
    </div>
  );
}