'use client'

interface StatsBarProps {
  total:         number
  unique:        number
  dupes:         number
  trivialDupes:  number
  loading?:      boolean
}

const FACTORIAL_52 = BigInt('80658175170943878571660636856403766975289505440883277824000000000000')

function formatCoverage(total: number): string {
  if (total === 0) return '~0%'
  const log10_52fact = Math.log10(Number(FACTORIAL_52))
  const log10_total  = Math.log10(total)
  const exp          = Math.floor(log10_total - log10_52fact)
  const mantissa     = Math.pow(10, (log10_total - log10_52fact) - exp)
  return `~${mantissa.toFixed(2)}×10^${exp}%`
}

function StatCard({
  label, value, sub, accent, loading,
}: {
  label: string; value: string | number; sub?: string; accent?: 'red' | 'amber'; loading?: boolean
}) {
  return (
    <div className={`flex-1 min-w-0 bg-white rounded-xl p-4 border shadow-sm overflow-hidden ${
      accent === 'red'   ? 'border-red-200'   :
      accent === 'amber' ? 'border-amber-200' :
      'border-red-100'
    }`}>
      {loading ? (
        <>
          <div className="h-8 w-24 rounded-md bg-gray-100 animate-pulse" />
          <div className="h-4 w-20 rounded bg-gray-100 animate-pulse mt-1.5" />
        </>
      ) : (
        <>
          <div className={`text-xl sm:text-2xl font-bold tabular-nums ${
            accent === 'red'   ? 'text-red-600'   :
            accent === 'amber' ? 'text-amber-600' :
            'text-gray-900'
          }`}>
            {typeof value === 'number' ? value.toLocaleString() : value}
          </div>
          <div className="text-sm text-gray-500 mt-0.5">{label}</div>
          {sub && <div className="text-[11px] text-gray-400 mt-1 font-mono leading-tight break-all">{sub}</div>}
        </>
      )}
    </div>
  )
}

export default function StatsBar({ total, unique, dupes, trivialDupes, loading }: StatsBarProps) {
  // Show skeleton only on true first load (no cached values available)
  const showSkeleton = loading && total === 0 && unique === 0 && dupes === 0

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard label="Total shuffles"   value={total}       loading={showSkeleton} />
        <StatCard label="Unique orderings" value={unique}      loading={showSkeleton} sub={!showSkeleton ? formatCoverage(total) : undefined} />
        <StatCard
          label="True duplicates"
          value={dupes}
          loading={showSkeleton}
          accent={dupes > 0 ? 'red' : undefined}
          sub={!showSkeleton && dupes === 0 ? 'None — the space is infinite' : undefined}
        />
        <StatCard
          label="Predictable repeats"
          value={trivialDupes}
          loading={showSkeleton}
          accent={trivialDupes > 0 ? 'amber' : undefined}
          sub={!showSkeleton && trivialDupes > 0 ? 'Deterministic orderings' : undefined}
        />
      </div>

      {!showSkeleton && dupes === 0 && trivialDupes > 0 && (
        <p className="text-xs text-center text-gray-400">
          {trivialDupes.toLocaleString()} predictable repeat{trivialDupes !== 1 ? 's' : ''} (perfect riffles / known states) ·{' '}
          <span className="text-gray-500 font-medium">0 true duplicates</span>
        </p>
      )}
    </div>
  )
}
