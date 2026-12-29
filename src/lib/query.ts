
import { cache } from "react";
import { prisma } from "./prisma";
import { checkJwt } from "./auth";

export async function getUserByEmail(email: string, password: string) {
	const user = await prisma.users.findUnique({ where: { email: String(email) } });
	return user;
}

export async function createUser(email: string, password: string) {
	const user = await prisma.users.create({
		data: {
			email: email,
			password: String(password)
		}
	});
	return user;
}

export async function addApiKey(user_id: number, api_key: string) {
	const user = await prisma.users.update({
		data: { api_key: api_key},
		where: { id: user_id}
	});
	return user;
}

export async function getApiKey(user_id: number) {
	const key = await prisma.users.findFirst({
		select: { api_key: true },
		where: { id: user_id }
	});
	return key?.api_key;
}

export const getCurrentUser = cache(async () => {
	const jwt = await checkJwt();
	if (!jwt.ok)
		return null;
	const user = await prisma.users.findUnique({
		select: {
			nome: true,
			cognome: true,
			email: true,
			agent_type: true
		},
		where: { id: jwt.user.id }
	});
	console.log("user:", user, "\n\n");
	return (user);
})