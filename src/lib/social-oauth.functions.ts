import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  autorizacaoValida,
  redeOAuth,
  redesOAuth,
  origemOAuth,
  type ConexaoSocial,
} from "./social-oauth";

export const statusConexoesSociais = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<ConexaoSocial[]> => {
    const { exigirValidador, configSocial } = await import("./social-oauth-storage.server");
    await exigirValidador(context.supabase, context.userId);
    const configuracoes = redesOAuth.map((rede) => ({
      rede,
      configurada: Boolean(configSocial(rede, process.env)),
    }));
    if (!configuracoes.some((c) => c.configurada))
      return configuracoes.map((c) => ({ ...c, conectada: false, nome: null, expiraEm: null }));
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin
      .from("conexoes_sociais_oauth")
      .select("rede,conta_nome,expira_em")
      .eq("usuario_id", context.userId);
    if (error) throw new Error("Não foi possível consultar suas conexões.");
    return configuracoes.map((c) => {
      const row = data?.find((r) => r.rede === c.rede);
      return {
        ...c,
        conectada: Boolean(row && Date.parse(row.expira_em) > Date.now()),
        nome: row?.conta_nome ?? null,
        expiraEm: row?.expira_em ?? null,
      };
    });
  });

export const iniciarConexaoSocial = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input: unknown) => z.object({ rede: redeOAuth, origem: origemOAuth }).parse(input))
  .handler(async ({ data, context }) => {
    const { exigirValidador, configSocial } = await import("./social-oauth-storage.server");
    await exigirValidador(context.supabase, context.userId);
    const config = configSocial(data.rede, process.env);
    if (!config) throw new Error("Esta rede ainda aguarda configuração pela administração.");
    const { hashSocial, cifrarSocial } = await import("./social-oauth-crypto.server");
    const { urlAutorizarSocial } = await import("./social-oauth-provider.server");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const estado = crypto.randomUUID() + crypto.randomUUID();
    const { error } = await supabaseAdmin
      .from("autorizacoes_sociais_oauth")
      .insert({
        estado_hash: await hashSocial(estado),
        usuario_id: context.userId,
        rede: data.rede,
        origem: data.origem,
        verificador_cifrado: await cifrarSocial(
          estado,
          config.encryption,
          `${context.userId}:${data.rede}:estado`,
        ),
        expira_em: new Date(Date.now() + 600000).toISOString(),
      });
    if (error) throw new Error("Não foi possível iniciar a autorização.");
    await supabaseAdmin
      .from("autorizacoes_sociais_oauth")
      .delete()
      .eq("usuario_id", context.userId)
      .lt("expira_em", new Date().toISOString());
    return { url: urlAutorizarSocial(data.rede, config, data.origem, estado), estado };
  });

export const concluirConexaoSocial = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input: unknown) =>
    z
      .object({
        rede: redeOAuth,
        estado: z.string().min(32).max(256),
        codigo: z.string().min(1).max(4096),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const { exigirValidador, configSocial } = await import("./social-oauth-storage.server");
    await exigirValidador(context.supabase, context.userId);
    const config = configSocial(data.rede, process.env);
    if (!config) throw new Error("Esta conexão ainda não está configurada.");
    const { hashSocial, cifrarSocial, decifrarSocial } =
      await import("./social-oauth-crypto.server");
    const { trocarCodigoSocial } = await import("./social-oauth-provider.server");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // Atomic consume, scoped to the authenticated caller, provider and deadline. Never reusable.
    const { data: rows, error } = await supabaseAdmin
      .from("autorizacoes_sociais_oauth")
      .delete()
      .eq("estado_hash", await hashSocial(data.estado))
      .eq("usuario_id", context.userId)
      .eq("rede", data.rede)
      .gt("expira_em", new Date().toISOString())
      .select();
    const registro = rows?.[0];
    if (error || !registro || !autorizacaoValida(registro, context.userId, data.rede, Date.now()))
      throw new Error("Autorização inválida ou expirada. Conecte novamente.");
    if (
      (await decifrarSocial(
        registro.verificador_cifrado,
        config.encryption,
        `${context.userId}:${data.rede}:estado`,
      )) !== data.estado
    )
      throw new Error("Autorização inválida.");
    const conexao = await trocarCodigoSocial(data.rede, config, registro.origem, data.codigo);
    const { error: saveError } = await supabaseAdmin
      .from("conexoes_sociais_oauth")
      .upsert({
        usuario_id: context.userId,
        rede: data.rede,
        credencial_cifrada: await cifrarSocial(
          conexao.token,
          config.encryption,
          `${context.userId}:${data.rede}:token`,
        ),
        conta_id: conexao.contaId,
        conta_nome: conexao.contaNome,
        expira_em: new Date(conexao.expires).toISOString(),
      });
    if (saveError) throw new Error("Não foi possível salvar a conexão. Autorize novamente.");
    return { ok: true };
  });

export const consultarPublicacoesSociais = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input: unknown) => z.object({ rede: redeOAuth }).parse(input))
  .handler(async ({ data, context }) => {
    const { exigirValidador, configSocial, carregarTokenSocial } =
      await import("./social-oauth-storage.server");
    await exigirValidador(context.supabase, context.userId);
    const config = configSocial(data.rede, process.env);
    if (!config) throw new Error("Esta rede aguarda configuração.");
    const token = await carregarTokenSocial(context.userId, data.rede, config, true);
    const { publicacoesSocial } = await import("./social-oauth-provider.server");
    return publicacoesSocial(data.rede, config, token);
  });

export const desconectarContaSocial = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input: unknown) => z.object({ rede: redeOAuth }).parse(input))
  .handler(async ({ data, context }) => {
    const { exigirValidador, configSocial, carregarTokenSocial } =
      await import("./social-oauth-storage.server");
    await exigirValidador(context.supabase, context.userId);
    const config = configSocial(data.rede, process.env);
    if (!config) throw new Error("Esta rede aguarda configuração.");
    const token = await carregarTokenSocial(context.userId, data.rede, config, false);
    const { revogarSocial } = await import("./social-oauth-provider.server");
    await revogarSocial(data.rede, config, token);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("conexoes_sociais_oauth")
      .delete()
      .eq("usuario_id", context.userId)
      .eq("rede", data.rede);
    if (error) throw new Error("Não foi possível remover a conexão. Tente novamente.");
    return { ok: true };
  });
