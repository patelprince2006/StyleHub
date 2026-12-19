'use client';

import { AIChatDto, AIChatMessageDto, ProductDto, UserRole } from '@stylehub/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Bot,
  CalendarCheck,
  Loader2,
  MessageSquarePlus,
  Send,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  Star,
  Trash2,
} from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { AiStudioSubnav } from '@/components/ai/AiStudioSubnav';
import { Footer } from '@/components/layout/footer';
import { Navbar } from '@/components/layout/navbar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { FeedbackBanner } from '@/components/ui/toast-banner';
import { apiClient, ApiClientError } from '@/lib/api-client';
import { cn, formatINR } from '@/lib/utils';
import { useAuth } from '@/providers/auth-provider';
import { useToast } from '@/providers/toast-provider';

const SUGGESTED_QUESTIONS = [
  'Which hairstyle suits my oval face shape?',
  'Suggest a product for styling my textured crop',
  'How often should I get a haircut?',
  'Which hairstyle requires less maintenance?',
  'Which nearby salon provides a Mid Fade?',
];

export default function AiAssistantPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [inputMsg, setInputMsg] = useState('');
  const [localMessages, setLocalMessages] = useState<AIChatMessageDto[]>([]);
  const [inspectProduct, setInspectProduct] = useState<ProductDto | null>(null);
  const [cartOpen, setCartOpen] = useState(false);

  const chatsQuery = useQuery({
    queryKey: ['ai-chats'],
    queryFn: async () => (await apiClient.ai.listChats()).data,
    enabled: Boolean(user),
  });

  const cartQuery = useQuery({
    queryKey: ['product-cart'],
    queryFn: async () => (await apiClient.products.getCart()).data,
    enabled: Boolean(user && user.role === UserRole.CUSTOMER),
  });

  const loadChat = async (chatId: string) => {
    setActiveChatId(chatId);
    const res = await apiClient.ai.getChat(chatId);
    setLocalMessages(res.data.messages ?? []);
  };

  const sendMessageMutation = useMutation({
    mutationFn: (text: string) =>
      apiClient.ai.chat({
        chatId: activeChatId,
        message: text,
      }),
    onMutate: (text) => {
      const tempUserMsg: AIChatMessageDto = {
        id: `temp-${Date.now()}`,
        chatId: activeChatId || 'new',
        role: 'USER',
        content: text,
        createdAt: new Date().toISOString(),
      };
      setLocalMessages((prev) => [...prev, tempUserMsg]);
      setInputMsg('');
    },
    onSuccess: async (res) => {
      setActiveChatId(res.data.chatId);
      setLocalMessages((prev) => [...prev, res.data.message]);
      await queryClient.invalidateQueries({ queryKey: ['ai-chats'] });
    },
    onError: (err) => {
      toast({
        variant: 'error',
        title: 'Assistant Error',
        message:
          err instanceof ApiClientError
            ? err.message
            : 'Please sign in to chat with StyleHub AI Assistant.',
      });
    },
  });

  const deleteChatMutation = useMutation({
    mutationFn: (chatId: string) => apiClient.ai.deleteChat(chatId),
    onSuccess: async (_, deletedId) => {
      if (activeChatId === deletedId) {
        setActiveChatId(null);
        setLocalMessages([]);
      }
      await queryClient.invalidateQueries({ queryKey: ['ai-chats'] });
    },
  });

  const addToCartMutation = useMutation({
    mutationFn: (productId: string) => apiClient.products.addToCart({ productId, quantity: 1 }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['product-cart'] });
      toast({
        variant: 'success',
        title: 'Added to Cart',
        message: 'Product added to your StyleHub shopping bag.',
      });
    },
    onError: (err) => {
      toast({
        variant: 'error',
        title: 'Cart Action Failed',
        message: err instanceof ApiClientError ? err.message : 'Sign in as a Customer to shop.',
      });
    },
  });

  const buyNowMutation = useMutation({
    mutationFn: (productId: string) => apiClient.products.buyNow({ productId, quantity: 1 }),
    onSuccess: async (res) => {
      await queryClient.invalidateQueries({ queryKey: ['products-preview'] });
      toast({
        variant: 'success',
        title: 'Order Confirmed',
        message: `Order ${res.data.orderCode} confirmed (${formatINR(res.data.totalAmount)}).`,
      });
      setInspectProduct(null);
    },
    onError: (err) => {
      toast({
        variant: 'error',
        title: 'Purchase Failed',
        message: err instanceof ApiClientError ? err.message : 'Unable to complete purchase.',
      });
    },
  });

  const checkoutMutation = useMutation({
    mutationFn: () => apiClient.products.checkoutCart(),
    onSuccess: async (res) => {
      await queryClient.invalidateQueries({ queryKey: ['product-cart'] });
      toast({
        variant: 'success',
        title: 'Cart Order Confirmed',
        message: `Order ${res.data.orderCode} placed cleanly.`,
      });
      setCartOpen(false);
    },
  });

  const chats: AIChatDto[] = chatsQuery.data ?? [];
  const cartItems = cartQuery.data ?? [];
  const cartTotal = cartItems.reduce((sum, item) => sum + item.product.price * item.quantity, 0);

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <Navbar />

      <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 px-4 pb-20 pt-28 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Badge variant="bronze" className="mb-2">
              <Bot className="h-3.5 w-3.5" />
              StyleHub AI Assistant
            </Badge>
            <h1 className="font-heading text-3xl font-semibold text-ink sm:text-4xl">
              Personal Haircare &amp; Styling Advisor
            </h1>
            <p className="mt-1 text-sm text-ink-muted">
              Ask styling, maintenance, product, or nearby salon questions grounded strictly in verified StyleHub salons and stocked formulations.
            </p>
          </div>

          {user?.role === UserRole.CUSTOMER && (
            <Button variant="outline" onClick={() => setCartOpen(true)}>
              <ShoppingCart className="h-4 w-4 text-champagne" />
              Cart ({cartItems.reduce((n, i) => n + i.quantity, 0)})
            </Button>
          )}
        </div>

        <AiStudioSubnav />

        {!user ? (
          <FeedbackBanner
            type="info"
            message="Sign in to start conversations with StyleHub AI Assistant, keep chat history, and shop recommended products."
          />
        ) : (
          <div className="grid gap-6 lg:grid-cols-12">
            {/* History Sidebar */}
            <Card className="lg:col-span-4">
              <CardHeader className="flex flex-row items-center justify-between pb-3">
                <CardTitle className="text-base">Conversations</CardTitle>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setActiveChatId(null);
                    setLocalMessages([]);
                  }}
                >
                  <MessageSquarePlus className="h-3.5 w-3.5" />
                  New Chat
                </Button>
              </CardHeader>
              <CardContent className="space-y-2">
                {chats.length === 0 ? (
                  <p className="py-6 text-center text-xs text-ink-muted">
                    Ask a question to save your first conversation.
                  </p>
                ) : (
                  chats.map((c) => (
                    <div
                      key={c.id}
                      className={cn(
                        'flex items-center justify-between gap-2 rounded-xl border p-2.5 text-xs transition-colors',
                        activeChatId === c.id
                          ? 'border-champagne bg-champagne/10 text-ink'
                          : 'border-line bg-elevated text-ink-muted hover:text-ink',
                      )}
                    >
                      <button
                        type="button"
                        onClick={() => loadChat(c.id)}
                        className="min-w-0 flex-1 truncate text-left font-medium"
                      >
                        {c.conversationTitle}
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteChatMutation.mutate(c.id)}
                        className="shrink-0 text-ink-muted hover:text-rose-500"
                        aria-label="Delete conversation"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))
                )}

                <div className="border-t border-line pt-4">
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-accent-ink">
                    Suggested Prompts
                  </p>
                  <div className="flex flex-col gap-1.5">
                    {SUGGESTED_QUESTIONS.map((q) => (
                      <button
                        key={q}
                        type="button"
                        disabled={sendMessageMutation.isPending}
                        onClick={() => sendMessageMutation.mutate(q)}
                        className="rounded-xl border border-line bg-surface px-3 py-2 text-left text-xs text-ink-muted transition-colors hover:border-champagne/50 hover:text-ink"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Chat Panel */}
            <Card className="flex min-h-[560px] flex-col justify-between lg:col-span-8">
              <CardHeader className="border-b border-line pb-4">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Sparkles className="h-4 w-4 text-champagne" />
                  StyleHub AI Assistant
                </CardTitle>
                <CardDescription>
                  Cosmetic styling &amp; verified marketplace guidance only — medical scalp questions are directed to licensed dermatologists.
                </CardDescription>
              </CardHeader>

              <CardContent className="flex-1 space-y-5 overflow-y-auto py-5 max-h-[520px]">
                {localMessages.length === 0 ? (
                  <div className="flex h-full flex-col items-center justify-center py-12 text-center">
                    <Bot className="h-10 w-10 text-champagne" />
                    <p className="mt-3 font-heading text-lg font-semibold text-ink">
                      How can I help with your look today?
                    </p>
                    <p className="mt-1 max-w-md text-xs text-ink-muted">
                      Ask about face shapes, trim intervals, matte clays or argan oils, or nearby salons offering your next cut.
                    </p>
                  </div>
                ) : (
                  localMessages.map((msg) => (
                    <div
                      key={msg.id}
                      className={cn(
                        'space-y-3',
                        msg.role === 'USER' ? 'flex flex-col items-end' : 'flex flex-col items-start',
                      )}
                    >
                      <div
                        className={cn(
                          'max-w-[88%] whitespace-pre-line rounded-2xl px-4 py-3 text-sm leading-relaxed',
                          msg.role === 'USER'
                            ? 'bg-champagne text-[#08090D]'
                            : 'border border-line bg-elevated text-ink',
                        )}
                      >
                        {msg.content}
                      </div>

                      {/* Real Matched Products from Database */}
                      {msg.recommendedProducts && msg.recommendedProducts.length > 0 && (
                        <div className="w-full space-y-2">
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-accent-ink">
                            Verified Stocked Products
                          </p>
                          <div className="grid gap-3 sm:grid-cols-2">
                            {msg.recommendedProducts.map((p) => (
                              <div
                                key={p.id}
                                className="flex flex-col justify-between gap-2 rounded-2xl border border-line bg-surface p-3"
                              >
                                <div className="flex gap-3">
                                  <img
                                    src={p.image}
                                    alt={p.name}
                                    className="h-14 w-14 shrink-0 rounded-xl object-cover"
                                  />
                                  <div className="min-w-0 flex-1">
                                    <p className="truncate text-sm font-semibold text-ink">
                                      {p.name}
                                    </p>
                                    <p className="text-xs text-ink-muted">
                                      {p.brand} · {p.stock} in stock
                                    </p>
                                    <p className="text-xs font-bold text-accent-ink">
                                      {formatINR(p.price)} · ★ {p.rating.toFixed(1)}
                                    </p>
                                  </div>
                                </div>
                                <div className="flex flex-wrap gap-1.5">
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => setInspectProduct(p)}
                                  >
                                    View Product
                                  </Button>
                                  {user.role === UserRole.CUSTOMER && (
                                    <>
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        disabled={p.stock <= 0}
                                        onClick={() => addToCartMutation.mutate(p.id)}
                                      >
                                        <ShoppingBag className="h-3 w-3" />
                                        Add to Cart
                                      </Button>
                                      <Button
                                        size="sm"
                                        disabled={p.stock <= 0 || buyNowMutation.isPending}
                                        onClick={() => buyNowMutation.mutate(p.id)}
                                      >
                                        Buy Now
                                      </Button>
                                    </>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Real Matched Salons */}
                      {msg.recommendedSalons && msg.recommendedSalons.length > 0 && (
                        <div className="w-full space-y-2">
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-accent-ink">
                            Verified Salons Matching Your Query
                          </p>
                          <div className="grid gap-3 sm:grid-cols-2">
                            {msg.recommendedSalons.map((s) => (
                              <div
                                key={s.salonId}
                                className="flex items-center justify-between gap-2 rounded-2xl border border-line bg-surface p-3 text-xs"
                              >
                                <div>
                                  <p className="font-semibold text-ink">{s.salonName}</p>
                                  <p className="text-ink-muted">
                                    {s.city} · {s.matchingService.name} ({formatINR(s.matchingService.price)})
                                  </p>
                                </div>
                                <Link
                                  href={`/book?salonId=${encodeURIComponent(s.salonId)}&serviceId=${encodeURIComponent(s.matchingService.id)}`}
                                >
                                  <Button size="sm">
                                    <CalendarCheck className="h-3 w-3" />
                                    Book
                                  </Button>
                                </Link>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </CardContent>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!inputMsg.trim() || sendMessageMutation.isPending) return;
                  sendMessageMutation.mutate(inputMsg.trim());
                }}
                className="flex items-center gap-2 border-t border-line p-4"
              >
                <Input
                  value={inputMsg}
                  onChange={(e) => setInputMsg(e.target.value)}
                  placeholder="Ask about hairstyles, maintenance, products, or salons..."
                />
                <Button
                  type="submit"
                  disabled={!inputMsg.trim() || sendMessageMutation.isPending}
                >
                  {sendMessageMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                </Button>
              </form>
            </Card>
          </div>
        )}
      </main>

      {/* Product Detail Modal */}
      <Dialog open={Boolean(inspectProduct)} onOpenChange={(o) => !o && setInspectProduct(null)}>
        <DialogContent>
          {inspectProduct && (
            <>
              <DialogHeader>
                <DialogTitle>{inspectProduct.name}</DialogTitle>
                <DialogDescription>
                  {inspectProduct.brand} · {inspectProduct.category}
                  {inspectProduct.volume ? ` · ${inspectProduct.volume}` : ''}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <img
                  src={inspectProduct.image}
                  alt={inspectProduct.name}
                  className="h-52 w-full rounded-2xl object-cover"
                />
                <div className="flex items-center justify-between text-sm">
                  <span className="text-xl font-bold text-accent-ink">
                    {formatINR(inspectProduct.price)}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs text-ink-muted">
                    <Star className="h-3.5 w-3.5 fill-champagne text-champagne" />
                    {inspectProduct.rating.toFixed(1)} · Stock: {inspectProduct.stock}
                  </span>
                </div>
                <p className="text-sm leading-relaxed text-ink-muted">
                  {inspectProduct.description}
                </p>
                {inspectProduct.salon && (
                  <p className="text-xs text-ink-muted">
                    Fulfilled by verified salon:{' '}
                    <span className="font-semibold text-ink">{inspectProduct.salon.name}</span>
                  </p>
                )}
                {user?.role === UserRole.CUSTOMER && (
                  <div className="grid grid-cols-2 gap-3 pt-2">
                    <Button
                      variant="outline"
                      disabled={inspectProduct.stock <= 0}
                      onClick={() => addToCartMutation.mutate(inspectProduct.id)}
                    >
                      Add to Cart
                    </Button>
                    <Button
                      disabled={inspectProduct.stock <= 0 || buyNowMutation.isPending}
                      onClick={() => buyNowMutation.mutate(inspectProduct.id)}
                    >
                      Buy Now
                    </Button>
                  </div>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Shopping Cart Modal */}
      <Dialog open={cartOpen} onOpenChange={setCartOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Your StyleHub Product Cart</DialogTitle>
            <DialogDescription>
              Verified haircare products from partner salons.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {cartItems.length === 0 ? (
              <p className="py-6 text-center text-sm text-ink-muted">Your cart is empty.</p>
            ) : (
              <>
                <div className="divide-y divide-line">
                  {cartItems.map((item) => (
                    <div key={item.id} className="flex items-center justify-between py-3 text-sm">
                      <div>
                        <p className="font-medium text-ink">{item.product.name}</p>
                        <p className="text-xs text-ink-muted">
                          Qty: {item.quantity} · {formatINR(item.product.price)} each
                        </p>
                      </div>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={async () => {
                          await apiClient.products.removeCartItem(item.id);
                          await queryClient.invalidateQueries({ queryKey: ['product-cart'] });
                        }}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-rose-500" />
                      </Button>
                    </div>
                  ))}
                </div>
                <div className="flex items-center justify-between border-t border-line pt-3 text-base font-semibold">
                  <span>Total</span>
                  <span className="text-accent-ink">{formatINR(cartTotal)}</span>
                </div>
                <Button
                  className="w-full"
                  disabled={checkoutMutation.isPending}
                  onClick={() => checkoutMutation.mutate()}
                >
                  {checkoutMutation.isPending ? 'Placing Order...' : 'Checkout & Confirm Order'}
                </Button>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <Footer />
    </div>
  );
}
