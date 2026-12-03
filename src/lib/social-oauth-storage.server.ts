import { createServerOnlyFn } from "@tanstack/react-start";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import type { RedeOAuth } from "./social-oauth";
import type { ConfigSocial } from "./social-oauth-provider.server";

export const configSocial = createServerOnlyFn(
  (rede: RedeOAuth, env: Record<string, string | undefined>): ConfigSocial | null => {
    const prefix =
      rede === "youtube"
        ? "YOUTUBE_OAUTH"
        : rede === "instagram"
          ? "INSTAGRAM_OAUTH"
          : "FACEBOOK_OAUTH";
    const clientId = env[`${prefix}_CLIENT_ID`];
    const clientSecret = env[`${prefix}_CLIENT_SECRET`];
    const encryption = env["SOCIAL_OAUTH_ENCRYPTION_SECRET"];
    const version = env["META_GRAPH_API_VERSION"];
    if (!clientId || !clientSecret || !encryption || encryption.length < 64) return null;
    if (rede !== "youtube" && (!version || !/^v\d+\.\d+$/.test(version))) return null;
    if (rede === "facebook" && env["FACEBOOK_USER_POSTS_APPROVED"] !== "true") return null;
    return { clientId, clientSecret, encryption, version: version ?? "" };
  },
);
export const exigirValidador = createServerOnlyFn(
  async (db: SupabaseClient<Database>, usuario: string) => {
    const { data, error } = await db
      .from("user_roles")
      .select("role")
      .eq("user_id", usuario)
      .eq("role", "validador");
    if (error || !data?.length)
      throw new Error("Conexões disponíveis somente para Validadores autenticados.");
  },
);
export const carregarTokenSocial = createServerOnlyFn(
  async (usuario: string, rede: RedeOAuth, config: ConfigSocial, validarPrazo: boolean) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin
      .from("conexoes_sociais_oauth")
      .select("credencial_cifrada,expira_em")
      .eq("usuario_id", usuario)
      .eq("rede", rede)
      .maybeSingle();
    if (error || !data) throw new Error("Conecte sua conta para consultar publicações.");
    if (validarPrazo && Date.parse(data.expira_em) <= Date.now())
      throw new Error("Sua autorização expirou. Conecte novamente.");
    const { decifrarSocial } = await import("./social-oauth-crypto.server");
    return decifrarSocial(data.credencial_cifrada, config.encryption, `${usuario}:${rede}:token`);
  },
);
