import { Box, Download, Eye, Terminal } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { AdminHeader, Panel } from '@/components/admin/AdminLayout'
import { InstallTabs } from '@/components/ui/InstallTabs'
import { StatCard } from '@/components/ui/StatCard'
import { getOverview, type Totals } from '@/lib/api'
import { fullNumber } from '@/lib/format'
import { useLookups, useSkills } from '@/lib/hooks'
import { invalidate, useData } from '@/lib/useData'

const ranges = [
  { value: '7', label: '7 days' },
  { value: '30', label: '30 days' },
  { value: '90', label: '90 days' },
] as const
type Range = (typeof ranges)[number]['value']

const delta = (now: number, prev: number) => (prev > 0 ? ((now - prev) / prev) * 100 : undefined)
const shortDate = (iso: string) => new Date(`${iso}T00:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })

function BarList({ title, rows, color }: { title: string; rows: { label: string; value: number }[]; color: string }) {
  const max = Math.max(1, ...rows.map((r) => r.value))
  return (
    <Panel title={title}>
      {rows.length === 0 ? (
        <p className="type-body-sm text-muted">No downloads yet.</p>
      ) : (
        <ul className="flex flex-col gap-md">
          {rows.map((r) => (
            <li key={r.label} className="flex flex-col gap-xs">
              <div className="flex items-center justify-between gap-sm type-body-sm">
                <span className="truncate text-primary">{r.label}</span>
                <span className="text-secondary tabular-nums">{fullNumber(r.value)}</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-hover" aria-hidden>
                <div className="h-full rounded-full" style={{ width: `${(r.value / max) * 100}%`, background: color }} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  )
}

function ChartTooltip({ active, payload, label }: { active?: boolean; payload?: { name: string; value: number; color: string }[]; label?: string }) {
  if (!active || !payload?.length || !label) return null
  return (
    <div className="rounded-md border border-line-strong bg-elevated px-sm py-xs shadow-card">
      <p className="pb-1 type-caption text-muted">{shortDate(label)}</p>
      {payload.map((p) => (
        <p key={p.name} className="flex items-center gap-xs type-body-sm text-primary">
          <span className="size-2 rounded-full" style={{ background: p.color }} />
          {p.name === 'visits' ? 'Visits' : 'Downloads'} <span className="ml-auto pl-sm tabular-nums">{fullNumber(p.value)}</span>
        </p>
      ))}
    </div>
  )
}

export default function Overview() {
  const [range, setRange] = useState<Range>('30')
  // Always show fresh numbers when the dashboard opens.
  useEffect(() => invalidate('overview'), [])
  const days = Number(range)
  const { data, loading, error } = useData(`overview:${range}`, () => getOverview(days))
  const { data: skills = [] } = useSkills()
  const { aiName, categoryName } = useLookups()

  const vs = `vs previous ${days} days`
  const stat = (key: keyof Totals) => ({
    value: data ? fullNumber(Math.round(data.totals[key])) : '—',
    delta: data ? delta(data.totals[key], data.previous[key]) : undefined,
  })
  const daily = data?.daily ?? []
  // Five evenly spaced ticks that always include the first and last day.
  const ticks = daily.length ? [...new Set([0, 1, 2, 3, 4].map((i) => daily[Math.round((i * (daily.length - 1)) / 4)].date))] : []

  return (
    <div className="mx-auto flex max-w-[1152px] flex-col gap-lg">
      <AdminHeader
        title="Overview"
        subtitle="How AiSkills is doing. Visitor data is anonymous."
        actions={<InstallTabs label="Date range" tabs={[...ranges]} value={range} onChange={setRange} />}
      />
      {error && <p role="alert" className="rounded-md bg-danger-bg px-md py-sm type-body-sm text-danger">Couldn't load stats: {error.message}</p>}

      <div className="grid grid-cols-1 gap-md sm:grid-cols-2 xl:grid-cols-4" aria-busy={loading}>
        <StatCard label="Site visits" icon={<Eye />} deltaLabel={vs} {...stat('visits')} />
        <StatCard label="Skill views" icon={<Box />} deltaLabel={vs} {...stat('skill_views')} />
        <StatCard label="Downloads" icon={<Download />} deltaLabel={vs} {...stat('downloads')} />
        <StatCard label="Commands copied" icon={<Terminal />} deltaLabel={vs} {...stat('copies')} />
      </div>

      <Panel
        title={`Visits and downloads · last ${days} days`}
        actions={
          <div className="flex items-center gap-md type-caption text-secondary" aria-hidden>
            <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-chart-1" />Visits</span>
            <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-chart-2" />Downloads</span>
          </div>
        }
      >
        <div className="h-[260px]" role="img" aria-label={`Line chart of daily visits and downloads over the last ${days} days`}>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data?.daily ?? []} margin={{ top: 8, right: 24, bottom: 0, left: 24 }}>
              <defs>
                <linearGradient id="visitsFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--color-chart-1)" stopOpacity={0.35} />
                  <stop offset="100%" stopColor="var(--color-chart-1)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} stroke="var(--color-border-default)" />
              <XAxis
                dataKey="date"
                tickFormatter={shortDate}
                ticks={ticks}
                tickLine={false}
                axisLine={false}
                tick={{ fill: 'var(--color-text-muted)', fontSize: 12 }}
                dy={8}
              />
              <YAxis hide />
              <Tooltip content={<ChartTooltip />} cursor={{ stroke: 'var(--color-border-strong)' }} />
              <Area type="linear" dataKey="visits" stroke="var(--color-chart-1)" strokeWidth={2} fill="url(#visitsFill)" isAnimationActive={false} />
              <Area type="linear" dataKey="downloads" stroke="var(--color-chart-2)" strokeWidth={2} fill="transparent" isAnimationActive={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </Panel>

      <div className="grid grid-cols-1 items-start gap-md lg:grid-cols-3">
        <BarList
          title="Top skills by downloads"
          color="var(--color-chart-1)"
          rows={(data?.topSkills ?? []).map((r) => ({ label: skills.find((s) => s.slug === r.skill_slug)?.title ?? r.skill_slug, value: r.downloads }))}
        />
        <BarList title="Downloads by AI" color="var(--color-chart-2)" rows={(data?.byAi ?? []).map((r) => ({ label: aiName(r.ai_slug), value: r.downloads }))} />
        <BarList
          title="Downloads by category"
          color="var(--color-chart-3)"
          rows={(data?.byCategory ?? []).map((r) => ({ label: categoryName(r.category), value: r.downloads }))}
        />
      </div>
      <p className="type-caption text-muted">Terminal installs can't be counted directly, so "Commands copied" counts clicks on the Copy button.</p>
    </div>
  )
}
