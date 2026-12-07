import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  Instagram,
  Facebook,
  Youtube,
  Link2,
  Unplug,
  RefreshCw,
  ArrowLeft,
  ExternalLink,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { metadadosPagina } from "@/lib/seo";
import { nomesOAuth, type RedeOAuth, type PublicacaoSocial } from "@/lib/social-oauth";
import { aguardarAutorizacaoSocial } from "@/lib/social-oauth-popup";
import {
  statusConexoesSociais,
  iniciarConexaoSocial,
  concluirConexaoSocial,
  consultarPublicacoesSociais,
  desconectarContaSocial,
} from "@/lib/social-oauth.functions";

const conexoesQuery = queryOptions({
  queryKey: ["conexoes-sociais"],
  queryFn: () => statusConexoesSociais(),
});
const icones = { instagram: Instagram, facebook: Facebook, youtube: Youtube };
export const Route = createFileRoute("/validador/conexoes")({
  head: () =>
    metadadosPagina(
      "Contas conectadas",
      "Gerencie autorizações de consulta das suas contas de Instagram, Facebook e YouTube.",
    ),
  loader: ({ context }) => context.queryClient.ensureQueryData(conexoesQuery),
  component: ConexoesValidador,
});

function ConexoesValidador() {
  const { data: conexoes } = useSuspenseQuery(conexoesQuery);
  const queryClient = useQueryClient();
  const iniciar = useServerFn(iniciarConexaoSocial);
  const concluir = useServerFn(concluirConexaoSocial);
  const consultar = useServerFn(consultarPublicacoesSociais);
  const desconectar = useServerFn(desconectarContaSocial);
  const [ocupada, setOcupada] = useState<RedeOAuth | null>(null);
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");
  const [publicacoes, setPublicacoes] = useState<Partial<Record<RedeOAuth, PublicacaoSocial[]>>>(
    {},
  );

  async function acao(rede: RedeOAuth, tipo: "conectar" | "consultar" | "desconectar") {
    if (
      tipo === "desconectar" &&
      !window.confirm(`Revogar a autorização do ${nomesOAuth[rede]} e remover a conexão?`)
    )
      return;
    const popup =
      tipo === "conectar"
        ? window.open("about:blank", "tarefa-play-autorizacao", "width=600,height=720")
        : null;
    setErro("");
    setAviso("");
    setOcupada(rede);
    try {
      if (tipo === "conectar") {
        if (!popup)
          throw new Error("Permita a abertura da janela de autorização e tente novamente.");
        const inicio = await iniciar({ data: { rede, origem: window.location.origin } });
        const aguardando = aguardarAutorizacaoSocial(popup, rede, inicio.estado);
        popup.location.href = inicio.url;
        const codigo = await aguardando;
        await concluir({ data: { rede, estado: inicio.estado, codigo } });
        setPublicacoes((atuais) => ({ ...atuais, [rede]: undefined }));
        await queryClient.invalidateQueries({ queryKey: conexoesQuery.queryKey });
        setAviso(`Conexão com ${nomesOAuth[rede]} autorizada.`);
      } else if (tipo === "consultar") {
        const lista = await consultar({ data: { rede } });
        setPublicacoes((atuais) => ({ ...atuais, [rede]: lista }));
        setAviso(`Consulta ao ${nomesOAuth[rede]} concluída.`);
      } else {
        await desconectar({ data: { rede } });
        setPublicacoes((atuais) => ({ ...atuais, [rede]: undefined }));
        await queryClient.invalidateQueries({ queryKey: conexoesQuery.queryKey });
        setAviso(`Conexão com ${nomesOAuth[rede]} removida.`);
      }
    } catch (error) {
      setErro(
        error instanceof Error ? error.message : "Não foi possível concluir. Tente novamente.",
      );
    } finally {
      popup?.close();
      setOcupada(null);
    }
  }

  return (
    <section className="space-y-5">
      <Button asChild variant="ghost" size="sm">
        <Link to="/validador/perfil">
          <ArrowLeft className="h-4 w-4" />
          Perfil
        </Link>
      </Button>
      <h2 className="text-xl font-bold text-foreground">Contas conectadas</h2>
      <Button asChild variant="outline" size="sm">
        <Link to="/validador/instagram"><Instagram className="h-4 w-4" />Estado e ativação do Instagram</Link>
      </Button>
      {erro && (
        <p role="alert" className="text-sm text-destructive">
          {erro}
        </p>
      )}
      {aviso && (
        <p role="status" className="text-sm text-foreground">
          {aviso}
        </p>
      )}
      {conexoes.map((conexao) => {
        const Icone = icones[conexao.rede];
        const lista = publicacoes[conexao.rede];
        return (
          <article key={conexao.rede} className="rounded-lg border border-border bg-card p-4">
            <div className="flex items-center gap-3">
              <Icone className="h-6 w-6 shrink-0 text-primary" />
              <h3 className="font-semibold text-foreground">{nomesOAuth[conexao.rede]}</h3>
            </div>
            <p className="mt-3 break-words text-sm text-muted-foreground">
              {!conexao.configurada
                ? "Aguardando configuração pela administração"
                : conexao.conectada
                  ? `Conectada: ${conexao.nome}`
                  : conexao.nome
                    ? "Autorização expirada"
                    : "Não conectada"}
            </p>
            {conexao.rede === "instagram" && (
              <p className="mt-1 text-xs text-muted-foreground">
                Disponível para contas profissionais.
              </p>
            )}
            {conexao.rede === "facebook" && (
              <p className="mt-1 text-xs text-muted-foreground">
                Consulta sujeita à aprovação da Meta.
              </p>
            )}
            {conexao.configurada && (
              <div className="mt-4 flex flex-wrap gap-2">
                <Button
                  size="sm"
                  disabled={ocupada !== null}
                  onClick={() => void acao(conexao.rede, "conectar")}
                >
                  <Link2 className="h-4 w-4" />
                  {ocupada === conexao.rede
                    ? "Aguarde..."
                    : conexao.nome
                      ? "Reconectar"
                      : "Conectar conta"}
                </Button>
                {conexao.conectada && (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={ocupada !== null}
                    onClick={() => void acao(conexao.rede, "consultar")}
                  >
                    <RefreshCw className="h-4 w-4" />
                    Publicações
                  </Button>
                )}
                {conexao.nome && (
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={ocupada !== null}
                    onClick={() => void acao(conexao.rede, "desconectar")}
                  >
                    <Unplug className="h-4 w-4" />
                    Desconectar
                  </Button>
                )}
              </div>
            )}
            {lista && (
              <div className="mt-4 divide-y divide-border border-t border-border">
                {lista.length === 0 ? (
                  <p className="pt-3 text-sm text-muted-foreground">
                    Nenhuma publicação disponível nesta conta.
                  </p>
                ) : (
                  lista.map((p) => (
                    <div key={p.id} className="py-3">
                      <p className="whitespace-pre-wrap break-words text-sm text-foreground">
                        {p.texto}
                      </p>
                      {p.data && (
                        <p className="mt-1 text-xs text-muted-foreground">
                          {new Date(p.data).toLocaleDateString("pt-BR", {
                            timeZone: "America/Sao_Paulo",
                          })}
                        </p>
                      )}
                      {/^https:\/\//.test(p.link) && (
                        <Button asChild variant="link" size="sm" className="px-0">
                          <a href={p.link} target="_blank" rel="noopener noreferrer">
                            <ExternalLink className="h-3 w-3" />
                            Abrir publicação
                          </a>
                        </Button>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}
          </article>
        );
      })}
    </section>
  );
}
