import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

interface AuthCtx {
  user: User | null;
  session: Session | null;
  fullName: string;
  isAdmin: boolean;
  loading: boolean;
}

const Ctx = createContext<AuthCtx>({ user: null, session: null, fullName: "", isAdmin: false, loading: true });

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [fullName, setFullName] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const uid = session?.user.id;
  useEffect(() => {
    if (!uid) {
      setFullName("");
      setIsAdmin(false);
      return;
    }
    let cancel = false;
    Promise.all([
      supabase.from("profiles").select("full_name").eq("id", uid).maybeSingle(),
      supabase.rpc("has_role", { _user_id: uid, _role: "admin" }),
    ]).then(([p, r]) => {
      if (cancel) return;
      setFullName(p.data?.full_name ?? "");
      setIsAdmin(Boolean(r.data));
    });
    return () => {
      cancel = true;
    };
  }, [uid]);

  return (
    <Ctx.Provider value={{ user: session?.user ?? null, session, fullName, isAdmin, loading }}>
      {children}
    </Ctx.Provider>
  );
}

export const useAuth = () => useContext(Ctx);
