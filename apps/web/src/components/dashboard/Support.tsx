'use client';
import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { useAuth } from '@/providers/auth-provider';

function Compose({
  salonId,
  ticket,
}: {
  salonId?: string;
  ticket?: { id: string; status: string; priority: string; escalated: boolean };
}) {
  const cache = useQueryClient();
  const { user } = useAuth();
  const m = useMutation({
    mutationFn: async ({
      body,
      file,
    }: {
      body: Record<string, unknown>;
      file: FormDataEntryValue | null;
    }) => {
      const image =
        file instanceof File && file.size
          ? (await apiClient.uploads.uploadImage(file, 'support-evidence')).data
              .publicId
          : undefined;
      return apiClient.sendTicket(ticket?.id, { ...body, image });
    },
    onSuccess: () => cache.invalidateQueries({ queryKey: ['support'] }),
  });
  const manage =
    ticket &&
    user?.role !== 'CUSTOMER' &&
    (!ticket.escalated || user?.role === 'ADMIN');
  return (
    <form
      className="space-y-3 py-4"
      onSubmit={(e) => {
        e.preventDefault();
        const f = e.currentTarget,
          d = new FormData(f);
        m.mutate(
          {
            file: d.get('evidence'),
            body: {
              body: d.get('body'),
              ...(!ticket
                ? { salonId, category: d.get('category') }
                : manage
                  ? {
                      status: d.get('status'),
                      priority: d.get('priority'),
                      assign: d.has('assign'),
                      escalate: d.has('escalate'),
                    }
                  : {}),
            },
          },
          {
            onSuccess: () => {
              (f.elements.namedItem('evidence') as HTMLInputElement).value = '';
              if (!ticket) f.reset();
              else
                (f.elements.namedItem('body') as HTMLTextAreaElement).value =
                  '';
            },
          },
        );
      }}
    >
      {!ticket && (
        <select
          name="category"
          aria-label="Issue type"
          className="rounded-lg bg-elevated p-2"
        >
          {['Appointment', 'Order', 'Service', 'Membership', 'Other'].map(
            (k) => (
              <option key={k}>{k}</option>
            ),
          )}
        </select>
      )}
      <Textarea
        name="body"
        required
        minLength={2}
        maxLength={3000}
        aria-label="Support message"
        placeholder="Describe the issue or reply"
      />
      <details>
        <summary>Attach a photo</summary>
        <p>
          Ticket participants and administrators can view this photo. JPEG, PNG
          or WebP up to 5 MB.
        </p>
        <input
          type="file"
          name="evidence"
          aria-label="Evidence"
          className="max-w-full"
          accept="image/jpeg,image/png,image/webp"
          disabled={m.isPending}
        />
      </details>
      {manage && (
        <div className="flex flex-wrap gap-3">
          <select
            name="status"
            defaultValue={ticket.status}
            aria-label="Status"
            className="max-w-full rounded-lg bg-elevated p-2"
          >
            {[
              'OPEN',
              'IN_PROGRESS',
              'WAITING_FOR_CUSTOMER',
              'RESOLVED',
              'CLOSED',
            ].map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
          <select
            name="priority"
            defaultValue={ticket.priority}
            aria-label="Priority"
            className="rounded-lg bg-elevated p-2"
          >
            {['LOW', 'NORMAL', 'HIGH', 'URGENT'].map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
          <label>
            <input type="checkbox" name="assign" /> Assign to me
          </label>
          {!ticket.escalated && (
            <label>
              <input type="checkbox" name="escalate" /> Escalate to admin
            </label>
          )}
        </div>
      )}
      <Button disabled={m.isPending}>{ticket ? 'Reply' : 'Open ticket'}</Button>
      {m.isError ? (
        <p role="alert">{m.error.message}</p>
      ) : (
        m.isSuccess && <p role="status">Saved in Support</p>
      )}
    </form>
  );
}
function Attachment({ id }: { id: string }) {
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!url) return;
    const timeout = window.setTimeout(() => setUrl(''), 120_000);
    return () => window.clearTimeout(timeout);
  }, [url]);

  async function toggle() {
    if (url) return setUrl('');
    setLoading(true);
    setFailed(false);
    try {
      const response = await apiClient.ticketAttachment(id);
      setUrl(response.data.url);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }
  return (
    <div>
      <Button
        type="button"
        disabled={loading}
        onClick={toggle}
      >
        {url ? 'Hide attachment' : loading ? 'Loading…' : 'View attachment'}
      </Button>
      {failed && <p role="alert">Unable to open attachment.</p>}
      {url.startsWith('data:image/') ? (
        <img
          className="mt-2 max-h-96 max-w-full rounded-lg object-contain"
          src={url}
          alt="Private support attachment"
          onError={() => { setUrl(''); setFailed(true); }}
        />
      ) : url.startsWith('https://') && (
        <a
          className="ml-2 underline"
          target="_blank"
          rel="noreferrer"
          href={url}
        >
          Open photo (valid for 2 minutes)
        </a>
      )}
    </div>
  );
}

export function Support({
  id,
  create = false,
}: {
  id?: string;
  create?: boolean;
}) {
  const { user } = useAuth();
  const [page, set] = useState(1);
  const q = useQuery({
    queryKey: ['support', user?.id, id, page],
    queryFn: async () => (await apiClient.tickets(page, id)).data,
    enabled: !create,
    staleTime: 0,
  });
  if (create)
    return (
      <details>
        <summary className="cursor-pointer">
          Contact this salon about a problem
        </summary>
        <Compose salonId={id} />
      </details>
    );
  if (q.isError)
    return <Button onClick={() => q.refetch()}>Retry tickets</Button>;
  if (!q.data) return <p>Loading tickets...</p>;
  return (
    <Card>
      <CardContent className="space-y-4 pt-6">
        <CardTitle>Support</CardTitle>
        <p>
          {q.data.counts
            .map((c) => c.status + ' ' + c._count._all)
            .join(' | ') ||
            'No tickets. Customers can open a ticket from a salon page.'}
        </p>
        {q.data.tickets.map((t) => (
          <details className="space-y-3 border-t border-line py-3" key={t.id}>
            <summary className="cursor-pointer text-champagne">
              {t.salon.name} | {t.category} | {t.priority} | {t.status}{' '}
              {t.escalated ? ' | Escalated' : ''}
            </summary>
            <p>Assigned to {t.assignee?.name || 'nobody'}</p>
            {t.messages.map((m) => (
              <section className="rounded-lg bg-elevated p-3" key={m.id}>
                <small>
                  {m.author.name} | {m.author.role} |{' '}
                  {new Date(m.createdAt).toLocaleString()}
                </small>
                <p className="break-words">{m.body}</p>
                {m.hasAttachment && <Attachment key={user?.id} id={m.id} />}
              </section>
            ))}
            {t.status !== 'CLOSED' && <Compose ticket={t} />}
          </details>
        ))}
        <div className="flex gap-2">
          <Button disabled={page === 1} onClick={() => set(page - 1)}>
            Previous
          </Button>
          <Button
            disabled={q.data.tickets.length !== 20}
            onClick={() => set(page + 1)}
          >
            Next
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
