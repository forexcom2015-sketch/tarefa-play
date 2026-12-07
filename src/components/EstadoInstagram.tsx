import { ArrowLeft, CheckCircle2, Circle, ExternalLink, Instagram, RefreshCw } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import type { ConexaoSocial } from "@/lib/social-oauth";

type Props = {
  conexao: ConexaoSocial | undefined;
  atualizando: boolean;
  erro: boolean;
  atualizar: () => void;
  atualizadoEm: number;
};

export function EstadoInstagram({ conexao, atualizando, erro, atualizar, atualizadoEm }: Props) {
  const configurada = conexao?.configurada === true;
  const conectada = conexao?.conectada === true;
  const estado = !conexao
    ? "Estado indisponível"
    : !configurada
      ? "Aguardando configuração"
      : conectada
        ? "Conta conectada"
        : conexao.nome
          ? "Autorização expirada"
          : "Aguardando sua autorização";
  const passos = [
    {
      titulo: "Confirmar aprovação e publicação na Meta",
      detalhe: "A administração deve confirmar o acesso aprovado à permissão instagram_business_basic e colocar o aplicativo Meta em modo público (Live).",
      concluido: false,
      status: "Confirmação externa",
    },
    {
      titulo: "Conferir o endereço de retorno",
      detalhe: "A administração deve cadastrar este endereço no Instagram Login do aplicativo Meta:",
      concluido: false,
      status: "Conferir na Meta",
    },
    {
      titulo: "Configurar a integração no Tarefa-Play",
      detalhe: "A administração deve salvar o Instagram App ID, o App Secret e a versão da API nos campos seguros e publicar a atualização. As credenciais nunca devem ser enviadas pelo chat.",
      concluido: configurada,
      status: configurada ? "Configuração disponível" : "Pendente",
    },
    {
      titulo: "Autorizar sua conta profissional",
      detalhe: "Cada Validador conecta a própria conta de empresa ou criador e autoriza a consulta às suas publicações, sem compartilhar a senha.",
      concluido: conectada,
      status: conectada ? "Autorizada" : configurada ? "Sua autorização pendente" : "Após a configuração",
    },
    {
      titulo: "Consultar suas publicações",
      detalhe: "Após conectar, abra Contas conectadas e consulte Publicações para confirmar o acesso permitido pelo Instagram.",
      concluido: false,
      status: "Consulta a confirmar",
    },
  ];

  return (
    <section className="space-y-6">
      <Button asChild variant="ghost" size="sm">
        <Link to="/validador/conexoes"><ArrowLeft className="h-4 w-4" />Contas conectadas</Link>
      </Button>
      <div className="flex items-center gap-3">
        <Instagram className="h-8 w-8 shrink-0 text-instagram" />
        <h2 className="text-xl font-bold text-foreground">Conexão com Instagram</h2>
      </div>
      <div className="space-y-3 border-y border-border py-5">
        <p role="status" className="font-semibold text-foreground">{estado}</p>
        {conexao?.nome && <p className="break-words text-sm text-muted-foreground">Conta: {conexao.nome}</p>}
        {conexao?.expiraEm && (
          <p className="text-sm text-muted-foreground">
            Validade da autorização: {new Date(conexao.expiraEm).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}
          </p>
        )}
        <p className="text-sm text-muted-foreground">A aprovação da Meta não é consultada automaticamente. Configuração disponível não confirma aprovação nem acesso às publicações.</p>
        {erro && <p role="alert" className="text-sm text-destructive">Não foi possível atualizar. O estado exibido é da última consulta; tente novamente.</p>}
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" disabled={atualizando} onClick={atualizar}>
            <RefreshCw className={`h-4 w-4 ${atualizando ? "motion-safe:animate-spin" : ""}`} />
            {atualizando ? "Atualizando..." : "Atualizar estado"}
          </Button>
          {configurada && <Button asChild size="sm"><Link to="/validador/conexoes">{conectada ? "Consultar publicações" : conexao?.nome ? "Reconectar Instagram" : "Conectar Instagram"}</Link></Button>}
        </div>
        {atualizadoEm > 0 && <p className="text-xs text-muted-foreground">Última consulta: {new Date(atualizadoEm).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}</p>}
      </div>
      <div>
        <h3 className="font-semibold text-foreground">Etapas para ativação</h3>
        <ol className="mt-4 divide-y divide-border">
          {passos.map((passo, indice) => {
            const Icone = passo.concluido ? CheckCircle2 : Circle;
            return (
              <li key={passo.titulo} className="flex gap-3 py-4 first:pt-0">
                <Icone className={`mt-1 h-5 w-5 shrink-0 ${passo.concluido ? "text-accent" : "text-muted-foreground"}`} aria-hidden />
                <div className="min-w-0 space-y-2">
                  <h4 className="text-sm font-semibold text-foreground">{indice + 1}. {passo.titulo}</h4>
                  <p className="text-xs font-medium text-primary">{passo.status}</p>
                  <p className="text-sm text-muted-foreground">{passo.detalhe}</p>
                  {indice === 1 && <code className="block break-all text-xs text-foreground">https://hush-market-signal.lovable.app/api/public/social/instagram/retorno</code>}
                </div>
              </li>
            );
          })}
        </ol>
      </div>
      <Button asChild variant="outline" className="w-full">
        <a href="https://developers.facebook.com/apps/" target="_blank" rel="noopener noreferrer"><ExternalLink className="h-4 w-4" />Painel Meta para a administração</a>
      </Button>
    </section>
  );
}