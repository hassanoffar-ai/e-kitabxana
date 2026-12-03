/**
 * Peşə Kitabxanası - Ağıllı Kitabxanaçı Köməkçisi Xidməti (PHP + MySQL)
 */

import { apiRequest, PortalScope } from "./api-client";
import { Book } from "./books-service";

export interface AiChatMessage {
  id: string;
  sender: "user" | "ai";
  text: string;
  timestamp: string;
  recommendedBooks?: Book[];
}

export interface AiResponse {
  answer: string;
  recommendedBooks: Book[];
}

export async function askAiAssistant(
  query: string,
  portal: PortalScope = "admin"
): Promise<AiResponse> {
  return apiRequest<AiResponse>("/assistant/ask", {
    method: "POST",
    portal,
    body: { query },
  });
}
