<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Proteção permanente do Supabase compartilhado

YouCon People usa o projeto Supabase existente, compartilhado com outra aplicação ativa. Não criar outro projeto nem planejar migração para outro banco. Respeitar `youcon_people` e `youcon_people_private`; não criar objetos em `public` nem modificar objetos, registros, funções, triggers, RLS ou permissões de qualquer aplicação.

Na Etapa 02, **nenhuma alteração no Supabase está autorizada**: não executar migrações, seeds, resets, escritas, DDL ou testes que gravem no projeto compartilhado; não alterar Auth global, Storage, API, extensões ou configurações compartilhadas. Não usar credenciais administrativas para contornar restrições. Somente leitura técnica estritamente necessária é permitida. Testes existentes em PGlite usam banco efêmero local com dados sintéticos, nunca o Supabase compartilhado.

Mudança futura exige apresentação prévia de impacto, objetos afetados, SQL e recuperação, seguida de autorização específica. Preservar autenticação, guardas de servidor, papéis e diferenças CLT/estágio/PJ. Gente & Gestão e dashboard são exclusivos de RH/Diretoria. Não implementar módulos operacionais nesta etapa. Não fazer merge nem publicar em produção.

## Escopo autorizado — Etapa 03B

O pedido desta etapa autoriza as telas da Base Central de Pessoas com dados fictícios exclusivamente locais e simulação em memória, incluindo consulta/cadastro/edição por RH e Diretoria. Ver docs/stage-03b/DECISOES.md para as regras D01–D15 consolidadas. As guardas reais de servidor devem ser preservadas; não liberar rotas para Profissional/Liderança nem introduzir bypass de autenticação para demonstração. Testes de navegador usam somente Auth/Data API sintéticos em loopback, fora da aplicação.

Nenhuma escrita, alteração de schema, Auth, RLS, Storage, grants ou configuração do Supabase está autorizada. Sem novo Supabase, merge ou produção. Preview protegida e PR em rascunho estão autorizados. Cadastro demonstrativo não usa armazenamento persistente nem altera a conta autenticada.

## Infraestrutura vigente e validação — Hostinger

## Metodologia vigente — escopo objetivo e publicação ao concluir

Por orientação mais recente do usuário, seguir o fluxo confirmado na publicação do Hall (execução `49907070750`, revisão `0e217ba827a104e4c692c17596b8a1d42c95499f`): implementar o escopo pedido, validar, publicar no domínio principal e avisar quando estiver disponível. Esta autorização permanente substitui a metodologia anterior de manter alterações locais até nova solicitação de publicação e prevalece sobre restrições de publicação de etapas históricas. Um pedido específico de não publicar, de somente avaliar ou de usar homologação prevalece sobre este padrão.

A orientação foi expressamente reafirmada pelo usuário ao pedir para voltar à configuração de atualizar e já enviar o link. Essa retomada autoriza a publicação da simplificação da Academy já validada e substitui a restrição de produção específica daquele pedido anterior. Manter o fluxo automático no domínio principal nas próximas implementações, salvo nova restrição expressa. Usar GitHub Actions e o publicador restrito existentes; a conexão do aplicativo Hostinger no chat não é um requisito para esse caminho de deploy. Continuam vedadas alterações não autorizadas no Supabase, autenticação, permissões ou infraestrutura.

- Implementar exclusivamente o escopo solicitado.
- Reutilizar os componentes e padrões existentes.
- Evitar revisões amplas, refatorações não solicitadas e explorações desnecessárias.
- Durante o desenvolvimento, realizar somente verificações essenciais e testes pontuais proporcionais à alteração. Não criar testes automatizados de rotina nem repetir verificações aprovadas sem necessidade concreta; preservar os testes existentes.
- Durante a implementação, evitar builds e deploys intermediários. Ao concluir o conjunto de ajustes solicitado, executar uma única publicação pela esteira existente.
- Publicar as implementações concluídas em **https://rh.youconprojetos.com.br**, serviço `youcon-people`, sem pedir novamente autorização. Não confundir esse domínio principal com homologação.
- Reservar testes abrangentes para etapas específicas de validação. Na publicação, cumprir as verificações essenciais de segurança, compilação e publicação, sem ampliar desnecessariamente o escopo.
- Ao concluir cada tarefa, apresentar um resumo breve, informar o resultado real da publicação e fornecer o link para conferência. Se houver falha ou bloqueio, explicar e não afirmar que está publicado.
- Preservar todas as regras de segurança, permissões, autenticação, proteção de acesso e proteção do banco de dados.
- Fazer commit/push somente do escopo autorizado, usando a branch e a esteira existentes. Acompanhar a execução até a conclusão; não disparar novamente build e testes aprovados quando for suficiente repetir apenas um job de deploy que falhou.

O destino padrão autorizado é **https://rh.youconprojetos.com.br**, serviço `youcon-people`, usando GitHub Actions, GHCR e o publicador SSH restrito existentes. Preservar a imagem anterior para recuperação, login e configuração do serviço. Confirmar revisão/digest, convergência e HTTPS antes de afirmar publicação concluída. A autorização para publicar não autoriza alterar Supabase, autenticação, permissões, infraestrutura, outros serviços ou sistemas nem fazer merges.

Alterações exclusivamente de documentação ou instruções não exigem build, testes ou deploy. Não acionar uma publicação apenas para atualizar documentação.

Protocolo de deploy confirmado e operacional: `deploy-people` só pode executar `/usr/local/sbin/youcon-people-deploy` sem argumentos, recebendo `check` ou um digest pela entrada padrão. Não solicitar Docker/shell arbitrário pela chave. O ajuste administrativo foi aplicado: `check` retorna `YOUCON_PEOPLE_MAIN_DEPLOY_OK`, e o script atualiza somente `youcon-people`, registrando as imagens anterior e atual e aguardando convergência. Não reaplicar `docs/hostinger/enable-main-handler.py`. A execução `49807873685`, tentativa 3, confirmou deploy, digest e HTTPS/login no domínio principal. Imagem publicada: `sha256:d77ef0391e70cdbd43786df1f24f5e633d5a5a87a2ff268be49509d6d1ff5679`, revisão `30bfdc8bb2ca0caea409e641c93cc910a84d4889`; anterior: `sha256:ea1782c41ebd363f85c2c502a6c2b1431ca34fdaaa1de11572f81d2d13b34f8b`. Futuras entregas seguem `hostinger-image-build.yml` e `.github/scripts/deploy-main.sh`. Se apenas o job de deploy falhar antes de enviar digest por timeout de conexão, revalidar o acesso e repetir somente esse job da mesma imagem validada; não refazer build/testes nem afirmar que um timeout alterou serviços. Detalhes em `docs/PREVIEW.md`.

As referências de infraestrutura abaixo permanecem válidas, subordinadas à metodologia vigente. Referências antigas à Vercel não são instruções atuais de publicação.

- Repositório: `ThiagoCardim/plataforma-RH`. Branch atual de desenvolvimento: `feat/people-supabase-persistence`. Consultar os commits remotos e preservar alterações existentes antes de desenvolver; não reiniciar o projeto nem fazer merges.
- Hospedagem: VPS Hostinger, Docker Swarm e Traefik. Homologação: **https://rh-preview.youconprojetos.com.br**, serviço `youcon-people-preview`. Produção: **https://rh.youconprojetos.com.br**, serviço `youcon-people`.
- Não direcionar novos deploys à Vercel. Reutilizar GitHub Actions, imagens privadas no GHCR e conexão SSH restrita existentes. Não recriar credenciais, servidores, serviços ou pipelines sem necessidade.
- Publicar ao concluir implementações conforme a autorização permanente vigente, salvo restrição expressa no pedido. Aplicar as validações da etapa autorizada e preservar a versão anterior se uma verificação obrigatória falhar.
- Não confundir sucesso do build ou envio ao GHCR com atualização do serviço. Conferir revisão/digest, convergência e proteção no momento da publicação solicitada.
- Supabase compartilhado: YouCon SP, projeto `rytpjxmauvpbyhgtlzyt`, schema `youcon_people`. As tabelas da Base Central já existentes devem ser reaproveitadas. Não inserir dados fictícios no banco real nem executar SQL de revisão novamente por presumir que as tabelas não existem. Preservar RLS, demais schemas e sistemas. Escritas ou mudanças remotas continuam dependendo de autorização específica.
- A etapa de diagnóstico foi concluída. A autorização permanente vigente cobre publicações do aplicativo; gravações no banco continuam exigindo autorização específica. Ver [docs/INFRASTRUCTURE_STATUS.md](docs/INFRASTRUCTURE_STATUS.md) e [docs/PREVIEW.md](docs/PREVIEW.md).

## Simulação global de perfis — homologação (01/12/2026)

O usuário autorizou expressamente um seletor global de visualização para RH/Diretoria reais, exclusivamente na Preview, com dados fictícios e namespace isolado. Essa autorização substitui a proibição anterior de seletor somente para essa experiência demonstrativa; não autoriza bypass de autenticação, permissões reais ou acesso a dados de outros profissionais. Seguir [docs/PROFILE_SIMULATION.md](docs/PROFILE_SIMULATION.md). Novas páginas protegidas devem preservar o redirecionamento inicial de simulação e usar renderers/fixtures isolados; contextos simulados nunca autorizam APIs ou dados reais.

## Linguagem da interface — diretriz permanente (01/12/2026)

Toda interface da YouCon People deve usar português brasileiro com linguagem simples, objetiva, intuitiva e profissional, pensada para profissionais sem conhecimento técnico de desenvolvimento de software. Aplicar esta diretriz em todos os próximos desenvolvimentos e ajustes.

- Usar palavras familiares à rotina de RH, como **Colaboradores**, **Contratos**, **Dados pessoais**, **Histórico**, **Acessos**, **Ativo**, **Inativo** e **Novo cadastro**, conforme o contexto.
- Evitar jargões técnicos, frases institucionais desnecessárias, títulos abstratos, descrições redundantes e excesso de textos auxiliares. Não expor detalhes de implementação na experiência do usuário.
- Dar nomes concretos às páginas e ações. Preferir botões que indiquem diretamente o que acontece, como **Salvar**, **Editar**, **Excluir**, **Cancelar** e **Marcar como lida**.
- Manter o mesmo nome para o mesmo conceito entre títulos, botões, menus, formulários, mensagens e notificações. Não alternar sinônimos sem necessidade.
- Usar instruções curtas apenas quando ajudarem a concluir uma tarefa ou tomar uma decisão. Mensagens de erro devem explicar o problema e indicar como corrigi-lo.
- Preservar informações essenciais sobre acesso, dados fictícios, privacidade, ações irreversíveis e limitações relevantes, sempre em termos compreensíveis e sem avisos repetidos.

Esta orientação define o padrão dos próximos trabalhos; não autoriza uma revisão em massa das telas existentes nem mudanças de funcionalidades, autenticação, permissões ou regras de segurança. Esta atualização somente de instruções não exige testes, build ou novo deployment; preservar a homologação atual.


## Design System e padrão global de interface — obrigatório

Aplicar em todas as próximas implementações e revisões, inclusive em novas sessões. Consultar primeiro [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md) e o [catálogo de componentes](docs/design-system/COMPONENTES.md). Esses documentos consolidam os padrões atuais; referências de etapas antigas são históricas, não autorização para reconstruir telas ou alterar regras de negócio.

- Manter minimalismo premium, moderno, dinâmico e intuitivo, usando os tokens e a identidade existentes. Módulos especiais, como Hall de Destaques, podem ter identidade própria delimitada ao módulo, preservando acessibilidade e consistência de interação.
- Aproveitar a largura disponível com equilíbrio. Evitar espaços vazios excessivos, componentes desproporcionais, informações redundantes e textos auxiliares sem finalidade.
- Reutilizar os componentes existentes e consolidar progressivamente padrões de cabeçalhos, subabas compactas, filtros recolhíveis, competências/períodos, ações, configurações, cards, indicadores, gráficos, formulários, anexos/evidências, históricos, modais/detalhes, status, notificações/confirmações, estados vazios/erros e identificação com foto central.
- Criação: botão laranja de ação principal com ícone de adição. Ações secundárias: discretas e padronizadas. Configurações: ícone de engrenagem. Toda ação somente com ícone deve possuir identificação acessível e tooltip; não depender da aparência do ícone para explicar a ação.
- Subabas e filtros devem ser compactos e responsivos; filtros recolhidos por padrão, contextualizados e expansíveis. Não duplicar links de navegação já oferecidos nas subabas.
- Exibir datas, competências e períodos em português brasileiro, reutilizando os formatadores/seletores existentes. Não apresentar códigos como `2026-12` como rótulo ao usuário.
- Não permitir ícones, textos, botões ou campos cortados. Corrigir dimensões, padding e distribuição responsiva; não esconder o problema com fonte menor ou recorte do conteúdo.
- Gráficos precisam de valores legíveis, legendas, períodos identificados e dimensões proporcionais. Históricos devem estar em ordem cronológica e permitir expansão/recolhimento, inicialmente recolhidos salvo necessidade expressa do fluxo.
- Usar as fotos vinculadas à Base Central, sem cadastrar novamente imagens em cada módulo. Se o perfil acessa apenas os próprios dados, mostrá-los diretamente, sem card intermediário desnecessário.
- Adaptar conteúdo, menus, subabas, filtros, dados e ações a perfil, vínculo e permissões existentes. Não exibir ações não autorizadas, ações sem função, links quebrados ou botões decorativos. Ocultar controles não substitui autorização de dados/ações.

Antes de criar ou alterar qualquer página: (1) ler as instruções permanentes e consultar os componentes existentes; (2) reutilizar os componentes padronizados; (3) evitar variações desnecessárias; (4) conferir alinhamento, proporções, responsividade e consistência visual no escopo alterado; (5) conferir permissões e experiência dos perfis envolvidos; (6) realizar somente validações essenciais e testes pontuais indispensáveis.

Quando uma melhoria se aplicar globalmente, priorizar o componente compartilhado e seus consumidores diretamente afetados, evitando remendos repetidos em páginas. Isso não autoriza refatoração ampla, migração massiva de telas, mudança de domínio, de permissões ou de regras de negócio. Diferenciar componentes já existentes de propostas ainda não implementadas, conforme o catálogo. Aplicar progressivamente, junto aos módulos solicitados.

A metodologia de economia continua vigente, com publicação ao concluir implementações conforme a autorização permanente mais recente. Esta etapa consolida documentação e inventário: não exige testes, build, Docker, deploy ou push que acione workflows. Preservar segurança, acessos, VPS Hostinger e Supabase; nenhuma alteração no banco está autorizada.

## Complemento permanente — personalidade visual e hierarquia

Obrigatório nas próximas implementações, sem nova solicitação: manter identidade premium, moderna, dinâmica e profissional. Minimalismo não significa ausência de personalidade visual. Antes de desenvolver uma página, usar os módulos já aprovados como referência estética, além dos componentes existentes.

- Cada módulo deve apresentar uma breve introdução objetiva sobre sua finalidade. Isso complementa, sem revogar, a proibição de descrições redundantes e jargões.
- Nas Visões Gerais, quando apropriado, compor banners introdutórios compactos com degradês, elementos gráficos, ícones e animações sutis, respeitando movimento reduzido.
- Distinguir visualmente indicadores principais e secundários. Evitar dashboards formados exclusivamente por cards brancos repetitivos e visualmente idênticos.
- Usar gráficos, indicadores circulares, barras de progresso e outros recursos quando ajudarem a compreender os dados, com valores e significado legíveis.
- Explorar preto, laranja, neutros e degradês existentes com equilíbrio; manter consistência estética entre módulos e preservar identidades especiais já aprovadas.
- Preservar compactação e aproveitamento da largura, conferindo notebooks a 100% de zoom. Não duplicar a listagem completa de profissionais na Visão Geral quando já existir uma subaba específica; indicadores podem direcionar à lista filtrada.
- Aplicação progressiva no escopo solicitado, sem reformular os demais módulos ou alterar regras, permissões, banco e infraestrutura. Dados variados para validação visual devem ser exclusivamente demonstrativos, isolados e sem substituir registros manuais existentes.

## Simulação no domínio principal — autorização mais recente

O usuário retirou expressamente o bloqueio da alternância de perfis no domínio principal. Disponibilizar no menu Minha Conta exclusivamente a RH/Diretoria reais com as permissões de gestão já existentes. Esta autorização substitui a restrição anterior de simulação exclusiva de homologação; não autoriza mudar conta, Auth, papéis reais, RLS, banco ou dados reais. Toda visualização simulada continua em `/simulacao/...`, com pessoas fictícias, cookie vinculado à conta/organização, namespace de armazenamento separado e retorno ao perfil real. Perfis simulados nunca autorizam APIs reais.
