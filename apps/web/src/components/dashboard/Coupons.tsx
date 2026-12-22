import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
export function ApplyCoupon({ id }: { id: string }) {
  const cache = useQueryClient();
  const m = useMutation({
    mutationFn: (code: string) => apiClient.applyCoupon(id, code),
    onSuccess: () =>
      Promise.all(
        ['my-bookings', 'memberships', 'rewards'].map((key) =>
          cache.invalidateQueries({ queryKey: [key] }),
        ),
      ),
  });
  return (
    <form
      className="flex flex-wrap gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        m.mutate(String(new FormData(e.currentTarget).get('code')));
      }}
    >
      <Input
        name="code"
        required
        placeholder="Coupon code"
        aria-label="Coupon code"
      />
      <Button disabled={m.isPending || m.isSuccess}>Apply coupon</Button>
      {m.isError && <p role="alert">{m.error.message}</p>}
      {m.isSuccess && <p role="status">Discount applied</p>}
    </form>
  );
}
export function Coupons({ id }: { id: string }) {
  const cache = useQueryClient();
  const key = ['coupons', id];
  const q = useQuery({
    queryKey: key,
    queryFn: async () => (await apiClient.coupons(id)).data,
  });
  const services = useQuery({
    queryKey: ['membership-services', id],
    queryFn: async () => (await apiClient.services.listBySalon(id)).data,
  });
  const m = useMutation({
    mutationFn: (fn: () => Promise<unknown>) => fn(),
    onSuccess: () => cache.invalidateQueries({ queryKey: key }),
  });
  return (
    <Card>
      <CardContent className="space-y-5 pt-6">
        <CardTitle>Service campaigns</CardTitle>
        <details>
          <summary className="cursor-pointer text-champagne">
            Create or revise a code
          </summary>
          <form
            className="mt-4 grid gap-3 sm:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault();
              const d = new FormData(e.currentTarget);
              const code = String(d.get('code')).trim().toUpperCase();
              if (
                q.data?.some((c) => c.code === code) &&
                !window.confirm('Replace the terms for ' + code + '?')
              )
                return;
              m.mutate(() =>
                apiClient.saveCoupon(id, {
                  code,
                  start: new Date(d.get('start') + '+05:30').toISOString(),
                  end: new Date(d.get('end') + '+05:30').toISOString(),
                  services: d.getAll('service'),
                  percent: d.has('percent'),
                  firstOnly: d.has('firstOnly'),
                  membersOnly: d.has('membersOnly'),
                  ...Object.fromEntries(
                    [
                      'value',
                      'maximum',
                      'minimum',
                      'usageLimit',
                      'perCustomer',
                    ].map((k) => [k, Number(d.get(k))]),
                  ),
                }),
              );
            }}
          >
            <label>
              Code
              <Input name="code" minLength={3} required />
            </label>
            <label>
              <input type="checkbox" name="percent" /> Percentage instead of INR
            </label>
            {Object.entries({
              value: 'Value',
              maximum: 'Discount cap (INR)',
              minimum: 'Minimum spend (INR)',
              usageLimit: 'Total uses',
              perCustomer: 'Uses per guest',
            }).map(([k, v]) => (
              <label key={k}>
                {v}
                <Input
                  type="number"
                  min={k === 'minimum' ? 0 : 1}
                  name={k}
                  required
                />
              </label>
            ))}
            <label>
              Starts (IST)
              <Input type="datetime-local" required name="start" />
            </label>
            <label>
              Ends (IST)
              <Input type="datetime-local" required name="end" />
            </label>
            <label>
              <input type="checkbox" name="firstOnly" /> First visit
            </label>
            <label>
              <input type="checkbox" name="membersOnly" /> Members only
            </label>
            <fieldset>
              <legend>Eligible services (empty includes all)</legend>
              {services.data?.map((s) => (
                <label key={s.id} className="block">
                  <input type="checkbox" name="service" value={s.id} /> {s.name}
                </label>
              ))}
            </fieldset>
            <Button
              disabled={m.isPending || !services.isSuccess || !q.isSuccess}
            >
              Save campaign
            </Button>
          </form>
        </details>
        {m.isError && <p role="alert">{m.error.message}</p>}
        {q.isError ? (
          <Button onClick={() => q.refetch()}>Retry campaigns</Button>
        ) : q.isPending ? (
          'Loading...'
        ) : !q.data.length ? (
          'No campaigns yet.'
        ) : (
          q.data.map((c) => (
            <section key={c.id} className="space-y-3 border-t border-line py-3">
              <h3>
                {c.code} | {c.value}
                {c.percent ? '%' : ' INR'} | {c._count.uses} uses
              </h3>
              <Button
                disabled={m.isPending}
                onClick={() =>
                  m.mutate(() => apiClient.toggleCoupon(c.id, !c.active))
                }
              >
                {c.active ? 'Disable' : 'Enable'}
              </Button>
              <details>
                <summary>Recent redemptions</summary>
                {c.uses.map((u) => (
                  <p key={u.id}>
                    {u.booking.bookingCode} | {u.booking.status} | INR{' '}
                    {u.discount} saved | INR {u.booking.priceSnapshot} net
                    booking value
                  </p>
                ))}
              </details>
            </section>
          ))
        )}
      </CardContent>
    </Card>
  );
}
