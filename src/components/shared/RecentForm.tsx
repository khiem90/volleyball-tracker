import type { FormResult } from "@/lib/teamShapes";

/** One result as a square letter. A win is a white card and a loss is an empty slot. */
const LETTER: Record<FormResult, string> = {
  W: "bg-ink text-white",
  L: "bg-fill text-ink-soft",
};
/* The same two on the table itself, where ink and fill would vanish. */
const LETTER_ON_GROUND: Record<FormResult, string> = {
  W: "bg-surface text-ink",
  L: "bg-ground-deep text-on-ground-soft",
};

/** A team's recent form as W and L, oldest first. */
export const FormLetters = ({
  form,
  onGround = false,
}: {
  form: FormResult[];
  /** Drawn straight on the table, off any card. */
  onGround?: boolean;
}) => (
  <span className="inline-flex items-center gap-1">
    {form.length === 0 && <span className="text-caption text-ink-soft">No matches yet</span>}
    {form.map((result, i) => (
      <span
        key={i}
        className={`inline-flex size-6 items-center justify-center rounded-chip text-caption font-extrabold ${
          (onGround ? LETTER_ON_GROUND : LETTER)[result]
        }`}
      >
        {result}
      </span>
    ))}
  </span>
);
