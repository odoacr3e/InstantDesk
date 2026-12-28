
import { prisma } from "./prisma";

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
