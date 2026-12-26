/**
 * One row, laid out so it can be read. The fields and labels are Chicago's own; the values
 * are made up, and the caption says so. It appears twice: once to show what a record holds,
 * and again near the end with the one line it never had.
 */
const FIELDS = [
  ["Date", "Aug 14, 2025, 10:20 PM"],
  ["Type", "Battery"],
  ["Description", "Domestic battery, simple"],
  ["Place", "Apartment, somewhere on a block"],
  ["Arrest", "No"],
  ["Domestic", "Yes"],
];

export function Record({ missing = false }: { missing?: boolean }) {
  return (
    <figure className="my-12 max-w-xl">
      <dl className="border-y border-border font-mono text-sm">
        {FIELDS.map(([name, value]) => (
          <div key={name} className="grid grid-cols-[8rem_1fr] border-b border-border py-2.5 last:border-b-0">
            <dt className="text-muted">{name}</dt>
            <dd>{value}</dd>
          </div>
        ))}
        {missing && (
          <div className="grid grid-cols-[8rem_1fr] border-t border-foreground py-2.5">
            <dt className="text-foreground">Called before</dt>
            <dd className="text-foreground">Not published</dd>
          </div>
        )}
      </dl>
      <figcaption className="mt-3 text-sm text-muted">
        {missing ? "The same illustrative record, with the field it doesn't have." : "An illustrative record. The fields are Chicago's. The values are made up."}
      </figcaption>
    </figure>
  );
}
