'use client';
import { Support } from '@/components/dashboard/Support';

import {
  DAYS_OF_WEEK_ORDER,
  getTodayIstDateString,
  ServiceDto,
  WorkerProfileDto,
} from '@stylehub/shared';
import {
  Award,
  Calendar,
  CalendarCheck,
  Clock,
  ExternalLink,
  Heart,
  Loader2,
  Mail,
  MapPin,
  Navigation,
  Phone,
  ShieldCheck,
  Star,
} from 'lucide-react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Footer } from '@/components/layout/footer';
import { Navbar } from '@/components/layout/navbar';
import { SalonMap } from '@/components/maps/SalonMap';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { apiClient, ApiClientError } from '@/lib/api-client';
import {
  cn,
  formatDate,
  formatINR,
  getGoogleMapsDirectionsUrl,
} from '@/lib/utils';
import { LiveQueue } from '@/components/dashboard/LiveQueue';
import { Changes } from '@/components/dashboard/Changes';
import { Memberships } from '@/components/dashboard/Memberships';
import { Preferences } from '@/components/dashboard/Directory';
import { Portfolio } from '@/components/dashboard/Portfolio';
import { useAuth } from '@/providers/auth-provider';
import { useToast } from '@/providers/toast-provider';

export default function SalonDetailsPage() {
  const params = useParams<{ id: string }>();
  const salonId = params.id;
  const router = useRouter();
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [selectedServiceId, setSelectedServiceId] = useState<string>('');
  const [selectedWorkerId, setSelectedWorkerId] = useState<string>('');
  const [selectedDate, setSelectedDate] = useState<string>(() =>
    getTodayIstDateString(),
  );
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');

  const salonQuery = useQuery({
    queryKey: ['salon-detail', salonId],
    queryFn: async () => (await apiClient.salons.getById(salonId)).data,
  });

  const reviewsQuery = useQuery({
    queryKey: ['salon-reviews', salonId],
    queryFn: async () => (await apiClient.reviews.listBySalon(salonId, 1, 20)).data,
  });

  const salon = salonQuery.data;
  const services: ServiceDto[] = salon?.services ?? [];
  const workers: WorkerProfileDto[] = salon?.workers ?? [];
  const activeServiceId = selectedServiceId || services[0]?.id || '';

  const availabilityQuery = useQuery({
    queryKey: [
      'salon-availability',
      salonId,
      selectedDate,
      activeServiceId,
      selectedWorkerId,
    ],
    queryFn: async () =>
      (
        await apiClient.availability.getSlots({
          salonId,
          date: selectedDate,
          serviceId: activeServiceId,
          workerId: selectedWorkerId || undefined,
        })
      ).data,
    enabled: Boolean(salon && activeServiceId && selectedDate),
  });

  const favMutation = useMutation({
    mutationFn: async () => {
      if (salon?.isFavorite) return apiClient.favorites.remove(salonId);
      return apiClient.favorites.add(salonId);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['salon-detail', salonId] });
      await queryClient.invalidateQueries({ queryKey: ['favorites'] });
    },
  });

  const reviewMutation = useMutation({
    mutationFn: () =>
      apiClient.reviews.create({
        salonId,
        rating: reviewRating,
        comment: reviewComment,
      }),
    onSuccess: async () => {
      setReviewComment('');
      toast({ variant: 'success', title: 'Review Published', message: 'Thank you for your feedback!' });
      await queryClient.invalidateQueries({ queryKey: ['salon-reviews', salonId] });
      await queryClient.invalidateQueries({ queryKey: ['salon-detail', salonId] });
    },
    onError: (err) => {
      toast({
        variant: 'error',
        title: 'Could not submit review',
        message: err instanceof ApiClientError ? err.message : 'Please try again.',
      });
    },
  });

  if (salonQuery.isLoading) {
    return (
      <div className="flex min-h-screen flex-col bg-canvas text-ink">
        <Navbar />
        <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 px-4 pt-28 pb-20 sm:px-6 lg:px-8">
          <Skeleton className="h-80 w-full rounded-3xl" />
          <div className="grid gap-6 lg:grid-cols-3">
            <Skeleton className="h-96 lg:col-span-2 rounded-2xl" />
            <Skeleton className="h-96 rounded-2xl" />
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (salonQuery.isError || !salon) {
    return (
      <div className="flex min-h-screen flex-col bg-canvas text-ink">
        <Navbar />
        <main className="mx-auto flex max-w-xl flex-1 flex-col items-center justify-center px-4 pt-28 text-center">
          <h1 className="font-heading text-2xl font-semibold">Salon Unavailable</h1>
          <p className="mt-2 text-sm text-ink-muted">
            This studio could not be found or is awaiting verification.
          </p>
          <Link href="/salons" className="mt-6">
            <Button>Back to Discovery</Button>
          </Link>
        </main>
        <Footer />
      </div>
    );
  }

  const galleryImages = [
    ...(salon.coverImage ? [salon.coverImage] : []),
    ...(salon.gallery ?? []),
  ].filter((v, idx, arr) => Boolean(v) && arr.indexOf(v) === idx);

  const bookUrl = (slotTime?: string) => {
    const qs = new URLSearchParams({ salonId: salon.id });
    if (activeServiceId) qs.set('serviceId', activeServiceId);
    if (selectedWorkerId) qs.set('workerId', selectedWorkerId);
    if (selectedDate) qs.set('date', selectedDate);
    if (slotTime) qs.set('time', slotTime);
    return `/book?${qs.toString()}`;
  };

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <Navbar />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-20 pt-24 sm:px-6 lg:px-8">
        {/* Hero Cover & Gallery */}
        <div className="mb-8 overflow-hidden rounded-3xl border border-line bg-surface shadow-[var(--card-shadow)]">
          <div className="relative flex min-h-80 flex-col justify-between gap-16 bg-elevated p-4 sm:p-5 lg:min-h-96">
            <img
              src={
                galleryImages[0] ||
                'https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=1400&q=80'
              }
              alt={salon.name}
              className="absolute inset-0 h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#08090D]/95 via-[#08090D]/70 to-[#08090D]/20" />

            <div className="relative flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge className="border-[#C9A46A]/50 bg-[#08090D]/85 text-[#E8D4B0]">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#C9A46A]" />
                  Verified Salon
                </Badge>
                <Badge
                  className={cn(
                    salon.isCurrentlyOpen
                      ? 'border-emerald-500/40 bg-emerald-950/85 text-emerald-300'
                      : 'border-rose-500/40 bg-rose-950/85 text-rose-200',
                  )}
                >
                  {salon.statusLabel || (salon.isCurrentlyOpen ? 'Open Now' : 'Closed')}
                </Badge>
              </div>

              {user?.role === 'CUSTOMER' && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => favMutation.mutate()}
                  className="border-white/25 bg-[#08090D]/80 text-white hover:bg-[#08090D]"
                >
                  <Heart
                    className={cn(
                      'h-4 w-4',
                      salon.isFavorite ? 'fill-rose-500 text-rose-500' : 'text-white',
                    )}
                  />
                  {salon.isFavorite ? 'Saved' : 'Save Salon'}
                </Button>
              )}
            </div>

            <div className="relative flex flex-col justify-between gap-4 md:flex-row md:items-end">
              <div className="min-w-0 [overflow-wrap:anywhere]">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#E8D4B0]">
                  {salon.category}
                </p>
                <h1 className="mt-1 font-heading text-3xl font-semibold text-[#F8F7F4] sm:text-4xl">
                  {salon.name}
                </h1>
                <p className="mt-1 flex items-center gap-1.5 text-sm text-[#D4D4D8]">
                  <MapPin className="h-4 w-4 text-[#C9A46A]" />
                  {salon.address}, {salon.city}, {salon.state} {salon.postalCode}
                </p>
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-3">
                <div className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-[#08090D]/85 px-3.5 py-2 text-sm font-semibold text-[#F8F7F4]">
                  <Star className="h-4 w-4 fill-[#C9A46A] text-[#C9A46A]" />
                  <span>{salon.averageRating > 0 ? salon.averageRating.toFixed(1) : 'New'}</span>
                  <span className="text-xs font-normal text-[#A5A5AC]">
                    ({salon.reviewCount} reviews)
                  </span>
                </div>
                <Link href={bookUrl()}>
                  <Button size="lg" className="px-4 sm:px-7">
                    <CalendarCheck className="h-4 w-4" />
                    Book Appointment
                  </Button>
                </Link>
              </div>
            </div>
          </div>

          {galleryImages.length > 1 && (
            <div className="grid grid-cols-3 gap-2 border-t border-line bg-elevated p-3 sm:grid-cols-6">
              {galleryImages.map((imgUrl, idx) => (
                <div key={`${imgUrl}-${idx}`} className="h-20 overflow-hidden rounded-xl border border-line">
                  <img
                    src={imgUrl}
                    alt={`${salon.name} gallery ${idx + 1}`}
                    className="h-full w-full object-cover"
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 gap-8 [overflow-wrap:anywhere] lg:grid-cols-12">
          {/* Left Main Content: About, Services, Stylists, Reviews */}
          <div className="space-y-8 lg:col-span-8">
            <Card>
              <CardHeader>
                <CardTitle>About {salon.name}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-sm leading-relaxed text-ink-muted">
                <p>{salon.description}</p>
                <div className="flex flex-wrap gap-6 border-t border-line pt-4 text-xs text-ink">
                  <span className="flex items-center gap-1.5">
                    <Phone className="h-4 w-4 text-champagne" />
                    {salon.phone}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Mail className="h-4 w-4 text-champagne" />
                    {salon.email}
                  </span>
                  {salon.cancellationPolicy && (
                    <span className="text-ink-muted">
                      Policy: {salon.cancellationPolicy}
                    </span>
                  )}
                </div>
              </CardContent>
            </Card>

            {user?.role==='CUSTOMER' && <LiveQueue id={salon.id}/>}
            {user?.role==='CUSTOMER' && services.length>0 && <Changes services={services}/>}
            {user?.role==='CUSTOMER' && <Memberships id={salon.id}/>}
            {user?.role==='CUSTOMER'&&<Preferences id={salon.id}/>}
            {user?.role==='CUSTOMER'&&<Support id={salon.id} create/>}
            {/* Services Menu */}
            <Card>
              <CardHeader>
                <CardTitle>Services Menu ({services.length})</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {services.length === 0 ? (
                  <p className="text-sm text-ink-muted">
                    No active services published yet.
                  </p>
                ) : (
                  services.map((service) => {
                    const selected = activeServiceId === service.id;
                    return (
                      <div
                        key={service.id}
                        className={cn(
                          'flex flex-col justify-between gap-4 rounded-2xl border p-4 transition-colors sm:flex-row sm:items-center',
                          selected
                            ? 'border-champagne bg-champagne/10'
                            : 'border-line bg-canvas hover:border-line-strong',
                        )}
                      >
                        <div className="flex items-start gap-3.5">
                          {service.image && (
                            <img
                              src={service.image}
                              alt={service.name}
                              className="h-16 w-16 shrink-0 rounded-xl object-cover"
                            />
                          )}
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="font-heading text-base font-semibold text-ink">
                                {service.name}
                              </h3>
                              <Badge variant="outline" className="text-[10px]">
                                {service.category}
                              </Badge>
                              <Badge variant="bronze" className="text-[10px]">
                                {service.genderFocus}
                              </Badge>
                            </div>
                            <p className="mt-1 text-xs text-ink-muted">
                              {service.description}
                            </p>
                            <p className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-ink-muted">
                              <Clock className="h-3.5 w-3.5 text-champagne" />
                              {service.durationMinutes} min
                            </p>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center justify-between gap-3 sm:flex-col sm:items-end">
                          <span className="font-heading text-lg font-semibold text-accent-ink">
                            {formatINR(service.price)}
                          </span>
                          <div className="flex gap-2">
                            <Button
                              type="button"
                              size="sm"
                              variant={selected ? 'bronze' : 'outline'}
                              onClick={() => setSelectedServiceId(service.id)}
                            >
                              {selected ? 'Selected' : 'Check Slots'}
                            </Button>
                            <Link href={`/book?salonId=${salon.id}&serviceId=${service.id}`}>
                              <Button size="sm">Book</Button>
                            </Link>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </CardContent>
            </Card>

            <Portfolio id={salon.id}/>
            {/* Available Stylists / Workers */}
            <Card>
              <CardHeader>
                <CardTitle>Stylists &amp; Specialists ({workers.length})</CardTitle>
              </CardHeader>
              <CardContent>
                {workers.length === 0 ? (
                  <p className="text-sm text-ink-muted">
                    No stylists listed yet.
                  </p>
                ) : (
                  <div className="grid gap-4 sm:grid-cols-2">
                    {workers.map((worker) => {
                      const isPicked = selectedWorkerId === worker.id;
                      return (
                        <div
                          key={worker.id}
                          className={cn(
                            'flex flex-col justify-between gap-4 rounded-2xl border p-4 transition-colors',
                            isPicked
                              ? 'border-champagne bg-champagne/10'
                              : 'border-line bg-canvas',
                          )}
                        >
                          <div className="flex items-start gap-3">
                            <img
                              src={
                                worker.user?.profileImage ||
                                'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=300&q=80'
                              }
                              alt={worker.user?.name || 'Stylist'}
                              className="h-14 w-14 shrink-0 rounded-2xl object-cover"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-2">
                                <h4 className="truncate font-heading text-base font-semibold text-ink">
                                  {worker.user?.name}
                                </h4>
                                <span className="inline-flex items-center gap-1 text-xs font-semibold text-accent-ink">
                                  <Star className="h-3 w-3 fill-champagne text-champagne" />
                                  {worker.averageRating && worker.averageRating > 0
                                    ? worker.averageRating.toFixed(1)
                                    : 'New'}
                                </span>
                              </div>
                              <p className="text-xs font-medium text-champagne">
                                {worker.specialization}
                              </p>
                              <p className="mt-1 flex items-center gap-1 text-xs text-ink-muted">
                                <Award className="h-3 w-3" />
                                {worker.experience} yrs experience
                              </p>
                            </div>
                          </div>
                          {worker.bio && (
                            <p className="text-xs leading-relaxed text-ink-muted">
                              {worker.bio}
                            </p>
                          )}
                          <div className="flex gap-2">
                            <Button
                              type="button"
                              size="sm"
                              variant={isPicked ? 'bronze' : 'outline'}
                              className="flex-1"
                              onClick={() =>
                                setSelectedWorkerId(isPicked ? '' : worker.id)
                              }
                            >
                              {isPicked ? 'Selected' : 'Filter Slots'}
                            </Button>
                            <Link
                              href={`/book?salonId=${salon.id}${activeServiceId ? `&serviceId=${activeServiceId}` : ''}&workerId=${worker.id}`}
                              className="flex-1"
                            >
                              <Button size="sm" className="w-full">
                                Book Stylist
                              </Button>
                            </Link>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Customer Reviews */}
            <Card>
              <CardHeader>
                <CardTitle>
                  Customer Reviews ({reviewsQuery.data?.length ?? salon.reviewCount})
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {user?.role === 'CUSTOMER' && (
                  <div className="space-y-3 rounded-2xl border border-line bg-elevated p-4">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-semibold text-ink">
                        Share Your Experience
                      </p>
                      <div className="flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setReviewRating(star)}
                            aria-label={`Rate ${star} stars`}
                            className="p-0.5"
                          >
                            <Star
                              className={cn(
                                'h-4 w-4',
                                star <= reviewRating
                                  ? 'fill-champagne text-champagne'
                                  : 'text-ink-muted',
                              )}
                            />
                          </button>
                        ))}
                      </div>
                    </div>
                    <Textarea
                      value={reviewComment}
                      onChange={(e) => setReviewComment(e.target.value)}
                      placeholder="Write about the service quality, punctuality, and salon ambiance..."
                      className="min-h-[80px]"
                    />
                    <Button
                      type="button"
                      size="sm"
                      disabled={reviewComment.trim().length < 5 || reviewMutation.isPending}
                      onClick={() => reviewMutation.mutate()}
                    >
                      {reviewMutation.isPending ? 'Publishing...' : 'Publish Review'}
                    </Button>
                  </div>
                )}

                {reviewsQuery.isLoading ? (
                  <Skeleton className="h-24 w-full" />
                ) : !reviewsQuery.data?.length ? (
                  <p className="text-sm text-ink-muted">
                    No customer reviews yet. Be the first to review after your visit!
                  </p>
                ) : (
                  <div className="divide-y divide-line">
                    {reviewsQuery.data.map((rev) => (
                      <div key={rev.id} className="space-y-2 py-4 first:pt-0 last:pb-0">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2.5">
                            <span className="font-semibold text-sm text-ink">
                              {rev.customer?.name || 'Verified Guest'}
                            </span>
                            {rev.worker?.user?.name && (
                              <Badge variant="outline" className="text-[10px]">
                                Stylist: {rev.worker.user.name}
                              </Badge>
                            )}
                          </div>
                          <span className="text-xs text-ink-muted">
                            {formatDate(rev.createdAt)}
                          </span>
                        </div>
                        <div className="flex items-center gap-1">
                          {Array.from({ length: rev.rating }).map((_, idx) => (
                            <Star
                              key={idx}
                              className="h-3.5 w-3.5 fill-champagne text-champagne"
                            />
                          ))}
                        </div>
                        <p className="text-sm text-ink-muted">{rev.comment}</p>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Right Sidebar: Live Time Slots, Map & Opening Hours */}
          <div className="space-y-6 lg:col-span-4">
            {/* Live Time Slot Preview */}
            <Card className="border-champagne/40">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Calendar className="h-4 w-4 text-champagne" />
                  Available Time Slots (IST)
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-ink-muted">
                    Select Service
                  </label>
                  <select
                    value={activeServiceId}
                    onChange={(e) => setSelectedServiceId(e.target.value)}
                    className="h-10 w-full rounded-xl border border-line bg-canvas px-3 text-xs text-ink focus:border-champagne focus:outline-none"
                  >
                    {services.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({formatINR(s.price)} · {s.durationMinutes}m)
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-ink-muted">
                    Select Date (Asia/Kolkata)
                  </label>
                  <input
                    type="date"
                    min={getTodayIstDateString()}
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className="h-10 w-full rounded-xl border border-line bg-canvas px-3 text-xs text-ink focus:border-champagne focus:outline-none"
                  />
                </div>

                {availabilityQuery.isLoading ? (
                  <div className="flex items-center justify-center py-6 text-xs text-ink-muted">
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Checking live stylist availability...
                  </div>
                ) : !availabilityQuery.data?.isOpenForDate ? (
                  <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-700 dark:text-rose-200">
                    {availabilityQuery.data?.closureReason ||
                      'No availability on selected date.'}
                  </div>
                ) : availabilityQuery.data.slots.length === 0 ? (
                  <div className="rounded-xl border border-line bg-elevated p-3 text-xs text-ink-muted">
                    {availabilityQuery.data.closureReason ||
                      'All slots are booked for this date. Try another day.'}
                  </div>
                ) : (
                  <div className="grid grid-cols-3 gap-2">
                    {availabilityQuery.data.slots.slice(0, 12).map((slot) => (
                      <button
                        key={slot.startTime}
                        type="button"
                        onClick={() => router.push(bookUrl(slot.startTime))}
                        className="rounded-xl border border-line bg-canvas py-2 text-xs font-semibold text-ink transition-colors hover:border-champagne hover:bg-champagne hover:text-[#08090D]"
                      >
                        {slot.startTime}
                      </button>
                    ))}
                  </div>
                )}

                <Link href={bookUrl()} className="block pt-1">
                  <Button className="w-full">
                    <CalendarCheck className="h-4 w-4" />
                    Continue to Booking
                  </Button>
                </Link>
              </CardContent>
            </Card>

            {/* Address & Map */}
            <div className="space-y-3">
              <SalonMap salons={[salon]} heightClass="h-64" />
              <a
                href={getGoogleMapsDirectionsUrl(salon)}
                target="_blank"
                rel="noreferrer"
                className="block"
              >
                <Button variant="outline" className="w-full">
                  <Navigation className="h-4 w-4 text-champagne" />
                  Get Directions in Google Maps
                  <ExternalLink className="h-3.5 w-3.5" />
                </Button>
              </a>
            </div>

            {/* Opening Hours */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Clock className="h-4 w-4 text-champagne" />
                  Opening Hours
                </CardTitle>
              </CardHeader>
              <CardContent className="divide-y divide-line text-xs">
                {DAYS_OF_WEEK_ORDER.map((day) => {
                  const row = salon.workingHours?.find((h) => h.dayOfWeek === day);
                  return (
                    <div key={day} className="flex items-center justify-between py-2.5">
                      <span className="font-medium capitalize text-ink">
                        {day.toLowerCase()}
                      </span>
                      <span className={row?.isClosed ? 'text-rose-500' : 'text-ink-muted'}>
                        {!row || row.isClosed
                          ? 'Closed'
                          : `${row.openingTime} – ${row.closingTime}${
                              row.breakStart ? ` (Break ${row.breakStart}–${row.breakEnd})` : ''
                            }`}
                      </span>
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
