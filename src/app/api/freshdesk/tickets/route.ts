
// 'https://everythingssrlteam-help.freshdesk.com/api/v2/tickets/20'

export async function GET() {
	const url: string | undefined= process.env.BASE_URL;
	const apikey: string | undefined = process.env.API_KEY;
	const agent: string | undefined = process.env.AGENT_ID;
	if (!url || !apikey || !agent)
		return Response.json(
			{ error: "ENV vars not found" },
			{ status: 500 },
		);

	const auth = Buffer.from(`${apikey}:X`).toString('base64');
	const query = encodeURIComponent(`"agent_id:${agent}"`);
	// const query = encodeURIComponent(`"status:2"`);

	const resp = await fetch(
		`${url}/api/v2/search/tickets?query=${query}`,
		{
			headers: {
				Authorization: `Basic ${auth}`,
			},
			cache: "no-store",
		},
		
	);
	if (!resp.ok) {
		const err = await resp.text();
		return Response.json(
			{
				error: "Request errata a Freshdesk",
				status: resp.status,
				message: err
			},
			{status: resp.status}
		)
	}
	const data = await resp.json();
	return Response.json(data);
}