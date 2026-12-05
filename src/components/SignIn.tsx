import { useState, type FormEvent } from "react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { signIn } from "../lib/actions/slack.actions";
import type { AuthSession } from "../types";

type SignInProps = {
  onAuthenticated: (session: AuthSession) => void;
};

export function SignIn({ onAuthenticated }: SignInProps) {
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setLoading(true);

    const formData = new FormData(event.currentTarget);
    const userToken = String(formData.get("userToken") ?? "").trim();
    const appToken = String(formData.get("appToken") ?? "").trim();

    try {
      const session = await signIn(userToken, appToken);
      onAuthenticated(session);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#1b1b1b] px-6 py-12 text-[#ededed]">
      <form
        onSubmit={handleSubmit}
        className="flex w-full max-w-[420px] flex-col gap-6 rounded-xl border border-[#343434] bg-[#202020] p-7"
      >
        <header className="flex flex-col gap-2">
          <h1 className="text-2xl font-medium tracking-tight">Slate</h1>
          <p className="text-xs leading-5 text-[#a3a3a3]">
            Enter your Slack tokens to continue.
          </p>
        </header>

        <label className="flex flex-col gap-2 text-xs text-[#c8c8c8]">
          User token
          <Input
            name="userToken"
            type="password"
            autoComplete="off"
            placeholder="xoxp-..."
            required
          />
        </label>

        <label className="flex flex-col gap-2 text-xs text-[#c8c8c8]">
          App-level token
          <Input
            name="appToken"
            type="password"
            autoComplete="off"
            placeholder="xapp-..."
            required
          />
        </label>

        {error && <p className="text-xs leading-5 text-[#e2a2a2]">{error}</p>}

        <Button type="submit" disabled={loading}>
          {loading ? "Connecting..." : "Connect"}
        </Button>

        <p className="text-[11px] leading-5 text-[#858585]">
          Tokens are stored in the system keychain.
        </p>
      </form>
    </main>
  );
}
