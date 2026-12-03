DO $$
DECLARE u uuid := 'b3793441-c91f-408f-a23b-f1f5adb1f6b4';
BEGIN
 IF NOT EXISTS (SELECT 1 FROM auth.users WHERE id=u AND raw_user_meta_data->>'nome'='Teste temporário OAuth') THEN RAISE EXCEPTION 'Conta de teste não encontrada'; END IF;
 INSERT INTO public.user_roles(user_id,role) VALUES(u,'admin');
 PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',u,'role','authenticated')::text,true);
 INSERT INTO public.aceites_contrato(usuario_id,versao) VALUES(u,'teste-oauth');
 INSERT INTO public.cadastro_validadores(usuario_id,telefone,maior_de_18,consentimento_lgpd_interesses) VALUES(u,'11999999999',true,true);
 INSERT INTO public.documentos_usuarios(usuario_id,tipo_documento,documento) VALUES(u,'cpf','98765432100');
 INSERT INTO public.contas_pix(usuario_id,tipo_chave,chave,titular_nome,titular_cpf,aprovado) VALUES(u,'cpf','98765432100','Teste temporário OAuth','98765432100',true);
 INSERT INTO public.contas_sociais(usuario_id,canal,handle,data_primeira_postagem,status) VALUES(u,'instagram','teste_oauth_descartavel','2020-01-01','aprovada');
 INSERT INTO public.interesses_validador(usuario_id,categoria_id) SELECT u,id FROM public.categorias WHERE ativa=true ORDER BY id LIMIT 3;
 DELETE FROM public.user_roles WHERE user_id=u AND role='admin';
END $$;