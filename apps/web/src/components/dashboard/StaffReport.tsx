import { useAuth } from '@/providers/auth-provider';
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getTodayIstDateString } from '@stylehub/shared';
import { apiClient } from '@/lib/api-client';
import { Card, CardContent, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

function time(date: string) {
  return new Date(date).toLocaleTimeString('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
  });
}
export function StaffReport({ id }: { id: string }) {
  const [month, set] = useState(() => getTodayIstDateString().slice(0, 7));
  const cache = useQueryClient();
  const { user } = useAuth();
  const q = useQuery({
    staleTime: 0,
    refetchInterval: 10000,
    queryKey: ['attendance', id, user?.id, month],
    queryFn: async () => (await apiClient.staffReport(id, month)).data,
  });
  const update = useMutation({
    mutationFn: (fn: () => Promise<unknown>) => fn(),
    onSuccess: async () => {
      await Promise.all(
        ['attendance', 'worker-my-salon', 'owner-workers'].map((key) =>
          cache.invalidateQueries({ queryKey: [key] }),
        ),
      );
    },
  });
  return (
    <Card className="mb-6">
      <CardContent className="space-y-5 pt-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <CardTitle>Attendance &amp; performance</CardTitle>
          <input
            type="month"
            aria-label="Report month"
            className="rounded-lg bg-elevated p-2 text-champagne"
            value={month}
            onChange={(e) => {
              if (e.target.value) set(e.target.value);
            }}
          />
        </div>
        <p className="text-sm text-ink-muted">
          India time. Hours include closed shifts. Overtime counts work after
          scheduled end. Ratings are lifetime averages.
        </p>
        {q.isPending ? (
          <p>Loading shifts...</p>
        ) : q.isError ? (
          <Button onClick={() => q.refetch()}>Retry loading attendance</Button>
        ) : !q.data.length ? (
          <p>No staff assigned.</p>
        ) : (
          q.data.map((w) => (
            <section className="space-y-4 border-t border-line pt-4" key={w.id}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-lg">
                  {w.name}{' '}
                  <span className="text-sm text-champagne">
                    {w.open ? 'On shift' : 'Off shift'}
                  </span>
                </h3>
                {w.self && (
                  <Button
                    disabled={update.isPending}
                    onClick={() =>
                      update.mutate(() =>
                        apiClient.clock(id, w.open ? 'out' : 'in'),
                      )
                    }
                  >
                    {w.open ? 'Check out' : 'Check in'}
                  </Button>
                )}
              </div>
              <dl className="grid grid-cols-2 gap-2 md:grid-cols-4">
                {Object.entries({
                  'Days worked': w.days,
                  Hours: (w.minutes / 60).toFixed(1),
                  'Overtime (min)': w.overtime,
                  Completed: w.completed + ' / ' + w.total,
                  Completion: w.total
                    ? Math.round((100 * w.completed) / w.total) + '%'
                    : 'N/A',
                  'Repeat customers': w.repeat,
                  'Service value': 'INR ' + w.value.toLocaleString('en-IN'),
                  Rating: w.rating || 'Unrated',
                }).map(([k, v]) => (
                  <div key={k} className="rounded-xl bg-elevated p-3">
                    <dt className="text-xs text-ink-muted">{k}</dt>
                    <dd className="text-lg text-champagne">{v}</dd>
                  </div>
                ))}
              </dl>
              <details>
                <summary className="cursor-pointer">
                  Daily attendance ({w.shifts.length})
                </summary>
                {w.shifts.map((a) => (
                  <p className="py-2" key={a.id}>
                    {a.day} | {time(a.checkIn)} to{' '}
                    {a.checkOut ? time(a.checkOut) : 'now'} | {a.lateMinutes}{' '}
                    min late
                  </p>
                ))}
              </details>
              {w.leaves.map((l) => (
                <div
                  key={l.id}
                  className="flex flex-wrap items-center gap-2 text-sm"
                >
                  <span>
                    {l.startDate} to {l.endDate} | {l.status} {l.reason}
                  </span>
                  {w.canReview &&
                    l.status === 'PENDING' &&
                    (['approve', 'decline'] as const).map((d) => (
                      <Button
                        key={d}
                        disabled={update.isPending}
                        onClick={() => {
                          if (window.confirm(d + ' this request?'))
                            update.mutate(() =>
                              apiClient.reviewLeave(id, l.id, d),
                            );
                        }}
                      >
                        {d}
                      </Button>
                    ))}
                </div>
              ))}
            </section>
          ))
        )}
        {update.isError && <p role="alert">{update.error.message}</p>}
      </CardContent>
    </Card>
  );
}
