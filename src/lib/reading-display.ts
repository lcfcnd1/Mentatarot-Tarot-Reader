export type ReadingCardView = {
  name: string;
  orientation: string;
  positionLabel?: string;
  id?: string;
};
export type ReadingContentView = {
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