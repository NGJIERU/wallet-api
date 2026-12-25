/** Label and value rows, used for confirm, receipt and transaction details. */
export default function Details({ rows }: { rows: [label: string, value: string][] }) {
  return (
    <dl className="mt-6 divide-y divide-stone-200 rounded-xl border border-stone-300 bg-white">
      {rows.map(([label, value]) => (
        <div key={label} className="flex justify-between gap-6 px-5 py-3.5">
          <dt className="shrink-0 text-stone-600">{label}</dt>
          <dd className="min-w-0 text-right font-medium break-words tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  )
}
