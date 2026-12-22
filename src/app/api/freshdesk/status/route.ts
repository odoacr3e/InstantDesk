
import { getAllStatus } from "@/lib/freshdesk";

export async function GET() {
	try {
		const statuses = await getAllStatus();
		return (Response.json(statuses));
	} catch (error) {
		console.error(error);
	}
}