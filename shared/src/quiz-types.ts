export interface QuizQuestion {
  id: number;
  title: string;
  description?: string;
  diagramImage: string;
  choices: string[];
  correctChoiceIndex: number;
  explanation?: string;
}

export interface QuizFile {
  questions: QuizQuestion[];
}
