import { useRef, useState, type ReactNode } from "react";
import { Bookmark, ChevronRight, Heart, MessageCircle, MoreHorizontal, Send, ThumbsDown, Trash2, UserRound, UserRoundPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { adicionarComentario, removerComentario, type InteracoesInternas } from "@/lib/interacoes-internas";

type Props = {
  imagem: string; legenda: string; oferta: string; preco: number | string; categoria: string;
  interacoes: InteracoesInternas;
  alterar: (atualizar: (atual: InteracoesInternas) => InteracoesInternas) => void;
};

export function PublicacaoInterna({ imagem, legenda, oferta, preco, categoria, interacoes, alterar }: Props) {
  const [rascunho, setRascunho] = useState("");
  const [aberto, setAberto] = useState<"amigos" | "compartilhar" | "detalhes" | null>(null);
  const [nomes, setNomes] = useState("");
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");
  const [legendaCompleta, setLegendaCompleta] = useState(false);
  const campo = useRef<HTMLInputElement>(null);
  const valor = Number(preco).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  const autor = "Anunciante";

  function abrir(tipo: typeof aberto) { setNomes(""); setErro(""); setAberto(tipo); }
  function comentar() {
    if (!rascunho.trim()) return;
    alterar((atual) => adicionarComentario(atual, rascunho, crypto.randomUUID()));
    setRascunho("");
    setAviso("Comentário adicionado à avaliação privada.");
  }
  function confirmarNomes() {
    const lista = nomes.split(/[\s,;]+/).filter(Boolean).map((n) => n.replace(/^@/, ""));
    if (!lista.length || lista.some((n) => !/^[A-Za-z0-9_.]+$/.test(n))) { setErro("Informe nomes de usuário, separados por espaço ou vírgula."); return; }
    const unicos = [...new Set(lista)];
    if (aberto === "amigos") {
      setRascunho((texto) => `${texto.trim()} ${unicos.map((n) => `@${n}`).join(" ")} `.trimStart());
      setAviso("Marcações adicionadas ao comentário.");
      requestAnimationFrame(() => campo.current?.focus());
    } else {
      alterar((atual) => ({ ...atual, compartilhar: true, compartilhado_com: [...new Set([...atual.compartilhado_com, ...unicos])] }));
      setAviso("Compartilhamento simulado registrado na avaliação privada.");
    }
    setAberto(null);
  }
  function textoMarcado(texto: string) {
    return texto.split(/(@[A-Za-z0-9_.]+)/g).map((parte, i) => parte.startsWith("@") ? <span key={i} className="text-primary">{parte}</span> : parte);
  }
  function ferramenta(nome: string, icone: ReactNode, acao: () => void, ativo?: boolean) {
    return <Tooltip><TooltipTrigger asChild><Button type="button" variant="ghost" size="icon" aria-label={nome} aria-pressed={ativo} onClick={acao} className="h-10 w-10 shrink-0">{icone}</Button></TooltipTrigger><TooltipContent>{nome}</TooltipContent></Tooltip>;
  }

  return (
    <TooltipProvider>
      <article className="overflow-hidden rounded-lg border border-border bg-card text-card-foreground">
        <header className="flex items-center gap-3 px-3 py-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border bg-muted"><UserRound className="h-5 w-5" /></span>
          <div className="min-w-0 flex-1"><p className="text-sm font-semibold">{autor}</p><p className="text-xs text-muted-foreground">Avaliação privada · {categoria}</p></div>
          {ferramenta("Detalhes da publicação", <MoreHorizontal className="h-5 w-5" />, () => abrir("detalhes"))}
        </header>
        <img src={imagem} alt="Produto da publicação em avaliação" className="aspect-[4/5] w-full bg-muted object-contain" />
        <Button variant="ghost" onClick={() => abrir("detalhes")} className="flex h-11 w-full justify-between rounded-none border-y border-border bg-secondary px-3 text-primary"><span>Ver oferta · {valor}</span><ChevronRight className="h-4 w-4" /></Button>
        <div className="px-2 pt-1">
          <div className="flex items-center gap-1">
            {ferramenta("Curtir", <Heart className={`h-6 w-6 ${interacoes.curtir ? "fill-current text-instagram" : ""}`} />, () => alterar((a) => ({ ...a, curtir: !a.curtir })), interacoes.curtir)}
            {ferramenta("Comentar", <MessageCircle className="h-6 w-6" />, () => campo.current?.focus())}
            {ferramenta("Compartilhar", <Send className={`h-6 w-6 ${interacoes.compartilhar ? "text-primary" : ""}`} />, () => abrir("compartilhar"), interacoes.compartilhar)}
            <span className="flex-1" />
            {ferramenta("Salvar publicação", <Bookmark className={`h-6 w-6 ${interacoes.salvar ? "fill-current text-primary" : ""}`} />, () => alterar((a) => ({ ...a, salvar: !a.salvar })), interacoes.salvar)}
          </div>
          <div className="space-y-2 px-1 pb-3 text-sm">
            {interacoes.curtir && <p className="font-semibold">Curtido por você</p>}
            <p className="whitespace-pre-wrap break-words"><span className="font-semibold">{autor} </span>{textoMarcado(legendaCompleta || legenda.length <= 160 ? legenda : `${legenda.slice(0, 160)}…`)}{legenda.length > 160 && <Button variant="link" size="sm" className="h-auto px-1 py-0" onClick={() => setLegendaCompleta((a) => !a)}>{legendaCompleta ? "menos" : "mais"}</Button>}</p>
            <p className="text-xs text-muted-foreground">Interações simuladas · sem envio ao Instagram</p>
            {interacoes.compartilhado_com.length > 0 && <p className="break-words text-xs text-muted-foreground">Compartilhado na simulação com {interacoes.compartilhado_com.map((n) => `@${n}`).join(", ")}</p>}
            <div className="flex items-center gap-1 text-xs text-muted-foreground">{ferramenta("Não gostei", <ThumbsDown className={`h-4 w-4 ${interacoes.deslike ? "text-primary" : ""}`} />, () => alterar((a) => ({ ...a, deslike: !a.deslike })), interacoes.deslike)}<span>Não gostei</span></div>
            <Button variant="link" className="h-auto p-0 text-muted-foreground" onClick={() => campo.current?.focus()}>Comentários ({interacoes.comentarios.length})</Button>
            <div className="max-h-72 space-y-3 overflow-y-auto" aria-live="polite">
              {interacoes.comentarios.map((c) => <div key={c.id} className="flex items-start gap-2"><p className="min-w-0 flex-1 whitespace-pre-wrap break-words"><span className="font-semibold">Você </span>{textoMarcado(c.texto)}</p><div className="flex shrink-0">{ferramenta("Curtir comentário", <Heart className={`h-4 w-4 ${c.curtido ? "fill-current text-instagram" : ""}`} />, () => alterar((a) => ({ ...a, comentarios: a.comentarios.map((item) => item.id === c.id ? { ...item, curtido: !item.curtido } : item) })), c.curtido)}{ferramenta("Excluir comentário", <Trash2 className="h-4 w-4" />, () => alterar((a) => removerComentario(a, c.id)))}</div></div>)}
            </div>
          </div>
        </div>
        <form className="flex items-center gap-1 border-t border-border px-2 py-2" onSubmit={(e) => { e.preventDefault(); comentar(); }}>
          {ferramenta("Marcar amigos", <UserRoundPlus className="h-5 w-5" />, () => abrir("amigos"))}
          <Input ref={campo} aria-label="Seu comentário" placeholder="Adicione um comentário…" value={rascunho} maxLength={2000} onChange={(e) => setRascunho(e.target.value)} className="min-w-0 flex-1 border-0 shadow-none" />
          <Button type="submit" variant="ghost" size="sm" className="px-2 text-primary" disabled={!rascunho.trim()}>Publicar</Button>
        </form>
      </article>
      {aviso && <p role="status" className="mt-2 text-xs text-muted-foreground">{aviso}</p>}
      <Dialog open={aberto !== null} onOpenChange={(open) => { if (!open) setAberto(null); }}>
        <DialogContent className="max-w-[calc(100%-2rem)] sm:max-w-sm">
          <DialogTitle>{aberto === "amigos" ? "Marcar amigos" : aberto === "compartilhar" ? "Compartilhar na simulação" : "Detalhes da publicação"}</DialogTitle>
          <DialogDescription>{aberto === "detalhes" ? "Oferta da avaliação privada" : "Sem notificações, mensagens ou envio ao Instagram."}</DialogDescription>
          {aberto === "detalhes" ? <div className="space-y-3"><p className="text-xl font-bold">{valor}</p><p className="whitespace-pre-wrap break-words text-sm">{oferta}</p><p className="text-xs text-muted-foreground">{categoria}</p></div> : <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); confirmarNomes(); }}><label className="block space-y-2 text-sm"><span>Nomes de usuário</span><Input autoFocus value={nomes} maxLength={2000} onChange={(e) => setNomes(e.target.value)} placeholder="@amigo, @outra_pessoa" /></label>{erro && <p role="alert" className="text-sm text-destructive">{erro}</p>}<Button type="submit" className="w-full">{aberto === "amigos" ? "Adicionar ao comentário" : "Confirmar compartilhamento"}</Button></form>}
        </DialogContent>
      </Dialog>
    </TooltipProvider>
  );
}