import Link from "next/link";
import { AnimatedThemeToggler } from "@/components/animated-theme-toggler";
import { Logo } from "@/components/logo";
import { main_font } from "@/public/fonts/font_index";

export default function AuthLayout({
	children,
}: Readonly<{ children: React.ReactNode }>) {
	return (
		<div
			className={`${main_font.className} flex min-h-svh flex-col bg-background`}
		>
			<header className="flex items-center justify-between border-b px-6 py-4">
				<Link href="/" className="focus:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-md">
					<Logo variant="full" />
				</Link>
				<div className="flex items-center gap-2">
					<AnimatedThemeToggler />
					<Link
						href="/"
						className="text-sm font-medium text-muted-foreground underline-offset-4 transition-colors hover:text-foreground"
					>
						Voltar ao site
					</Link>
				</div>
			</header>

			<main className="flex flex-1 items-center justify-center px-6 py-8 md:py-12">
				{children}
			</main>
		</div>
	);
}
