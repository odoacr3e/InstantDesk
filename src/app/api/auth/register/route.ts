
import { NextRequest, NextResponse } from "next/server";
import { registerSchema } from "@/lib/validator";
import bcrypt from "bcryptjs";
import { getUserByEmail } from "@/lib/query";


export async function POST(req: NextRequest) {
	try {
		// const { email, inputPassword, confirmPassword } = await req.json();
		const body = await req.json();
		const parse = registerSchema.safeParse(body);
		if (!parse.success)
			return NextResponse.json(
				{ error: parse.error.issues[0].message },
				{ status: 400 }
			);
		const { email, inputPassword } = parse.data;
		const user = await getUserByEmail(email, inputPassword);
		if (user)
			return NextResponse.json(
				{ error: "Account already exists" },
				{ status: 400 }
			);
			
	} catch (error) {
		
	}
}