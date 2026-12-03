# Home Office eventual — protótipo local

## Operação

- Calendário: somente ocorrências autorizadas; setores ativos e profissionais da base local de Colaboradores. Atualiza ao retornar à janela e ao salvar configurações locais.
- Solicitações: o próprio profissional solicita hoje ou data futura. Apenas RH aprova ou recusa. Solicitante ou RH podem cancelar, preservando registros; relatório enviado impede cancelamento.
- Relatórios: período e data vinculados à autorização; atividades, resultados, pendências e anexos opcionais. Rascunho/envio no próprio dia até 23h59 em America/Sao_Paulo. Futuro é Programado. Complementos separados do original.
- Validação: liderança responsável pela equipe; Diretoria pelos relatórios de lideranças; RH consulta todos. Sem autovalidação e sem etapa adicional obrigatória de validação pelo RH.

## Compatibilidade

As chaves existentes são mantidas. Acordos antigos ficam preservados internamente, com corte na primeira abertura da nova versão: deixam de gerar ocorrências a partir desse corte. Registros anteriores continuam consultáveis nas solicitações e relatórios por data. Nenhuma remoção de dados locais ou alteração remota é executada. As regras antigas permanecem nos dados, sem aba de edição.

Identidade, organização e modo vêm da sessão ou do simulador autorizado. O cadastro próprio usa o mesmo identificador demonstrativo do Meu Espaço. Supervisores e setores usam os cadastros locais; não é criada associação real com Auth. Sem supervisor cadastrado, a revisão aguarda a configuração adequada; o protótipo não concede um aprovador substituto.

## Notificações e limites

A central recebe um feed local já filtrado por destinatário/escopo, no namespace da conta e simulação. Solicitações pendentes, decisão do RH, lembrete diário, envio para revisão e resultado da revisão são demonstrados. Feed atualizado quando o módulo está aberto; não há agendamento de servidor, sincronização entre contas/dispositivos, mensagens reais, ponto ou folha. Arquivos ficam no IndexedDB do navegador. O relógio local não oferece garantia autoritativa de prazo.

## Verificações desta entrega

- ESLint restrito aos arquivos alterados.
- Compilação Next.js e TypeScript.
- Checagem temporária, sem suíte permanente: autorização exclusiva do RH, duplicidade, períodos, isolamento de organização, prazo Brasília, futuro, revisão por escopo, cancelamento e preservação de original/complementos.
- Navegador com Auth/Data API sintéticos em loopback: navegação, aprovação, criação de solicitação e persistência após recarregar, sem erro de página ou escrita remota.
- Conferência do deslocamento do conteúdo em relação ao menu lateral.

A validação visual e funcional completa permanece manual na homologação.

## Refinamento de análise e visual — 03/12/2026

- Calendário com até três eventos por data, expansão por pessoas e painel do dia. Indicadores usam ocorrências autorizadas, solicitações atuais e relatórios não encerrados até hoje; futuro não é atraso.
- Solicitações priorizam pendentes. A janela de detalhes apresenta decisão, parecer, autor e data. Recusa exige parecer; aprovação permite observação. RH permanece o único autorizador.
- Relatório tem modos distintos de preenchimento, análise e consulta. Responsável valida, solicita ajustes ou recusa; as duas últimas ações exigem justificativa. Recusa encerra a análise; ajustes permitem complemento separado, mesmo após o prazo do original.
- Foram corrigidos o mapeamento da equipe quando Meu Espaço possui somente o próprio cadastro demonstrativo e a cobertura dos exemplos por perfil. Não há concessão de papéis, escolha de aprovador pelo cliente ou autovalidação.
- Exemplos novos incluem candidatos à análise da liderança e da Diretoria. Ao atualizar dados já salvos, a inicialização não sobrescreve solicitações, pareceres, relatórios ou datas existentes, nem cria duas solicitações para a mesma pessoa/data.
- Resíduos reconhecíveis dos antigos exemplos de recorrência saem da operação e dos indicadores. Seus registros permanecem em campos de arquivo no armazenamento local. Solicitações autoradas durante os testes são preservadas. Acordos antigos não geram datas, inclusive retroativas.
- Confirmações de sucesso aparecem temporariamente. Erros permanecem junto à ação para permitir correção.

Verificação pontual: navegador com Auth/Data API sintéticos confirmou ações funcionais de RH, liderança e Diretoria, parecer persistido após recarga e exigência de justificativa. Checagem local de regras confirmou recusa terminal, escopo, ausência de segunda validação RH, prazo Brasília, preservação do original e limpeza seletiva/idempotente. Sem novas suítes permanentes ou testes remotos.
