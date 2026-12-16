# Diagnóstico da retomada — YouCon People

**Correção de destino após o diagnóstico:** o usuário informou que as entregas devem chegar a `https://rh.youconprojetos.com.br`, serviço `youcon-people`. As evidências abaixo comprovam somente o deploy em `youcon-people-preview`. Não comprovam atualização do domínio principal. A prioridade de infraestrutura passa a ser validar e concluir o caminho de publicação para o serviço principal indicado, sem tratar o preview como entrega final.

Registro histórico da sincronização solicitada pelo usuário. Posteriormente, o usuário autorizou expressamente publicar o aplicativo no serviço principal agora e nas próximas entregas. Essa autorização não inclui gravações no Supabase, mudanças na autenticação ou permissões da aplicação. O fluxo vigente está em PREVIEW.md e AGENTS.md.

## Código sincronizado

- Repositório: `ThiagoCardim/plataforma-RH`.
- Branch local e remota: `feat/people-supabase-persistence`.
- Revisão sincronizada: `291f2e6cc0bd91d0b0216ea7b0523a9ec3c994fa`.
- Última revisão desta conversa: `e8cc528d4dc886c5c700947111646946881e3fd0`, da reformulação visual do Hall de Destaques.
- Comparação: 13 commits novos, zero commits exclusivos da versão anterior; evolução linear, sem conflito de histórico. Nenhum merge ou reset executado.
- Os commits externos modificam 14 arquivos: infraestrutura Docker/Actions, testes, tipagem Supabase, SQL de revisão e adaptador de leitura da Base de Pessoas. Os módulos visuais anteriores, incluindo Hall de Destaques, foram preservados.
- A pasta local não rastreada `scripts/` já existia e foi preservada. As únicas edições desta retomada são instruções e este diagnóstico; sem commit, push ou novo deploy.

## Alterações externas concluídas

| Área | Estado verificado |
| --- | --- |
| Docker | Dockerfile e exclusões do contexto versionados |
| Qualidade | Workflow com TypeScript, testes, build Docker e smoke test de `/login` |
| Imagens | Publicação privada no GHCR com tag do commit e digest registrado |
| SSH | Workflow de conexão restrita e primeiro deploy de homologação bem-sucedidos |
| Persistência | Tipos de três tabelas e função de leitura real com guarda de RH/Diretoria, organização e bloqueio da simulação |
| Banco | Metadados confirmam as três tabelas reais em `youcon_people`, RLS habilitada e políticas de leitura/inserção/atualização baseadas na permissão existente |

Consulta ao Supabase limitada aos catálogos das tabelas `person_records`, `person_contracts` e `registry_settings`. Não foram lidos registros de profissionais nem executadas escritas, migrações ou alterações de permissões.

## Evidências de validação e publicação

- [Build e publicação da imagem — execução 49583513192](https://github.com/ThiagoCardim/plataforma-RH/actions/runs/49583513192): sucesso em TypeScript, **378 testes / 26 arquivos**, build Docker, inicialização e publicação GHCR.
- Commit da imagem: `8fcebe0ed619ae35ec0abede6e37aaa18b718fa8`.
- Digest: `sha256:ea1782c41ebd363f85c2c502a6c2b1431ca34fdaaa1de11572f81d2d13b34f8b`.
- [Primeiro deploy — execução 49621485470](https://github.com/ThiagoCardim/plataforma-RH/actions/runs/49621485470): sucesso; log confirma `Service youcon-people-preview converged` com uma tarefa em execução. O workflow usa o mesmo digest da imagem validada.
- O commit `291f2e6` contém o workflow do primeiro deploy; a imagem implantada foi construída em `8fcebe0`. Os commits intermediários alteram somente workflows, sem mudança no código da aplicação.
- [Verificação isolada da revisão sincronizada — execução 49621485536](https://github.com/ThiagoCardim/plataforma-RH/actions/runs/49621485536): sucesso.
- Nesta retomada: `npm run typecheck` passou; os três arquivos de testes de persistência, RLS e preservação do banco compartilhado passaram (**25 testes**), usando PGlite efêmero local. Nenhum teste novo foi criado.

A API Hostinger confirma a VPS no estado `running`. Não foi possível reinspecionar os serviços Swarm pela operação de projetos Compose disponível no conector. O acesso HTTPS direto à homologação foi bloqueado pelo proxy deste ambiente (`CONNECT 403`), antes de alcançar o aplicativo. Portanto, os logs comprovam a publicação histórica, mas não substituem uma inspeção atual de réplicas, Traefik, certificado, login e serviço de produção. Nenhuma conclusão de indisponibilidade do site é inferida desse bloqueio.

## Pendências identificadas

### Deploy contínuo

- O build é acionado por determinados caminhos na branch atual e publica a imagem, sem executar o deploy.
- O workflow `hostinger-preview-first-deploy.yml` só dispara quando seu próprio arquivo muda e utiliza digest fixo. Ainda não entrega automaticamente as próximas versões.
- Falta conectar explicitamente a imagem aprovada ao deploy restrito de homologação, garantir validações da mesma revisão, conferir a imagem/revisão após a atualização e preservar recuperação para o digest anterior.
- Os filtros de caminhos do build precisam ser revisados para não ignorar mudanças relevantes de configuração ou arquivos públicos.
- Não há workflow versionado para produção. Sua preparação e principalmente sua execução devem respeitar a autorização específica do usuário.

### Persistência da Base Central

- `src/modules/people/real-registry.server.ts` existe, mas `readRealRegistry()` não é chamado pelas rotas. O layout de Colaboradores continua utilizando `DemoProvider` e armazenamento local.
- Não há ações de criação/edição real desses cadastros conectadas à interface. Cadastro, vínculos, configurações e relacionamentos ainda precisam de um fluxo consistente de leitura e gravação autorizado.
- O mapeamento novo ainda retorna foto, documentos, histórico e snapshots vazios. Ele não deve substituir o cadastro demonstrativo indiscriminadamente nem apagar informações existentes ao salvar.
- A leitura tem limite explícito de 1.000 registros por consulta e interrompe em vez de carregar uma base incompleta; paginação será necessária para ultrapassar esse limite.
- O SQL em `supabase/review/people-persistence-stage-01.sql` continua identificado como rascunho não aplicado, embora as tabelas já existam no banco. Reconciliar a documentação e as restrições reais antes de qualquer alteração; não reaplicar o script.
- O simulador ainda depende de `VERCEL_ENV=preview`. A disponibilidade efetiva na VPS não foi confirmada; verificar a configuração existente e planejar eventual adaptação sem alterar permissões reais.

## Ponto exato de retomada

1. Finalizar a ligação entre build validado e deploy contínuo **somente de homologação**, reutilizando os workflows, GHCR, SSH e serviço existentes. Conferir a disponibilidade e o login pelo novo domínio antes de considerar a esteira completa.
2. Conectar a leitura real da Base de Pessoas à interface autorizada, mantendo simulação e exemplos locais isolados. Preservar fotos, documentos, histórico e configurações; não usar exemplos como fallback para falhas da base real.
3. Mediante autorização do escopo de gravação, concluir cadastro e edição persistentes de pessoas, vínculos e configurações, com validações de organização, hierarquia e RLS e testes isolados. Não popular o banco com fixtures.
4. Validar e publicar primeiro em homologação. Produção permanece sem alterações até autorização expressa.

Não é necessário reconstruir Hall de Destaques ou os demais módulos para retomar. O próximo trabalho está na esteira de homologação e na conclusão da persistência da Base Central.

## Tentativa de atualização do principal após autorização

O usuário autorizou expressamente atualizar `https://rh.youconprojetos.com.br` agora e nas próximas entregas. AGENTS.md e PREVIEW.md registram a autorização permanente, que substitui as restrições anteriores de deploy nesse aplicativo; os limites de banco, autenticação e permissões da aplicação permanecem.

Foi reutilizado o workflow SSH existente para uma inspeção sem alterações, com o ambiente GitHub `Production`, a chave já configurada e verificação da identidade SSH existente. Nenhuma credencial ou serviço foi recriado.

- Revisão da inspeção: `3eb22f098ebfacf41d52273429d54085e93a30da`.
- [Execução 49804263277](https://github.com/ThiagoCardim/plataforma-RH/actions/runs/49804263277): a conexão restrita foi confirmada, mas `docker service inspect youcon-people` foi recusado. O job encerrou com falha antes de qualquer comando de atualização.
- Não há chave SSH local disponível nem um workflow existente que publique no principal. O workflow do primeiro deploy continua destinado somente ao preview e não foi executado novamente.
- A solicitação de acesso HTTPS aos domínios pela configuração do ambiente foi negada pela configuração publicada. Não houve tentativa de contornar essa restrição. Isso limita a verificação direta do domínio neste ambiente.
- Não foi possível registrar a imagem atual do principal ou confirmar o método de atualização. Portanto, não houve publicação nem alteração de serviço, Traefik, banco, autenticação ou permissões.

**Dependência para concluir:** o responsável pela infraestrutura deve disponibilizar no mecanismo SSH restrito existente uma operação de consulta e atualização de imagem para o serviço `youcon-people`, incluindo consulta da imagem anterior e verificação de convergência. Não é necessário fornecer chaves na conversa, liberar shell geral, recriar credenciais ou conceder acesso ao banco. O protocolo/comando suportado deve ser documentado para o workflow poder utilizá-lo sem adivinhação. A autorização do usuário já existe; a dependência é técnica.

A imagem candidata com o Hall reformulado continua sendo `ghcr.io/thiagocardim/plataforma-rh@sha256:ea1782c41ebd363f85c2c502a6c2b1431ca34fdaaa1de11572f81d2d13b34f8b`, da revisão `8fcebe0`, cujas validações e publicação foram comprovadas acima. Após liberar o caminho restrito para o principal, verificar se permanece a candidata correta, registrar a imagem anterior, publicar e verificar o domínio antes de afirmar a entrega.

## Causa confirmada e correção do diagnóstico

O administrador forneceu a imagem do serviço principal, correspondente ao digest validado `ea1782c41ebd363f85c2c502a6c2b1431ca34fdaaa1de11572f81d2d13b34f8b`. A atualização manual da imagem foi confirmada por essa consulta; não houve verificação direta da interface autenticada neste ambiente.

O resultado de `sudo -l -U deploy-people` permite exclusivamente `/usr/local/sbin/youcon-people-deploy` sem argumentos. A consulta ao script mostrou `YOUCON_PEOPLE_DEPLOY_OK`, o repositório GHCR esperado e o destino fixo `youcon-people-preview`. Logo, a tentativa anterior de executar Docker diretamente não era compatível com o protocolo e sua recusa não demonstrava que o deploy pelo handler estivesse impedido. Não se deve liberar shell geral para corrigir esse diagnóstico.

A automação foi preparada para o protocolo restrito, com confirmação específica do principal, encadeamento do digest aprovado ao deploy, verificação da imagem efetiva e HTTPS/login e recuperação da imagem anterior. O ajuste administrativo do handler está em `docs/hostinger/enable-main-handler.py`; ainda precisa ser aplicado na VPS. O job interrompe antes de enviar digest se o handler continuar respondendo pelo protocolo antigo. O workflow do primeiro deploy fixo foi aposentado, preservando seu histórico e os serviços.

Verificações locais pontuais: sintaxe YAML e Bash, parser Python e cenários sintéticos temporários de sucesso, bloqueio do handler de preview sem envio de digest, falha na verificação posterior com recuperação e falha de atualização com recuperação. O ajuste administrativo foi validado contra uma fixture local equivalente, incluindo backup e bloqueio de reaplicação. Nenhum teste novo permanente, acesso a banco ou mudança em serviços foi realizado nessas verificações.

## Publicação do principal concluída

Após o ajuste administrativo, o usuário confirmou `YOUCON_PEOPLE_MAIN_DEPLOY_OK`. A verificação restrita pela execução `49809511165` também passou. Foi retomado somente o job de deploy da imagem já validada, mantendo as evidências de TypeScript, 378 testes, build Docker e smoke test da mesma revisão.

A execução [49807873685](https://github.com/ThiagoCardim/plataforma-RH/actions/runs/49807873685), tentativa 3, terminou com sucesso. O log do job `153462798529` registra a imagem anterior `ea1782c41ebd363f85c2c502a6c2b1431ca34fdaaa1de11572f81d2d13b34f8b`, `Service youcon-people converged` e a imagem atual `d77ef0391e70cdbd43786df1f24f5e633d5a5a87a2ff268be49509d6d1ff5679`, ambas no repositório GHCR esperado. A imagem atual corresponde à revisão `30bfdc8bb2ca0caea409e641c93cc910a84d4889` e inclui o novo Hall. As verificações de HTTPS/login e redirecionamento da rota protegida passaram no runner.

As primeiras tentativas de publicação após a preparação do fluxo tiveram timeout SSH antes de enviar o digest; a verificação separada de conexão funcionou e a tentativa seguinte concluiu. Não foi necessário alterar autenticação, permissões da aplicação, chaves, serviços adicionais ou banco. A autorização permanente e o fluxo operacional estão em AGENTS.md e PREVIEW.md. A pendência de publicação no domínio principal foi resolvida; as pendências de persistência real da Base Central descritas no diagnóstico continuam independentes.
