'use client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { useAuth } from '@/providers/auth-provider';
import { Card, CardContent, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

type Checkout = new (options: Record<string, unknown>) => { open: () => void };
async function purchase(plan: string, product = false) {
  const browser = window as Window & { Razorpay?: Checkout };
  if (!browser.Razorpay)
    await new Promise<void>((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => resolve();
      script.onerror = () => reject(new Error('Unable to load checkout'));
      document.head.appendChild(script);
    });
  if (!browser.Razorpay) throw new Error('Unable to initialize checkout');
  const { id, ...order } = (
    await (product ? apiClient.productPayment(plan) : apiClient.orderPlan(plan))
  ).data;
  const Razorpay = browser.Razorpay;
  const proof = await new Promise((resolve, reject) =>
    new Razorpay({
      ...order,
      name: 'StyleHub',
      handler: resolve,
      modal: {
        ondismiss: () => reject(new Error('Checkout closed. Payment is unconfirmed.')),
      },
    }).open(),
  );
  const result = await (product
    ? apiClient.verifyProduct(id, proof)
    : apiClient.verifyPlan(id, proof));
  if (!result.data.verified) throw new Error('Waiting for payment verification');
}
const date = (s: string) => new Date(s).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata' });
export function Memberships({ id }: { id?: string }) {
  const { user } = useAuth();
  const owner = user?.role === 'SALON_OWNER';
  const cache = useQueryClient();
  const key = ['memberships', user?.id];
  const plans = useQuery({
    queryKey: [...key, id],
    enabled: !!id,
    queryFn: async () => (await apiClient.plans(id!)).data,
  });
  const mine = useQuery({
    queryKey: [...key, 'history'],
    enabled: !id,
    queryFn: async () => (await apiClient.minePlans()).data,
    staleTime: 0,
  });
  const services = useQuery({
    queryKey: ['membership-services', id],
    enabled: !!id && owner,
    queryFn: async () => (await apiClient.services.listBySalon(id!)).data,
  });
  const m = useMutation({
    mutationFn: (fn: () => Promise<unknown>) => fn(),
    onSuccess: () =>
      Promise.all(
        [key, ['my-bookings'], ['rewards']].map((queryKey) =>
          cache.invalidateQueries({ queryKey }),
        ),
      ),
  });
  const q = id ? plans : mine;
  if (q.isPending) return <p>Loading memberships...</p>;
  if (q.isError) return <Button onClick={() => q.refetch()}>Retry memberships</Button>;
  const paid = plans.data?.members ?? [];
  return (
    <Card className="mb-6">
      <CardContent className="space-y-5 pt-6">
        <CardTitle>{id ? 'Membership plans' : 'My memberships'}</CardTitle>
        {m.isError ? (
          <p role="alert">{m.error.message}</p>
        ) : (
          m.isSuccess && <p role="status">Saved</p>
        )}
        {plans.data && !plans.data.enabled && (
          <p>Checkout is unavailable until Razorpay is configured.</p>
        )}
        {owner && id && (
          <details>
            <summary className="cursor-pointer text-champagne">Create a plan</summary>
            <form
              className="mt-4 grid gap-4 sm:grid-cols-2"
              onSubmit={(e) => {
                e.preventDefault();
                const form = e.currentTarget;
                const d = new FormData(form);
                m.mutate(
                  () =>
                    apiClient.createPlan(id, {
                      name: d.get('name'),
                      pricePaise: Math.round(Number(d.get('price')) * 100),
                      credits: Number(d.get('credits')),
                      validityDays: Number(d.get('days')),
                      discountPercent: Number(d.get('discount')),
                      services: d.getAll('services'),
                    }),
                  { onSuccess: () => form.reset() },
                );
              }}
            >
              <label>
                Plan name
                <Input name="name" required minLength={2} maxLength={64} />
              </label>
              <label>
                Price (INR)
                <Input type="number" name="price" required min={1} step="0.01" />
              </label>
              <label>
                Validity in days
                <Input name="days" type="number" min={1} max={730} required />
              </label>
              <label>
                Included visits
                <Input name="credits" type="number" min={1} max={500} required />
              </label>
              <label>
                Discount after credits (%)
                <Input name="discount" type="number" min={0} max={99} defaultValue={0} required />
              </label>
              <fieldset>
                <legend>Included services</legend>
                {services.isError
                  ? 'Could not load services'
                  : services.data?.length
                    ? services.data.map((s) => (
                        <label className="block" key={s.id}>
                          <input type="checkbox" name="services" value={s.id} /> {s.name}
                        </label>
                      ))
                    : 'Add an active service first.'}
              </fieldset>
              <Button disabled={m.isPending || !services.data?.length}>Publish plan</Button>
            </form>
          </details>
        )}
        {plans.data && !plans.data.plans.length && <p>No plans available.</p>}
        {plans.data?.plans.map((p) => (
          <section className="space-y-2 rounded-xl bg-elevated p-4" key={p.id}>
            <h3 className="text-xl text-champagne">
              {p.name} | INR {p.pricePaise / 100}
            </h3>
            <p>
              {p.credits} visits over {p.validityDays} days for{' '}
              {p.services.map((s) => s.name).join(', ')}. Then {p.discountPercent}% off those
              services.
            </p>
            {owner ? (
              <Button
                disabled={m.isPending}
                onClick={() => m.mutate(() => apiClient.togglePlan(p.id, !p.active))}
              >
                {p.active ? 'Deactivate' : 'Activate'}
              </Button>
            ) : (
              <Button
                disabled={!plans.data.enabled || m.isPending}
                onClick={() => m.mutate(() => purchase(p.id))}
              >
                Buy or renew
              </Button>
            )}
          </section>
        ))}
        {owner && (
          <section>
            <h3>
              Captured memberships | INR{' '}
              {paid.reduce((n, p) => n + (p.status === 'SUSPENDED' ? 0 : p.plan.pricePaise), 0) /
                100}{' '}
              excluding suspended terms
            </h3>
            {paid.map((p) => (
              <p key={p.id}>
                {p.customer.name} | {p.plan.name} |{' '}
                {Date.parse(p.expiresAt) < Date.now() ? 'EXPIRED' : p.status} | {date(p.startsAt)}{' '}
                to {date(p.expiresAt)}
              </p>
            ))}
          </section>
        )}
        {mine.data && !mine.data.length && <p>No membership purchases.</p>}
        {mine.data?.map((p) => (
          <section key={p.id} className="space-y-2 border-t border-line py-3">
            <h3>
              {p.plan.salon.name} | {p.plan.name} | {p.status}
            </h3>
            {p.startsAt && p.expiresAt && (
              <p>
                {date(p.startsAt)} to {date(p.expiresAt)} | {p.remaining} credits left
              </p>
            )}
            {p.bookings.map((b) => (
              <Button
                key={b.id}
                disabled={m.isPending || (!p.remaining && !p.plan.discountPercent)}
                onClick={() => {
                  if (window.confirm('Apply this benefit to ' + b.serviceNameSnapshot + '?'))
                    m.mutate(() => apiClient.usePlan(p.id, b.id));
                }}
              >
                {p.remaining ? 'Use credit' : 'Apply discount'} | {b.serviceNameSnapshot}{' '}
                {date(b.startTimeUtc)}
              </Button>
            ))}
          </section>
        ))}
      </CardContent>
    </Card>
  );
}

function printInvoice(section: HTMLElement) {
  const frame = document.createElement('iframe');
  frame.title = 'Print product invoice';
  frame.style.cssText = 'position:fixed;left:-10000px;top:0;width:800px;height:900px';
  document.body.appendChild(frame);
  const doc = frame.contentDocument!;
  doc.title = 'StyleHub order invoice';
  const header = doc.createElement('h1');
  header.textContent = 'StyleHub | Product invoice';
  doc.body.appendChild(header);
  section.querySelectorAll('h3,p').forEach((el) => doc.body.appendChild(doc.importNode(el, true)));
  frame.contentWindow!.print();
  setTimeout(() => frame.remove(), 30000);
}

export function Orders() {
  const { user } = useAuth();
  const cache = useQueryClient();
  const key = ['orders', user?.id];
  const q = useQuery({
    queryKey: key,
    queryFn: async () => (await apiClient.products.myOrders()).data,
    staleTime: 0,
  });
  const change = useMutation({
    mutationFn: async ({ id, cancel }: { id: string; cancel?: boolean }) => {
      if (cancel) await apiClient.cancelProduct(id);
      else await purchase(id, true);
    },
    onSettled: () =>
      Promise.all(
        [key, ['rewards'], ['products-marketplace']].map((queryKey) =>
          cache.invalidateQueries({ queryKey }),
        ),
      ),
  });
  return (
    <Card>
      <CardContent className="space-y-4 pt-6">
        <CardTitle>My product orders</CardTitle>
        {q.isPending ? (
          'Loading orders...'
        ) : q.isError ? (
          <Button onClick={() => q.refetch()}>Retry orders</Button>
        ) : !q.data.length ? (
          'No product orders yet.'
        ) : (
          q.data.map((order) => (
            <section className="space-y-2 border-t border-line pt-4" key={order.id}>
              <h3>
                {order.orderCode} | {date(order.createdAt)}
              </h3>
              {order.items.map((i) => (
                <p key={i.id}>
                  {i.quantity} x {i.productNameSnapshot} at INR {i.unitPriceSnapshot.toFixed(2)}
                </p>
              ))}
              <p className="text-champagne">
                INR {order.totalAmount.toFixed(2)} |{' '}
                {order.status === 'CONFIRMED' && order.paidAt
                  ? 'Payment verified'
                  : order.status.replaceAll('_', ' ')}
              </p>
              {order.status === 'CONFIRMED' && (
                <Button
                  variant="outline"
                  onClick={(e) => printInvoice(e.currentTarget.closest('section')!)}
                >
                  Print invoice
                </Button>
              )}
              {order.status === 'AWAITING_PAYMENT' && (
                <div className="flex flex-wrap gap-3">
                  <Button
                    disabled={change.isPending}
                    onClick={() => change.mutate({ id: order.id })}
                  >
                    Pay with Razorpay
                  </Button>
                  {!order.gatewayOrderId && (
                    <Button
                      variant="outline"
                      disabled={change.isPending}
                      onClick={() => change.mutate({ id: order.id, cancel: true })}
                    >
                      Cancel order
                    </Button>
                  )}
                  <p className="w-full text-sm">
                    Once checkout opens, contact support for cancellations.
                  </p>
                </div>
              )}
              {change.isError && change.variables.id === order.id && (
                <p role="alert">{change.error.message}</p>
              )}
            </section>
          ))
        )}
      </CardContent>
    </Card>
  );
}
