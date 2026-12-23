export function kioskRequestBody(data: unknown, companyId: string): unknown {
  if (typeof FormData !== "undefined" && data instanceof FormData) {
    data.delete("email");
    data.delete("password");
    data.set("company_id", companyId);
    return data;
  }
  if (!data || typeof data !== "object" || Array.isArray(data)) return data;
  const body = { ...(data as Record<string, unknown>) };
  delete body.email;
  delete body.password;
  body.company_id = companyId;
  return body;
}
