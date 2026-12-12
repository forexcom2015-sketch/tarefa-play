import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { AnalisePublicacaoSchema, PedidoResultadoSchema, numerosInteracoes } from "./resultados-publicacao";

export const obterResultadosPublicacao = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth]).inputValidator(PedidoResultadoSchema)
  .handler(async ({ context, data }) => {
    const { carregarResultadoAutorizado, carregarAvaliacoesLiberadas } = await import("./resultados-publicacao-acesso.server");
    const base = await carregarResultadoAutorizado(context.supabase, context.userId, data);
    const assinatura = await context.supabase.storage.from("criativos-publicacoes").createSignedUrl(base.publicacao.imagem_url, 3600);
    const imagem = assinatura.data?.signedUrl ?? null;
    if (!base.rodada || !base.resultado?.disponivel) return { ...base, imagem, avaliacoes: [], numeros: null, analise: null };
    const avaliacoes = await carregarAvaliacoesLiberadas(base.rodada.id, base.resultado.total_avaliacoes);
    const { data: registro, error } = await context.supabase.from("analises_publicacao").select("resultado,status,total_avaliacoes,atualizado_em").eq("rodada_id", base.rodada.id).maybeSingle();
    if (error) throw new Error("Não foi possível consultar a análise salva.");
    const analise = registro ? { status: registro.status, total: registro.total_avaliacoes, data: registro.atualizado_em, resultado: registro.resultado ? AnalisePublicacaoSchema.parse(registro.resultado) : null } : null;
    return { ...base, imagem, avaliacoes, numeros: numerosInteracoes(avaliacoes), analise };
  });

export const analisarResultadosPublicacao = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth]).inputValidator(PedidoResultadoSchema)
  .handler(async ({ context, data }) => {
    const { carregarResultadoAutorizado, carregarAvaliacoesLiberadas } = await import("./resultados-publicacao-acesso.server");
    const base = await carregarResultadoAutorizado(context.supabase, context.userId, data);
    if (!base.rodada || !base.resultado?.disponivel) throw new Error("A análise ficará disponível quando a rodada liberar os resultados privados.");
    const total = base.resultado.total_avaliacoes;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: anterior, error: erroAnterior } = await context.supabase.from("analises_publicacao").select("status,total_avaliacoes,resultado").eq("rodada_id", base.rodada.id).maybeSingle();
    if (erroAnterior) throw new Error("Não foi possível consultar a análise salva.");
    if (anterior?.status === "processando") throw new Error("Uma análise desta rodada já está em andamento. Atualize os resultados mais tarde.");
    if (anterior?.status === "concluida" && anterior.total_avaliacoes === total && anterior.resultado) return { ok: true };
    if (anterior) {
      const { data: reserva, error } = await supabaseAdmin.from("analises_publicacao").update({ status: "processando", total_avaliacoes: total, resultado: null }).eq("rodada_id", base.rodada.id).eq("status", anterior.status).eq("total_avaliacoes", anterior.total_avaliacoes).select("rodada_id");
      if (error || !reserva?.length) throw new Error("Outra análise foi iniciada. Atualize os resultados.");
    } else {
      const { error } = await supabaseAdmin.from("analises_publicacao").insert({ rodada_id: base.rodada.id, publicacao_id: base.publicacao.id, total_avaliacoes: total });
      if (error) throw new Error("Não foi possível iniciar a análise; atualize os resultados antes de tentar novamente.");
    }
    try {
      const avaliacoes = await carregarAvaliacoesLiberadas(base.rodada.id, total);
      const { analisarPublicacaoComIA } = await import("./analise-publicacao.server");
      const resultado = await analisarPublicacaoComIA(base.publicacao, avaliacoes);
      const { error } = await supabaseAdmin.from("analises_publicacao").update({ status: "concluida", resultado }).eq("rodada_id", base.rodada.id);
      if (error) throw new Error("A IA concluiu, mas não foi possível salvar a análise. Não gere novamente sem conferir os resultados.");
      return { ok: true };
    } catch (error) {
      await supabaseAdmin.from("analises_publicacao").update({ status: "falhou" }).eq("rodada_id", base.rodada.id);
      throw error;
    }
  });