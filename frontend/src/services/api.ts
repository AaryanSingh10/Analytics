import type {
  ExplainRequest,
  ExplainResponse,
  GenerateReplyRequest,
  GenerateReplyResponse,
  ImproveRequest,
  ImproveResponse,
  SummarizeRequest,
  SummarizeResponse,
  TranslateRequest,
  TranslateResponse,
} from "./types";

export const API_BASE_URL: string =
  (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? "http://localhost:8000";

export class ApiError extends Error {
  statusCode: number;
  constructor(message: string, statusCode: number) {
    super(message);
    this.statusCode = statusCode;
  }
}

async function post<TResponse>(path: string, body: unknown): Promise<TResponse> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    throw new ApiError(
      "Could not reach the MailPilot backend. Is it running and is the API URL correct?",
      0
    );
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new ApiError("Received an unreadable response from the server.", response.status);
  }

  if (!response.ok) {
    const data = payload as { message?: string; detail?: { msg: string }[] };
    const message =
      data.message ??
      (Array.isArray(data.detail) ? data.detail.map((d) => d.msg).join(", ") : "Something went wrong.");
    throw new ApiError(message, response.status);
  }

  return payload as TResponse;
}

export const api = {
  generateReply: (req: GenerateReplyRequest) =>
    post<GenerateReplyResponse>("/api/generate-reply", req),
  improve: (req: ImproveRequest) => post<ImproveResponse>("/api/improve", req),
  summarize: (req: SummarizeRequest) => post<SummarizeResponse>("/api/summarize", req),
  explain: (req: ExplainRequest) => post<ExplainResponse>("/api/explain", req),
  translate: (req: TranslateRequest) => post<TranslateResponse>("/api/translate", req),
  health: async () => {
    const response = await fetch(`${API_BASE_URL}/health`);
    if (!response.ok) throw new ApiError("Backend health check failed.", response.status);
    return response.json() as Promise<{ status: string; gemini_configured: boolean; model: string }>;
  },
};
