// Avisos de cambios y cancelaciones (migración 006).
import { supabase } from "../lib/supabaseClient";

export const avisosSinLeer = async () => {
  const { data, error } = await supabase
    .from("avisos")
    .select("id, match_id, tipo, texto")
    .is("read_at", null)
    .order("created_at", { ascending: false })
    .limit(10);
  if (error) throw new Error("No pudimos cargar tus avisos.");
  return data;
};

export const marcarLeido = async (id) => {
  const { error } = await supabase.from("avisos").update({ read_at: new Date().toISOString() }).eq("id", id);
  return error ? "No pudimos marcar el aviso como leído." : null;
};
