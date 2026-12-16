export type Row = Record<string, any>;
export type Field = {
  name: string;
  label: string;
  type?: string;
  options?: { value: string; label: string }[];
  optional?: boolean;
  min?: number;
  max?: number;
  minLength?: number;
  maxLength?: number;
  pattern?: string;
};
export type Action = {
  title: string;
  path: string;
  method: string;
  fields?: Field[];
  defaults?: Row;
  body?: Row;
  description?: string;
};
