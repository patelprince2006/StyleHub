'use client';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/providers/auth-provider';
export function Preferences({ id }: { id: string }) {
  const { user } = useAuth();
  const cache = useQueryClient();
  const key = ['preferences', id, user?.id];
  const q = useQuery({
    queryKey: key,
    queryFn: async () => (await apiClient.preferences(id)).data,
  });
  const m = useMutation({
    mutationFn: (data: FormData) =>
      apiClient.preferencesSave(
        id,
        data.has('enabled'),
        String(data.get('birthday')) || null,
      ),
    onSuccess: () => cache.invalidateQueries({ queryKey: key }),
  });
  return (
    <details>
      <summary className="cursor-pointer">
        Salon communication preferences
      </summary>
      {q.isPending ? (
        'Loading...'
      ) : q.isError ? (
        <Button onClick={() => q.refetch()}>Retry</Button>
      ) : (
        <form
          className="space-y-2 py-2"
          key={q.dataUpdatedAt}
          onSubmit={(e) => {
            e.preventDefault();
            m.mutate(new FormData(e.currentTarget));
          }}
        >
          <label>
            <input
              type="checkbox"
              name="enabled"
              defaultChecked={q.data?.marketing}
            />{' '}
            Allow in-app offers and personal reminders from this salon
          </label>
          <label>
            Birthday for offers (optional MM-DD)
            <Input name="birthday" defaultValue={q.data?.birthday ?? ''} />
          </label>
          <Button disabled={m.isPending}>Save preferences</Button>
          {m.isError
            ? m.error.message
            : m.isSuccess
              ? ' Preferences saved'
              : ''}
        </form>
      )}
    </details>
  );
}
export function Directory({ id }: { id: string }) {
  const [page, setPage] = useState(1);
  const [name, setName] = useState('');
  const cache = useQueryClient();
  const key = ['directory', id];
  const q = useQuery({
    queryKey: [...key, name, page],
    queryFn: async () => (await apiClient.directory(id, name, page)).data,
  });
  const m = useMutation({
    mutationFn: (input: Record<string, unknown>) => apiClient.engage(id, input),
    onSuccess: () => cache.invalidateQueries({ queryKey: key }),
  });
  return (
    <Card>
      <CardContent className="space-y-5 pt-6">
        <CardTitle>Customers</CardTitle>
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            setName(String(new FormData(e.currentTarget).get('q')));
          }}
        >
          <Input
            name="q"
            aria-label="Customer name"
            placeholder="Customer name"
          />
          <Button>Find</Button>
        </form>
        <p className="text-sm text-ink-muted">
          Value includes completed appointments and confirmed product orders.
          Payment status is unverified.
        </p>
        {m.isError && <p role="alert">{m.error.message}</p>}
        {q.isError ? (
          <Button onClick={() => q.refetch()}>Retry</Button>
        ) : q.isPending ? (
          'Loading...'
        ) : !q.data.length ? (
          'No matching contacts.'
        ) : (
          q.data.map((c) => (
            <details key={c.id} className="space-y-3 border-t border-line py-3">
              <summary className="cursor-pointer text-champagne">
                {c.name} | {c.segments.join(', ')} | INR {c.value}
              </summary>
              <p>
                {c.email} {c.phone}
              </p>
              <p>
                Last visit {c.last ?? 'none'} | {c.points} points |{' '}
                {c.member || 'No membership'}
              </p>
              <p>
                Favorites by visit frequency | {c.service || 'No service yet'} |{' '}
                {c.stylist}
              </p>
              {c.history.map((b) => (
                <p key={b.id}>
                  {b.bookingDate} | {b.serviceNameSnapshot} | {b.status}
                </p>
              ))}
              {c.products.map((p, i) => (
                <p key={i}>
                  {p.quantity} x {p.productNameSnapshot}
                </p>
              ))}
              {c.reviews.map((r, i) => (
                <p key={i}>
                  {r.rating}/5 | {r.comment}
                </p>
              ))}
              {!c.marketing ? (
                'Personal messages disabled'
              ) : (
                <form
                  className="space-y-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const f = e.currentTarget;
                    if (
                      window.confirm(
                        'Send an in-app message to ' + c.name + '?',
                      )
                    )
                      m.mutate(
                        {
                          ...Object.fromEntries(new FormData(f)),
                          customerId: c.id,
                        },
                        { onSuccess: () => f.reset() },
                      );
                  }}
                >
                  <select
                    name="kind"
                    aria-label="Message type"
                    className="bg-elevated p-2"
                  >
                    {[
                      'Promotion',
                      'Appointment',
                      'Revisit',
                      ...(c.member ? ['Renewal'] : []),
                      ...(c.birthday ? ['Birthday'] : []),
                    ].map((k) => (
                      <option key={k}>{k}</option>
                    ))}
                  </select>
                  <Input
                    name="message"
                    minLength={3}
                    maxLength={240}
                    required
                    placeholder="Message"
                    aria-label="Message"
                  />
                  <Button disabled={m.isPending}>Send in app</Button>
                </form>
              )}
              {c.notifications.map((n) => (
                <p key={n.id}>
                  {n.createdAt.slice(0, 10)} | {n.title} | {n.message}
                </p>
              ))}
            </details>
          ))
        )}
        <div className="flex gap-2">
          <Button disabled={page === 1} onClick={() => setPage(page - 1)}>
            Previous
          </Button>
          <Button
            disabled={q.data?.length !== 20}
            onClick={() => setPage(page + 1)}
          >
            Next
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
