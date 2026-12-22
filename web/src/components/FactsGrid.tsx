import { money } from "@/lib/format";
import type { CityFacts, MoneyRange } from "@/lib/geo";

function priceSpan(range: MoneyRange): string {
  return range.min === range.max ? money(range.min) : `${money(range.min)}–${money(range.max)}`;
}

/** Price and tag counts from the gyms on this page. Empty rows stay off the grid. */
export default function FactsGrid({ facts }: { facts: CityFacts }) {
  const rows: { label: string; value: string }[] = [];
  if (facts.monthly) rows.push({ label: "Monthly", value: `${priceSpan(facts.monthly)} · ${facts.monthly.count} listed` });
  if (facts.dropIn) rows.push({ label: "Drop-in", value: `${priceSpan(facts.dropIn)} · ${facts.dropIn.count} listed` });
  if (facts.trial) rows.push({ label: "Trial", value: `${priceSpan(facts.trial)} · ${facts.trial.count} listed` });
  if (facts.freeTrial) rows.push({ label: "Free trial", value: `${facts.freeTrial} listed` });
  if (facts.beginner) rows.push({ label: "Beginner friendly", value: String(facts.beginner) });
  if (facts.fightTeam) rows.push({ label: "Fight team", value: String(facts.fightTeam) });
  if (!rows.length) return null;
  return (
    <dl className="mt-4 grid max-w-3xl gap-3 sm:grid-cols-2 lg:grid-cols-3 text-sm">
      {rows.map((row) => (
        <div key={row.label} className="rounded-lg border border-line px-3 py-2">
          <dt className="text-muted">{row.label}</dt>
          <dd>{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}
