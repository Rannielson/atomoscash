"use client";

import {
	RiAddLine,
	RiArrowDownSLine,
	RiArrowRightSLine,
	RiEditLine,
	RiDeleteBinLine,
} from "@remixicon/react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
	Collapsible,
	CollapsibleContent,
	CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils/ui";
import type { ChartOfAccountTreeItem } from "@/lib/api/chart-of-accounts";

const ACCOUNT_TYPE_LABEL: Record<number, string> = {
	1: "Receita",
	2: "Despesa",
};

interface ChartOfAccountTreeProps {
	items: ChartOfAccountTreeItem[];
	tenantId: string;
	onAddChild?: (parent: ChartOfAccountTreeItem) => void;
	onEdit?: (account: ChartOfAccountTreeItem) => void;
	onInactivate?: (account: ChartOfAccountTreeItem) => void;
}

function TreeNode({
	item,
	tenantId,
	depth,
	onAddChild,
	onEdit,
	onInactivate,
}: {
	item: ChartOfAccountTreeItem;
	tenantId: string;
	depth: number;
	onAddChild?: (parent: ChartOfAccountTreeItem) => void;
	onEdit?: (account: ChartOfAccountTreeItem) => void;
	onInactivate?: (account: ChartOfAccountTreeItem) => void;
}) {
	const [open, setOpen] = useState(depth < 2);
	const hasChildren = item.subAccounts.length > 0;
	const canAddChild = item.code.split(".").length < 3;

	const ArrowIcon = hasChildren
		? open
			? RiArrowDownSLine
			: RiArrowRightSLine
		: null;

	return (
		<Collapsible open={open} onOpenChange={setOpen}>
			<div
				className={cn(
					"group flex items-center gap-2 rounded-md px-2 py-1.5 hover:bg-muted/50",
					depth > 0 && "ml-6",
				)}
			>
				<CollapsibleTrigger asChild>
					<button
						type="button"
						className="flex flex-1 min-w-0 items-center gap-1.5 text-left"
					>
						{ArrowIcon ? (
							<ArrowIcon className="size-4 shrink-0 text-muted-foreground" />
						) : (
							<span className="w-4 shrink-0" />
						)}
						<span className="font-mono text-sm tabular-nums text-muted-foreground w-12 shrink-0">
							{item.code}
						</span>
						<span className="truncate font-medium">{item.name}</span>
						{item.isReducerAccount ? (
							<span className="shrink-0 rounded bg-muted px-1.5 py-0.5 text-xs">
								Redutora
							</span>
						) : null}
						<span className="shrink-0 text-xs text-muted-foreground">
							{ACCOUNT_TYPE_LABEL[item.type] ?? "—"}
						</span>
					</button>
				</CollapsibleTrigger>
				<div className="flex shrink-0 items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
					{canAddChild && onAddChild ? (
						<Button
							type="button"
							variant="ghost"
							size="icon"
							className="size-8"
							onClick={(e) => {
								e.stopPropagation();
								onAddChild(item);
							}}
							title="Adicionar subconta"
						>
							<RiAddLine className="size-4" />
						</Button>
					) : null}
					<DropdownMenu>
						<DropdownMenuTrigger asChild>
							<Button
								type="button"
								variant="ghost"
								size="icon"
								className="size-8"
								onClick={(e) => e.stopPropagation()}
							>
								<RiEditLine className="size-4" />
							</Button>
						</DropdownMenuTrigger>
						<DropdownMenuContent align="end">
							{onEdit ? (
								<DropdownMenuItem onClick={() => onEdit(item)}>
									<RiEditLine className="size-4" />
									Editar
								</DropdownMenuItem>
							) : null}
							{onInactivate ? (
								<DropdownMenuItem
									onClick={() => onInactivate(item)}
									className="text-destructive focus:text-destructive"
								>
									<RiDeleteBinLine className="size-4" />
									Inativar
								</DropdownMenuItem>
							) : null}
						</DropdownMenuContent>
					</DropdownMenu>
				</div>
			</div>
			<CollapsibleContent>
				{hasChildren && (
					<div className="border-l border-border ml-4 pl-2">
						{item.subAccounts.map((child) => (
							<TreeNode
								key={child.id}
								item={child}
								tenantId={tenantId}
								depth={depth + 1}
								onAddChild={onAddChild}
								onEdit={onEdit}
								onInactivate={onInactivate}
							/>
						))}
					</div>
				)}
			</CollapsibleContent>
		</Collapsible>
	);
}

export function ChartOfAccountTree({
	items,
	tenantId,
	onAddChild,
	onEdit,
	onInactivate,
}: ChartOfAccountTreeProps) {
	return (
		<div className="flex flex-col gap-0.5">
			{items.map((item) => (
				<TreeNode
					key={item.id}
					item={item}
					tenantId={tenantId}
					depth={0}
					onAddChild={onAddChild}
					onEdit={onEdit}
					onInactivate={onInactivate}
				/>
			))}
		</div>
	);
}
