import type { UserData } from "../types";

export function getWorkerCredentials(
  user: UserData,
): { email: string; password: string } {
  return user.mode === "personal"
    ? { email: user.email, password: user.password }
    : { email: "", password: "" };
}
