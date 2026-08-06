export function getApiBase(): string {
  if (process.env.NEXT_PUBLIC_API_URL) {
    const baseUrl = process.env.NEXT_PUBLIC_API_URL.replace(/\/$/, "");
    if (baseUrl.endsWith("/api/v1")) {
      return baseUrl;
    }
    return `${baseUrl}/api/v1`;
  }
  return "/api/v1";
}

export const API_BASE = getApiBase();