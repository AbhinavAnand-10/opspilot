'use client';

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="auth">
      <section className="auth-card" role="alert">
        <h1>Something went wrong</h1>
        <p className="muted">We couldn&apos;t load this page. Your data is safe. Try again in a moment.</p>
        <button className="btn pri lg" onClick={reset}>Try again</button>
      </section>
    </main>
  );
}
