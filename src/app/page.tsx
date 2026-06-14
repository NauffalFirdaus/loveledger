import Link from "next/link";

export default function HomePage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <section className="max-w-2xl rounded-3xl bg-white p-8 text-center shadow-sm">
        <p className="mb-3 text-sm font-semibold uppercase tracking-wide text-orange-700">
          Personal Wedding Workspace
        </p>
        <h1 className="text-4xl font-bold text-gray-950 sm:text-5xl">
          Plan your wedding in one calm dashboard.
        </h1>
        <p className="mt-4 text-gray-600">
          Track your checklist, budget, notes, and files from one mobile-first app.
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link
            href="/register"
            className="rounded-full bg-orange-900 px-5 py-3 font-semibold text-white hover:bg-orange-800"
          >
            Create account
          </Link>
          <Link
            href="/login"
            className="rounded-full bg-orange-100 px-5 py-3 font-semibold text-orange-900 hover:bg-orange-200"
          >
            Login
          </Link>
        </div>
      </section>
    </main>
  );
}
