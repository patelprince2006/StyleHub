'use client';
import { useRef, useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient, PortfolioPhoto } from '@/lib/api-client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ImageUploadField } from '@/components/ui/image-upload-field';
import { Card, CardContent, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/providers/auth-provider';

function Photo({ item }: { item: PortfolioPhoto }) {
  const [split, set] = useState(50);
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <figure className="space-y-2">
      <button
        className="relative block aspect-[4/5] w-full overflow-hidden rounded-xl motion-safe:transition-transform motion-safe:hover:[transform:perspective(900px)_rotateY(3deg)]"
        onClick={() => dialog.current?.showModal()}
      >
        <img
          src={item.photo}
          alt={item.title}
          loading="lazy"
          className="h-full w-full object-cover"
        />
        {item.before && (
          <img
            src={item.before}
            alt="Before styling"
            loading="lazy"
            className="absolute inset-0 h-full w-full object-cover"
            style={{ clipPath: 'inset(0 ' + (100 - split) + '% 0 0)' }}
          />
        )}
      </button>
      {item.before && (
        <label>
          Before / after
          <input
            type="range"
            className="w-full"
            value={split}
            onChange={(e) => set(Number(e.target.value))}
          />
        </label>
      )}
      <figcaption>
        <strong>{item.title}</strong>
        <p>{item.description}</p>
        <small>{[item.category, ...item.tags].join(' | ')}</small>
      </figcaption>
      <dialog
        className="m-auto rounded-xl bg-surface p-4 text-ink backdrop:bg-black/80"
        ref={dialog}
      >
        <Button onClick={() => dialog.current?.close()}>Close</Button>
        <img
          src={item.photo}
          loading="lazy"
          alt={item.title}
          className="max-h-[82vh] max-w-[86vw] object-contain"
        />
      </dialog>
    </figure>
  );
}
export function Portfolio({ id, worker }: { id: string; worker?: string }) {
  const { user } = useAuth();
  const cache = useQueryClient();
  const [filter, setFilter] = useState('');
  const [photo, setPhoto] = useState('');
  const [before, setBefore] = useState('');
  const [consent, setConsent] = useState(false);
  const q = useQuery({
    queryKey: ['portfolios', id, user?.id],
    queryFn: async () => (await apiClient.gallery(id)).data,
  });
  const m = useMutation({
    mutationFn: (fn: () => Promise<unknown>) => fn(),
    onSuccess: () => cache.invalidateQueries({ queryKey: ['portfolios', id] }),
  });
  const matches = q.data
    ?.filter((w) =>
      worker
        ? w.id === worker
        : w.specialization.toLowerCase().includes(filter.toLowerCase()),
    )
    .sort((a, b) => b._count.savedBy - a._count.savedBy);
  return (
    <Card className="mb-6">
      <CardContent className="space-y-5 pt-6">
        <CardTitle>Stylist portfolios</CardTitle>
        {worker ? (
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              const form = e.currentTarget;
              const d = new FormData(form);
              m.mutate(
                () =>
                  apiClient.publishPhoto({
                    title: d.get('title'),
                    category: d.get('category'),
                    description: d.get('description'),
                    tags: String(d.get('tags'))
                      .split(',')
                      .map((t) => t.trim())
                      .filter(Boolean),
                    photo,
                    before: before || undefined,
                    consent,
                  }),
                {
                  onSuccess: () => {
                    form.reset();
                    setPhoto('');
                    setBefore('');
                    setConsent(false);
                  },
                },
              );
            }}
          >
            <label>
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                required
              />{' '}
              I performed this work and have permission to upload and publish
              these photos.
            </label>
            {consent && (
              <>
                <ImageUploadField
                  label="Finished style"
                  folder="salons/gallery"
                  value={photo}
                  onChange={setPhoto}
                />
                <ImageUploadField
                  label="Before (optional)"
                  folder="salons/gallery"
                  value={before}
                  onChange={setBefore}
                />
                <Input
                  name="title"
                  placeholder="Title"
                  aria-label="Title"
                  required
                />
                <Input
                  name="category"
                  aria-label="Category"
                  placeholder="Category"
                  required
                />
                <Input
                  name="description"
                  aria-label="Description"
                  placeholder="Description"
                />
                <Input
                  name="tags"
                  aria-label="Tags"
                  placeholder="Services, separated by commas"
                />
                <Button disabled={!photo || m.isPending}>Publish work</Button>
              </>
            )}
          </form>
        ) : (
          <Input
            aria-label="Filter by specialization"
            placeholder="Filter by specialization"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          />
        )}
        {m.isError && <p role="alert">{m.error.message}</p>}
        {q.isError ? (
          <Button onClick={() => q.refetch()}>Retry gallery</Button>
        ) : q.isPending ? (
          'Loading...'
        ) : !matches?.length ? (
          'No matching stylists.'
        ) : (
          matches.map((w) => (
            <section key={w.id} className="space-y-4 border-t border-line py-4">
              <h3 className="text-xl text-champagne">
                {w.user.name} | {w.specialization}
              </h3>
              <p>
                {w.experience} years | {w._count.bookings} completed |{' '}
                {w.averageRating || 'Unrated'}
              </p>
              {!worker && (
                <div className="flex flex-wrap items-center gap-3">
                  <Link href={'/book?salonId=' + id + '&workerId=' + w.id}>
                    Book stylist
                  </Link>
                  {user?.role === 'CUSTOMER' && (
                    <Button
                      disabled={m.isPending}
                      onClick={() =>
                        m.mutate(() =>
                          apiClient.saveStylist(w.id, !w._count.savedBy),
                        )
                      }
                    >
                      {w._count.savedBy ? 'Remove favorite' : 'Save stylist'}
                    </Button>
                  )}
                </div>
              )}
              {!w.portfolio.length ? (
                <p>No published work yet.</p>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {w.portfolio.map((p) => (
                    <div key={p.id}>
                      <Photo item={p} />
                      {worker && (
                        <Button
                          onClick={() => {
                            if (window.confirm('Unpublish this photo?'))
                              m.mutate(() => apiClient.removePhoto(p.id));
                          }}
                        >
                          Unpublish
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              )}
              {w.reviews.map((r) => (
                <blockquote key={r.id}>
                  Verified visit | {r.rating}/5 | {r.comment}
                </blockquote>
              ))}
            </section>
          ))
        )}
      </CardContent>
    </Card>
  );
}
