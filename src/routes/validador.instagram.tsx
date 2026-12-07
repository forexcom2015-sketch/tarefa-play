import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { EstadoInstagram } from "@/components/EstadoInstagram";
import { statusConexoesSociais } from "@/lib/social-oauth.functions";
import { metadadosPagina } from "@/lib/seo";

const conexoesQuery = queryOptions({
  queryKey: ["conexoes-sociais"],
  queryFn: () => statusConexoesSociais(),
});

export const Route = createFileRoute("/validador/instagram")({
  head: () => metadadosPagina("Estado do Instagram", "Acompanhe sua conexão com Instagram e as etapas pendentes de ativação após a aprovação da Meta."),
  loader: ({ context }) => context.queryClient.ensureQueryData(conexoesQuery),
  component: TelaInstagram,
});

function TelaInstagram() {
  const consulta = useSuspenseQuery(conexoesQuery);
  return <EstadoInstagram
    conexao={consulta.data.find((item) => item.rede === "instagram")}
    atualizando={consulta.isFetching}
    erro={consulta.isRefetchError}
    atualizadoEm={consulta.dataUpdatedAt}
    atualizar={() => { void consulta.refetch(); }}
  />;
}