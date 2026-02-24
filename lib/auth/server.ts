import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getMockUser, getMockUserSession } from "@/lib/auth/mock-server";
import { USE_MOCK_DATA } from "@/lib/mock/constants";

/**
 * Cached session fetch - deduplicates auth calls within a single request.
 * Layout + page calling getUser() will only hit auth once.
 * Em modo mock, retorna sessão fictícia sem acessar banco.
 */
const getSessionCached = cache(async () => {
	if (USE_MOCK_DATA) {
		return getMockUserSession();
	}
	const { auth } = await import("@/lib/auth/config");
	return auth.api.getSession({ headers: await headers() });
});

/**
 * Gets the current authenticated user
 * @returns User object
 * @throws Redirects to /login if user is not authenticated (exceto em modo mock)
 */
export async function getUser() {
	if (USE_MOCK_DATA) {
		return getMockUser();
	}
	const session = await getSessionCached();
	if (!session?.user) {
		redirect("/login");
	}
	return session.user;
}

/**
 * Gets the current authenticated user ID
 * @returns User ID string
 * @throws Redirects to /login if user is not authenticated (exceto em modo mock)
 */
export async function getUserId() {
	if (USE_MOCK_DATA) {
		return getMockUser().id;
	}
	const session = await getSessionCached();
	if (!session?.user) {
		redirect("/login");
	}
	return session.user.id;
}

/**
 * Gets the current authenticated session
 * @returns Full session object including user
 * @throws Redirects to /login if user is not authenticated (exceto em modo mock)
 */
export async function getUserSession() {
	if (USE_MOCK_DATA) {
		return getMockUserSession();
	}
	const session = await getSessionCached();
	if (!session?.user) {
		redirect("/login");
	}
	return session;
}

/**
 * Gets the current session without requiring authentication
 * @returns Session object or null if not authenticated
 * @note This function does not redirect if user is not authenticated
 */
export async function getOptionalUserSession() {
	return getSessionCached();
}
