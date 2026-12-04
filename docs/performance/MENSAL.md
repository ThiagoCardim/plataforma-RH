# Avaliação de Desempenho — protótipo mensal

## Organização e compatibilidade

Três áreas: Visão Geral, Avaliações Individuais e Lideranças. As configurações ficam nas engrenagens das duas últimas áreas, exclusivamente para RH/Diretoria. Os filtros começam recolhidos. A navegação usa uma grade responsiva, sem rolagem horizontal. Metas dos Líderes sai do menu; a rota antiga e o atalho pessoal redirecionam à área de Lideranças. O histórico fica na ficha do profissional e no painel individual da liderança.

A estrutura existente `PerformanceState`, seus registros, metas, fotos, responsabilidades, diário, ocorrências, vínculos de desenvolvimento e o Hall são preservados. O modelo legado permanece para leitura dos registros anteriores, sem converter suas respostas ou sobrescrever seus critérios. A opção “Incluir cadastros anteriores” permite à gestão consultar fichas antigas; A engrenagem de Lideranças também abre os acompanhamentos existentes. Novas avaliações usam os IDs e supervisores da Base de Colaboradores.

## Avaliações mensais

Abertura do módulo gera de forma idempotente as obrigações do mês para os profissionais ativos vinculados ao mural: técnica para CLT, Estágio e PJ; comportamental para CLT e Estágio. Comunicação e assertividade de PJ são exclusivamente relativas aos serviços contratados. Acompanhamento de lideranças não se soma às notas individuais.

Critérios iniciais técnicos: Qualidade das entregas, Cumprimento de prazos, Comunicação e Assertividade. Comportamentais: Postura de dono, Sede de crescimento, Melhoria contínua, Lealdade, Atitude e Comprometimento. Dois modelos padronizados, com nomes, critérios, ordem e pesos editáveis. Pesos iniciais iguais são demonstração, sem notas de corte ou regras definitivas.

Notas de 0 a 10; média ponderada calculada separadamente por tipo. Publicação exige todas as notas válidas, mas não exige evidências artificiais por critério. Observações, pontos fortes, oportunidades e feedback são editáveis pelo avaliador. RH/Diretoria podem acompanhar rascunhos e acrescentar orientações internas; essas notas não são enviadas aos colaboradores nem às lideranças. O supervisor direto finaliza e publica, sem etapa obrigatória de aprovação do RH. Vedada autoavaliação administrativa nesta experiência.

Cada registro copia ciclo, prazo, critérios, escala, pesos e versão. Configurações novas afetam os próximos ciclos; registros já gerados, inclusive rascunhos, mantêm o modelo original. Prazo demonstrativo inicial: dia 10 do mês seguinte, editável entre 1 e 31, com ajuste ao último dia de meses curtos. Três meses anteriores possuem resultados fictícios publicados para explorar os gráficos; isso não constitui publicação automática de avaliações preenchidas pelo usuário.

## Lideranças

Metas gerais abrangem todas as lideranças elegíveis; individuais permitem vinculação explícita. Indicadores quantitativos e qualitativos, frequência semanal, quinzenal ou mensal, vigência, peso, quantidade esperada e exigência de evidência permanecem configuráveis. Indicadores qualitativos usam escala de 0 a 10.

Ocorrências por período são materializadas localmente com IDs estáveis, preservando uma cópia da meta. Liderança registra somente seus próprios resultados; gestão pode acompanhar todos. Quantidades previstas, realizadas, evidências, feedback e evolução mensal ficam no painel individual. Percentuais consolidam as metas registradas, normalizando cada meta para não dar peso adicional àquelas que possuem mais ocorrências semanais. Metas sem lançamento não recebem automaticamente nota zero. O painel identifica quantos registros foram preenchidos.

Edição e exclusão de metas preservam versões e resultados anteriores. Fotos, diário confidencial, responsabilidades recorrentes e suas ocorrências continuam acessíveis, com ações de atualização/conclusão e encerramento, sem fabricar evidências. Resultados de liderança nunca se misturam automaticamente à média técnica ou comportamental. PJs sem função administrativa têm apenas os próprios resultados técnicos, inclusive quando a apresentação simulada contém indicação de liderança; não recebem acesso cultural, a metas de empregados ou a avaliações de terceiros.

## Escopo e persistência

A autenticação real, as permissões Supabase e os guardas de sessão existentes são mantidos. O novo acesso de consulta técnica PJ utiliza exclusivamente dados fictícios locais. Não há consultas a dados pessoais reais, migrations, seeds, alterações remotas, promoção ou merge.

RH/Diretoria: visão geral, todos os profissionais e configurações. Lideranças CLT/Estágio: resultados próprios publicados e equipe direta, com o mesmo ranking público protegido dos demais perfis, sem configurações administrativas e sem notas internas do RH. Colaborador/PJ: próprio cadastro e resultados publicados, sem filtros de terceiros, rascunhos ou dados individuais de outros profissionais; o ranking consolidado protegido é público. Todas as projeções e operações conferem organização e escopo.

No simulador autorizado, o módulo usa um cenário fictício compartilhado entre os perfis do mesmo usuário de teste, organização e setor selecionado. O cadastro de referência é Colaboradores no perfil RH/CLT desse setor. Manter o setor ao alternar os perfis permite testar líder → RH (acompanhamento) → líder (publicação) → colaborador. Identidades e supervisores são os mesmos da Base Central. Namespaces reais e demais módulos continuam separados. Dados anteriores salvos no módulo são importados quando o respectivo perfil é aberto, mantendo as cópias originais.

As chaves reais continuam `performance-hall-v1:<scope.key>`, compartilhadas com a estrutura prévia; o cenário simulado possui chave própria. Mutações são serializadas e leem a versão mais recente para preservar dados de outros perfis do cenário. Publicações e pendências alimentam a central interna com destinatários filtrados. Não há mensagens externas, sincronização entre contas/dispositivos, agendamento de servidor ou integração operacional real. A geração mensal acontece ao abrir/consultar o módulo; uma implantação definitiva exigirá serviço de geração, relógio de servidor, autorização de API, RLS, arquivos privados e auditoria transacional.

## Verificação desta entrega

- Lint dos arquivos alterados, compilação Next.js/TypeScript e revisão de diff.
- Checagem temporária das regras: geração mensal idempotente; distinções por vínculo; supervisor direto; notas e média; publicação sem aprovação RH; restrições a rascunhos e notas internas; snapshots; metas, evidências e histórico após exclusão; isolamento de organização.
- Navegador com Auth/Data API sintéticos em loopback: líder salva rascunho; RH acompanha e registra orientação interna; líder publica diretamente; CLT consulta sem visualizar orientação; PJ consulta somente resultados técnicos próprios; meta é criada e recebe resultado consolidado; menu integrado.
- Nenhum teste permanente de rotina ou suíte abrangente foi criado/executado. Validação visual e funcional ampliada permanece manual na homologação.


## Murais e ficha individual — revisão de 03/12/2026

O banner é preservado. A Visão Geral não possui mais lista de avaliações para acompanhar ou links rápidos. Período selecionável, indicadores e evolução mensal respeitam a projeção privada do perfil. O ranking é um componente separado, com o mesmo resultado público para todos e sem filtros de subconjuntos.

Os murais mantêm listas de IDs da Base Central (`participants` e `leadershipParticipants`). Adicionar profissional ou liderança apenas vincula um cadastro ativo existente; não cria outra pessoa nem modifica o cadastro central. Cadastros já avaliados são preservados na atualização. Em um cenário demonstrativo novo, seis profissionais iniciam vinculados; os demais podem ser adicionados. A liderança exige vínculo hierárquico existente e CLT/Estágio, sem conceder papéis. Não há um card por avaliação: cada ID possui um único card permanente, mesmo ao trocar o mês. Adição gera obrigações apenas no mês atual, sem inventar avaliações anteriores para a pessoa adicionada.

A ficha apresenta foto, seleção de mês, notas técnica/comportamental separadas, diferença em pontos frente ao mês anterior, gráfico, critérios, feedbacks e histórico. O acesso a rascunhos, publicação e observações internas mantém as regras descritas acima. O painel da liderança abre no mês selecionado e preserva metas gerais/individuais, resultados, evidências, periodicidade, histórico e versões. Metas gerais também se aplicam às novas lideranças vinculadas, sem sobrescrever ocorrências antigas.

### Ranking e proteção individual

Política técnica conservadora para este protótipo: somente meses encerrados; pelo menos cinco profissionais distintos da Base Central com vínculo no setor durante o mês; avaliações técnicas publicadas e completas de todo esse conjunto. A média usa uma nota por profissional e é arredondada a intervalos de 0,5. Valores arredondados menores ou iguais a 0,5 ou maiores ou iguais a 9,5 são protegidos. Ausência de nota não é zero. Grupos pequenos, incompletos ou potencialmente reveladores aparecem como “Resultado protegido”, sem posição ou barra que revele valores ocultos. Meses abertos/futuros aparecem “Em apuração”. Os pequenos setores dos exemplos atuais ficam protegidos deliberadamente.

A liberação é imutável por setor/mês: não se recalcula uma média já divulgada quando chegar uma nota posterior ou mudar o cadastro. Isso evita diferenças entre publicações que revelem contribuições individuais. A estrutura pública contém apenas setor e média arredondada, sem nomes de pessoas, contagem da população, notas escondidas ou rascunhos. A identificação do setor é copiada para as novas avaliações; dados legados sem essa cópia usam a informação local disponível, sem afirmar reconstrução histórica completa.

O cálculo e a filtragem são demonstrativos no navegador. Não constituem uma barreira de segurança para dados reais: a integração definitiva deverá gerar agregados autorizados no servidor, aplicar autorização/RLS e revisar riscos de inferência, inclusive conhecimento externo. Não foi feita integração ou mudança no banco.

### Validação pontual desta revisão

Checagens temporárias, fora da suíte permanente: vínculo único/idempotente, preservação de participantes anteriores, geração do mês atual, rejeição de gestão por perfil indevido; ranking completo com cinco pessoas, supressão de pequenos grupos/incompletos/extremos/mês corrente, arredondamento e imutabilidade; projeção própria e DTO público sem campos privados.

Navegador exclusivamente com Auth/Data API fictícios em loopback: três abas, filtros inicialmente recolhidos, engrenagens e edição de modelo; inclusão de profissional e liderança existentes sem duplicação; card permanente entre meses; supervisor publica; colaborador consulta ficha, critérios e histórico, sem gestão ou fichas de terceiros; ranking disponível ao colaborador; persistência após recarregar. Capturas locais revisadas. Compilação Next.js/TypeScript, lint dos arquivos envolvidos e revisão de diff completam a validação essencial; não foi executada suíte abrangente nem adicionado teste permanente.

## Refinamento visual — período e composição

O seletor de mês fica sempre visível junto ao botão Filtros, com nome do mês por extenso em português e ícone independente. Os filtros adicionais continuam recolhidos. O controle usa seleção nativa acessível por teclado, com espaço reservado para ícone, texto e seta, sem depender do desenho de campos `month` do navegador. O gráfico apresenta meses abreviados e notas mensais separadas pelas cores técnica/comportamental. Gráfico e ranking alinham pelo topo, sem esticar os painéis. Linhas do ranking mais compactas; os três primeiros resultados publicáveis recebem destaque discreto. Resultados protegidos continuam sem nota, posição ou barra. Nenhum cálculo de nota, elegibilidade, publicação ou confidencialidade foi alterado.

## Competência e matriz semanal — 03/12/2026

O formulário exige mês/ano de referência, separado dos horários de edição e publicação. Rascunhos podem mudar de competência; a operação verifica profissional/tipo/mês na versão atual do armazenamento serializado. Se já existir avaliação, orienta abrir o registro existente. Ao mudar, o identificador e o ciclo acompanham a competência; a geração do mês atual permanece idempotente. Avaliações publicadas não são movidas. Modelos e notas anteriores continuam preservados.

Ficha individual com cabeçalho e notas compactos, gráfico de altura limitada e histórico em cards por mês, com acesso separado aos detalhes técnicos e comportamentais. Seletor reutilizável de competência por extenso, navegação por teclado e anos ajustáveis pela seleção. Campos compartilhados de entrada/seleção receberam altura, espaçamento interno e larguras mínimas de datas; não foram alterados valores ou contratos dos formulários.

A matriz usa semanas de acompanhamento 1–7, 8–14, 15–21, 22–28 e 29–fim do mês, com datas visíveis (não semanas ISO). Metas semanais começam com a quantidade em cada semana; mensais no último período; quinzenais nos períodos alternados e no fechamento. RH/Diretoria ajustam a distribuição conforme a necessidade, inclusive semanas sem meta (zero), sem fabricar um realizado. Valores percentuais usam escala 0–100; qualitativos 0–10; quantitativos são não negativos. O percentual por meta usa realizado/previsto nos períodos exigíveis, limitado a 100%; o consolidado aplica os pesos das metas. Totais quantitativos são somados; percentuais/qualitativos não são somados como quantidades.

Matriz é preparada ao abrir a competência e pode ser atualizada pelo botão correspondente. Cada linha/semanal copia a configuração vigente ao preparar o mês; edições da meta original não sobrescrevem a competência já preparada. Meses com resultados legados permanecem consultáveis com suas ocorrências originais, sem redistribuição silenciosa. Configurações não utilizadas nos meses anteriores não são reconstruídas como fatos históricos.

Semanas não vencidas sem resultado não reduzem o desempenho parcial; semanas vencidas sem resultado contam como não entregues. Liderança lança somente resultados próprios; RH/Diretoria distribuem metas e validam. Salvar/editar invalida a validação corrente, mantendo a versão anterior com evidência, observações e indicação de validação no histórico. Nenhum dado é enviado externamente. Diário e acompanhamentos confidenciais continuam preservados e filtrados pelo escopo anterior.

Verificações temporárias de integridade: referência retroativa, rejeição de duplicidade, geração sem repetir IDs, cinco semanas, preparação idempotente, distribuição sem resultado, ausência futura neutra, atraso computado, validação e edição com histórico, acesso indevido rejeitado. Sem suíte abrangente ou novos testes permanentes. A homologação continua fictícia/local; segurança autoritativa de servidor e banco permanece pendente da futura integração.

Quando não há avaliação no mês selecionado na ficha, o supervisor autorizado pode criar um rascunho técnico ou comportamental nessa competência. A criação reutiliza a pessoa e o modelo aplicável, com notas vazias; não fabrica resultados antigos. Checagem de navegador com APIs fictícias em loopback confirmou gráfico inteiro em 1440×900 e edição da matriz de cinco semanas sem erros de JavaScript ou escrita remota.

Lançamentos parciais de metas não vencidas ficam visíveis, mas não reduzem o consolidado antes do prazo. Metas já cumpridas dentro do período podem compor o parcial; registros de períodos futuros ficam fora. A checagem pontual cobre também esse caso.

## Planejamento explícito e templates de equipe — 03/12/2026

A biblioteca geral de metas passa a ser uma referência reutilizável: cadastrar/editar uma meta não distribui ocorrências. A geração automática anterior foi desativada, sem excluir os registros existentes. RH/Diretoria adicionam uma meta da biblioteca ou atividade própria dentro de cada liderança e competência, com frequência, indicador, quantidade, peso, evidências e semanas de execução explícitas. Distribuição quantitativa mensal divide o total entre semanas selecionadas; quantitativa semanal/quinzenal usa o previsto por ocorrência escolhida; percentuais/qualitativos mantêm a escala em cada semana. A distribuição pode ser ajustada por célula.

Duplicar gera uma atividade independente e vazia. Remover arquiva os registros da competência. Editar cria uma nova versão vazia, mantendo resultados, evidências e validações da anterior na consulta de versões do planejamento. Reordenar é local à competência. Reutilizar exige ação e seleção explícitas; copia os previstos e configurações, sem realizados, evidências, autoria ou validações. Se o destino não comportar uma quinta semana existente na origem, a operação é bloqueada com orientação para distribuir manualmente. Nenhuma mudança na biblioteca ou em outro mês modifica os snapshots anteriores. Semanas futuras e parciais não vencidas não reduzem o consolidado.

O painel abre no mês atual, com janela ampliada, foto da Base Central, gráfico identificado e cards apenas de competências com planejamento de matriz ou resultados legados. Outra competência é aberta explicitamente; não há upload de foto nem diário confidencial na interface. Dados antigos continuam preservados internamente. Evidências: até três PDF/Word/Excel/textos ou imagens PNG/JPG/WebP de até 5 MB, gravados como dados locais persistentes e validados pelo modelo. Um anexo válido dispensa texto. Edição conserva a versão anterior e remove a validação vigente. Sem upload remoto ou notificações externas.

Líderes CLT/Estágio criam e versionam templates próprios, tendo os gerais como ponto de partida. RH/Diretoria consultam/gerenciam todos. O vínculo do autor vem do contexto autenticado/local autorizado, não de parâmetros de formulário. A aplicação mensal é explícita no rascunho do próprio time: copia os critérios/pesos e inicia notas vazias; só admite o mesmo tipo e vínculo aplicável (PJ exclusivamente técnico). Não altera avaliações já publicadas nem snapshots já utilizados quando um template é editado. A configuração de metas individuais permanece com RH/Diretoria; líderes registram seus resultados.

Formulário individual mostra critérios/notas e apenas Pontos fortes e Oportunidades de melhoria. Conteúdos anteriores de observações, feedbacks, orientações internas e eventos não foram apagados, mas foram removidos da interface solicitada. Ficha mantém histórico mensal e usa a mesma função de nota ponderada para os indicadores, critérios e gráfico. Gráficos identificam meses/anos, valores nos pontos e séries por legenda; painéis da Visão Geral alinham e compartilham altura. A proteção do ranking público permanece inalterada.

Validação essencial desta revisão: lint de arquivos envolvidos, compilação/TypeScript e checagens locais temporárias de biblioteca sem geração automática, atribuição/reutilização explícitas, anexos sem texto, preservação ao remover/editar, permissão dos templates e snapshots. Não foi criada suíte permanente nem executados testes abrangentes. Dados exclusivamente fictícios locais, sem alterações no Supabase, Auth, produção ou permissões reais.

## Navegação por perfil e fichas — 04/12/2026

RH/Diretoria mantêm Visão Geral, Avaliações Individuais e Lideranças. Liderança CLT/Estágio usa Visão Geral, Avaliação da Equipe e Minha Avaliação. Profissional/PJ usa Visão Geral e Minha Avaliação (perfis PJ não recebem escopo de liderança de empregados). A projeção existente continua definindo os registros acessíveis; o mural da equipe exclui a própria pessoa. Rotas/atalhos legados de liderança encaminham para a própria avaliação quando não administrativos.

Minha Avaliação renderiza a ficha própria diretamente, sem card ou modal intermediário. Seleção de resultado no histórico atualiza mês/tipo na página; a ação redundante de abrir a avaliação é omitida nessa visão. Lideranças também consultam suas metas na página, em seção separada das notas técnicas/comportamentais, com competência sincronizada entre as duas partes e sem misturar seus indicadores. Sem permissão de avaliar a si próprio. Histórico de colaboradores e lideranças inicia recolhido, preservando os cards mensais.

Ficha de liderança usa o cabeçalho claro, foto de 56px, nome, setor/vínculo, cargo e o mesmo seletor de competência da ficha individual. Ordem: resultado mensal e comparação em pontos percentuais, evolução com escala 0–100%, barras por meta, matriz semanal recolhível e histórico mensal recolhível. Planejamento, ações na linha da meta, evidências e registros de validação são preservados dentro da matriz. Resultados inexistentes são exibidos como ausentes, sem afirmar nota zero.

Barra única reúne competência, filtros, templates e configurações conforme o perfil. Filtros adicionais recolhidos: nome, setor, vínculo, situação, tipo, nota mínima/máxima e ordenação alfabética ou por nota técnica/comportamental. Faixa usa o tipo selecionado; sem tipo selecionado usa a série da ordenação (técnica por padrão). Ausentes ficam sempre ao final em ambas as ordenações, sem virar zero. Faixa numérica não inclui notas ausentes. Os filtros operam somente na projeção autorizada, nunca sobre o agregado público do ranking. Comparação setorial confidencial continua igual para todos os perfis.

Verificações proporcionais: lint dos arquivos envolvidos, compilação/TypeScript, checagem temporária das ordenações/ausentes/faixa/situação e navegador local com Auth/Data fictícios para navegação por perfil, fichas inline, histórico recolhido, filtros e acesso à matriz. Sem suíte abrangente nem teste permanente novo. Nenhuma alteração em Auth, Supabase, banco remoto, permissões ou produção.
