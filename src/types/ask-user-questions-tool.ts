export type QuestionType = 'text' | 'confirm' | 'select';

export type QuestionChoice = {
  label: string;
  value: string;
};

export type Question = {
  id: string;
  message: string;
  type?: QuestionType;
  defaultValue?: string | boolean;
  choices?: QuestionChoice[];
  validate?: (answer: string | boolean) => true | string;
};

export type AskUserQuestionsOptions = {
  input?: NodeJS.ReadableStream;
  output?: NodeJS.WritableStream;
  logger?: Console;
};

export type AskUserQuestionsAnswer = Record<string, string | boolean>;
