
// 'https://everythingssrlteam-help.freshdesk.com/api/v2/tickets/20'

export async function GET() {
	const url: string | undefined= process.env.BASE_URL;
	const apikey: string | undefined = process.env.API_KEY;
	const auth = Buffer.from(`${apikey}:X`).toString('base64');

	const resp = await fetch(
		`${url}/api/v2/agents/me`,
		{
			headers: {
				Authorization: `Basic ${auth}`,
			},
			cache: "no-store",
		}
	);
	if (!resp.ok) {
		return Response.json(
			{error: "Request errata a Freshdesk"},
			{status: resp.status}
		)
	}
	const data = await resp.json();
	return Response.json(data);
}