/**
 * Mock de autenticação para modo validação (sem backend real)
 */

export type MockUser = {
	id: string;
	name: string;
	email: string;
	image: string | null;
	emailVerified: boolean;
};

export type MockSession = {
	user: MockUser;
	session: {
		id: string;
		token: string;
		expiresAt: Date;
	};
};

const MOCK_USER: MockUser = {
	id: "mock-user-001",
	name: "Usuário Demonstração",
	email: "demo@financeiro.local",
	image: null,
	emailVerified: true,
};

const MOCK_SESSION: MockSession = {
	user: MOCK_USER,
	session: {
		id: "mock-session-001",
		token: "mock-token",
		expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
	},
};

export function getMockUser(): MockUser {
	return MOCK_USER;
}

export function getMockUserSession(): MockSession {
	return MOCK_SESSION;
}
