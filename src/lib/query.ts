import { cache } from "react";
import { prisma } from "./prisma";
import { checkJwt } from "./auth";
import { decrypt, encrypt } from "./encryption";

type FreshdeskAgentData = {
    id: number;
    name: string;
    type: string;
};

export async function connectFreshdeskAgent(
    userId: number,
    apiKey: string,
    agent: FreshdeskAgentData
) {
    const nameParts = agent.name.trim().split(/\s+/);

    const nome = nameParts.shift() || null;
    const cognome = nameParts.join(" ") || null;

    return prisma.users.update({
        where: {
            id: BigInt(userId)
        },
        data: {
            nome,
            cognome,
            agent_type: agent.type,
            freshdesk_agent_id: BigInt(agent.id),
            api_key: encrypt(apiKey)
        },
        select: {
            nome: true,
            cognome: true,
            agent_type: true
        }
    });
}

export async function getUserByEmail(email: string, password: string) {
    const user = await prisma.users.findUnique({ where: { email: String(email) } });
    return user;
}

// true se esiste già un account con questa email
export async function emailExists(email: string): Promise<boolean> {
    const user = await prisma.users.findUnique({
        where: { email: String(email) },
        select: { id: true },
    });
    return user !== null;
}

// true se l'errore è la violazione del vincolo users_email_unique
export function isUniqueViolation(error: unknown): boolean {
    if (typeof error !== "object" || error === null) return false;

    const e = error as { code?: string; message?: string };

    return (
        e.code === "P2002" ||
        (e.message ?? "").includes("Unique constraint failed")
    );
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
    const encryptedKey = encrypt(api_key);
    await prisma.users.update({
        data: {
            api_key: encryptedKey
        },
        where: {
            id: user_id
        },
        select: {
            id: true
        }
    });
    return true;
}

export async function hasApiKey(user_id: number): Promise<boolean> {
    const user = await prisma.users.findUnique({
        select: {
            api_key: true
        },
        where: {
            id: user_id
        }
    });
    return Boolean(user?.api_key);
}

export async function getApiKey(user_id: number) {
    const user = await prisma.users.findUnique({
        select: {
            api_key: true
        },
        where: {
            id: user_id
        }
    });
    if (!user?.api_key)
        return null;
    return decrypt(user.api_key);
}

export const getCurrentUser = cache(async () => {
    const jwt = await checkJwt();
    if (!jwt.ok)
        return null;
    const user = await prisma.users.findUnique({
        select: {
            id: true,
            nome: true,
            cognome: true,
            email: true,
            agent_type: true
        },
        where: { id: jwt.user.id }
    });
    return (user);
});

export async function getUserProfile(userId: number) {
    const user = await prisma.users.findUnique({
        where: { id: BigInt(userId) },
        select: {
            nome: true,
            cognome: true,
            email: true,
            agent_type: true,
            freshdesk_agent_id: true,
            api_key: true,
        },
    });

    if (!user) return null;

    return {
        nome: user.nome,
        cognome: user.cognome,
        email: user.email,
        agentType: user.agent_type,
        freshdeskAgentId: user.freshdesk_agent_id?.toString() ?? null, // BigInt → stringa
        apiKey: user.api_key ? decrypt(user.api_key) : null,
    };
}

export async function getFreshdeskCredentials(userId: number) {
    const user = await prisma.users.findUnique({
        where: { id: BigInt(userId) },
        select: { api_key: true, freshdesk_agent_id: true, email: true },
    });

    if (!user?.api_key || user.freshdesk_agent_id === null)
        return null;

    return {
        apiKey: decrypt(user.api_key),
        agentId: Number(user.freshdesk_agent_id), // BigInt → number, solo lato server
        email: user.email,
    };
}