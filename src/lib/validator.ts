import { z } from "zod";

export const registerSchema = z
    .object({
        email: z.email("Email non valida"),
        inputPassword: z
            .string()
            .min(12, "La password deve avere almeno 12 caratteri")
            .regex(/[A-Z]/, "La password deve contenere almeno una lettera maiuscola")
            .regex(/[a-z]/, "La password deve contenere almeno una lettera minuscola")
            .regex(/[0-9]/, "La password deve contenere almeno un numero")
            .regex(/[^A-Za-z0-9]/, "La password deve contenere almeno un carattere speciale"),
        confirmPassword: z.string(),
    })
    .refine((data) => data.inputPassword === data.confirmPassword, {
        message: "Le password non coincidono",
        path: ["confirmPassword"],
    });