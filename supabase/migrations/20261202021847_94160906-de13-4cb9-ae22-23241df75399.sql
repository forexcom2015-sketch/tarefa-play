CREATE POLICY oauth_conexoes_bloqueio_direto ON public.conexoes_sociais_oauth FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);
CREATE POLICY oauth_autorizacoes_bloqueio_direto ON public.autorizacoes_sociais_oauth FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);
CREATE INDEX autorizacoes_sociais_oauth_usuario_idx ON public.autorizacoes_sociais_oauth (usuario_id);