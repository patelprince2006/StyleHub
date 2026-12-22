import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getTodayIstDateString } from '@stylehub/shared';
import {
  Bar,
  BarChart,
  LineChart,
  Line,
  Tooltip,
  XAxis,
  YAxis,
  ResponsiveContainer,
  PieChart,
  Pie,
  Legend,
} from 'recharts';
import { apiClient } from '@/lib/api-client';
import { Card, CardContent, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
const palette = [
  '#d5a960',
  '#4ba595',
  '#c76881',
  '#8b90db',
  '#5e92b9',
  '#996550',
];
export default function Analytics({ id }: { id: string }) {
  const today = getTodayIstDateString();
  const back = (n: number) =>
    new Date(Date.parse(today) - n * 86400000).toISOString().slice(0, 10);
  const [all, toggle] = useState(false);
  const [start, from] = useState(back(29)),
    [end, to] = useState(today);
  const [worker, stylist] = useState(''),
    [service, choose] = useState('');
  const filters = { start, end, worker, service };
  const scope = all ? 'all' : id;
  const q = useQuery({
    queryKey: ['analytics', scope, filters],
    queryFn: async () => (await apiClient.analytics(scope, filters)).data,
    staleTime: 0,
  });
  const d = q.data;
  return (
    <div className="space-y-5">
      <Card>
        <CardContent className="space-y-5 pt-6">
          <CardTitle>Business analytics</CardTitle>
          <p className="text-sm text-ink-muted">
            India time. Service value uses completed appointments by visit date.
            Confirmed orders appear only without stylist or service filters.
            Values in INR are unverified.
          </p>
          <div className="flex flex-wrap gap-3">
            <label>
              <input
                type="checkbox"
                checked={all}
                onChange={(e) => {
                  toggle(e.target.checked);
                  stylist('');
                  choose('');
                }}
              />{' '}
              All my locations
            </label>
            <select
              aria-label="Date presets"
              value=""
              className="rounded-lg bg-elevated p-2"
              onChange={(e) => {
                const v = e.target.value;
                from(
                  v === 'month'
                    ? today.slice(0, 8) + '01'
                    : v === 'year'
                      ? today.slice(0, 4) + '-01-01'
                      : back(Number(v)),
                );
                to(v === '1' ? back(1) : today);
              }}
            >
              <option value="" disabled>
                Choose range
              </option>
              <option value="0">Today</option>
              <option value="1">Yesterday</option>
              <option value="6">Last 7 days</option>
              <option value="29">Last 30 days</option>
              <option value="month">Current month</option>
              <option value="year">Current year</option>
            </select>
            <label>
              From
              <Input
                type="date"
                value={start}
                onChange={(e) => from(e.target.value)}
              />
            </label>
            <label>
              Through
              <Input
                type="date"
                value={end}
                onChange={(e) => to(e.target.value)}
              />
            </label>
            <select
              aria-label="Stylist"
              className="max-w-full rounded-lg bg-elevated p-2"
              value={worker}
              onChange={(e) => stylist(e.target.value)}
            >
              <option value="">All stylists</option>
              {d?.workers.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
            <select
              aria-label="Service"
              className="max-w-full rounded-lg bg-elevated p-2"
              value={service}
              onChange={(e) => choose(e.target.value)}
            >
              <option value="">All services</option>
              {d?.services.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
          </div>
          {q.isError ? (
            <p role="alert">{q.error.message}</p>
          ) : !d ? (
            'Loading analytics...'
          ) : (
            <>
              <h3>Completed service value through today</h3>
              <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                {d.periods.map((n, i) => (
                  <div key={i} className="rounded-xl bg-elevated p-4">
                    <dt>
                      {['Today', 'Last 7 days', 'This month', 'This year'][i]}
                    </dt>
                    <dd className="text-2xl text-champagne">
                      {n.toLocaleString('en-IN')}
                    </dd>
                  </div>
                ))}
              </dl>
              <h3>Selected period</h3>
              <dl className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-6">
                {Object.entries(d.totals).map(([k, v]) => (
                  <div key={k}>
                    <dt className="text-sm text-ink-muted">{k}</dt>
                    <dd className="text-xl">
                      {v?.toLocaleString('en-IN') ?? 'N/A'}
                    </dd>
                  </div>
                ))}
              </dl>
              <p className="text-xs text-ink-muted">
                Returning customers had a completed visit before this range.
                Retention measures the share of those previous customers who
                came back.
              </p>
            </>
          )}
        </CardContent>
      </Card>
      <div className="grid gap-4 xl:grid-cols-2">
        {Object.entries(d?.charts ?? {}).map(([title, data]) => (
          <Card className="min-w-0" key={title}>
            <CardContent className="pt-5">
              <h3 className="mb-4 text-lg">{title}</h3>
              {!data.length ? (
                <p className="text-ink-muted">No records for these filters.</p>
              ) : title === 'Peak hours' ? (
                <div className="grid grid-cols-4 gap-2">
                  {data.map((item) => (
                    <div
                      className="rounded-lg p-2 text-black"
                      key={item.name}
                      style={{
                        background:
                          'rgba(216,171,103,' +
                          (0.5 +
                            (item.value /
                              Math.max(...data.map((x) => x.value))) *
                              0.5) +
                          ')',
                      }}
                    >
                      {item.name} | {item.value}
                    </div>
                  ))}
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={230}>
                  {['Customer mix', 'Booking status'].includes(title) ? (
                    <PieChart>
                      <Pie
                        data={data.map((r, i) => ({
                          ...r,
                          fill: palette[i % 6],
                        }))}
                        dataKey="value"
                        innerRadius={48}
                      />
                      <Legend />
                      <Tooltip />
                    </PieChart>
                  ) : title === 'Daily service value' ||
                    title === 'New customers by day' ? (
                    <LineChart data={data}>
                      <XAxis dataKey="name" fontSize={11} />
                      <YAxis width={45} fontSize={11} />
                      <Tooltip />
                      <Line
                        dataKey="value"
                        stroke={palette[0]}
                        strokeWidth={3}
                        isAnimationActive={false}
                      />
                    </LineChart>
                  ) : (
                    <BarChart data={data}>
                      <XAxis dataKey="name" fontSize={11} />
                      <YAxis width={45} fontSize={11} />
                      <Tooltip />
                      <Bar
                        dataKey="value"
                        fill={palette[0]}
                        radius={[7, 7, 0, 0]}
                        isAnimationActive={false}
                      />
                    </BarChart>
                  )}
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
