# Simulação global de visualização na homologação

A solicitação de 01/12/2026 autoriza o seletor global exclusivamente para contas reais RH/Diretoria na Preview. Esta é uma experiência com dados fictícios, separada da autorização real.

## Limites e identidade

- `getAccess`, `requirePermission`, `careerScope`, sessão Supabase, roles, grants e RLS continuam inalterados. O servidor valida a conta real antes de disponibilizar o seletor ou interpretar a configuração.
- A disponibilidade exige um ambiente demonstrativo identificado no servidor, papel real RH ou Diretoria e permissões reais existentes de início e gestão. Na VPS: `YOUCON_PEOPLE_ENV=demo` e `YOUCON_PEOPLE_ORIGIN=https://rh-preview.youconprojetos.com.br`. Preview legado com `VERCEL_ENV=preview` permanece compatível. A configuração explícita de produção ou o domínio principal bloqueia a simulação. Produção e demais perfis ignoram cookies de simulação e não recebem o seletor. Não há ativação por query ou cabeçalho enviado pelo cliente.
- A ação de seleção grava apenas um cookie próprio, HttpOnly, SameSite Strict, Secure na Preview e válido por 12 horas. Perfil/vínculo/setor são validados em listas explícitas. Usuário e organização de origem são derivados da autenticação, não de parâmetros do formulário. O cookie só vale para essa conta e organização.
- A conta exibida em Minha Conta permanece real. O indicador laranja identifica o perfil fictício; Voltar ao perfil real limpa somente o cookie demonstrativo e retorna ao início.
- Pessoas e organizações simuladas têm identificadores com prefixos fictícios. Não substituem a identidade autenticada e não devem ser enviados a APIs reais.

## Navegação e isolamento

O modo simulado usa `/simulacao/...`. Links do menu preservam a organização dos módulos e apontam ao namespace. Links internos legados passam por `redirectSimulation` antes de qualquer lógica normal da página. Query strings de páginas que as utilizam são preservadas.

O dispatcher central só renderiza workspaces com fixtures próprias e escopos fictícios. Não importa nem executa páginas reais para renderizar a simulação. Rotas não adaptadas e combinações não disponíveis exibem uma mensagem dentro da simulação, sem fallback para dados do perfil real. Os providers normais de Pessoas e Documentos são suspensos durante esse redirecionamento.

O namespace local inclui organização e usuário reais como delimitadores, seguidos por perfil, vínculo e setor: `profile-simulation-v1:<org>:<usuário>:<perfil>:<vínculo>:<setor>`. Identidades fictícias também incorporam esses delimitadores para isolar helpers que compõem chaves próprias. Nenhum armazenamento normal é clonado ou compartilhado. Cada combinação mantém seus próprios exemplos. Pessoas conserva o comportamento original em memória; demais módulos reutilizam a persistência local existente com chaves simuladas.

A seleção permanece ao navegar e recarregar dentro da mesma conta/organização. Uma troca de organização ou conta invalida a seleção para o novo contexto. Expiração/ausência/invalidez retorna ao comportamento real.

## Extensão reutilizável

- `model.ts`: perfis, vínculos, setores e capacidades de apresentação provisórias.
- `server.ts` / `actions.ts`: elegibilidade real, configuração isolada e redirecionamento seguro.
- `selector.tsx`: seletor, indicador e `useProfileSimulation()`, para personalizar futuramente componentes e subabas. O contexto é apenas de apresentação; nunca autoriza dados ou ações reais.
- `fixtures.ts`: adapta exemplos aos vínculos e setores antes da projeção de visibilidade dos módulos.
- `render.tsx`: registro de telas e combinações demonstrativas; mantém os limites implementados nos workspaces, sem fixar política definitiva.

Ao adicionar uma página protegida, usar `await redirectSimulation(caminho, queryOpcional)` no início e registrar seu renderer fictício. Novos loaders/providers devem seguir a mesma separação. Não usar escopos simulados em autenticação, consultas ou mutações reais. Não transformar a matriz de apresentação em autorização de produção.

## Validação proporcional

Tipos, lint dos arquivos alterados e build. Checagens pontuais indispensáveis verificam bloqueio em produção, perfis não autorizados, vínculo do cookie à conta/organização, identidades e chaves fictícias, preservação da navegação e retorno à conta real. Executadas somente com Auth/Data API sintética em loopback, sem escritas remotas. Não ampliar para suítes completas durante a prototipagem.

A publicação continua limitada ao alias fixo de Preview, após confirmar READY, SHA/branch/projeto/equipe e proteção existentes. Nenhuma alteração em Supabase, produção ou portal operacional está autorizada.

## Exceção específica: jornada de Home Office (03/12/2026)

Para permitir o fluxo completo solicitado, somente Home Office compartilha um cenário **fictício** entre perfis do mesmo usuário de homologação, organização e setor do simulador. Identidades e supervisores usam os cadastros demonstrativos de Colaboradores; o seletor continua validado no servidor pelas regras existentes. Cada renderização projeta apenas seu escopo, e as mutações conferem o papel e a pessoa responsável. O namespace real e os namespaces dos demais módulos continuam separados. Ver [Home Office](home-office/SOLICITACOES.md) para a base de referência, preservação de registros, limitações locais e exigências futuras de servidor/RLS. Esta exceção não autoriza compartilhar dados reais, contas diferentes ou outros ambientes.

## Avaliação mensal integrada (03/12/2026)

Avaliação de Desempenho também utiliza cenário fictício compartilhado entre perfis do mesmo usuário de teste, organização e setor, para demonstrar rascunho do líder, acompanhamento interno do RH, publicação pelo líder e consulta do titular. O cadastro/supervisor de referência é o de Colaboradores no perfil RH/CLT desse setor. Projeções individuais não contêm rascunhos próprios, notas internas ou dados de terceiros; PJ consulta exclusivamente o próprio resultado técnico. Os demais namespaces, autenticação e permissões reais não mudam. Ver [especificação mensal](performance/MENSAL.md).

A alternância fica no menu Minha Conta. Cookies continuam vinculados ao usuário e à organização reais, e a seleção permanece entre páginas. O domínio principal não recebe ativação demonstrativa. As variáveis acima são configuração do serviço de homologação; esta implementação não modifica o ambiente da VPS nem configura Auth ou banco.
