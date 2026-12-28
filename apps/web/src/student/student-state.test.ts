import { describe, expect, it } from "vitest";
import type { FamilyState } from "../family/family-state.ts";
import { type StudentFacts, studentView } from "./student-state.ts";

const facts: StudentFacts = { family: "signed", familyHas: "0", studentHas: "0", paid: [] };
const view = (change: Partial<StudentFacts>) => studentView({ ...facts, ...change });

describe("what comes after the decision", () => {
  it.each<FamilyState>(["unsigned", "signed", "one-check", "not-listed"])(
    "waits for the decision in the state %s",
    (family) => {
      expect(view({ family }).title).toBe("First comes the decision.");
      expect(view({ family }).links).toEqual([]);
    },
  );

  it.each<FamilyState>(["refund-ready", "refund-waits", "recorded"])(
    "after a refusal it waits for the refund in the state %s",
    (family) => {
      expect(view({ family }).title).toBe("First comes the refund.");
      expect(view({ family }).links).toEqual([]);
    },
  );

  it("uses the refund for another school", () => {
    const open = view({ family: "paid", familyHas: "25" });
    expect(open.title).toBe("The refund is back. Try another school.");
    expect(open.links).toEqual(["new-school"]);
    const done = view({ family: "paid", familyHas: "20", paid: ["new-school"] });
    expect(done.title).toBe("The new school has its fee.");
    expect(done.text).toMatch(/20 left/);
    expect(done.isOver).toBe(true);
  });

  it.each<FamilyState>(["approval-open", "approved"])(
    "after an approval the student first asks the family, in the state %s",
    (family) => {
      expect(view({ family }).title).toBe("Approved. The new city is next.");
      expect(view({ family }).links).toEqual(["support"]);
    },
  );

  it("then pays in the new city", () => {
    const first = view({ family: "approved", studentHas: "15", paid: ["support"] });
    expect(first.title).toBe("You have 15. Time to arrive.");
    expect(first.links).toEqual(["support", "ticket", "sim"]);
    expect(first.isOver).toBe(false);
  });

  it("is over when everything is paid", () => {
    const paid = ["support", "ticket", "sim"] as const;
    const done = view({ family: "approved", studentHas: "5", paid: [...paid] });
    expect(done.title).toBe("You have arrived.");
    expect(done.text).toMatch(/5 left/);
    expect(done.isOver).toBe(true);
  });

  it("offers nothing when the promise ended another way", () => {
    expect(view({ family: "ended" }).links).toEqual([]);
  });

  it("uses no technical words", () => {
    const all: FamilyState[] = ["signed", "refund-ready", "paid", "approved", "ended"];
    for (const family of all) {
      const { title, text } = view({ family });
      expect(`${title} ${text}`).not.toMatch(/contract|wallet|token|testusd|xlm|chain|request/i);
    }
  });
});
