import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, ChevronLeft, ChevronRight, RefreshCw, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { metadadosPagina } from "@/lib/seo";
import { analisarResultadosPublicacao, obterResultadosPublicacao } from "@/lib/resultados-publicacao.functions";
import { lerInteracoes, type PedidoResultado } from "@/lib/resultados-publicacao";

function opcoesResultados(pedido: PedidoResultado) {
  return queryOptions({ queryKey: ["resultados-publicacao", pedido], queryFn: () => obterResultadosPublicacao({ data: pedido }) });
}
export const Route = createFileRoute("/anunciante/resultados/$publicacaoId")({
  head: () => metadadosPagina("Resultados da publicação", "Consulte interações privadas, aprovações e análise dos comentários da sua publicação por IA."),
  validateSearch: (search: Record<string, unknown>): { rodadaId?: string } => typeof search["rodadaId"] === "string" ? { rodadaId: search["rodadaId"] } : {},
  loaderDeps: ({ search }) => search,
  loader: ({ context, params, deps }) => context.queryClient.ensureQueryData(opcoesResultados({ publicacaoId: params.publicacaoId, ...deps })),
  component: ResultadosPublicacao,
});

function ResultadosPublicacao() {
  const { publicacaoId } = Route.useParams();
  const search = Route.useSearch();
  const navigate = useNavigate();
  const consulta = useSuspenseQuery(opcoesResultados({ publicacaoId, ...search }));
  const dados = consulta.data;
  const analisar = useServerFn(analisarResultadosPublicacao);
  const [processando, setProcessando] = useState(false);
  const [erro, setErro] = useState("");
  const [pagina, setPagina] = useState(0);
  const analise = dados.analise?.resultado;
  const atual = dados.analise?.total === dados.resultado?.total_avaliacoes;
  const emAnalise = processando || dados.analise?.status === "processando";
  async function gerarAnalise() {
    if (!dados.rodada) return;
    setErro(""); setProcessando(true);
    try { await analisar({ data: { publicacaoId, rodadaId: dados.rodada.id } }); }
    catch (error) { setErro(error instanceof Error ? error.message : "Não foi possível analisar os comentários."); }
    finally { setProcessando(false); await consulta.refetch(); }
  }
  const sentimentos = analise?.classificacoes.reduce((totais, c) => ({ ...totais, [c.sentimento]: totais[c.sentimento] + 1 }), { positivo: 0, negativo: 0, neutro: 0, misto: 0 });

  return (
    <section className="space-y-6">
      <Button asChild variant="ghost" size="sm"><Link to="/anunciante/publicacoes"><ArrowLeft className="h-4 w-4" />Publicações</Link></Button>
      <header className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-2xl font-bold text-foreground">Resultados da publicação</h2><p className="mt-1 text-sm text-muted-foreground">Versão {dados.publicacao.versao} · Validação privada</p></div><Button variant="outline" size="sm" disabled={consulta.isFetching} onClick={() => { void consulta.refetch(); }}><RefreshCw className="h-4 w-4" />Atualizar</Button></header>
      {(erro || consulta.isRefetchError) && <p role="alert" className="text-sm text-destructive">{erro || "Não foi possível atualizar os resultados. Tente novamente."}</p>}
      <div className="grid items-start gap-5 border-y border-border py-5 sm:grid-cols-[10rem_1fr]">
        {dados.imagem ? <img src={dados.imagem} alt="Imagem da publicação avaliada" className="aspect-[4/5] w-full max-w-64 rounded-lg bg-muted object-contain sm:max-w-none" /> : <p className="text-sm text-muted-foreground">Imagem indisponível</p>}
        <div className="min-w-0 space-y-3"><p className="whitespace-pre-wrap break-words text-foreground">{dados.publicacao.legenda}</p><p className="text-sm text-muted-foreground">{dados.publicacao.oferta} · {Number(dados.publicacao.preco).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}</p>
          {dados.rodadas.length > 0 && <label className="block space-y-2 text-sm"><span>Rodada de validação</span><select value={dados.rodada?.id ?? ""} className="h-10 w-full max-w-md rounded-md border border-input bg-background px-3" onChange={(e) => { setPagina(0); setErro(""); void navigate({ to: "/anunciante/resultados/$publicacaoId", params: { publicacaoId }, search: { rodadaId: e.target.value } }); }}>{dados.rodadas.map((r) => <option key={r.id} value={r.id}>{new Date(r.criado_em).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" })} · {r.quantidade_concluida}/{r.quantidade_contratada} avaliações</option>)}</select></label>}
        </div>
      </div>
      {!dados.rodada ? <div className="space-y-3"><p className="text-muted-foreground">Esta publicação ainda não tem rodada de validação.</p><Button asChild><Link to="/anunciante/validacoes">Contratar validação</Link></Button></div> : !dados.resultado?.disponivel ? <p role="status" className="border-l-2 border-primary bg-muted p-4 text-sm text-foreground">Resultados e análise privados disponíveis após 100 avaliações. Recebidas: {dados.resultado?.total_avaliacoes ?? 0}.</p> : <>
        <section className="space-y-4"><h3 className="text-lg font-semibold">Aprovações dos Validadores</h3><dl className="grid grid-cols-2 gap-5 md:grid-cols-4">{[["Avaliações", dados.resultado.total_avaliacoes], ["Aprovação", `${dados.resultado.percentual_aprovacao?.toFixed(1)}%`], ["Compraria", `${dados.resultado.percentual_compraria?.toFixed(1)}%`], ["Nota dos Validadores", `${dados.resultado.nota_geral?.toFixed(2)} / 5`]].map(([nome, valor]) => <div key={nome}><dt className="text-xs text-muted-foreground">{nome}</dt><dd className="mt-1 text-2xl font-bold text-primary">{valor}</dd></div>)}</dl><p className="text-xs text-muted-foreground">Aprovação: notas de produto, preço e divulgação iguais ou superiores a 4. A nota dos Validadores é calculada pelas regras existentes da rodada.</p></section>
        <section className="space-y-4 border-t border-border pt-5"><h3 className="text-lg font-semibold">Interações privadas registradas</h3><dl className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-6">{[["Curtidas", dados.numeros?.curtidas], ["Comentários", dados.numeros?.comentarios], ["Compartilhamentos", dados.numeros?.compartilhamentos], ["Amigos marcados", dados.numeros?.marcacoes], ["Salvos", dados.numeros?.salvos], ["Não gostei", dados.numeros?.naoGostei]].map(([nome, valor]) => <div key={nome}><dt className="text-xs text-muted-foreground">{nome}</dt><dd className="mt-1 text-xl font-semibold">{valor}</dd></div>)}</dl><p className="text-xs text-muted-foreground">Somente interações enviadas com a avaliação; não são métricas do Instagram.</p></section>
        <section className="space-y-4 border-t border-border pt-5"><div className="flex flex-wrap items-center justify-between gap-3"><h3 className="text-lg font-semibold">Análise dos comentários por IA</h3><Button disabled={emAnalise || Boolean(analise && atual)} onClick={() => { void gerarAnalise(); }}><Sparkles className="h-4 w-4" />{emAnalise ? "Analisando..." : analise && atual ? "Análise salva" : analise ? "Analisar novas avaliações" : "Analisar comentários"}</Button></div>
          {emAnalise && <p role="status" className="text-sm text-muted-foreground">Análise em andamento. O resultado será salvo nesta rodada; você pode atualizar para conferir.</p>}
          {dados.analise?.status === "falhou" && <p className="text-sm text-destructive">A última análise não foi concluída. Nenhuma nova tentativa foi iniciada automaticamente.</p>}
          {analise ? <div className="space-y-4"><div className="flex flex-wrap items-baseline gap-3"><p className="text-3xl font-bold text-primary">{analise.nota.toFixed(1)}<span className="text-sm font-normal text-muted-foreground"> / 10 · Nota editorial da IA</span></p><span className="text-xs text-muted-foreground">{dados.analise?.total} avaliações · {dados.analise && new Date(dados.analise.data).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}</span></div>{!atual && <p className="text-sm text-muted-foreground">Há novas avaliações; esta análise usa o conjunto anterior.</p>}<p className="text-sm text-foreground">{analise.resumo}</p><dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">{[["Positivos", sentimentos?.positivo], ["Negativos", sentimentos?.negativo], ["Neutros", sentimentos?.neutro], ["Mistos", sentimentos?.misto]].map(([nome, total]) => <div key={nome}><dt className="text-xs text-muted-foreground">{nome}</dt><dd className="text-xl font-semibold">{total}</dd></div>)}</dl><div className="grid gap-5 sm:grid-cols-2"><div><h4 className="font-semibold">Pontos positivos</h4><ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted-foreground">{analise.pontos_positivos.map((p, i) => <li key={i}>{p}</li>)}</ul></div><div><h4 className="font-semibold">Pontos negativos</h4><ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted-foreground">{analise.pontos_negativos.map((p, i) => <li key={i}>{p}</li>)}</ul></div></div><h4 className="font-semibold">Melhorias sugeridas</h4><ol className="divide-y divide-border">{analise.melhorias.map((m, i) => <li key={i} className="space-y-1 py-3"><p className="text-xs font-medium uppercase text-primary">Prioridade {m.prioridade === "media" ? "média" : m.prioridade}</p><p className="font-medium">{m.acao}</p><p className="text-sm text-muted-foreground">{m.motivo}</p></li>)}</ol></div> : <p className="text-sm text-muted-foreground">Nenhuma análise salva para esta rodada.</p>}
          <p className="text-xs text-muted-foreground">A análise pode conter erros; não altera a aprovação, as notas ou os pagamentos.</p>
        </section>
        <section className="space-y-4 border-t border-border pt-5"><h3 className="text-lg font-semibold">Comentários e motivos das avaliações</h3><div className="divide-y divide-border">{dados.avaliacoes.slice(pagina * 20, (pagina + 1) * 20).map((a, indice) => { const interacoes = lerInteracoes(a.interacoes); const referencia = pagina * 20 + indice + 1; const sentimento = atual ? analise?.classificacoes.find((c) => c.referencia === referencia)?.sentimento : null; return <article key={a.id} className="space-y-2 py-4"><div className="flex flex-wrap justify-between gap-2 text-xs text-muted-foreground"><span>Avaliação {referencia}{sentimento ? ` · ${sentimento}` : ""}</span><span>{new Date(a.criado_em).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" })}</span></div><p className="whitespace-pre-wrap break-words text-sm">{a.comentario}</p>{interacoes.comentarios?.map((c, i) => <p key={i} className="whitespace-pre-wrap break-words border-l-2 border-border pl-3 text-sm text-muted-foreground">{c.texto}</p>)}</article>; })}</div><div className="flex items-center justify-between"><Button variant="outline" size="icon" aria-label="Comentários anteriores" disabled={pagina === 0} onClick={() => setPagina((p) => p - 1)}><ChevronLeft className="h-4 w-4" /></Button><span className="text-xs text-muted-foreground">Página {pagina + 1} de {Math.max(1, Math.ceil(dados.avaliacoes.length / 20))}</span><Button variant="outline" size="icon" aria-label="Próximos comentários" disabled={(pagina + 1) * 20 >= dados.avaliacoes.length} onClick={() => setPagina((p) => p + 1)}><ChevronRight className="h-4 w-4" /></Button></div></section>
      </>}
    </section>
  );
}