CREATE TABLE public.conexoes_sociais_oauth (
 usuario_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 rede text NOT NULL CHECK (rede IN ('instagram','facebook','youtube')),
 credencial_cifrada text NOT NULL,
 conta_id text NOT NULL,
 conta_nome text NOT NULL,
 expira_em timestamptz NOT NULL,
 criado_em timestamptz NOT NULL DEFAULT now(),
 atualizado_em timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY (usuario_id,rede)
);
GRANT ALL ON public.conexoes_sociais_oauth TO service_role;
ALTER TABLE public.conexoes_sociais_oauth ENABLE ROW LEVEL SECURITY;
CREATE TABLE public.autorizacoes_sociais_oauth (
 estado_hash text PRIMARY KEY,
 usuario_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 rede text NOT NULL CHECK (rede IN ('instagram','facebook','youtube')),
 origem text NOT NULL,
 verificador_cifrado text NOT NULL,
 expira_em timestamptz NOT NULL,
 criado_em timestamptz NOT NULL DEFAULT now(),
 atualizado_em timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.autorizacoes_sociais_oauth TO service_role;
ALTER TABLE public.autorizacoes_sociais_oauth ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER conexoes_sociais_oauth_atualizado BEFORE UPDATE ON public.conexoes_sociais_oauth FOR EACH ROW EXECUTE FUNCTION public.set_atualizado_em();
CREATE TRIGGER autorizacoes_sociais_oauth_atualizado BEFORE UPDATE ON public.autorizacoes_sociais_oauth FOR EACH ROW EXECUTE FUNCTION public.set_atualizado_em();