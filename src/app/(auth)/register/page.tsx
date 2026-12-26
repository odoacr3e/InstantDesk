
import Link from "next/link";
import styles from "./page.module.css";

export default function Register() {
    return (
        <main className={styles.container}>
            <div className={styles.registrationCard}>

                <div className={styles.header}>
                    <h1 className={styles.title}>InstantDesk</h1>
                    <p className={styles.subtitle}>
                        Crea il tuo account per iniziare
                    </p>
                </div>

                <form className={styles.form}>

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
                        <input
                            type="password"
                            id="password"
                            name="password"
                            placeholder="Inserisci la password"
                            autoComplete="new-password"
                            minLength={8}
                            required
                            className={styles.input}
                        />
                    </div>

                    <button
                        type="button"
                        className={styles.submitButton}
                    >
                        Crea account
                    </button>

                </form>

                <div className={styles.footer}>
                    <p>
                        Hai già un account?{" "}
                        <Link href="/login" className={styles.loginLink}>
                            Accedi
                        </Link>
                    </p>
                </div>

            </div>
        </main>
    );
}