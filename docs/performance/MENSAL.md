# Avaliação de Desempenho — protótipo mensal

## Organização e compatibilidade

Quatro áreas: Visão Geral, Avaliações Individuais, Lideranças e Configurações. A navegação usa uma grade responsiva, sem rolagem horizontal. Metas dos Líderes sai do menu; a rota antiga e o atalho pessoal redirecionam à área de Lideranças. O histórico fica na ficha do profissional e no painel individual da liderança.

A estrutura existente `PerformanceState`, seus registros, metas, fotos, responsabilidades, diário, ocorrências, vínculos de desenvolvimento e o Hall são preservados. O modelo legado permanece para leitura dos registros anteriores, sem converter suas respostas ou sobrescrever seus critérios. A opção “Incluir cadastros anteriores” permite à gestão consultar fichas antigas; Configurações também abre os acompanhamentos existentes. Novas avaliações usam os IDs e supervisores da Base de Colaboradores.

## Avaliações mensais

Abertura do módulo gera de forma idempotente as obrigações do mês para os vínculos ativos: técnica para CLT, Estágio e PJ; comportamental para CLT e Estágio. Comunicação e assertividade de PJ são exclusivamente relativas aos serviços contratados. Acompanhamento de lideranças não se soma às notas individuais.

Critérios iniciais técnicos: Qualidade das entregas, Cumprimento de prazos, Comunicação e Assertividade. Comportamentais: Postura de dono, Sede de crescimento, Melhoria contínua, Lealdade, Atitude e Comprometimento. Dois modelos padronizados, com nomes, critérios, ordem e pesos editáveis. Pesos iniciais iguais são demonstração, sem notas de corte ou regras definitivas.

Notas de 0 a 10; média ponderada calculada separadamente por tipo. Publicação exige todas as notas válidas, mas não exige evidências artificiais por critério. Observações, pontos fortes, oportunidades e feedback são editáveis pelo avaliador. RH/Diretoria podem acompanhar rascunhos e acrescentar orientações internas; essas notas não são enviadas aos colaboradores nem às lideranças. O supervisor direto finaliza e publica, sem etapa obrigatória de aprovação do RH. Vedada autoavaliação administrativa nesta experiência.

Cada registro copia ciclo, prazo, critérios, escala, pesos e versão. Configurações novas afetam os próximos ciclos; registros já gerados, inclusive rascunhos, mantêm o modelo original. Prazo demonstrativo inicial: dia 10 do mês seguinte, editável entre 1 e 31, com ajuste ao último dia de meses curtos. Três meses anteriores possuem resultados fictícios publicados para explorar os gráficos; isso não constitui publicação automática de avaliações preenchidas pelo usuário.

## Lideranças

Metas gerais abrangem todas as lideranças elegíveis; individuais permitem vinculação explícita. Indicadores quantitativos e qualitativos, frequência semanal, quinzenal ou mensal, vigência, peso, quantidade esperada e exigência de evidência permanecem configuráveis. Indicadores qualitativos usam escala de 0 a 10.

Ocorrências por período são materializadas localmente com IDs estáveis, preservando uma cópia da meta. Liderança registra somente seus próprios resultados; gestão pode acompanhar todos. Quantidades previstas, realizadas, evidências, feedback e evolução mensal ficam no painel individual. Percentuais consolidam as metas registradas, normalizando cada meta para não dar peso adicional àquelas que possuem mais ocorrências semanais. Metas sem lançamento não recebem automaticamente nota zero. O painel identifica quantos registros foram preenchidos.

Edição e exclusão de metas preservam versões e resultados anteriores. Fotos, diário confidencial, responsabilidades recorrentes e suas ocorrências continuam acessíveis, com ações de atualização/conclusão e encerramento, sem fabricar evidências. Resultados de liderança nunca se misturam automaticamente à média técnica ou comportamental. PJs sem função administrativa têm apenas os próprios resultados técnicos, inclusive quando a apresentação simulada contém indicação de liderança; não recebem acesso cultural, a metas de empregados ou a avaliações de terceiros.

## Escopo e persistência

A autenticação real, as permissões Supabase e os guardas de sessão existentes são mantidos. O novo acesso de consulta técnica PJ utiliza exclusivamente dados fictícios locais. Não há consultas a dados pessoais reais, migrations, seeds, alterações remotas, promoção ou merge.

RH/Diretoria: visão geral, todos os profissionais e configurações. Lideranças CLT/Estágio: resultados próprios publicados e equipe direta, sem comparação global entre setores, sem configurações administrativas e sem notas internas do RH. Colaborador/PJ: próprio cadastro e resultados publicados, sem filtros de terceiros, rascunhos ou dados de outros profissionais. Todas as projeções e operações conferem organização e escopo.

No simulador autorizado, o módulo usa um cenário fictício compartilhado entre os perfis do mesmo usuário de teste, organização e setor selecionado. O cadastro de referência é Colaboradores no perfil RH/CLT desse setor. Manter o setor ao alternar os perfis permite testar líder → RH (acompanhamento) → líder (publicação) → colaborador. Identidades e supervisores são os mesmos da Base Central. Namespaces reais e demais módulos continuam separados. Dados anteriores salvos no módulo são importados quando o respectivo perfil é aberto, mantendo as cópias originais.

As chaves reais continuam `performance-hall-v1:<scope.key>`, compartilhadas com a estrutura prévia; o cenário simulado possui chave própria. Mutações são serializadas e leem a versão mais recente para preservar dados de outros perfis do cenário. Publicações e pendências alimentam a central interna com destinatários filtrados. Não há mensagens externas, sincronização entre contas/dispositivos, agendamento de servidor ou integração operacional real. A geração mensal acontece ao abrir/consultar o módulo; uma implantação definitiva exigirá serviço de geração, relógio de servidor, autorização de API, RLS, arquivos privados e auditoria transacional.

## Verificação desta entrega

- Lint dos arquivos alterados, compilação Next.js/TypeScript e revisão de diff.
- Checagem temporária das regras: geração mensal idempotente; distinções por vínculo; supervisor direto; notas e média; publicação sem aprovação RH; restrições a rascunhos e notas internas; snapshots; metas, evidências e histórico após exclusão; isolamento de organização.
- Navegador com Auth/Data API sintéticos em loopback: líder salva rascunho; RH acompanha e registra orientação interna; líder publica diretamente; CLT consulta sem visualizar orientação; PJ consulta somente resultados técnicos próprios; meta é criada e recebe resultado consolidado; menu integrado.
- Nenhum teste permanente de rotina ou suíte abrangente foi criado/executado. Validação visual e funcional ampliada permanece manual na homologação.
