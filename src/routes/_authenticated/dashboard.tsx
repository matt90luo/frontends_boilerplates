import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/_authenticated/dashboard')({
  component: DashboardPage,
});

function DashboardPage() {
  return (
    <main className="flex min-h-svh items-center justify-center">
      <h1 className="text-2xl font-bold">Dashboard</h1>
    </main>
  );
}
