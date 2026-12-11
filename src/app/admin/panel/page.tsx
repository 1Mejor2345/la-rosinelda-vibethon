import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getDashboardData } from "@/lib/dashboard";
import { AccessDeniedView } from "@/components/AccessDeniedView";
import { DashboardClient } from "@/components/DashboardClient";

export const dynamic = "force-dynamic";

export default async function AdminPanelPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.role !== "admin") return <AccessDeniedView user={session} section="Panel de gestión" />;
  return <DashboardClient user={session} initialData={await getDashboardData()} />;
}
