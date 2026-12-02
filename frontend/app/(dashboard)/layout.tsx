
import AuthGuard from "@/components/auth/auth-guard";
import DashboardSidebar from "@/components/layout/dashboard-sidebar";

export default function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <AuthGuard>
      <div className="min-h-screen bg-background lg:flex">

        <DashboardSidebar />

        <main className="min-w-0 flex-1">
          {children}
        </main>

      </div>
    </AuthGuard>
  );
}
