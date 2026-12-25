import { describe, expect, it } from "vitest";
import { validateAnswers, type FormFieldConfig } from "../shared/form-validation";

const fields: FormFieldConfig[] = [
  {
    id: "f1",
    field_type: "text",
    label: "Nombre",
    placeholder: null,
    required: true,
    options: null,
    sort_order: 0,
  },
  {
    id: "f2",
    field_type: "select",
    label: "Estado",
    placeholder: null,
    required: true,
    options: ["A", "B"],
    sort_order: 1,
  },
];

describe("validateAnswers", () => {
  it("rechaza campos obligatorios vacíos", () => {
    const errs = validateAnswers(fields, {});
    expect(errs.length).toBeGreaterThan(0);
    expect(errs[0]?.fieldId).toBe("f1");
  });

  it("acepta respuestas válidas", () => {
    const errs = validateAnswers(fields, { f1: "Ana", f2: "A" });
    expect(errs).toHaveLength(0);
  });

  it("rechaza opciones inválidas en select", () => {
    const errs = validateAnswers(fields, { f1: "Ana", f2: "Z" });
    expect(errs.some((e) => e.fieldId === "f2")).toBe(true);
  });
});