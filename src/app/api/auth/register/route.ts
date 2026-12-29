
import { NextRequest, NextResponse } from "next/server";
import { registerSchema } from "@/lib/validator";
import bcrypt from "bcryptjs";
import { createUser } from "@/lib/query";
import { Prisma } from "../../../../../generated/prisma/client";
import { createJwt } from "@/lib/auth";


export async function POST(req: NextRequest) {
	try {
		const body = await req.json();
		const parse = registerSchema.safeParse(body);
		if (!parse.success)
			return NextResponse.json(
				{ error: parse.error.issues[0].message },
				{ status: 400 }
			);
		const { email, inputPassword } = parse.data;
		const hashedPassword = await bcrypt.hash(inputPassword, Number(process.env.HASH_SALT));
		const user = await createUser(email, hashedPassword);
		await createJwt({id: Number(user.id)});
		const { password, api_key, ...safeUser } = user;
		return NextResponse.json(
			{ message: "Registration correctly ", user: { ...safeUser, id: safeUser.id.toString() } },
			{ status: 200 }
		)
	} catch (error) {
		console.error(`Error: ${error}`);
		if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002')
			return NextResponse.json(
			{ error: "User already exists" }, { status: 500 }
		)
		return NextResponse.json(
			{ error: "Internal server errore while registering user" }, { status: 500 }
		)
	}
}