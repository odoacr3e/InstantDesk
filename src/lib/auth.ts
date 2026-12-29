
import "server-only"

import jwt, { JwtPayload } from "jsonwebtoken";
import ms, { StringValue } from "ms";
import redis from "./redis";
import { randomUUID, createHash } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse, NextRequest } from "next/server";

const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET)
	throw new Error("JWT_SECRET not configured");

const JWT_TTL = (process.env.JWT_TTL ?? "15m") as StringValue;
const REFRESH_TTL = (process.env.REFRESH_TTL ?? "7d") as StringValue;

const jwtSeconds = Math.floor(ms(JWT_TTL) / 1000);
const refreshSeconds = Math.floor(ms(REFRESH_TTL) / 1000);

export const cookiesOpt = {
	httpOnly: true,
	secure: process.env.NODE_ENV === 'production',
	sameSite: 'strict' as const
}

export type AuthUser = {
	id: number
};

export type AuthPayload = JwtPayload & AuthUser;

type RefreshData = {
	userId: number;
	used: boolean;
};

export type CheckResult =
	| { ok: true; user: AuthPayload }
	| { ok: false; status: 401 | 403; error: string };

// token hash
function hash(value: string) {
	return createHash("sha256").update(value).digest("hex");
}

export async function verifyToken(token?: string): Promise<CheckResult> {
	if (!token)
		return { ok: false, status: 401, error: "Token not found" };

	if (await redis.get(`blacklist:${hash(token)}`))
		return { ok: false, status: 401, error: "User not authorized" };

	try {
		const decoded = jwt.verify(token, JWT_SECRET!, { algorithms: ["HS256"] });

		if (typeof decoded === "string" || typeof decoded.id !== "number")
			return { ok: false, status: 403, error: "Invalid token" };

		return { ok: true, user: decoded as AuthPayload };
	} catch (error) {
		if (error instanceof jwt.TokenExpiredError)
			return { ok: false, status: 401, error: "Token expired" };
		return { ok: false, status: 403, error: "Invalid token" };
	}
}

export async function checkJwt(): Promise<CheckResult> {
	const cookieStore = await cookies();
	return verifyToken(cookieStore.get("jwt_token")?.value);
}

type AuthedHandler<C> = (req: NextRequest, ctx: C, user: AuthPayload) => Promise<Response>;
export function withAuth<C = unknown>(handler: AuthedHandler<C>) {
	return async (req: NextRequest, ctx: C) => {
		const auth = await checkJwt();
		if (!auth.ok)
			return NextResponse.json({ error: auth.error }, { status: auth.status });
		return handler(req, ctx, auth.user);
	};
}

// Da chiamare SOLO in Route Handler o Server Action (scrive cookie)
export async function createJwt(user: AuthUser) {
	const token = jwt.sign(
		{ id: user.id },
		JWT_SECRET!,
		{ algorithm: "HS256", expiresIn: jwtSeconds }
	);

	const refreshToken = randomUUID();
	const refreshHash = hash(refreshToken);

	const data: RefreshData = { userId: user.id, used: false };

	// Salvo il refresh token + lo registro nell'indice dell'utente
	await redis
		.multi()
		.set(`refresh:${refreshHash}`, JSON.stringify(data), "EX", refreshSeconds)
		.sadd(`user:${user.id}:refresh`, refreshHash)
		.expire(`user:${user.id}:refresh`, refreshSeconds)
		.exec();

	const cookieStore = await cookies();

	cookieStore.set("jwt_token", token, {
		...cookiesOpt,
		path: "/",
		maxAge: jwtSeconds,
	});

	cookieStore.set("refresh_token", refreshToken, {
		...cookiesOpt,
		path: "/api/auth/refresh",
		maxAge: refreshSeconds,
	});
}

// blacklist
export async function blacklistJwt(token: string) {
	const decoded = jwt.decode(token) as JwtPayload | null;
	if (!decoded?.exp) return;

	// Il token resta in blacklist solo finché non sarebbe scaduto comunque
	const remaining = decoded.exp - Math.floor(Date.now() / 1000);
	if (remaining > 0)
		await redis.set(`blacklist:${hash(token)}`, "1", "EX", remaining);
}

export async function revokeTokenSessions(userId: number) {
	const indexKey = `user:${userId}:refresh`;
	const hashes = await redis.smembers(indexKey);

	const keys = hashes.map((h) => `refresh:${h}`);
	await redis.del(...keys, indexKey);
}

export async function logout() {
	const cookieStore = await cookies();
	const token = cookieStore.get("jwt_token")?.value;

	if (token) {
		const auth = await verifyToken(token);

		if (auth.ok) {
			await blacklistJwt(token);
			await revokeTokenSessions(Number(auth.user.id));
		}
	}

	// Elimino i cookie anche se il token era già scaduto
	cookieStore.set("jwt_token", "", { ...cookiesOpt, path: "/", maxAge: 0 });
	cookieStore.set("refresh_token", "", {
		...cookiesOpt,
		path: "/api/auth/refresh",
		maxAge: 0,
	});
}