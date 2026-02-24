import { Skeleton } from "@/components/ui/skeleton";

/**
 * Placeholder exibido enquanto o shell do dashboard carrega (client-only).
 * Mantém o layout para evitar CLS.
 */
export function DashboardShellSkeleton() {
	return (
		<div className="flex h-screen w-full">
			{/* Sidebar placeholder */}
			<div className="hidden lg:flex w-64 shrink-0 flex-col border-r bg-sidebar">
				<div className="flex h-12 items-center px-4 border-b">
					<Skeleton className="h-8 w-24" />
				</div>
				<div className="flex-1 p-4 space-y-3">
					<Skeleton className="h-8 w-full" />
					<Skeleton className="h-8 w-full" />
					<Skeleton className="h-8 w-3/4" />
				</div>
			</div>
			{/* Main content placeholder */}
			<div className="flex flex-1 flex-col min-w-0">
				<div className="flex h-12 items-center gap-2 border-b px-4">
					<Skeleton className="h-8 w-8" />
					<div className="ml-auto flex gap-2">
						<Skeleton className="h-8 w-8" />
						<Skeleton className="h-8 w-8" />
					</div>
				</div>
				<div className="flex-1 p-4 md:p-6 lg:p-8">
					<Skeleton className="h-8 w-48 mb-4" />
					<div className="space-y-3">
						<Skeleton className="h-16 w-full" />
						<Skeleton className="h-16 w-full" />
					</div>
				</div>
			</div>
		</div>
	);
}
