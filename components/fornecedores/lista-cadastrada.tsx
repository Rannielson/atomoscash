"use client";

import { RiTruckLine } from "@remixicon/react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { WidgetEmptyState } from "@/components/widget-empty-state";

type ListaCadastradaProps = {
	fornecedores: string[];
};

export function ListaCadastrada({ fornecedores }: ListaCadastradaProps) {
	if (fornecedores.length === 0) {
		return (
			<Card className="h-full">
				<CardHeader className="pb-3">
					<CardTitle className="flex items-center gap-1.5 text-base">
						<RiTruckLine className="size-4 text-primary" />
						Lista Cadastrada
					</CardTitle>
				</CardHeader>
				<CardContent>
					<WidgetEmptyState
						icon={<RiTruckLine className="size-6 text-muted-foreground" />}
						title="Nenhum fornecedor cadastrado"
						description="Os fornecedores aparecerão aqui conforme você registrar despesas."
					/>
				</CardContent>
			</Card>
		);
	}

	return (
		<Card className="h-full">
			<CardHeader className="pb-3">
				<CardTitle className="flex items-center gap-1.5 text-base">
					<RiTruckLine className="size-4 text-primary" />
					Lista Cadastrada ({fornecedores.length})
				</CardTitle>
			</CardHeader>
			<CardContent className="pt-0">
				<div className="flex flex-col max-h-[400px] overflow-y-auto">
					{fornecedores.map((nome) => (
						<div
							key={nome}
							className="py-2 px-2 rounded-md hover:bg-muted/50 text-sm truncate"
						>
							{nome}
						</div>
					))}
				</div>
			</CardContent>
		</Card>
	);
}
