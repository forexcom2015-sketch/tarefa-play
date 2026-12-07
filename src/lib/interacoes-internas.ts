export type ComentarioInterno = { id: string; texto: string; curtido: boolean };
export type InteracoesInternas = {
  curtir: boolean;
  deslike: boolean;
  comentar: boolean;
  compartilhar: boolean;
  salvar: boolean;
  comentarios: ComentarioInterno[];
  amigos_marcados: string[];
  compartilhado_com: string[];
};
export function novasInteracoes(): InteracoesInternas {
  return { curtir: false, deslike: false, comentar: false, compartilhar: false, salvar: false, comentarios: [], amigos_marcados: [], compartilhado_com: [] };
}
export function nomesMarcados(texto: string): string[] {
  return [...new Set(Array.from(texto.matchAll(/(?:^|\s)@([A-Za-z0-9_.]+)/g), (m) => m[1] ?? "").filter(Boolean))];
}
export function adicionarComentario(estado: InteracoesInternas, texto: string, id: string): InteracoesInternas {
  const limpo = texto.trim();
  if (!limpo) return estado;
  const comentarios = [...estado.comentarios, { id, texto: limpo, curtido: false }];
  return { ...estado, comentar: true, comentarios, amigos_marcados: nomesMarcados(comentarios.map((c) => c.texto).join(" ")) };
}
export function removerComentario(estado: InteracoesInternas, id: string): InteracoesInternas {
  const comentarios = estado.comentarios.filter((c) => c.id !== id);
  return { ...estado, comentarios, comentar: comentarios.length > 0, amigos_marcados: nomesMarcados(comentarios.map((c) => c.texto).join(" ")) };
}
export function houveInteracao(estado: InteracoesInternas) {
  return estado.curtir || estado.deslike || estado.comentar || estado.compartilhar || estado.salvar;
}