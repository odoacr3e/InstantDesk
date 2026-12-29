
import { getUserByEmail } from "@/lib/query";
import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { createJwt } from "@/lib/auth";


export async function POST(req: NextRequest) {
	try {
		const { email, inputPassword } = await req.json();
		if (!email || !inputPassword)
			return NextResponse.json(
				{ error: "Empty fields in login form" }, { status: 400 }
			);
		const user = await getUserByEmail(email, inputPassword);
		if (!user || !(await bcrypt.compare(inputPassword, user.password)))
			return NextResponse.json(
				{ error: "Invalid email or password" }, { status: 404 }
			);
		await createJwt({ id: Number(user.id) });
		const { password, api_key, freshdesk_agent_id, ...safeUser } = user;
		return NextResponse.json(
			{ message: "Login successfully verified", user: { ...safeUser, id: Number(safeUser.id) } }, { status: 200 }
		)
	} catch (error) {
		console.error(`Error: ${error}`);
		return NextResponse.json(
			{ error: "Internal server errore while logging in" }, { status: 500 }
		)
	}
}