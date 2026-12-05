import { useEffect, useState } from "react";
import { SignIn } from "./components/SignIn";
import { authStatus } from "./lib/actions/slack.actions";
import type { AuthSession } from "./types";

type AppView = "checking" | "sign-in" | "connected" | "error";

function App() {
  const [view, setView] = useState<AppView>("checking");
  const [account, setAccount] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    authStatus()
      .then(({ signed_in }) => setView(signed_in ? "connected" : "sign-in"))
      .catch((reason: unknown) => {
        setError(reason instanceof Error ? reason.message : String(reason));
        setView("error");
      });
  }, []);

  const handleAuthenticated = (session: AuthSession) => {
    setAccount(session.user_name);
    setView("connected");
  };

  if (view === "checking") {
    return <main className="min-h-screen bg-[#1b1b1b]" />;
  }

  if (view === "sign-in") {
    return <SignIn onAuthenticated={handleAuthenticated} />;
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#1b1b1b] p-6 text-[#ededed]">
      {view === "error" ? (
        <p className="max-w-lg text-center text-sm text-[#d3d3d3]">{error}</p>
      ) : (
        <p className="text-sm text-[#d3d3d3]">
          Connected{account ? ` as ${account}` : ""}.
        </p>
      )}
    </main>
  );
}

export default App;
