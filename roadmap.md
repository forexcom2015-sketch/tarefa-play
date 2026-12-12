# Auditoria completa

- [x] Testar login, cadastro, atividades do validador e atividades do anunciante com contas de teste.
- [x] Mapear regras do produto, rotas, banco e fluxos publicados sem regredir funcionalidades.
- [x] Corrigir acesso às expirações, exportação de planilhas, armazenamento de criativos e dependências vulneráveis.
- [x] Revisar regras financeiras e bloqueio de rodada sem movimentar dinheiro real.
- [x] Revisar metadados e tratamento de falhas nas telas principais.
- [x] Executar 24 testes automatizados, typecheck, lint e build; registrar o lint legado não bloqueante da prévia.
- [x] Verificar os fluxos centrais no preview; a rodada completa permanece limitada pela exigência real de 100 validadores elegíveis.
- [x] Conferir a análise profunda: nenhum achado de código ou dependências; resta somente o aviso de senhas vazadas.
- [ ] Ativar a proteção contra senhas vazadas no Supabase (requer plano compatível e configuração no painel do usuário).

# Melhorias administrativas

- [x] Adicionar histórico automático de verificações de segurança no Admin, com status, data e observações, sem formulário manual e sem alterar login/cadastro.
- [x] Permitir que o Admin selecione verificações e gere com AI Gateway um resumo de riscos e ações corretivas priorizadas.

# Tarefas por rede social

- [x] Criar central e páginas separadas para Instagram, Facebook e YouTube, com formulários e prévias fiéis a cada publicação.
- [x] Integrar a criação às regras e à carteira existentes, preservando tarefas, códigos e chamados atuais.
- [ ] Testar validações, criação, prévias e navegação em desktop e celular.

# Conexões sociais do Validador

- [x] Preparar autorização individual de consulta para Instagram, Facebook e YouTube, sem alterar login e cadastro.
- [x] Validar proteção das credenciais e retorno de autorização; 18 testes passaram e a tela foi conferida com login real no computador e celular.
- [ ] Ativar e testar consultas reais após configurar credenciais e aprovações da Meta e Google (aguarda o usuário).

# Publicação e Instagram profissional

- [x] Solicitar publicação da versão atual do app (publicação agendada; conclusão ainda não confirmada).
- [ ] Criar o aplicativo Meta com Instagram Login e configurar credenciais reais (depende de acesso do proprietário ao Meta for Developers).
- [ ] Obter acesso avançado da Meta e validar conexão individual de conta profissional real (depende das credenciais, aprovação Meta e consentimento de um Validador).

# Estado da conexão Instagram

- [x] Adicionar tela no Perfil e em Contas conectadas com o estado existente e etapas de ativação, sem presumir aprovação da Meta.
- [x] Verificar proteção de acesso em computador e celular e executar testes da atualização e conexões sociais.
- [ ] Testar a nova tela com sessão real de Validador (a ferramenta não fornece sessão para este Supabase externo; conexão real também depende das credenciais e aprovação Meta).

# Avaliação interna no formato Instagram

- [ ] Aplicar os modelos à publicação da avaliação interna e tornar comentários, marcações e controles simulados funcionais.
- [ ] Preservar o envio da avaliação e testar as interações e o layout em computador e celular.

# Resultados e análise da publicação

- [ ] Conferir criação com imagem e descrição pelo Anunciante e persistência das interações privadas.
- [ ] Mostrar números, aprovações e comentários das próprias publicações ao Anunciante.
- [ ] Adicionar análise por IA de comentários positivos e negativos, melhorias e nota da publicação, com acesso restrito ao proprietário.
- [ ] Testar controles, persistência e análise sem movimentar dinheiro real.
