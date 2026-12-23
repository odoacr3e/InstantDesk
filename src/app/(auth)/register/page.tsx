
import styles from "./page.module.css";

export default function Register() {
	return (
		<main>
			<div className={styles.registrationCard}>
				<div>
					<label htmlFor="name">Nome</label>
					<input
						type="text"
						id="name"
						name="name"
						required
					/>
				</div>
				<div>
					<label htmlFor="email">Email</label>
					<input
						type="email"
						id="email"
						name="email"
						required
					/>
				</div>
			</div>

		</main>
	);
}