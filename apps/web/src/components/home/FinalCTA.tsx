import Link from 'next/link';

export function FinalCTA() {
  return (
    <section className="bg-black text-white">
      <div className="home-wrap flex flex-wrap items-center justify-between gap-7 border-b border-white/20 py-14">
        <h2 className="section-title">Transform your<br />hair today.</h2>
        <div className="flex flex-wrap items-center gap-x-8 gap-y-2">
          <Link className="home-action" href="/book">Book an appointment</Link>
          <Link className="home-shortcut" href="/salons">Find a salon</Link>
          <Link className="home-shortcut" href="/register?role=SALON_OWNER">Register your salon</Link>
        </div>
      </div>
    </section>
  );
}
