import { NextRequest, NextResponse } from "next/server";
import { getPublicCatalogData, type RecipeItemDto } from "@/lib/catalog";
import { englishCatalog } from "@/lib/english-catalog";
import { replyToQuestion } from "@/lib/rosi-replies";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      message?: string;
      language?: string;
    };
    const english = body.language === "en";
    const message = String(body.message || "").trim();
    if (!message || message.length > 500) {
      return NextResponse.json(
        { error: english ? "Please enter a short question (500 characters maximum)." : "Escribe una consulta breve (máximo 500 caracteres)." },
        { status: 400 }
      );
    }

    const recipes = new Map<number, RecipeItemDto[]>();
    const data = await getPublicCatalogData(recipes);
    return NextResponse.json({
      ...replyToQuestion(message, english ? await englishCatalog(data) : data, english, recipes),
      poweredBy: "turso-catalog",
    });
  } catch (err) {
    console.error("POST /api/assistant error:", err);
    return NextResponse.json({ error: "No pudimos procesar tu consulta ahora." }, { status: 500 });
  }
}
