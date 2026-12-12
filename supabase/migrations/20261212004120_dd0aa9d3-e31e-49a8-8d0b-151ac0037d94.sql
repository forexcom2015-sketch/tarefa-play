CREATE TABLE public.analises_publicacao (
 rodada_id uuid PRIMARY KEY REFERENCES public.rodadas_validacao(id) ON DELETE CASCADE,
 publicacao_id uuid NOT NULL REFERENCES public.publicacoes(id) ON DELETE CASCADE,
 total_avaliacoes integer NOT NULL,
 status text NOT NULL DEFAULT 'processando' CHECK (status IN ('processando','concluida','falhou')),
 resultado jsonb,
 criado_em timestamptz NOT NULL DEFAULT now(),
 atualizado_em timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.analises_publicacao TO authenticated;
GRANT ALL ON public.analises_publicacao TO service_role;
ALTER TABLE public.analises_publicacao ENABLE ROW LEVEL SECURITY;
CREATE POLICY analises_publicacao_proprietario ON public.analises_publicacao FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.publicacoes p WHERE p.id=publicacao_id AND p.anunciante_id=(SELECT auth.uid())));
CREATE INDEX analises_publicacao_publicacao_idx ON public.analises_publicacao(publicacao_id);
CREATE TRIGGER analises_publicacao_atualizar BEFORE UPDATE ON public.analises_publicacao FOR EACH ROW EXECUTE FUNCTION public.set_atualizado_em();