import { useState } from 'react';
import { getTodayIstDateString } from '@stylehub/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
export function Finance({ id, name }: { id: string; name: string }) {
  const today = getTodayIstDateString();
  const [start, from] = useState(today.slice(0, 8) + '01'),
    [end, to] = useState(today);
  const cache = useQueryClient();
  const q = useQuery({
    queryKey: ['finance', id, start, end],
    queryFn: async () => (await apiClient.finance(id, start, end)).data,
    staleTime: 0,
  });
  const [key, reset] = useState('');
  const m = useMutation({
    mutationFn: (body: unknown) => apiClient.expense(id, body),
    onSuccess: () => {
      reset('');
      return cache.invalidateQueries({ queryKey: ['finance', id] });
    },
  });
  const data = q.data;
  const rows = data
    ? Object.entries({
        'Completed services after discounts': data.appointments,
        'Confirmed products': data.products,
        'Service discounts and covered value': data.discounts,
        'Razorpay memberships captured': data.captured,
        Expenses: data.costs,
        'Estimated operating result': data.estimated,
      })
    : [];
  const csv = [
    'Start,End,Category,INR',
    ...rows.map(([k, v]) => [start, end, k, v].join(',')),
    ...(data?.expenses.map((e) =>
      [e.day, e.day, e.category, e.amount].join(','),
    ) ?? []),
  ].join('\r\n');
  return (
    <Card>
      <CardContent className="space-y-5 pt-6">
        <CardTitle>{name} | Financial statement</CardTitle>
        <div className="flex flex-wrap gap-3">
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
        </div>
        <p className="text-sm">
          Management estimate in INR. Services and products assume collection.
          Only captured memberships count as verified payments. Suspended terms
          are excluded. Enter supplier costs here once to include them.
        </p>
        {q.isError ? (
          <p role="alert">{q.error.message}</p>
        ) : !data ? (
          'Loading statement...'
        ) : (
          <>
            <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {rows.map(([k, v]) => (
                <div className="rounded-xl bg-elevated p-4" key={k}>
                  <dt className="text-sm">{k}</dt>
                  <dd className="text-xl text-champagne">
                    {v.toLocaleString('en-IN')}
                  </dd>
                </div>
              ))}
            </dl>
            <div className="flex items-center gap-4 print:hidden">
              <a
                className="text-champagne"
                download={'statement-' + start + '.csv'}
                href={'data:text/csv;charset=utf-8,' + encodeURIComponent(csv)}
              >
                Download CSV
              </a>
              <Button onClick={() => window.print()}>Print / save PDF</Button>
            </div>
            {data.expenses.map((e) => (
              <p key={e.id}>
                {e.day} | {e.category} | {e.note} | INR {e.amount}
              </p>
            ))}
          </>
        )}
        <form
          className="grid gap-3 sm:grid-cols-2 print:hidden"
          onSubmit={(e) => {
            e.preventDefault();
            const form = e.currentTarget,
              d = new FormData(form);
            const requestId = key || crypto.randomUUID();
            reset(requestId);
            m.mutate(
              {
                ...Object.fromEntries(d),
                amount: Number(d.get('amount')),
                requestId,
              },
              { onSuccess: () => form.reset() },
            );
          }}
        >
          <select
            name="category"
            aria-label="Expense type"
            className="rounded-xl bg-elevated p-3"
          >
            {[
              'Salary',
              'Rent',
              'Electricity',
              'Purchases',
              'Equipment',
              'Maintenance',
              'Marketing',
              'Other',
            ].map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          <Input
            name="day"
            type="date"
            defaultValue={today}
            aria-label="Expense date"
            required
          />
          <Input
            name="amount"
            type="number"
            min="0.01"
            step="0.01"
            aria-label="Amount"
            placeholder="Amount in INR"
            required
          />
          <Input
            name="note"
            maxLength={160}
            placeholder="Description"
            aria-label="Description"
          />
          <Button disabled={m.isPending}>Record expense</Button>
          {m.isError ? m.error.message : m.isSuccess ? 'Expense saved' : ''}
        </form>
      </CardContent>
    </Card>
  );
}
