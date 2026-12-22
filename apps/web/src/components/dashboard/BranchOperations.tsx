'use client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/providers/auth-provider';

export function BranchOperations({ id }: { id: string }) {
  const { user } = useAuth();
  const cache = useQueryClient();
  const queryKey = ['branch-operations', user?.id, id];
  const q = useQuery({
    queryKey,
    queryFn: async () => (await apiClient.operations(id)).data,
  });
  const locations = useQuery({
    queryKey: ['owner-salons', user?.id],
    enabled: user?.role === 'SALON_OWNER',
    queryFn: async () => (await apiClient.salons.branches()).data,
  });
  const change = useMutation({
    mutationFn: (action: () => Promise<unknown>) => action(),
    onSuccess: async () => {
      await Promise.all(
        [
          queryKey,
          ['owner-salons'],
          ['salons-discover'],
          ['salons-nearby'],
        ].map((key) => cache.invalidateQueries({ queryKey: key })),
      );
    },
  });
  if (q.isPending) return <p>Loading branch...</p>;
  if (q.isError)
    return <Button onClick={() => q.refetch()}>Retry branch details</Button>;
  const { role, staff, products, history, operationalStatus } = q.data;
  const open = operationalStatus === 'OPEN';
  if (!['OWNER', 'MANAGER', 'INVENTORY_MANAGER'].includes(role)) return null;
  return (
    <Card className="mb-5">
      <CardContent className="space-y-6 pt-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <CardTitle>Branch operations</CardTitle>
          {role !== 'INVENTORY_MANAGER' && (
            <Button
              disabled={change.isPending}
              onClick={() => {
                if (
                  window.confirm(
                    open
                      ? 'Close this location for bookings?'
                      : 'Reopen this location for bookings?',
                  )
                )
                  change.mutate(() => apiClient.toggleBranch(id, !open));
              }}
            >
              {open ? 'Close branch' : 'Open branch'}
            </Button>
          )}
        </div>
        {change.isError && <p role="alert">{change.error.message}</p>}
        {change.isSuccess && <p role="status">Changes saved</p>}
        {role !== 'INVENTORY_MANAGER' && (
          <section>
            <h3 className="mb-3 text-champagne">Team access</h3>
            {!staff.length && <p>Add a worker to assign branch access.</p>}
            {staff.map((w) => (
              <label
                key={w.id}
                className="flex flex-wrap items-center justify-between gap-2 border-b border-line py-2"
              >
                {w.user.name}
                <select
                  className="rounded-lg bg-elevated p-2"
                  disabled={role !== 'OWNER' || change.isPending}
                  value={w.permission?.role ?? 'STYLIST'}
                  onChange={(e) => {
                    const next = e.target.value;
                    if (
                      window.confirm('Change access for ' + w.user.name + '?')
                    )
                      change.mutate(() => apiClient.assignRole(id, w.id, next));
                  }}
                >
                  {[
                    'MANAGER',
                    'RECEPTIONIST',
                    'BARBER',
                    'STYLIST',
                    'INVENTORY_MANAGER',
                  ].map((r) => (
                    <option key={r} value={r}>
                      {r.replace('_', ' ')}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </section>
        )}
        <section>
          <h3 className="mb-3 text-champagne">Stock on hand</h3>
          {!products.length && <p>No products assigned to this branch.</p>}
          {products.map((p) => (
            <form
              className="grid items-center gap-3 border-b border-line py-3 sm:grid-cols-[2fr_1fr_2fr_auto]"
              key={p.id}
              onSubmit={(e) => {
                e.preventDefault();
                const form = e.currentTarget;
                const data = new FormData(form);
                const delta = Number(data.get('units'));
                if (
                  delta &&
                  window.confirm(
                    'Adjust ' + p.name + ' by ' + delta + ' units?',
                  )
                )
                  change.mutate(
                    () =>
                      apiClient.adjustStock(
                        id,
                        p.id,
                        delta,
                        String(data.get('reason')),
                      ),
                    { onSuccess: () => form.reset() },
                  );
              }}
            >
              <span>
                {p.name} <strong className="text-champagne">{p.stock}</strong>
              </span>
              <Input
                aria-label={'Unit change for ' + p.name}
                name="units"
                type="number"
                min={-p.stock}
                max={100000}
                placeholder="+ / -"
                required
              />
              <Input
                aria-label={'Reason for ' + p.name}
                name="reason"
                placeholder="Reason"
                minLength={3}
                maxLength={160}
                required
              />
              <Button disabled={change.isPending}>Adjust</Button>
            </form>
          ))}
        </section>
        {products.map((p) => (
          <details key={p.id}>
            <summary className="cursor-pointer text-champagne">
              {p.name} {p.volume} |{' '}
              {p.stock === 0
                ? 'Out of stock'
                : p.stock <= p.lowStock
                  ? 'Low stock'
                  : 'In stock'}{' '}
              | Receipts &amp; transfers
            </summary>
            <form
              className="my-4 grid gap-3 sm:grid-cols-3"
              onSubmit={(e) => {
                e.preventDefault();
                const f = e.currentTarget,
                  d = new FormData(f);
                change.mutate(
                  () =>
                    apiClient.movement(id, p.id, {
                      kind: 'receipt',
                      quantity: Number(d.get('quantity')),
                      threshold: Number(d.get('threshold')),
                      batch: d.get('batch'),
                      supplier: d.get('supplier'),
                      expires: d.get('expires') || undefined,
                      cost: Number(d.get('cost')),
                    }),
                  { onSuccess: () => f.reset() },
                );
              }}
            >
              <label>
                Supplier
                <Input name="supplier" required />
              </label>
              <label>
                Batch
                <Input name="batch" required />
              </label>
              <label>
                Expires
                <Input type="date" name="expires" />
              </label>
              <label>
                Quantity
                <Input name="quantity" type="number" min={1} required />
              </label>
              <label>
                Batch cost (INR)
                <Input name="cost" type="number" min={0} step="0.01" required />
              </label>
              <label>
                Low stock at
                <Input
                  type="number"
                  name="threshold"
                  min={0}
                  defaultValue={p.lowStock}
                  required
                />
              </label>
              <Button disabled={change.isPending}>Receive stock</Button>
            </form>
            {p.batches.map((b) => (
              <p key={b.batch}>
                {b.supplier.name} | {b.batch} | {b.quantity} units | INR{' '}
                {b.cost} | {b.expires || 'No expiry'}
              </p>
            ))}
            {role === 'OWNER' &&
              locations.data &&
              locations.data.length > 1 && (
                <form
                  className="mt-3 flex flex-wrap gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const d = new FormData(e.currentTarget);
                    const reference = crypto.randomUUID();
                    if (window.confirm('Transfer these units?'))
                      change.mutate(() =>
                        apiClient.movement(id, p.id, {
                          kind: 'transfer',
                          reference,
                          destination: d.get('destination'),
                          quantity: Number(d.get('quantity')),
                        }),
                      );
                  }}
                >
                  <select
                    name="destination"
                    aria-label="Transfer destination"
                    className="rounded-lg bg-elevated p-2"
                  >
                    {locations.data
                      .filter((b) => b.id !== id)
                      .map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name}
                        </option>
                      ))}
                  </select>
                  <Input
                    aria-label="Units to transfer"
                    name="quantity"
                    type="number"
                    min={1}
                    max={p.stock}
                    required
                  />
                  <Button disabled={!p.stock || change.isPending}>
                    Transfer
                  </Button>
                </form>
              )}
          </details>
        ))}
        {!!history.length && (
          <section>
            <h3 className="text-champagne">Recent movements</h3>
            {history.map((h) => (
              <p className="py-2 text-sm" key={h.id}>
                {new Date(h.createdAt).toLocaleString('en-IN')} |{' '}
                {h.product.name} ({h.delta}) | {h.reason}
              </p>
            ))}
          </section>
        )}
      </CardContent>
    </Card>
  );
}
