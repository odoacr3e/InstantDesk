
"use client"

import Link from "next/link";
import styles from "./page.module.css";
import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function Login() {
    const [error, setError] = useState("");
	const [showPassword, setShowPassword] = useState(false);
	const [password, setPassword] = useState("");
    const router = useRouter();

    async function handleLogin(formData: FormData) {
        setError("");
        const email = formData.get("email");
        const inputPassword = formData.get("password");
        setPassword("");
        setShowPassword(false);
        try {
            const res = await fetch("/api/auth/login", {
                method: 'POST',
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email, inputPassword })
            });
            const data = await res.json();
            if (!res.ok) {
                setError(data.error || "Error while login");
                return;
            }
            router.replace("/");
            router.refresh();
            return ;
        } catch (error) {
            setError("Server error");
        }
    }

	return (
        <main className={styles.container}>
            <div className={styles.registrationCard}>

                <div className={styles.header}>
                    <h1 className={styles.title}>InstantDesk</h1>
                    <p className={styles.subtitle}>
                        Bentornato! Accedi al tuo account
                    </p>
                </div>

                <form action={handleLogin} className={styles.form}>

                    <div className={styles.formGroup}>
                        <label htmlFor="email">Email</label>

                        <input
                            type="email"
                            id="email"
                            name="email"
                            placeholder="nome@azienda.it"
                            autoComplete="email"
                            required
                            className={styles.input}
                        />
                    </div>

                    <div className={styles.formGroup}>
                        <label htmlFor="password">Password</label>

                        <div className={styles.passwordWrapper}>
                            <input
                                type={showPassword ? "text" : "password"}
                                id="password"
                                name="password"
                                placeholder="Inserisci la password"
                                autoComplete="current-password"
                                required
                                className={styles.input}
                                value={password}
                                onChange={(p) => setPassword(p.target.value)}
                            />

                            <button
                                type="button"
                                className={styles.eyeButton}
                                onClick={() => setShowPassword(!showPassword)}
                                aria-label={
                                    showPassword
                                        ? "Nascondi password"
                                        : "Mostra password"
                                }
                                aria-pressed={showPassword}
                            >
                                {showPassword
                                    ? <EyeOff size={20} />
                                    : <Eye size={20} />
                                }
                            </button>
                        </div>
                    </div>

                    <button
                        type="submit"
                        className={styles.submitButton}
                    >
                        Accedi
                    </button>

                </form>

                <div className={styles.footer}>
                    <p>
                        Non hai un account?{" "}
                        <Link href="/register" className={styles.loginLink}>
                            Registrati
                        </Link>
                    </p>
                </div>

            </div>
        </main>
	)
}