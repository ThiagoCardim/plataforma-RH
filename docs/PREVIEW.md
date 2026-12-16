# Publicação — YouCon People na Hostinger

O usuário autorizou atualizar o domínio principal agora e nas próximas implementações solicitadas. Esta orientação substitui o fluxo antigo da Vercel, a homologação como destino final e a exigência de nova aprovação para cada deploy do aplicativo principal.

## Alvos

| Item | Referência |
| --- | --- |
| Repositório | `ThiagoCardim/plataforma-RH` |
| Branch atual | `feat/people-supabase-persistence` |
| Hospedagem | VPS Hostinger, Docker Swarm e Traefik |
| Destino das entregas | https://rh.youconprojetos.com.br |
| Serviço autorizado | `youcon-people` |
| Homologação intermediária | https://rh-preview.youconprojetos.com.br |
| Serviço intermediário | `youcon-people-preview` |
| Imagem | `ghcr.io/thiagocardim/plataforma-rh` |

## Entrega

1. Sincronizar a branch, preservar alterações existentes e concluir a implementação. Não fazer merges.
2. Validar com testes automatizados, TypeScript, build Docker e teste de inicialização. Usar PGlite efêmero nos testes de banco; nunca gravar exemplos no Supabase compartilhado. Reutilizar evidências vinculadas ao commit da imagem quando o código do aplicativo não mudou.
3. Publicar imagem por commit no GHCR e registrar o digest. Conferir a mesma revisão nas validações e na imagem candidata.
4. Pelo acesso restrito existente, conferir imagem anterior, serviço e destino e atualizar somente `youcon-people` com a imagem validada. Preservar configurações, login, permissões e opção de recuperação. Homologação não substitui essa entrega.
5. Conferir digest/revisão, convergência do serviço e HTTPS/login antes de declarar a atualização concluída. Se uma verificação obrigatória ou acesso faltar, preservar a versão anterior e informar o impedimento. Recuperar somente o serviço autorizado caso seja necessário, sem alterar dados.
6. Informar o resultado e o link principal, sem pedir nova aprovação de deploy por entrega. Não afirmar publicação com base apenas no build, envio ao GHCR ou sucesso no preview.

## Fluxo operacional confirmado

- `hostinger-image-build.yml` executa TypeScript, testes, build Docker e smoke test, publica a imagem por SHA e entrega seu digest ao job `deploy-main` da mesma execução. Os pushes pertinentes à branch atual e o acionamento manual dessa branch usam esse fluxo. A concorrência não interrompe um deploy ativo.
- `deploy-main` usa o ambiente GitHub `Production` e `.github/scripts/deploy-main.sh`. Antes de enviar a imagem, exige a resposta exata `YOUCON_PEOPLE_MAIN_DEPLOY_OK` do handler e verifica HTTPS/login no domínio principal. Enquanto o servidor responder com a confirmação antiga, encerra sem enviar digest e sem atualizar qualquer serviço.
- O handler atualizado registra imagem anterior e atual e espera a convergência do Docker. O workflow confere o digest aplicado e o redirecionamento da rota protegida para login. Falhas de atualização ou verificações posteriores tentam recuperar somente a imagem anterior registrada, pelo mesmo protocolo restrito, e verificam a recuperação.
- `hostinger-ssh-check.yml` foi corrigido: consulta apenas o protocolo `check`, sem pedir shell ou Docker direto. Não repete o diagnóstico incompatível com a chave restrita.
- `hostinger-preview-first-deploy.yml` foi desativado para impedir o reenvio do seu digest fixo depois da troca de destino do handler. Os serviços existentes não foram removidos.

O ajuste administrativo foi aplicado na VPS e confirmado por `YOUCON_PEOPLE_MAIN_DEPLOY_OK`. O arquivo [enable-main-handler.py](hostinger/enable-main-handler.py) fica como referência do ajuste único; **não reaplicá-lo**. Chaves e sudoers foram preservados. O mecanismo mantém acesso somente ao script sem argumentos, sem shell geral.

### Publicação principal comprovada

[Execução 49807873685, tentativa 3](https://github.com/ThiagoCardim/plataforma-RH/actions/runs/49807873685): sucesso. O build aprovado da revisão `30bfdc8bb2ca0caea409e641c93cc910a84d4889` foi reutilizado, sem repetir testes ou compilação para retentar a publicação.

- TypeScript, 378 testes, build Docker, smoke test e publicação GHCR aprovados.
- Imagem aplicada: `ghcr.io/thiagocardim/plataforma-rh@sha256:d77ef0391e70cdbd43786df1f24f5e633d5a5a87a2ff268be49509d6d1ff5679`.
- Imagem anterior preservada: `ghcr.io/thiagocardim/plataforma-rh@sha256:ea1782c41ebd363f85c2c502a6c2b1431ca34fdaaa1de11572f81d2d13b34f8b`.
- Log confirma `Service youcon-people converged`, e o marcador da imagem efetiva corresponde ao digest aprovado.
- As verificações de HTTPS, resposta 200 de `/login` e redirecionamento da rota protegida `/hall-de-destaques` para login passaram no runner GitHub. Não houve acesso autenticado aos dados reais para verificar telas.
- Tentativas anteriores tiveram timeout SSH antes do envio da imagem. A verificação restrita passou e somente o job de deploy foi repetido, com sucesso. Não inferir falha do script de deploy a partir de um timeout de rede.

O Hall reformulado está incluído nessa imagem. Próximas implementações seguem o mesmo fluxo automático no serviço principal após as validações. Não usar o workflow aposentado do primeiro preview.

## Limites

A autorização é para deploys do aplicativo solicitados no serviço principal. Não autoriza mudanças no Supabase, schemas/RLS, dados reais, autenticação, permissões da aplicação, portal operacional, outros serviços, merges ou migração de dados locais. O simulador continua isolado e sua ativação não é alterada como parte de um deploy. Não ler ou exportar segredos; usá-los apenas no mecanismo de deploy existente.
