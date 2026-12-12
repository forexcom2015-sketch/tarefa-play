import { createServerOnlyFn } from "@tanstack/react-start";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import type { AvaliacaoPublicacao, PedidoResultado } from "./resultados-publicacao";

export const carregarResultadoAutorizado = createServerOnlyFn(async (db: SupabaseClient<Database>, usuario: string, pedido: PedidoResultado) => {
  const { data: papeis, error: erroPapel } = await db.from("user_roles").select("role").eq("user_id", usuario).eq("role", "anunciante");
  if (erroPapel || !papeis?.length) throw new Error("Resultados disponíveis somente para Anunciantes autenticados.");
  const { data: publicacao, error } = await db.from("publicacoes").select("id,legenda,oferta,preco,imagem_url,status,versao").eq("id", pedido.publicacaoId).eq("anunciante_id", usuario).maybeSingle();
  if (error || !publicacao) throw new Error("Publicação não encontrada ou sem permissão de acesso.");
  const { data: rodadas, error: erroRodadas } = await db.from("rodadas_validacao").select("id,status,quantidade_concluida,quantidade_contratada,criado_em").eq("publicacao_id", publicacao.id).order("criado_em", { ascending: false }).limit(100);
  if (erroRodadas) throw new Error("Não foi possível carregar as rodadas.");
  const rodada = pedido.rodadaId ? rodadas?.find((r) => r.id === pedido.rodadaId) : rodadas?.[0];
  if (pedido.rodadaId && !rodada) throw new Error("Rodada não pertence à sua publicação.");
  if (!rodada) return { publicacao, rodadas: rodadas ?? [], rodada: null, resultado: null };
  const { data: resultados, error: erroResultado } = await db.rpc("obter_resultado_validacao", { p_rodada_id: rodada.id });
  const resultado = resultados?.[0];
  if (erroResultado || !resultado) throw new Error("Não foi possível carregar o resultado privado.");
  return { publicacao, rodadas: rodadas ?? [], rodada, resultado };
});

export const carregarAvaliacoesLiberadas = createServerOnlyFn(async (rodadaId: string, total: number): Promise<AvaliacaoPublicacao[]> => {
  // Called only after the authenticated owner and the existing result-release RPC were checked.
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const avaliacoes: AvaliacaoPublicacao[] = [];
  for (let inicio = 0; inicio < total; inicio += 1000) {
    const { data, error } = await supabaseAdmin.from("avaliacoes").select("id,comentario,nota_produto,nota_preco,nota_divulgacao,compraria,interacoes,criado_em").eq("rodada_id", rodadaId).order("criado_em").order("id").range(inicio, Math.min(inicio + 999, total - 1));
    if (error) throw new Error("Não foi possível carregar as avaliações desta rodada.");
    avaliacoes.push(...(data ?? []));
  }
  if (avaliacoes.length !== total) throw new Error("A rodada foi atualizada. Atualize os resultados antes de continuar.");
  return avaliacoes;
});