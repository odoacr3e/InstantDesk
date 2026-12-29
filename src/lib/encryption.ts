
import "server-only";

import {
    randomBytes,
    createCipheriv,
    createDecipheriv
} from "node:crypto";

const ALGORITHM = "aes-256-gcm";

function getEncryptionKey(): Buffer {
    const secret = process.env.ENCRYPTION_KEY;

    if (!secret) {
        throw new Error("ENCRYPTION_KEY not configured");
    }

    const key = Buffer.from(secret, "hex");

    if (key.length !== 32) {
        throw new Error("ENCRYPTION_KEY must be 32 bytes");
    }

    return key;
}

export function encrypt(value: string): string {

    const iv = randomBytes(12);

    const cipher = createCipheriv(
        ALGORITHM,
        getEncryptionKey(),
        iv
    );

    const encrypted = Buffer.concat([
        cipher.update(value, "utf8"),
        cipher.final()
    ]);

    const authTag = cipher.getAuthTag();

    return [
        "v1",
        iv.toString("hex"),
        authTag.toString("hex"),
        encrypted.toString("hex")
    ].join(":");
}

export function decrypt(value: string): string {

    const parts = value.split(":");

    if (parts.length !== 4 || parts[0] !== "v1") {
        throw new Error("Invalid encrypted value");
    }

    const [, ivHex, tagHex, encryptedHex] = parts;

    const decipher = createDecipheriv(
        ALGORITHM,
        getEncryptionKey(),
        Buffer.from(ivHex, "hex")
    );

    decipher.setAuthTag(Buffer.from(tagHex, "hex"));

    const decrypted = Buffer.concat([
        decipher.update(Buffer.from(encryptedHex, "hex")),
        decipher.final()
    ]);

    return decrypted.toString("utf8");
}