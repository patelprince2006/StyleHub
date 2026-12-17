'use client';

import {
  GenderFocus,
  SERVICE_CATEGORIES,
  ServiceDto,
  WorkerProfileDto,
} from '@stylehub/shared';
import { Clock, Edit2, Plus, Scissors, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ImageUploadField } from '@/components/ui/image-upload-field';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { apiClient, ApiClientError } from '@/lib/api-client';
import { cn, formatINR } from '@/lib/utils';
import { useToast } from '@/providers/toast-provider';

interface OwnerServicesPanelProps {
  salonId: string;
  workers: WorkerProfileDto[];
}

export function OwnerServicesPanel({ salonId, workers }: OwnerServicesPanelProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<ServiceDto | null>(null);
  const [name, setName] = useState('');
  const [category, setCategory] = useState<string>(SERVICE_CATEGORIES[0]);
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState(800);
  const [durationMinutes, setDurationMinutes] = useState(45);
  const [genderFocus, setGenderFocus] = useState<GenderFocus>(GenderFocus.ALL);
  const [image, setImage] = useState('');
  const [selectedWorkerIds, setSelectedWorkerIds] = useState<string[]>([]);

  const servicesQuery = useQuery({
    queryKey: ['owner-services', salonId],
    queryFn: async () =>
      (await apiClient.services.listBySalon(salonId, true)).data,
    enabled: Boolean(salonId),
  });

  const openCreate = () => {
    setEditing(null);
    setName('');
    setCategory(SERVICE_CATEGORIES[0]);
    setDescription('');
    setPrice(800);
    setDurationMinutes(45);
    setGenderFocus(GenderFocus.ALL);
    setImage('');
    setSelectedWorkerIds(workers.map((w) => w.id));
    setDialogOpen(true);
  };

  const openEdit = (srv: ServiceDto) => {
    setEditing(srv);
    setName(srv.name);
    setCategory(srv.category);
    setDescription(srv.description);
    setPrice(srv.price);
    setDurationMinutes(srv.durationMinutes);
    setGenderFocus(srv.genderFocus);
    setImage(srv.image || '');
    setSelectedWorkerIds(srv.workers?.map((w) => w.workerId) ?? []);
    setDialogOpen(true);
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        name,
        category,
        description,
        price: Number(price),
        durationMinutes: Number(durationMinutes),
        genderFocus,
        image: image || null,
        workerIds: selectedWorkerIds,
      };
      if (editing) {
        return apiClient.services.update(editing.id, payload);
      }
      return apiClient.services.create(salonId, { ...payload, isActive: true });
    },
    onSuccess: async () => {
      setDialogOpen(false);
      toast({
        variant: 'success',
        title: editing ? 'Service Updated' : 'Service Created',
        message: 'Your service catalog is live for customers.',
      });
      await queryClient.invalidateQueries({ queryKey: ['owner-services', salonId] });
    },
    onError: (err) => {
      toast({
        variant: 'error',
        title: 'Save Failed',
        message: err instanceof ApiClientError ? err.message : 'Check fields and try again.',
      });
    },
  });

  const toggleActiveMutation = useMutation({
    mutationFn: (srv: ServiceDto) =>
      apiClient.services.update(srv.id, { isActive: !srv.isActive }),
    onSuccess: async () => {
      toast({
        variant: 'info',
        title: 'Service visibility updated',
        message: 'Booking availability updated immediately.',
      });
      await queryClient.invalidateQueries({ queryKey: ['owner-services', salonId] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiClient.services.delete(id),
    onSuccess: async () => {
      toast({
        variant: 'info',
        title: 'Service removed',
        message: 'Service removed or deactivated.',
      });
      await queryClient.invalidateQueries({ queryKey: ['owner-services', salonId] });
    },
  });

  const services = servicesQuery.data ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-heading text-2xl font-semibold text-ink">
            Services &amp; Treatment Menu
          </h2>
          <p className="text-sm text-ink-muted">
            Configure services, INR pricing, durations, images, and assigned stylists.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" />
          Add Service
        </Button>
      </div>

      {servicesQuery.isLoading ? (
        <Skeleton className="h-48 w-full" />
      ) : services.length === 0 ? (
        <Card>
          <CardContent className="p-10 text-center">
            <Scissors className="mx-auto h-8 w-8 text-champagne" />
            <p className="mt-3 font-medium text-ink">No services added yet</p>
            <p className="mt-1 text-sm text-ink-muted">
              Add Haircut, Beard Trimming, Hair Colouring, or Facial services so customers can book.
            </p>
            <Button className="mt-4" onClick={openCreate}>
              Add Your First Service
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {services.map((srv) => (
            <Card key={srv.id} className={cn(!srv.isActive && 'opacity-70')}>
              <CardContent className="flex h-full flex-col justify-between gap-4 p-5">
                <div className="flex items-start gap-4">
                  {srv.image && (
                    <img
                      src={srv.image}
                      alt={srv.name}
                      className="h-20 w-20 shrink-0 rounded-xl object-cover"
                    />
                  )}
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Badge variant="bronze">{srv.category}</Badge>
                      <Badge variant={srv.isActive ? 'default' : 'outline'}>
                        {srv.isActive ? 'Active' : 'Disabled'}
                      </Badge>
                    </div>
                    <h3 className="font-heading text-lg font-semibold text-ink">
                      {srv.name}
                    </h3>
                    <p className="line-clamp-2 text-xs text-ink-muted">
                      {srv.description}
                    </p>
                    <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
                      <span className="font-semibold text-accent-ink">
                        {formatINR(srv.price)}
                      </span>
                      <span className="inline-flex items-center gap-1 text-ink-muted">
                        <Clock className="h-3.5 w-3.5 text-champagne" />
                        {srv.durationMinutes} min
                      </span>
                      <span className="text-ink-muted">
                        {srv.workers?.length ?? 0} stylist(s)
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => toggleActiveMutation.mutate(srv)}
                  >
                    {srv.isActive ? 'Disable' : 'Enable'}
                  </Button>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" onClick={() => openEdit(srv)}>
                      <Edit2 className="h-3.5 w-3.5" />
                      Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => deleteMutation.mutate(srv.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit Service' : 'Add New Service'}</DialogTitle>
            <DialogDescription>
              Define pricing, duration, image, and assigned stylists.
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveMutation.mutate();
            }}
            className="space-y-4"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Service Name *</Label>
                <Input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Signature Precision Haircut"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Category *</Label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="h-11 w-full rounded-xl border border-line bg-surface px-3 text-sm text-ink focus:border-champagne focus:outline-none"
                >
                  {SERVICE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label>Price (INR) *</Label>
                <Input
                  type="number"
                  min={1}
                  required
                  value={price}
                  onChange={(e) => setPrice(Number(e.target.value))}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Duration (min) *</Label>
                <Input
                  type="number"
                  min={5}
                  max={480}
                  required
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(Number(e.target.value))}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Gender Focus</Label>
                <select
                  value={genderFocus}
                  onChange={(e) => setGenderFocus(e.target.value as GenderFocus)}
                  className="h-11 w-full rounded-xl border border-line bg-surface px-3 text-sm text-ink focus:border-champagne focus:outline-none"
                >
                  <option value={GenderFocus.ALL}>All</option>
                  <option value={GenderFocus.UNISEX}>Unisex</option>
                  <option value={GenderFocus.MEN}>Men</option>
                  <option value={GenderFocus.WOMEN}>Women</option>
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Description *</Label>
              <Textarea
                required
                minLength={10}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe what is included in this service..."
              />
            </div>

            <ImageUploadField
              label="Service Image (Optional)"
              value={image}
              onChange={setImage}
              folder="services"
            />

            {workers.length > 0 && (
              <div className="space-y-2">
                <Label>Assign Stylists</Label>
                <div className="flex flex-wrap gap-2">
                  {workers.map((w) => {
                    const checked = selectedWorkerIds.includes(w.id);
                    return (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() =>
                          setSelectedWorkerIds((prev) =>
                            checked
                              ? prev.filter((id) => id !== w.id)
                              : [...prev, w.id],
                          )
                        }
                        className={cn(
                          'rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors',
                          checked
                            ? 'border-champagne bg-champagne text-[#08090D]'
                            : 'border-line bg-canvas text-ink-muted',
                        )}
                      >
                        {w.user?.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <Button type="submit" className="w-full" disabled={saveMutation.isPending}>
              {saveMutation.isPending
                ? 'Saving...'
                : editing
                  ? 'Save Service Changes'
                  : 'Create Service'}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
