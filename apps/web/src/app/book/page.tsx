'use client';

import {
  BookingDto,
  getTodayIstDateString,
  SalonDto,
  ServiceDto,
  TimeSlotDto,
  UserRole,
  WorkerProfileDto,
} from '@stylehub/shared';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  Scissors,
  ShieldCheck,
  User,
} from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Footer } from '@/components/layout/footer';
import { Navbar } from '@/components/layout/navbar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { FeedbackBanner } from '@/components/ui/toast-banner';
import { apiClient, ApiClientError } from '@/lib/api-client';
import { cn, formatINR, formatLocalYyyyMmDd } from '@/lib/utils';
import { useAuth } from '@/providers/auth-provider';
import { useToast } from '@/providers/toast-provider';

const BOOKING_STEPS = [
  { id: 1, label: 'Salon' },
  { id: 2, label: 'Service' },
  { id: 3, label: 'Stylist' },
  { id: 4, label: 'Date' },
  { id: 5, label: 'Time' },
  { id: 6, label: 'Review' },
];

function BookingWorkflowContent() {
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const { toast } = useToast();

  const initialSalonId = searchParams.get('salonId') || '';
  const initialServiceId = searchParams.get('serviceId') || '';
  const initialWorkerId = searchParams.get('workerId') || '';
  const initialDate = searchParams.get('date') || getTodayIstDateString();
  const initialTime = searchParams.get('time') || '';
  const initialHairstyleId = searchParams.get('hairstyleId') || '';
  const initialStyleName = searchParams.get('styleName') || '';

  const [step, setStep] = useState<number>(() => {
    if (initialSalonId && initialServiceId && initialTime) return 6;
    if (initialSalonId && initialServiceId) return 3;
    if (initialSalonId) return 2;
    return 1;
  });

  const [salonId, setSalonId] = useState(initialSalonId);
  const [serviceId, setServiceId] = useState(initialServiceId);
  const [workerId, setWorkerId] = useState(initialWorkerId); // '' = any available worker
  const [bookingDate, setBookingDate] = useState(initialDate);
  const [startTime, setStartTime] = useState(initialTime);
  const [notes, setNotes] = useState('');
  const [confirmedBooking, setConfirmedBooking] = useState<BookingDto | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const salonsListQuery = useQuery({
    queryKey: ['booking-salons'],
    queryFn: async () => (await apiClient.salons.discover({ limit: 30 })).data,
  });

  const salonDetailQuery = useQuery({
    queryKey: ['booking-salon-detail', salonId],
    queryFn: async () => (await apiClient.salons.getById(salonId)).data,
    enabled: Boolean(salonId),
  });

  const availabilityQuery = useQuery({
    queryKey: ['salon-availability', salonId, bookingDate, serviceId, workerId],
    queryFn: async () =>
      (
        await apiClient.availability.getSlots({
          salonId,
          date: bookingDate,
          serviceId,
          workerId: workerId || undefined,
        })
      ).data,
    enabled: Boolean(salonId && serviceId && bookingDate),
  });

  const selectedSalon: SalonDto | undefined = salonDetailQuery.data;
  const services: ServiceDto[] = selectedSalon?.services ?? [];
  const selectedService = services.find((s) => s.id === serviceId);
  const salonWorkers: WorkerProfileDto[] = selectedSalon?.workers ?? [];
  const assignedWorkersForService = selectedService?.workers?.length
    ? salonWorkers.filter((w) =>
        selectedService.workers!.some((sw) => sw.workerId === w.id),
      )
    : salonWorkers;
  const selectedWorker = salonWorkers.find((w) => w.id === workerId);
  const availableSlots: TimeSlotDto[] = availabilityQuery.data?.slots ?? [];
  const selectedSlot = availableSlots.find((s) => s.startTime === startTime);

  useEffect(() => {
    if (startTime && availableSlots.length > 0 && !availableSlots.some((s) => s.startTime === startTime)) {
      setStartTime('');
    }
  }, [availableSlots, startTime]);

  const confirmMutation = useMutation({
    mutationFn: () =>
      apiClient.bookings.create({
        salonId,
        serviceId,
        workerId: workerId || null,
        bookingDate,
        startTime,
        notes: notes.trim() || null,
        hairstyleId: initialHairstyleId || null,
        styleNameSnapshot: initialStyleName || null,
      }),
    onSuccess: (res) => {
      setConfirmedBooking(res.data);
      setErrorMessage(null);
      toast({
        variant: 'success',
        title: 'Appointment Requested',
        message: `Booking ${res.data.bookingCode} saved with status PENDING.`,
      });
    },
    onError: (err) => {
      const msg =
        err instanceof ApiClientError
          ? err.message
          : 'Could not confirm booking. Please check slot availability.';
      setErrorMessage(msg);
      toast({ variant: 'error', title: 'Booking Failed', message: msg });
    },
  });

  if (confirmedBooking) {
    return (
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 pb-20 pt-28 sm:px-6">
        <Card className="border-emerald-500/35">
          <CardHeader className="text-center">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full border border-emerald-500/35 bg-emerald-500/15 text-emerald-600 dark:text-emerald-300">
              <CheckCircle2 className="h-7 w-7" />
            </div>
            <Badge variant="bronze" className="mx-auto mb-2">
              Status: {confirmedBooking.status}
            </Badge>
            <CardTitle className="text-2xl sm:text-3xl">
              Appointment Request Submitted
            </CardTitle>
            <p className="text-sm text-ink-muted">
              Booking Reference:{' '}
              <span className="font-mono font-semibold text-ink">
                {confirmedBooking.bookingCode}
              </span>
            </p>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid gap-3 rounded-2xl border border-line bg-elevated p-5 text-sm sm:grid-cols-2">
              <div>
                <p className="text-xs text-ink-muted">Salon</p>
                <p className="font-semibold text-ink">{confirmedBooking.salon?.name}</p>
                <p className="text-xs text-ink-muted">{confirmedBooking.salon?.address}</p>
              </div>
              <div>
                <p className="text-xs text-ink-muted">Service</p>
                <p className="font-semibold text-ink">
                  {confirmedBooking.serviceNameSnapshot}
                </p>
                <p className="text-xs text-accent-ink">
                  {formatINR(confirmedBooking.priceSnapshot)} ·{' '}
                  {confirmedBooking.durationSnapshot} min
                </p>
              </div>
              <div>
                <p className="text-xs text-ink-muted">Stylist</p>
                <p className="font-semibold text-ink">
                  {confirmedBooking.worker?.user?.name}
                </p>
              </div>
              <div>
                <p className="text-xs text-ink-muted">Date &amp; Time (Asia/Kolkata)</p>
                <p className="font-semibold text-ink">
                  {formatLocalYyyyMmDd(confirmedBooking.bookingDate)} ·{' '}
                  {confirmedBooking.startTimeLocal} – {confirmedBooking.endTimeLocal} IST
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-champagne/30 bg-champagne/10 p-3.5 text-xs text-accent-ink">
              The salon has been notified in real time. You will receive an instant notification as soon as your booking is accepted.
            </div>

            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Link href="/dashboard/customer">
                <Button>View My Appointments</Button>
              </Link>
              <Link href="/salons">
                <Button variant="outline">Explore More Salons</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-20 pt-24 sm:px-6 lg:px-8">
      <div className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-champagne">
          Appointment Scheduling · Asia/Kolkata (IST)
        </p>
        <h1 className="mt-1 font-heading text-3xl font-semibold text-ink sm:text-4xl">
          Book Your Appointment
        </h1>
      </div>

      {/* Stepper Bar */}
      <div className="mb-8 grid grid-cols-3 gap-2 sm:grid-cols-6">
        {BOOKING_STEPS.map((item) => {
          const active = step === item.id;
          const completed = step > item.id;
          return (
            <button
              key={item.id}
              type="button"
              disabled={item.id > step}
              onClick={() => item.id <= step && setStep(item.id)}
              className={cn(
                'flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold transition-colors',
                active
                  ? 'border-champagne bg-champagne text-[#08090D]'
                  : completed
                    ? 'border-champagne/45 bg-champagne/15 text-accent-ink'
                    : 'border-line bg-surface text-ink-muted opacity-60',
              )}
            >
              <span>{item.id}.</span>
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <Card>
            <CardContent className="p-6 sm:p-8">
              {errorMessage && (
                <FeedbackBanner
                  type="error"
                  message={errorMessage}
                  className="mb-6"
                />
              )}

              {/* STEP 1: Select Salon */}
              {step === 1 && (
                <div className="space-y-5">
                  <h2 className="font-heading text-xl font-semibold text-ink">
                    Step 1 · Select Verified Salon
                  </h2>
                  {salonsListQuery.isLoading ? (
                    <Skeleton className="h-48 w-full" />
                  ) : (
                    <div className="grid gap-4 sm:grid-cols-2">
                      {(salonsListQuery.data ?? []).map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => {
                            setSalonId(s.id);
                            setServiceId('');
                            setWorkerId('');
                            setStartTime('');
                            setStep(2);
                          }}
                          className={cn(
                            'flex flex-col items-start rounded-2xl border p-4 text-left transition-colors',
                            salonId === s.id
                              ? 'border-champagne bg-champagne/10'
                              : 'border-line bg-canvas hover:border-champagne/50',
                          )}
                        >
                          <div className="flex w-full items-center justify-between gap-2">
                            <span className="font-heading text-base font-semibold text-ink">
                              {s.name}
                            </span>
                            <Badge variant="outline" className="text-[10px]">
                              {s.isCurrentlyOpen ? 'Open' : 'Closed'}
                            </Badge>
                          </div>
                          <p className="mt-1 flex items-center gap-1 text-xs text-ink-muted">
                            <MapPin className="h-3.5 w-3.5 text-champagne" />
                            {s.address}, {s.city}
                          </p>
                          {s.startingPrice && (
                            <p className="mt-2 text-xs font-semibold text-accent-ink">
                              Services from {formatINR(s.startingPrice)}
                            </p>
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* STEP 2: Select Service */}
              {step === 2 && (
                <div className="space-y-5">
                  <div className="flex items-center justify-between">
                    <h2 className="font-heading text-xl font-semibold text-ink">
                      Step 2 · Choose Service
                    </h2>
                    <Button variant="ghost" size="sm" onClick={() => setStep(1)}>
                      <ArrowLeft className="h-4 w-4" />
                      Change Salon
                    </Button>
                  </div>
                  {salonDetailQuery.isLoading ? (
                    <Skeleton className="h-40 w-full" />
                  ) : services.length === 0 ? (
                    <p className="text-sm text-ink-muted">
                      This salon has no active services yet. Please choose another salon.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {services.map((srv) => (
                        <button
                          key={srv.id}
                          type="button"
                          onClick={() => {
                            setServiceId(srv.id);
                            setWorkerId('');
                            setStartTime('');
                            setStep(3);
                          }}
                          className={cn(
                            'flex w-full items-center justify-between gap-4 rounded-2xl border p-4 text-left transition-colors',
                            serviceId === srv.id
                              ? 'border-champagne bg-champagne/10'
                              : 'border-line bg-canvas hover:border-champagne/50',
                          )}
                        >
                          <div>
                            <p className="font-heading text-base font-semibold text-ink">
                              {srv.name}
                            </p>
                            <p className="mt-0.5 text-xs text-ink-muted">
                              {srv.category} · {srv.durationMinutes} min · {srv.genderFocus}
                            </p>
                          </div>
                          <span className="font-heading text-base font-semibold text-accent-ink">
                            {formatINR(srv.price)}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* STEP 3: Select Worker or Any Available */}
              {step === 3 && (
                <div className="space-y-5">
                  <div className="flex items-center justify-between">
                    <h2 className="font-heading text-xl font-semibold text-ink">
                      Step 3 · Select Stylist
                    </h2>
                    <Button variant="ghost" size="sm" onClick={() => setStep(2)}>
                      <ArrowLeft className="h-4 w-4" />
                      Back
                    </Button>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => {
                        setWorkerId('');
                        setStartTime('');
                        setStep(4);
                      }}
                      className={cn(
                        'flex flex-col items-start rounded-2xl border p-4 text-left transition-colors',
                        workerId === ''
                          ? 'border-champagne bg-champagne/10'
                          : 'border-line bg-canvas hover:border-champagne/50',
                      )}
                    >
                      <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-elevated text-champagne">
                        <Scissors className="h-5 w-5" />
                      </div>
                      <p className="font-heading text-base font-semibold text-ink">
                        Any Available Stylist
                      </p>
                      <p className="mt-1 text-xs text-ink-muted">
                        Maximizes available time slots &amp; automatically assigns a qualified specialist.
                      </p>
                    </button>

                    {assignedWorkersForService.map((w) => (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() => {
                          setWorkerId(w.id);
                          setStartTime('');
                          setStep(4);
                        }}
                        className={cn(
                          'flex items-start gap-3 rounded-2xl border p-4 text-left transition-colors',
                          workerId === w.id
                            ? 'border-champagne bg-champagne/10'
                            : 'border-line bg-canvas hover:border-champagne/50',
                        )}
                      >
                        <img
                          src={
                            w.user?.profileImage ||
                            'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=300&q=80'
                          }
                          alt={w.user?.name || 'Stylist'}
                          className="h-12 w-12 shrink-0 rounded-xl object-cover"
                        />
                        <div>
                          <p className="font-heading text-base font-semibold text-ink">
                            {w.user?.name}
                          </p>
                          <p className="text-xs text-champagne">{w.specialization}</p>
                          <p className="mt-1 text-xs text-ink-muted">
                            {w.experience} yrs exp
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* STEP 4: Select Date */}
              {step === 4 && (
                <div className="space-y-5">
                  <div className="flex items-center justify-between">
                    <h2 className="font-heading text-xl font-semibold text-ink">
                      Step 4 · Choose Date (Asia/Kolkata)
                    </h2>
                    <Button variant="ghost" size="sm" onClick={() => setStep(3)}>
                      <ArrowLeft className="h-4 w-4" />
                      Back
                    </Button>
                  </div>

                  <div className="max-w-sm space-y-2">
                    <label className="text-sm font-medium text-ink">
                      Appointment Date
                    </label>
                    <input
                      type="date"
                      min={getTodayIstDateString()}
                      value={bookingDate}
                      onChange={(e) => {
                        setBookingDate(e.target.value);
                        setStartTime('');
                      }}
                      className="h-11 w-full rounded-xl border border-line bg-canvas px-4 text-sm text-ink focus:border-champagne focus:outline-none"
                    />
                  </div>

                  <div className="flex justify-end">
                    <Button onClick={() => setStep(5)} disabled={!bookingDate}>
                      View Available Times
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}

              {/* STEP 5: Select Available Time Slot */}
              {step === 5 && (
                <div className="space-y-5">
                  <div className="flex items-center justify-between">
                    <h2 className="font-heading text-xl font-semibold text-ink">
                      Step 5 · Select Available Time ({formatLocalYyyyMmDd(bookingDate)})
                    </h2>
                    <Button variant="ghost" size="sm" onClick={() => setStep(4)}>
                      <ArrowLeft className="h-4 w-4" />
                      Change Date
                    </Button>
                  </div>

                  {availabilityQuery.isLoading ? (
                    <div className="flex items-center gap-2 py-8 text-sm text-ink-muted">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Calculating open time slots...
                    </div>
                  ) : !availabilityQuery.data?.isOpenForDate ? (
                    <FeedbackBanner
                      type="error"
                      message={
                        availabilityQuery.data?.closureReason ||
                        'Salon is closed on this date.'
                      }
                    />
                  ) : availableSlots.length === 0 ? (
                    <FeedbackBanner
                      type="info"
                      message={
                        availabilityQuery.data?.closureReason ||
                        'No bookable time slots remain for this date. Please select another day.'
                      }
                    />
                  ) : (
                    <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
                      {availableSlots.map((slot) => {
                        const active = startTime === slot.startTime;
                        return (
                          <button
                            key={slot.startTime}
                            type="button"
                            onClick={() => {
                              setStartTime(slot.startTime);
                              setStep(6);
                            }}
                            className={cn(
                              'flex flex-col items-center rounded-xl border px-3 py-2.5 text-center transition-colors',
                              active
                                ? 'border-champagne bg-champagne text-[#08090D]'
                                : 'border-line bg-canvas text-ink hover:border-champagne',
                            )}
                          >
                            <span className="text-sm font-semibold">{slot.startTime}</span>
                            <span className="text-[10px] opacity-75">
                              {slot.availableWorkers.length} stylist
                              {slot.availableWorkers.length > 1 ? 's' : ''}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* STEP 6 & 7: Review & Confirm */}
              {step === 6 && (
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <h2 className="font-heading text-xl font-semibold text-ink">
                      Step 6 · Review &amp; Confirm Appointment
                    </h2>
                    <Button variant="ghost" size="sm" onClick={() => setStep(5)}>
                      <ArrowLeft className="h-4 w-4" />
                      Change Time
                    </Button>
                  </div>

                  <div className="grid gap-4 rounded-2xl border border-line bg-elevated p-5 text-sm sm:grid-cols-2">
                    <div>
                      <p className="text-xs text-ink-muted">Salon &amp; Address</p>
                      <p className="font-semibold text-ink">{selectedSalon?.name}</p>
                      <p className="text-xs text-ink-muted">
                        {selectedSalon?.address}, {selectedSalon?.city}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-ink-muted">Service &amp; Price</p>
                      <p className="font-semibold text-ink">{selectedService?.name}</p>
                      <p className="text-xs font-semibold text-accent-ink">
                        {formatINR(selectedService?.price)} ·{' '}
                        {selectedService?.durationMinutes} min
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-ink-muted">Assigned Stylist</p>
                      <p className="font-semibold text-ink">
                        {selectedWorker?.user?.name ||
                          selectedSlot?.availableWorkers[0]?.name ||
                          'Any Available Stylist'}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-ink-muted">Date &amp; Time (IST)</p>
                      <p className="font-semibold text-ink">
                        {formatLocalYyyyMmDd(bookingDate)} · {startTime}
                        {selectedSlot ? ` – ${selectedSlot.endTime}` : ''} IST
                      </p>
                    </div>
                  </div>

                  <div className="rounded-xl border border-champagne/30 bg-champagne/10 p-4 text-xs leading-relaxed text-accent-ink">
                    <p className="font-semibold">Cancellation Policy</p>
                    <p className="mt-1">
                      {selectedSalon?.cancellationPolicy ||
                        `Free cancellation up to ${selectedSalon?.cancellationWindowMinutes ?? 120} minutes before the scheduled start time.`}
                    </p>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium text-ink">
                      Notes for Stylist (Optional)
                    </label>
                    <Textarea
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Any styling preferences, allergies, or arrival notes..."
                      className="min-h-[85px]"
                    />
                  </div>

                  {!user ? (
                    <div className="rounded-2xl border border-line bg-elevated p-5 text-center">
                      <p className="font-semibold text-ink">
                        Sign in as a Customer to Confirm Booking
                      </p>
                      <p className="mt-1 text-xs text-ink-muted">
                        Your appointment selection will remain ready once signed in.
                      </p>
                      <div className="mt-4 flex justify-center gap-3">
                        <Link href="/login">
                          <Button>Sign In</Button>
                        </Link>
                        <Link href="/register">
                          <Button variant="outline">Create Customer Account</Button>
                        </Link>
                      </div>
                    </div>
                  ) : user.role !== UserRole.CUSTOMER ? (
                    <FeedbackBanner
                      type="info"
                      message="Only Customer accounts can book appointments. Sign in with a customer account to submit this booking."
                    />
                  ) : (
                    <Button
                      type="button"
                      size="lg"
                      className="w-full"
                      disabled={!startTime || confirmMutation.isPending}
                      onClick={() => confirmMutation.mutate()}
                    >
                      {confirmMutation.isPending ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Confirming Appointment...
                        </>
                      ) : (
                        <>
                          <CalendarCheck className="h-4 w-4" />
                          Confirm Appointment ({formatINR(selectedService?.price)})
                        </>
                      )}
                    </Button>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Sticky Summary Sidebar */}
        <div className="lg:col-span-4">
          <Card className="sticky top-24">
            <CardHeader>
              <CardTitle className="text-lg">Booking Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-champagne" />
                <div>
                  <p className="text-xs text-ink-muted">Salon</p>
                  <p className="font-medium text-ink">
                    {selectedSalon?.name || 'Not selected yet'}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Scissors className="mt-0.5 h-4 w-4 shrink-0 text-champagne" />
                <div>
                  <p className="text-xs text-ink-muted">Service</p>
                  <p className="font-medium text-ink">
                    {selectedService?.name || 'Not selected yet'}
                  </p>
                  {selectedService && (
                    <p className="text-xs text-accent-ink">
                      {formatINR(selectedService.price)} · {selectedService.durationMinutes} min
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <User className="mt-0.5 h-4 w-4 shrink-0 text-champagne" />
                <div>
                  <p className="text-xs text-ink-muted">Stylist</p>
                  <p className="font-medium text-ink">
                    {selectedWorker?.user?.name || 'Any Available Stylist'}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-champagne" />
                <div>
                  <p className="text-xs text-ink-muted">Date &amp; Time</p>
                  <p className="font-medium text-ink">
                    {formatLocalYyyyMmDd(bookingDate)}
                    {startTime ? ` · ${startTime} IST` : ''}
                  </p>
                </div>
              </div>

              {(initialStyleName || initialHairstyleId) && (
                <div className="rounded-xl border border-champagne/30 bg-champagne/10 p-3 text-xs">
                  <p className="text-ink-muted">Selected AI Style Reference</p>
                  <p className="font-semibold text-accent-ink">
                    {initialStyleName || initialHairstyleId}
                  </p>
                </div>
              )}

              <div className="border-t border-line pt-3 text-xs text-ink-muted flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-champagne" />
                Timezone: Asia/Kolkata (IST) · Status starts PENDING
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </main>
  );
}

export default function BookPage() {
  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <Navbar />
      <Suspense
        fallback={
          <div className="mx-auto w-full max-w-5xl flex-1 px-4 pt-28">
            <Skeleton className="h-96 rounded-3xl" />
          </div>
        }
      >
        <BookingWorkflowContent />
      </Suspense>
      <Footer />
    </div>
  );
}
