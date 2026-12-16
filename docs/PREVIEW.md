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

## Infraestrutura existente e limite atual

- `hostinger-image-build.yml` valida e publica imagens nos pushes aplicáveis da branch atual, mas não atualiza serviços.
- `hostinger-preview-first-deploy.yml` realizou o primeiro deploy somente em preview, com digest fixo. Não o executar como se publicasse no principal.
- `hostinger-ssh-check.yml` verifica o acesso restrito; a inspeção do principal deve falhar sem mudanças quando a chave/handler não permitir essa operação.
- Não recriar credenciais, servidores ou serviços. Não ampliar o acesso SSH para contornar uma recusa. Se o handler existente atingir apenas preview, a operação principal depende de disponibilizar esse caminho de deploy.
- O proxy deste ambiente não permite consultar diretamente os novos domínios; isso é uma limitação de verificação, não evidência de falha do aplicativo.

## Limites

A autorização é para deploys do aplicativo solicitados no serviço principal. Não autoriza mudanças no Supabase, schemas/RLS, dados reais, autenticação, permissões da aplicação, portal operacional, outros serviços, merges ou migração de dados locais. O simulador continua isolado e sua ativação não é alterada como parte de um deploy. Não ler ou exportar segredos; usá-los apenas no mecanismo de deploy existente.
