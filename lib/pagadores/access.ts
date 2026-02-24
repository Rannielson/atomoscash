import { and, eq, or } from "drizzle-orm";
import {
	compartilhamentosPagador,
	pagadores,
	user as usersTable,
} from "@/db/schema";
import { db } from "@/lib/db";

export type PagadorWithAccess = typeof pagadores.$inferSelect & {
	canEdit: boolean;
	sharedByName: string | null;
	sharedByEmail: string | null;
	shareId: string | null;
};

export async function fetchPagadoresWithAccess(
	userIds: string | string[],
	currentUserId?: string,
): Promise<PagadorWithAccess[]> {
	const ids = Array.isArray(userIds) ? userIds : [userIds];
	const sharedWithUserId = currentUserId ?? ids[0];
	const ownedWhere =
		ids.length === 0
			? eq(pagadores.userId, "")
			: ids.length === 1
				? eq(pagadores.userId, ids[0])
				: or(...ids.map((id) => eq(pagadores.userId, id)));

	const [owned, shared] = await Promise.all([
		db.query.pagadores.findMany({
			where: ownedWhere,
		}),
		db
			.select({
				shareId: compartilhamentosPagador.id,
				pagador: pagadores,
				ownerName: usersTable.name,
				ownerEmail: usersTable.email,
			})
			.from(compartilhamentosPagador)
			.innerJoin(
				pagadores,
				eq(compartilhamentosPagador.pagadorId, pagadores.id),
			)
			.leftJoin(usersTable, eq(pagadores.userId, usersTable.id))
			.where(eq(compartilhamentosPagador.sharedWithUserId, sharedWithUserId)),
	]);

	const ownedMapped: PagadorWithAccess[] = owned.map((item) => ({
		...item,
		canEdit: true,
		sharedByName: null,
		sharedByEmail: null,
		shareId: null,
	}));

	const sharedMapped: PagadorWithAccess[] = shared.map((item) => ({
		...item.pagador,
		shareCode: null,
		canEdit: false,
		sharedByName: item.ownerName ?? null,
		sharedByEmail: item.ownerEmail ?? null,
		shareId: item.shareId,
	}));

	return [...ownedMapped, ...sharedMapped];
}

export async function getPagadorAccess(
	userId: string,
	pagadorId: string,
	companyUserIds?: string[],
) {
	const pagador = await db.query.pagadores.findFirst({
		where: and(eq(pagadores.id, pagadorId)),
	});

	if (!pagador) {
		return null;
	}

	const isOwner = pagador.userId === userId;
	const isCompanyColleague =
		companyUserIds &&
		companyUserIds.length > 1 &&
		companyUserIds.includes(pagador.userId);

	if (isOwner || isCompanyColleague) {
		return {
			pagador,
			canEdit: true,
			share: null as typeof compartilhamentosPagador.$inferSelect | null,
		};
	}

	const share = await db.query.compartilhamentosPagador.findFirst({
		where: and(
			eq(compartilhamentosPagador.pagadorId, pagadorId),
			eq(compartilhamentosPagador.sharedWithUserId, userId),
		),
	});

	if (!share) {
		return null;
	}

	return { pagador, canEdit: false, share };
}

export async function userCanEditPagador(userId: string, pagadorId: string) {
	const pagadorRow = await db.query.pagadores.findFirst({
		columns: { id: true },
		where: and(eq(pagadores.id, pagadorId), eq(pagadores.userId, userId)),
	});

	return Boolean(pagadorRow);
}

export async function userHasPagadorAccess(userId: string, pagadorId: string) {
	const access = await getPagadorAccess(userId, pagadorId);
	return Boolean(access);
}
