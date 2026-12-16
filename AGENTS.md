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

**Autorização permanente atual — domínio principal:** o usuário determinou expressamente: “Então atualize o domínio principal agora e nas próximas atualizações”. Após concluir cada implementação solicitada e passar pelas validações, publicar automaticamente em **https://rh.youconprojetos.com.br**, serviço `youcon-people`, sem solicitar nova aprovação de deploy por entrega. Esta autorização substitui os vetos anteriores à publicação nesse serviço e a homologação como destino final. Não autoriza merges, alterações no Supabase, autenticação, permissões da aplicação, outros serviços ou sistemas. Preservar a imagem anterior para recuperação, login e configuração do serviço. Confirmar digest/revisão, convergência e verificações HTTPS antes de afirmar que o domínio principal foi atualizado. Não confundir sucesso do preview com sucesso no principal. Reutilizar GitHub Actions, GHCR e SSH existentes; se o acesso restrito não permitir o serviço principal, informar a limitação técnica sem contornar a restrição ou recriar credenciais.

Protocolo de deploy confirmado e operacional: `deploy-people` só pode executar `/usr/local/sbin/youcon-people-deploy` sem argumentos, recebendo `check` ou um digest pela entrada padrão. Não solicitar Docker/shell arbitrário pela chave. O ajuste administrativo foi aplicado: `check` retorna `YOUCON_PEOPLE_MAIN_DEPLOY_OK`, e o script atualiza somente `youcon-people`, registrando as imagens anterior e atual e aguardando convergência. Não reaplicar `docs/hostinger/enable-main-handler.py`. A execução `49807873685`, tentativa 3, confirmou deploy, digest e HTTPS/login no domínio principal. Imagem publicada: `sha256:d77ef0391e70cdbd43786df1f24f5e633d5a5a87a2ff268be49509d6d1ff5679`, revisão `30bfdc8bb2ca0caea409e641c93cc910a84d4889`; anterior: `sha256:ea1782c41ebd363f85c2c502a6c2b1431ca34fdaaa1de11572f81d2d13b34f8b`. Futuras entregas seguem `hostinger-image-build.yml` e `.github/scripts/deploy-main.sh`. Se apenas o job de deploy falhar antes de enviar digest por timeout de conexão, revalidar o acesso e repetir somente esse job da mesma imagem validada; não refazer build/testes nem afirmar que um timeout alterou serviços. Detalhes em `docs/PREVIEW.md`.

Esta orientação substitui as instruções anteriores de deploy na Vercel e a dispensa de testes automatizados durante a prototipagem. Referências antigas à Vercel em documentos históricos não são instruções de publicação atuais.

- Repositório: `ThiagoCardim/plataforma-RH`. Branch atual de desenvolvimento: `feat/people-supabase-persistence`. Consultar os commits remotos e preservar alterações existentes antes de desenvolver; não reiniciar o projeto nem fazer merges.
- Hospedagem: VPS Hostinger, Docker Swarm e Traefik. Homologação: **https://rh-preview.youconprojetos.com.br**, serviço `youcon-people-preview`. Produção: **https://rh.youconprojetos.com.br**, serviço `youcon-people`.
- Não direcionar novos deploys à Vercel. Reutilizar GitHub Actions, imagens privadas no GHCR e conexão SSH restrita existentes. Não recriar credenciais, servidores, serviços ou pipelines sem necessidade.
- Todas as novas versões devem passar pelos testes automatizados e validação TypeScript existentes, build Docker e verificação de inicialização antes de serem publicadas. Homologação pode ser usada como validação intermediária; a entrega final deve chegar ao domínio principal autorizado. Não criar testes de rotina sem necessidade nem executar suítes extensas de navegador a cada ajuste; preservar e complementar testes quando o comportamento alterado exigir.
- A autorização permanente de atualização do domínio principal está vigente, sem nova confirmação por entrega. Não confundir o sucesso do build/publicação da imagem com atualização do serviço: verificar SHA/digest, conclusão do deploy, convergência do serviço e acesso protegido. Se faltar uma verificação obrigatória, informar o impedimento e preservar a versão anterior.
- **O deploy do aplicativo no serviço principal está autorizado permanentemente para as entregas solicitadas.** Essa autorização não permite alterações no Supabase, autenticação, permissões, portal operacional, outros serviços ou aplicações.
- Supabase compartilhado: YouCon SP, projeto `rytpjxmauvpbyhgtlzyt`, schema `youcon_people`. As tabelas da Base Central já existentes devem ser reaproveitadas. Não inserir dados fictícios no banco real nem executar SQL de revisão novamente por presumir que as tabelas não existem. Preservar RLS, demais schemas e sistemas. Escritas ou mudanças remotas continuam dependendo de autorização específica.
- A etapa de diagnóstico foi concluída. O pedido atual autoriza atualizar o serviço principal com a versão validada e adotar esse destino nas próximas entregas; não autoriza gravações no banco. Ver [docs/INFRASTRUCTURE_STATUS.md](docs/INFRASTRUCTURE_STATUS.md) e [docs/PREVIEW.md](docs/PREVIEW.md).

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
