import { z } from "zod";
import type { Json } from "@/integrations/supabase/types";

export const PedidoResultadoSchema = z.object({ publicacaoId: z.string().uuid(), rodadaId: z.string().uuid().optional() });
export type PedidoResultado = z.infer<typeof PedidoResultadoSchema>;
export type AvaliacaoPublicacao = {
  id: string; comentario: string; nota_produto: number; nota_preco: number; nota_divulgacao: number;
  compraria: string; interacoes: Json; criado_em: string;
};
const InteracoesSchema = z.object({
  curtir: z.boolean().optional(), deslike: z.boolean().optional(), comentar: z.boolean().optional(),
  compartilhar: z.boolean().optional(), salvar: z.boolean().optional(),
  comentarios: z.array(z.object({ texto: z.string() })).optional(),
  amigos_marcados: z.array(z.string()).optional(), compartilhado_com: z.array(z.string()).optional(),
});
export function lerInteracoes(valor: Json) {
  const resultado = InteracoesSchema.safeParse(valor);
  return resultado.success ? resultado.data : {};
}
export function numerosInteracoes(avaliacoes: AvaliacaoPublicacao[]) {
  return avaliacoes.reduce((n, a) => {
    const i = lerInteracoes(a.interacoes);
    return {
      curtidas: n.curtidas + Number(i.curtir === true),
      naoGostei: n.naoGostei + Number(i.deslike === true),
      comentarios: n.comentarios + (i.comentarios?.length ?? Number(i.comentar === true)),
      compartilhamentos: n.compartilhamentos + Number(i.compartilhar === true),
      salvos: n.salvos + Number(i.salvar === true),
      marcacoes: n.marcacoes + (i.amigos_marcados?.length ?? 0),
    };
  }, { curtidas: 0, naoGostei: 0, comentarios: 0, compartilhamentos: 0, salvos: 0, marcacoes: 0 });
}
export const AnalisePublicacaoSchema = z.strictObject({
  nota: z.number().min(0).max(10), resumo: z.string().min(1),
  pontos_positivos: z.array(z.string().min(1)), pontos_negativos: z.array(z.string().min(1)),
  melhorias: z.array(z.strictObject({ prioridade: z.enum(["alta", "media", "baixa"]), acao: z.string().min(1), motivo: z.string().min(1) })).min(1),
  classificacoes: z.array(z.strictObject({ referencia: z.number().int().positive(), sentimento: z.enum(["positivo", "negativo", "neutro", "misto"]) })),
});
export type AnalisePublicacao = z.infer<typeof AnalisePublicacaoSchema>;
export function validarAnalisePublicacao(valor: unknown, total: number) {
  const analise = AnalisePublicacaoSchema.parse(valor);
  const referencias = new Set(analise.classificacoes.map((c) => c.referencia));
  if (referencias.size !== total || analise.classificacoes.length !== total || [...referencias].some((r) => r > total))
    throw new Error("A análise não classificou todas as avaliações corretamente.");
  return analise;
}
export function textoParaIA(texto: string) {
  return texto.replace(/\b[^\s@]+@[^\s@]+\.[^\s@]+\b/g, "[email]").replace(/@[A-Za-z0-9_.]+/g, "[amigo]").replace(/(?:\+?\d[\s().-]*){10,}/g, "[telefone]");
}