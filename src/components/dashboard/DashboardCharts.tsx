'use client'

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import type { TooltipProps } from 'recharts'
import { formatCurrency, formatCompactCurrency } from '@/lib/format'

export interface TrendPoint {
  month: string
  submitted: number
  approved: number
}

const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']

function monthLabel(key: string) {
  const [, month] = key.split('-')
  return MONTH_LABELS[Number(month) - 1] ?? key
}

function TrendTooltip({ active, payload, label }: TooltipProps<number, string>) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-md border border-[#E5E2DB] bg-white px-3 py-2 text-xs shadow-card">
      <p className="mb-1.5 font-semibold text-[#1F2937]">{label}</p>
      {payload.map((entry) => (
        <p key={entry.dataKey} className="flex items-center gap-2 text-[#6B7280]">
          <span
            className="h-2 w-2 rounded-sm"
            style={{ backgroundColor: entry.color }}
            aria-hidden="true"
          />
          {entry.name}: <strong className="text-[#1F2937]">{formatCurrency(Number(entry.value ?? 0))}</strong>
        </p>
      ))}
    </div>
  )
}

export function ClaimTrendChart({ data }: { data: TrendPoint[] }) {
  const chartData = data.map((point) => ({ ...point, label: monthLabel(point.month) }))

  return (
    <div>
      <div className="flex flex-wrap items-center gap-5 px-5 pt-1 text-xs text-[#6B7280] sm:px-6">
        <span className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-sm bg-[#1C3D5A]" aria-hidden="true" />
          Diajukan
        </span>
        <span className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-sm border border-[#1C3D5A] bg-[#AAB8C2]" aria-hidden="true" />
          Disetujui
        </span>
      </div>
      <div className="h-[250px] px-2 pb-4 pt-4 sm:px-4">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 4, right: 8, left: 0, bottom: 0 }} barGap={2}>
            <CartesianGrid vertical={false} stroke="#F1EFEB" />
            <XAxis
              dataKey="label"
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 11, fill: '#6B7280' }}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              width={62}
              tick={{ fontSize: 11, fill: '#9CA3AF' }}
              tickFormatter={(value) => formatCompactCurrency(Number(value))}
            />
            <Tooltip content={<TrendTooltip />} cursor={{ fill: '#F7F6F3' }} />
            <Bar dataKey="submitted" name="Diajukan" fill="#1C3D5A" radius={[2, 2, 0, 0]} maxBarSize={9} />
            <Bar dataKey="approved" name="Disetujui" fill="#AAB8C2" radius={[2, 2, 0, 0]} maxBarSize={9} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

export function TopDiseasesChart({
  data,
}: {
  data: Array<{ kode_icd10: string; nama_diagnosis: string; total: number }>
}) {
  const max = Math.max(1, ...data.map((row) => row.total))
  return (
    <ul className="space-y-3 px-5 pb-6 pt-2 sm:px-6">
      {data.map((row) => (
        <li key={row.kode_icd10}>
          <div className="mb-1 flex items-center justify-between gap-3 text-[13px]">
            <span className="truncate text-[#1F2937]">
              <span className="mr-2 font-mono text-xs text-[#6B7280]">{row.kode_icd10}</span>
              {row.nama_diagnosis}
            </span>
            <strong className="text-[#1C3D5A]">{row.total}</strong>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-[#EFEFEC]">
            <div
              className="h-full rounded-full bg-[#1C3D5A]"
              style={{ width: `${Math.round((row.total / max) * 100)}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  )
}
