import { LoginForm } from "./LoginForm";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <h1 className="mb-1 text-2xl font-bold">Welcome to PullUp</h1>
      <p className="mb-6 text-slate-600">Sign in to book a driveway or list your own.</p>
      <LoginForm next={next ?? "/search"} />
    </div>
  );
}
