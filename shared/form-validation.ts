export type FieldType = "text" | "textarea" | "date" | "select";

export interface FormFieldConfig {
  id: string;
  field_type: FieldType;
  label: string;
  placeholder: string | null;
  required: boolean;
  options: string[] | null;
  sort_order: number;
}

export type Answers = Record<string, string>;

export interface ValidationError {
  fieldId: string;
  message: string;
}

export function validateAnswers(
  fields: FormFieldConfig[],
  answers: Answers,
): ValidationError[] {
  const errors: ValidationError[] = [];
  const sorted = [...fields].sort((a, b) => a.sort_order - b.sort_order);

  for (const field of sorted) {
    const raw = answers[field.id];
    const value = typeof raw === "string" ? raw.trim() : "";

    if (field.required && !value) {
      errors.push({
        fieldId: field.id,
        message: `Completá el campo «${field.label}».`,
      });
      continue;
    }

    if (!value) continue;

    if (field.field_type === "date" && Number.isNaN(Date.parse(value))) {
      errors.push({
        fieldId: field.id,
        message: `La fecha en «${field.label}» no es válida.`,
      });
    }

    if (field.field_type === "select" && field.options?.length) {
      if (!field.options.includes(value)) {
        errors.push({
          fieldId: field.id,
          message: `Elegí una opción válida en «${field.label}».`,
        });
      }
    }
  }

  return errors;
}