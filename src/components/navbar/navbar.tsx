import Link from "next/link";
import styles from "./navbar.module.css";
import { getApiKey, getCurrentUser } from "@/lib/query";
import { redirect } from "next/navigation";
import NavLinks from "./navlink";
import UserMenu from "../usermenu/usermenu";

export default async function Navbar() {
    const user = await getCurrentUser();
    if (!user)
        redirect("/login");

    const apiKey = await getApiKey(Number(user.id));

    return (
        <header className={styles.navbar}>
            <Link href="/" className={styles.logo}>
                InstantDesk
            </Link>
            <NavLinks/>
            <UserMenu
                email={user.email}
                nome={user.nome}
                cognome={user.cognome}
                apiKey={apiKey}
            />
        </header>
    );
}