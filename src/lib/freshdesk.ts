
export async function getAllStatus() {
	const url: string | undefined= process.env.BASE_URL;
	const apikey: string | undefined = process.env.API_KEY;

	if (!url || !apikey)
		throw new Error("Env vars not found");

	const auth = Buffer.from(`${apikey}:X`).toString('base64');
	const resp = await fetch(
		`${url}/api/v2/ticket_fields`,
		{
			headers: {
				Authorization: `Basic ${auth}`,
			},
			cache: "no-store",
		},
		
	);
	if (!resp.ok)
		throw new Error("Error asking to Freshdesk API");

	const data = await resp.json();
	const statusField: Record<string, string[]> = data.find(
		(field: { name: string }) => field.name === 'status'
	);
	const entries = Object.entries(statusField.choices);
	const statuses = entries.map(([id, labels]) => [ Number(id), labels[0] ]);
	return (statuses);
}