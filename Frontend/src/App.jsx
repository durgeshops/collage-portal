import { useEffect, useState } from "react";
import {AuthGate} from "./components/AuthGate";
import { supabase } from "./lib/supabase";

const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

export default function App() {
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [status, setStatus] = useState("Checking...");

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session ?? null);
      setAuthLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    fetch(`${API_URL}/health`)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => setStatus(JSON.stringify(data)))
      .catch((err) => setStatus(`Error: ${err.message}`));
  }, []);

  if (authLoading) {
    return <div style={{ padding: "24px", fontFamily: "sans-serif" }}>Loading...</div>;
  }

  if (!session) {
    return <AuthGate />;
  }

  return (
    <div style={{ padding: "24px", fontFamily: "sans-serif" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h1>College Portal</h1>
        <button onClick={() => supabase.auth.signOut()}>Sign out</button>
      </div>
      <p>Logged in as: {session.user.email}</p>
      <p>Backend Status: {status}</p>
    </div>
  );
}
