import Link from "next/link";
import styles from "./navbar.module.css";
import { getCurrentUser } from "@/lib/query";
import { redirect } from "next/navigation";
import NavLinks from "./navlink";

export default async function Navbar() {
    const user = await getCurrentUser();
    if (!user)
        redirect("/login");

    const initial = user.email.charAt(0).toUpperCase();

    return (
        <header className={styles.navbar}>
            <Link href="/" className={styles.logo}>
                InstantDesk
            </Link>
            <NavLinks/>
            <div className={styles.user}>
                <span className={styles.email}>{user.email}</span>
                <span className={styles.avatar} aria-hidden="true">
                    {initial}
                </span>
            </div>
        </header>
    );
}