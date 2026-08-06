export function getApiBase(): string {
  if (process.env.NEXT_PUBLIC_API_URL) {
    const baseUrl = process.env.NEXT_PUBLIC_API_URL.replace(/\/$/, "");
    return `${baseUrl}/api/v1`;
  }
  return "http://localhost:8000/api/v1";
}

export const API_BASE = getApiBase();