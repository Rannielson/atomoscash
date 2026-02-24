import { type NextRequest, NextResponse } from "next/server";

const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK_DATA === "true";

// Rotas protegidas que requerem autenticação
const PROTECTED_ROUTES = [
	"/ajustes",
	"/anotacoes",
	"/calendario",
	"/cartoes",
	"/categorias",
	"/contas",
	"/dashboard",
	"/insights",
	"/lancamentos",
	"/orcamentos",
	"/pagadores",
	"/super-admin",
	"/settings",
];

// Rotas públicas (não requerem autenticação)
const PUBLIC_AUTH_ROUTES = ["/login", "/signup"];

export default async function proxy(request: NextRequest) {
	const { pathname } = request.nextUrl;

	if (USE_MOCK) {
		return NextResponse.next();
	}

	const { auth } = await import("@/lib/auth/config");

	// Multi-domain: block all routes except landing on public domain
	// Normalize PUBLIC_DOMAIN: strip protocol and port if provided
	const publicDomain = process.env.PUBLIC_DOMAIN?.replace(
		/^https?:\/\//,
		"",
	).replace(/:\d+$/, "");
	const hostname = request.headers.get("host")?.replace(/:\d+$/, "");

	if (publicDomain && hostname === publicDomain) {
		if (pathname !== "/") {
			return NextResponse.redirect(new URL("/", request.url));
		}
		return NextResponse.next();
	}

	// Validate actual session, not just cookie existence
	const session = await auth.api.getSession({
		headers: request.headers,
	});

	const isAuthenticated = !!session?.user;

	// Redirect authenticated users away from login/signup pages
	if (isAuthenticated && PUBLIC_AUTH_ROUTES.includes(pathname)) {
		const isSuperAdmin = (session.user as { isSuperAdmin?: boolean })
			?.isSuperAdmin;
		return NextResponse.redirect(
			new URL(isSuperAdmin ? "/super-admin" : "/dashboard", request.url),
		);
	}

	// Redirect unauthenticated users trying to access protected routes
	const isProtectedRoute = PROTECTED_ROUTES.some((route) =>
		pathname.startsWith(route),
	);

	if (!isAuthenticated && isProtectedRoute) {
		return NextResponse.redirect(new URL("/login", request.url));
	}

	// Super Admin: apenas usuários com isSuperAdmin podem acessar
	if (isAuthenticated && pathname.startsWith("/super-admin")) {
		const isSuperAdmin = (session.user as { isSuperAdmin?: boolean })
			?.isSuperAdmin;
		if (!isSuperAdmin && !USE_MOCK) {
			return NextResponse.redirect(new URL("/dashboard", request.url));
		}
	}

	// Super admin não vê dashboard: redireciona para gerenciador de empresas
	if (
		isAuthenticated &&
		pathname.startsWith("/dashboard") &&
		(session.user as { isSuperAdmin?: boolean })?.isSuperAdmin
	) {
		return NextResponse.redirect(new URL("/super-admin", request.url));
	}

	return NextResponse.next();
}

export const config = {
	// Apply middleware to protected and auth routes
	matcher: [
		"/",
		"/super-admin/:path*",
		"/ajustes/:path*",
		"/anotacoes/:path*",
		"/calendario/:path*",
		"/cartoes/:path*",
		"/categorias/:path*",
		"/contas/:path*",
		"/dashboard/:path*",
		"/insights/:path*",
		"/lancamentos/:path*",
		"/orcamentos/:path*",
		"/pagadores/:path*",
		"/settings/:path*",
		"/login",
		"/signup",
	],
};
