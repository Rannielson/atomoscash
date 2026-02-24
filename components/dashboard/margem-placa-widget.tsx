"use client";

type MargemPlacaWidgetProps = {
	margemPorPlaca: number | null;
	comparativoMesAnterior?: number | null;
};

const formatCurrency = (v: number) =>
	new Intl.NumberFormat("pt-BR", {
		style: "currency",
		currency: "BRL",
		minimumFractionDigits: 2,
		maximumFractionDigits: 2,
	}).format(v);

export function MargemPlacaWidget({
	margemPorPlaca,
	comparativoMesAnterior,
}: MargemPlacaWidgetProps) {
	if (margemPorPlaca === null) {
		return (
			<p className="text-sm text-muted-foreground py-4 text-center">
				Dados de veículos vinculados a sinistros ainda não disponíveis.
			</p>
		);
	}

	return (
		<div className="text-center py-2">
			<p className="text-2xl font-bold">{formatCurrency(margemPorPlaca)}</p>
			<p className="text-xs text-muted-foreground">por placa</p>
			{comparativoMesAnterior != null && (
				<p className="text-xs mt-1 text-muted-foreground">
					Mês anterior: {formatCurrency(comparativoMesAnterior)}
				</p>
			)}
		</div>
	);
}

export function MargemPlacaDetailContent({ margemPorPlaca }: MargemPlacaWidgetProps) {
	return (
		<div className="space-y-4 py-4">
			<p className="text-sm text-muted-foreground text-center">
				{margemPorPlaca === null
					? "Dados de veículos vinculados a sinistros ainda não disponíveis. Quando houver veículos com sinistros e mensalidades associadas, este relatório exibirá a margem por placa."
					: `Margem atual por placa: ${formatCurrency(margemPorPlaca)}. O detalhamento por veículo será disponibilizado em versões futuras.`}
			</p>
		</div>
	);
}
