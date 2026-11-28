import Link from "next/link";
import NavBar from "@/components/NavBar";
import Footer from "@/components/Footer";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col bg-surface">
      <NavBar />
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center px-4 py-28 text-center">
        <p className="text-sm font-bold uppercase tracking-widest text-brand">
          404
        </p>
        <h1 className="mt-2 text-3xl font-black tracking-tight text-white sm:text-4xl">
          Title Not Found
        </h1>
        <p className="mt-3 text-sm text-zinc-400">
          The page or movie you requested could not be found.
        </p>
        <Link
          href="/"
          className="mt-6 rounded-md bg-brand px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-hover"
        >
          Back to Home
        </Link>
      </main>
      <Footer />
    </div>
  );
}
