import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth/config";
import { getCurrentCompany } from "@/lib/auth/company";
import { canManageUsers } from "@/lib/auth/permissions";

export default async function SettingsUsersPage() {
	const session = await auth.api.getSession({ headers: await headers() });
	if (!session?.user) redirect("/login");

	const companyContext = await getCurrentCompany(session.user.id);
	if (!companyContext) redirect("/dashboard");

	if (!canManageUsers(companyContext.role)) redirect("/dashboard");

	redirect("/pagadores");
}
