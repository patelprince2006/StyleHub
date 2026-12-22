'use client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { useAuth } from '@/providers/auth-provider';
import { Card, CardContent, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
const labels = {
  spend: 'Spend step (INR)',
  earn: 'Points per step',
  redeem: 'Points per reward',
  discount: 'Reward discount (INR)',
  firstBonus: 'First visit bonus',
  expiryDays: 'Validity in days',
};
const defaults = {
  spend: 100,
  earn: 10,
  redeem: 100,
  discount: 10,
  firstBonus: 50,
  expiryDays: 365,
};
export function Program({ id }: { id: string }) {
  const cache = useQueryClient();
  const q = useQuery({
    queryKey: ['program', id],
    queryFn: async () => (await apiClient.program(id)).data,
  });
  const m = useMutation({
    mutationFn: (data: Record<string, unknown>) =>
      apiClient.configure(id, data),
    onSuccess: () => cache.invalidateQueries({ queryKey: ['program', id] }),
  });
  if (q.isPending) return <p>Loading program...</p>;
  if (q.isError) return <Button onClick={() => q.refetch()}>Retry</Button>;
  return (
    <Card>
      <CardContent className="space-y-5 pt-6">
        <CardTitle>Branch rewards</CardTitle>
        <p>
          Members earn points on completed appointments. A reward reduces the
          price of an accepted appointment once. Thresholds use lifetime
          earnings.
        </p>
        <form
          className="grid gap-4 sm:grid-cols-3"
          onSubmit={(e) => {
            e.preventDefault();
            const form = new FormData(e.currentTarget);
            m.mutate({
              ...Object.fromEntries(
                Object.keys(labels).map((k) => [k, Number(form.get(k))]),
              ),
              enabled: form.has('enabled'),
              thresholds: form.getAll('tier').map(Number),
            });
          }}
        >
          {(Object.keys(labels) as Array<keyof typeof labels>).map((k) => (
            <label key={k}>
              {labels[k]}
              <Input
                type="number"
                min={k === 'firstBonus' ? 0 : 1}
                required
                name={k}
                defaultValue={q.data?.[k] ?? defaults[k]}
              />
            </label>
          ))}
          {['Silver', 'Gold', 'Platinum'].map((name, i) => (
            <label key={name}>
              {name} threshold
              <Input
                type="number"
                min={1}
                required
                name="tier"
                defaultValue={
                  q.data?.tiers[i + 1]?.threshold ?? [500, 1000, 2000][i]
                }
              />
            </label>
          ))}
          <label>
            <input
              name="enabled"
              type="checkbox"
              defaultChecked={q.data?.enabled ?? true}
            />{' '}
            Enable program
          </label>
          <Button disabled={m.isPending}>Save program</Button>
        </form>
        {m.isSuccess && <p role="status">Program saved</p>}
        {m.isError && <p role="alert">{m.error.message}</p>}
      </CardContent>
    </Card>
  );
}
export function Rewards() {
  const { user } = useAuth();
  const cache = useQueryClient();
  const q = useQuery({
    queryKey: ['rewards', user?.id],
    staleTime: 0,
    queryFn: async () => (await apiClient.rewards()).data,
  });
  const m = useMutation({
    mutationFn: apiClient.redeem,
    onSuccess: () =>
      Promise.all(
        ['rewards', 'my-bookings'].map((key) =>
          cache.invalidateQueries({ queryKey: [key] }),
        ),
      ),
  });
  if (q.isPending) return <p>Loading rewards...</p>;
  if (q.isError) return <Button onClick={() => q.refetch()}>Retry</Button>;
  if (!q.data.length)
    return (
      <p>Complete a visit at a participating salon to start earning points.</p>
    );
  return (
    <div className="space-y-5">
      {m.isError && <p role="alert">{m.error.message}</p>}
      {q.data.map((a) => (
        <Card key={a.program.salonId}>
          <CardContent className="space-y-4 pt-6">
            <CardTitle>
              {a.program.salon.name} | {a.tier}
            </CardTitle>
            <strong className="text-3xl text-champagne">
              {a.available} points
            </strong>
            <p>
              {a.earned} earned | {a.redeemed} redeemed | {a.expiring} expire
              within 30 days
            </p>
            {a.next && (
              <p>
                {a.next.threshold - a.earned} more points to {a.next.name}
              </p>
            )}
            <p>
              {a.program.redeem} points for INR {a.program.discount} off an
              accepted booking.
            </p>
            {!a.program.enabled ? (
              <p>Program paused</p>
            ) : (
              a.available >= a.program.redeem &&
              a.bookings.map((b) => (
                <Button
                  key={b.id}
                  disabled={m.isPending}
                  onClick={() => {
                    if (
                      window.confirm('Redeem ' + a.program.redeem + ' points?')
                    )
                      m.mutate(b.id);
                  }}
                >
                  Redeem for {b.serviceNameSnapshot} {b.bookingDate}
                </Button>
              ))
            )}
            <details>
              <summary className="cursor-pointer">
                Recent points activity
              </summary>
              {a.history.map((h) => (
                <p className="py-2" key={h.id}>
                  {new Date(h.createdAt).toLocaleDateString('en-IN')} | {h.kind}{' '}
                  | {h.points}
                </p>
              ))}
            </details>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
