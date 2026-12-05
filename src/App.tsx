import { useEffect, useState } from "react";
import { SignIn } from "./components/SignIn";
import { Workspace } from "./components/Workspace";
import { authStatus } from "./lib/actions/slack.actions";
import type { AuthSession } from "./types";

type AppView = "checking" | "sign-in" | "workspace" | "error";

function App() {
  const [view, setView] = useState<AppView>("checking");
  const [error, setError] = useState("");

  useEffect(() => {
    authStatus()
      .then(({ signed_in }) => setView(signed_in ? "workspace" : "sign-in"))
      .catch((reason: unknown) => {
        setError(reason instanceof Error ? reason.message : String(reason));
        setView("error");
      });
  }, []);

  const handleAuthenticated = (_session: AuthSession) => {
    setView("workspace");
  };

  if (view === "checking") {
    return <main className="min-h-screen bg-[#1b1b1b]" />;
  }

  if (view === "sign-in") {
    return <SignIn onAuthenticated={handleAuthenticated} />;
  }

  if (view === "error") {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#1b1b1b] p-6 text-sm text-[#d3d3d3]">
        {error}
      </main>
    );
  }

  return <Workspace />;
}

export default App;
