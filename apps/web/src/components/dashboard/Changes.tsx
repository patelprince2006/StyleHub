'use client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getTodayIstDateString } from '@stylehub/shared';
import { apiClient } from '@/lib/api-client';
import { useAuth } from '@/providers/auth-provider';
import { Card, CardContent, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

function date(s: string) {
  return new Date(s).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });
}
export function Changes({
  services,
}: {
  services?: { id: string; name: string }[];
}) {
  const cache = useQueryClient();
  const { user } = useAuth();
  const q = useQuery({
    queryKey: ['changes', user?.id],
    queryFn: async () => (await apiClient.changes()).data,
    enabled: !services,
    staleTime: 0,
  });
  const m = useMutation({
    mutationFn: (fn: () => Promise<unknown>) => fn(),
    onSuccess: async () => {
      await Promise.all(
        ['changes', 'my-bookings', 'salon-availability'].map((key) =>
          cache.invalidateQueries({ queryKey: [key] }),
        ),
      );
    },
  });
  return (
    <Card className="mb-5">
      <CardContent className="space-y-4 pt-6">
        <CardTitle>
          {services ? 'Join the waitlist' : 'Booking changes & waitlist'}
        </CardTitle>
        {services ? (
          <form
            className="flex flex-wrap gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              const data = new FormData(e.currentTarget);
              m.mutate(() =>
                apiClient.waitlist(
                  String(data.get('service')),
                  String(data.get('day')),
                  true,
                ),
              );
            }}
          >
            <p>
              Get an in-app alert when a slot opens on your date. This does not
              reserve an appointment.
            </p>
            <select
              name="service"
              aria-label="Waitlist service"
              className="max-w-full rounded-xl bg-elevated p-2"
              required
            >
              {services.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <Input
              aria-label="Waitlist date"
              type="date"
              name="day"
              min={getTodayIstDateString()}
              required
            />
            <Button disabled={m.isPending}>Notify me</Button>
          </form>
        ) : q.isPending ? (
          'Loading...'
        ) : q.isError ? (
          <Button onClick={() => q.refetch()}>Retry loading changes</Button>
        ) : (
          <>
            {!q.data.proposals.length && !q.data.waits.length && (
              <p>No booking changes or waitlist entries.</p>
            )}
            {q.data.proposals.map((p) => (
              <section
                key={p.id}
                className="space-y-2 border-t border-line py-3"
              >
                <h3 className="text-champagne">
                  {p.booking.salon.name} | {p.booking.serviceNameSnapshot} |{' '}
                  {p.status}
                </h3>
                <p>
                  {date(p.previousStart)} to {date(p.proposedStart)} IST with{' '}
                  {p.worker.user.name}
                </p>
                {p.status === 'PENDING' && (
                  <div className="flex flex-wrap gap-3">
                    <Button
                      disabled={m.isPending}
                      onClick={() =>
                        m.mutate(() => apiClient.decide(p.id, true))
                      }
                    >
                      Accept new slot
                    </Button>
                    <Button
                      disabled={m.isPending}
                      variant="outline"
                      onClick={() =>
                        m.mutate(() => apiClient.decide(p.id, false))
                      }
                    >
                      Keep original slot
                    </Button>
                  </div>
                )}
              </section>
            ))}
            {q.data.waits.map((w) => (
              <section
                className="flex flex-wrap justify-between gap-2"
                key={w.day + w.serviceId}
              >
                <p>
                  {w.service.salon.name} | {w.service.name} | {w.day}
                </p>
                <Button
                  disabled={m.isPending}
                  onClick={() =>
                    m.mutate(() =>
                      apiClient.waitlist(w.serviceId, w.day, false),
                    )
                  }
                >
                  Leave waitlist
                </Button>
              </section>
            ))}
          </>
        )}
        {m.isError ? (
          <p role="alert">{m.error.message}</p>
        ) : (
          m.isSuccess && <p role="status">Saved</p>
        )}
      </CardContent>
    </Card>
  );
}
