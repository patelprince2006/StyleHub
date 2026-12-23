'use client';
import { useRef } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { useAuth } from '@/providers/auth-provider';
import { Card, CardContent, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export function QueueHistory() {
  const { user } = useAuth();
  const q = useQuery({
    queryKey: ['queue', 'history', user?.id],
    queryFn: async () => (await apiClient.queueHistory()).data,
  });
  return (
    <Card>
      <CardContent className="space-y-4 pt-6">
        <CardTitle>My queue tokens</CardTitle>
        {q.isError ? (
          <Button onClick={() => q.refetch()}>Retry</Button>
        ) : q.isPending ? (
          'Loading...'
        ) : !q.data.length ? (
          <Link href="/salons">Find a salon to join its queue</Link>
        ) : (
          q.data.map((row) => (
            <Link
              className="block border-t border-line py-3"
              key={row.id}
              href={'/salons/' + row.salonId}
            >
              #{row.token} | {row.salon.name} | {row.service.name} | {row.day} | {row.status}
            </Link>
          ))
        )}
      </CardContent>
    </Card>
  );
}
export function LiveQueue({ id }: { id: string }) {
  const { user } = useAuth();
  const display = useRef<HTMLDialogElement>(null);
  const customer = user?.role === 'CUSTOMER';
  const cache = useQueryClient();
  const q = useQuery({
    queryKey: ['queue', user?.id, id],
    queryFn: async () => (await apiClient.queue(id)).data,
    refetchInterval: 30000,
    staleTime: 0,
  });
  const m = useMutation({
    mutationFn: (input: Record<string, unknown>) => apiClient.queueAction(id, input),
    onSettled: () => cache.invalidateQueries({ queryKey: ['queue'] }),
  });
  if (q.isPending) return <p>Loading queue...</p>;
  if (q.isError) return <p role="alert">{q.error.message}</p>;
  const { entries, open, paused, services } = q.data;
  return (
    <Card className="mb-5">
      <CardContent className="space-y-5 pt-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle>Live queue</CardTitle>
          {q.data.canPause && (
            <>
              <Button
                variant="outline"
                onClick={() => {
                  const board = display.current;
                  board?.showModal();
                  void board?.requestFullscreen?.().catch(() => undefined);
                }}
              >
                Token display
              </Button>
              <dialog
                ref={display}
                aria-label="Queue display"
                className="fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none bg-canvas p-8 text-ink backdrop:bg-canvas"
                onClose={() => {
                  if (document.fullscreenElement === display.current)
                    void document.exitFullscreen();
                }}
              >
                <header className="flex items-center justify-between gap-4">
                  <h2 className="font-heading text-3xl">
                    StyleHub | {paused ? 'Paused' : open ? 'Live queue' : 'Closed'}
                  </h2>
                  <Button variant="outline" onClick={() => display.current?.close()}>
                    Exit display
                  </Button>
                </header>
                <div aria-live="polite" className="mt-12 grid gap-8 sm:grid-cols-3">
                  {(['CALLED', 'WAITING', 'IN_SERVICE'] as const).map((state, i) => (
                    <section key={state}>
                      <h3 className="mb-5 text-2xl text-champagne">
                        {['Now calling', 'Waiting', 'In service'][i]}
                      </h3>
                      <div className="flex flex-wrap gap-6 text-5xl font-semibold tabular-nums">
                        {entries.some((e) => e.status === state) ? (
                          entries
                            .filter((e) => e.status === state)
                            .map((e) => <span key={e.id}>#{e.token}</span>)
                        ) : (
                          <span className="text-ink-muted">-</span>
                        )}
                      </div>
                    </section>
                  ))}
                </div>
              </dialog>
            </>
          )}
          <span className="text-champagne">{paused ? 'Paused' : open ? 'Open' : 'Closed'}</span>
          {q.data.canPause && (
            <Button
              disabled={m.isPending}
              onClick={() => m.mutate({ kind: 'pause', paused: !paused })}
            >
              {paused ? 'Resume' : 'Pause'}
            </Button>
          )}
        </div>
        {m.isError && <p role="alert">{m.error.message}</p>}
        {open &&
          !paused &&
          (!customer || entries.length === 0) &&
          (services.length ? (
            <form
              className="flex flex-wrap gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                const f = e.currentTarget;
                const d = new FormData(f);
                m.mutate(
                  {
                    kind: 'join',
                    serviceId: d.get('service'),
                    ...(!customer ? { guest: d.get('guest') } : {}),
                  },
                  { onSuccess: () => f.reset() },
                );
              }}
            >
              {!customer && (
                <Input
                  name="guest"
                  maxLength={60}
                  placeholder="Walk-in name"
                  aria-label="Walk-in name"
                  required
                />
              )}
              <select
                className="max-w-full rounded-xl bg-elevated p-2"
                name="service"
                aria-label="Queue service"
              >
                {services.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
              <Button disabled={m.isPending}>{customer ? 'Join queue' : 'Add walk-in'}</Button>
            </form>
          ) : (
            <p>No available services.</p>
          ))}
        {!entries.length && !customer && <p>No active tokens.</p>}
        {entries.map((e) => {
          const move = (status: string, workerId?: string) =>
            m.mutate({ kind: 'move', id: e.id, status, workerId });
          return (
            <section key={e.id} className="space-y-3 rounded-xl bg-elevated p-4">
              <h3 className="text-lg">
                <strong className="text-champagne">#{e.token}</strong> {e.guest} | {e.service} |{' '}
                {e.status.replace('_', ' ')}
              </h3>
              {e.position !== null && (
                <p>
                  Position {e.position} | {e.position - 1} ahead |{' '}
                  {e.wait === null ? 'Estimate unavailable' : e.wait + ' min estimated wait'}
                </p>
              )}
              <div className="flex flex-wrap gap-2">
                {!customer &&
                  e.status === 'WAITING' &&
                  !paused &&
                  e.workers.map((w) => (
                    <Button key={w.id} disabled={m.isPending} onClick={() => move('CALLED', w.id)}>
                      Call to {w.name}
                    </Button>
                  ))}
                {!customer && e.status === 'CALLED' && (
                  <Button disabled={paused || m.isPending} onClick={() => move('IN_SERVICE')}>
                    Start service
                  </Button>
                )}
                {!customer && ['WAITING', 'CALLED'].includes(e.status) && (
                  <Button disabled={m.isPending} onClick={() => move('SKIPPED')}>
                    Skip
                  </Button>
                )}
                {!customer && e.status === 'SKIPPED' && (
                  <Button disabled={m.isPending} onClick={() => move('WAITING')}>
                    Recall
                  </Button>
                )}
                {!customer && e.status === 'IN_SERVICE' && (
                  <Button disabled={m.isPending} onClick={() => move('COMPLETED')}>
                    Complete
                  </Button>
                )}
                {e.status !== 'IN_SERVICE' && (
                  <Button
                    variant="outline"
                    disabled={m.isPending}
                    onClick={() => {
                      if (window.confirm('Cancel this token?')) move('CANCELLED');
                    }}
                  >
                    Cancel token
                  </Button>
                )}
              </div>
            </section>
          );
        })}
      </CardContent>
    </Card>
  );
}
