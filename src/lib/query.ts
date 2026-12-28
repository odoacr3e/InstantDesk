
import { prisma } from "./prisma";

export async function userLogin(email: string, password: string) {
	const user = await prisma.users.findUnique({ where: { email: String(email) } });
	return user;
}