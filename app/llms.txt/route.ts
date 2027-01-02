import { llmsText, textResponse } from "@/lib/llms"

export const dynamic = "force-static"

export const GET = async () => textResponse(await llmsText(false))
