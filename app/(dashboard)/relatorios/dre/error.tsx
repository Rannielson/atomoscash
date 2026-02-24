"use client";

import { RiErrorWarningLine } from "@remixicon/react";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/empty-state";

export default function DreError({
	error,
	reset,
}: {
	error: Error & { digest?: string };
	reset: () => void;
}) {
	useEffect(() => {
		console.error("[DRE] Erro:", error);
	}, [error]);

	return (
		<Card>
			<CardContent className="flex min-h-[300px] items-center justify-center py-12">
				<EmptyState
					media={
						<RiErrorWarningLine className="size-12 text-destructive" />
					}
					title="Erro ao carregar DRE"
					description={
						error.message ||
						"Ocorreu um erro ao carregar o relatório. Tente novamente."
					}
					action={
						<Button onClick={reset} variant="outline">
							Tentar novamente
						</Button>
					}
				/>
			</CardContent>
		</Card>
	);
}
