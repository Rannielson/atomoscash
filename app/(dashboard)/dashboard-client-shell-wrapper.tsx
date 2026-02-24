"use client";

import { DashboardShellSkeleton } from "./dashboard-shell-skeleton";
import type { DashboardClientShellProps } from "./dashboard-client-shell";
import dynamic from "next/dynamic";

const DashboardClientShell = dynamic(
	() =>
		import("./dashboard-client-shell").then((m) => ({
			default: m.DashboardClientShell,
		})),
	{
		ssr: false,
		loading: () => <DashboardShellSkeleton />,
	},
);

/** Client wrapper que carrega DashboardClientShell com ssr:false (evita hydration mismatch do Radix) */
export function DashboardClientShellWrapper(props: DashboardClientShellProps) {
	return <DashboardClientShell {...props} />;
}
