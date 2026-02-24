"use client";

import dynamic from "next/dynamic";
import type { DashboardData } from "@/lib/dashboard/fetch-dashboard-data";
import type { WidgetPreferences } from "@/lib/dashboard/widgets/actions";

const DashboardGridEditable = dynamic(
	() =>
		import("./dashboard-grid-editable").then((m) => ({
			default: m.DashboardGridEditable,
		})),
	{ ssr: false },
);

type Props = {
	data: DashboardData;
	period: string;
	initialPreferences: WidgetPreferences | null;
	canViewSaldoReceber?: boolean;
};

/** Client wrapper que carrega DashboardGridEditable com ssr:false (evita hydration mismatch do Radix) */
export function DashboardGridEditableClient(props: Props) {
	return <DashboardGridEditable {...props} />;
}
