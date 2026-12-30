import { NextRequest, NextResponse } from "next/server";
import { registerSchema } from "@/lib/validator";
import bcrypt from "bcryptjs";
import { createUser, emailExists, isUniqueViolation } from "@/lib/query";
import { createJwt } from "@/lib/auth";

const SALT_ROUNDS = Number(process.env.HASH_SALT) || 10;

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const parse = registerSchema.safeParse(body);

        if (!parse.success)
            return NextResponse.json(
                { error: parse.error.issues[0].message },
                { status: 400 }
            );

        const { inputPassword } = parse.data;
        const email = parse.data.email.trim().toLowerCase();

        // Controllo prima di calcolare l'hash, che è la parte costosa
        if (await emailExists(email))
            return NextResponse.json(
                { error: "Esiste già un account con questa email" },
                { status: 409 }
            );

        const hashedPassword = await bcrypt.hash(inputPassword, SALT_ROUNDS);
        const user = await createUser(email, hashedPassword);

        await createJwt({ id: Number(user.id) });

        return NextResponse.json(
            { message: "Registration correctly completed" },
            { status: 200 }
        );
    } catch (error) {
        // Due registrazioni contemporanee con la stessa email
        if (isUniqueViolation(error))
            return NextResponse.json(
                { error: "Esiste già un account con questa email" },
                { status: 409 }
            );

        console.error("Errore registrazione:", error);
        return NextResponse.json(
            { error: "Errore interno durante la registrazione" },
            { status: 500 }
        );
    }
}
