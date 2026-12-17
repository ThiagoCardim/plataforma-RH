# Pesquisas Internas — demonstração e integração futura

O pedido do usuário define o comportamento. O PDF `YouCon_People_Storyboard_Pesquisas.pdf`, oito páginas analisadas, define a composição visual: dashboard, gestão anual, editor em três áreas, modelos gráficos, análise consolidada, Kanban, resposta e mural. O menu global e os componentes foram adaptados ao Design System existente.

## Estado desta entrega

Funcionalidade demonstrativa, com dados exclusivamente fictícios no IndexedDB do navegador. Nenhuma tabela, migration, Auth, RLS, Storage ou API do Supabase foi criada ou alterada. Não utilizar este fluxo para coletar respostas reais. Uma pessoa com acesso ao navegador pode inspecionar ou modificar seus dados: as proteções simuladas não equivalem a anonimato ou autorização em produção.

A simulação global existente mantém o mesmo cenário por conta real, organização e setor simulado, compartilhado entre personas autorizadas para testar publicação e participação. O uso normal permanece separado por conta/organização/perfil. Os registros locais anteriores são migrados sem exclusão; novos exemplos usam IDs próprios. Os antigos status locais “Ativa” e “Programada”, que não coletavam respostas, são migrados para Planejada; “Em revisão” vira Rascunho. Nenhum rascunho é publicado automaticamente. A abertura programada só fica disponível depois da autorização manual; a janela de datas também é verificada no envio.

## Separação e minimização

- Configurações, questionário publicado imutável, totais anônimos por pergunta, resultados históricos, iniciativas e publicações: registro local de pesquisas.
- Recibo de participação: chave independente, por profissional e cenário; contém apenas aplicações concluídas. O conteúdo das respostas não é gravado neste registro. A transação de envio registra ambos atomicamente e bloqueia duplicação e duplo clique.
- Respostas quantitativas são somadas diretamente em histogramas por pergunta, sem persistir formulários individuais, IDs de envio, identificação, horário, ordem, IP ou vínculo entre perguntas.
- Textos ficam como fragmentos independentes por pergunta, armazenados em ordem lexical para descartar a sequência de chegada. A interface os apresenta ordenados pelo conteúdo, sem ordem de chegada ou associação entre respostas. Não há consulta individual, segmentação de respondentes nem lista administrativa de participantes/pendentes.
- Questionários não possuem campos de identificação. Há bloqueio demonstrativo para enunciados explícitos de identificação; ele não substitui revisão de privacidade.
- Dados enviados permanecem apenas no navegador. Fotos e cadastros não são solicitados ao participante. Sugestões de responsáveis por iniciativas e o total de elegíveis de novas aplicações vêm da Base Central demonstrativa, sem associar a identidade ao conteúdo.

## Divulgação em lotes

Cada pergunta quantitativa mantém contadores internos e um retrato liberado. O retrato é atualizado somente quando há pelo menos **cinco novas respostas válidas àquela pergunta**. Respostas opcionais vazias e “Não se aplica” em satisfação não contam como respostas válidas para o indicador. O encerramento não libera um resto inferior a cinco. A participação também é consolidada em lotes; não é um contador em tempo real de uma pessoa por vez.

As métricas são calculadas exclusivamente sobre os retratos liberados, sem expor totais brutos. Filtros permitem pesquisa, aplicação, período e dimensão do questionário, nunca características dos respondentes. Consultas com poucos dados exibem “—”, nunca zero. Alterar o público ou o questionário publicado é bloqueado; uma duplicação cria novos IDs e uma nova aplicação.

Comentários ficam indisponíveis durante a coleta. Após o encerramento, exigem pelo menos cinco respostas à pergunta e revisão humana explícita antes da divulgação. A ferramenta permite editar o texto e descartar fragmentos, alerta sobre possíveis identificadores e bloqueia padrões óbvios. O RH deve remover nomes, fatos singulares e informações indiretas. Regex e remoção de nomes **não garantem anonimato**. Comentários revisados são visíveis apenas na análise administrativa; o mural nunca recebe respostas ou notas internas automaticamente.

## Cálculos

- Promotores: 9/10; neutros: 7/8; detratores: 0–6. `eNPS = 100 × (promotores − detratores) / respostas válidas`, arredondado para apresentação, entre -100 e +100, sem símbolo de percentual.
- Satisfação (`favoraveis-4-5-v1`): `100 × respostas 4/5 / respostas válidas 1–5`. O total geral pondera pelas respostas válidas, não por média simples das dimensões. eNPS, textos, escolhas, escalas diferentes e não aplicáveis são excluídos. A edição oferece “Não se aplica” nas perguntas de satisfação.
- Participação: participantes consolidados liberados / elegíveis da aplicação. A população da publicação é congelada. Não se divulgam destinatários ou recibos administrativos.
- Conclusão de iniciativas: concluídas / total de iniciativas, sem publicação automática.
- Históricos externos preservam campos ausentes. Distribuição, quando informada, exige os três grupos somando 100%. Somente satisfação com a mesma metodologia é integrada à série de satisfação; eNPS histórico exige a definição padrão eNPS. Dimensões só são comparadas quando correspondem ao mesmo tema e método. A metodologia precisa continuar configurável em uma versão futura sem reinterpretar séries anteriores.

## Preparação necessária para produção — não executada nesta entrega

1. Revisão específica de ameaças: grupos pequenos, cruzamento temporal, respostas opcionais raras, textos identificáveis, acesso administrativo/operacional e exportações. Aprovar coleta e metodologia antes de habilitar dados reais.
2. Separar armazenamento de identidade/participação e agregação de conteúdo, com papéis e credenciais independentes. O backend valida uma elegibilidade de uso único e transmite o conteúdo a um agregador sem reter ligação reversível. Um `person_id` omitido na interface não resolve essa separação.
3. Autorizar a participação no servidor e impedir duplicatas em transação/constraint. RH/Diretoria recebem somente dados de configuração e agregados liberados; não têm acesso a recibos individuais ou respostas brutas. Nenhum papel gerencial deve herdar acesso administrativo direto a esse armazenamento. RLS e permissões devem ser desenhadas no schema dedicado, mediante autorização separada.
4. Processar agregações em lotes não sobrepostos em serviço isolado, com limiar por indicador e análise de diferenciação entre consultas, datas e grupos. Congelar universos de comparação; proibir filtros individuais, resultados por setor e exportações brutas. A política deve contemplar também encerramento e eventuais correções.
5. Logs, métricas, traces, backups, filas e ferramentas de observabilidade não devem conectar identidade, conteúdo, recibo, horário de envio, IP ou request ID. Aplicar retenção mínima, restrição operacional e auditoria independente, sem registrar respostas nos logs de autorização.
6. Lembretes devem ser enviados por serviço separado que conhece somente elegibilidade/participação. O RH vê contagens consolidadas. Nesta entrega eles são notificações locais preparadas ao navegar, não há cron ou envio externo.
7. Moderação de textos após encerramento, supressão de dados raros e revisão de identificação indireta. Definir política para exclusão, retenção e acesso a anexos institucionais, protegendo o conteúdo interno das iniciativas. Apenas uma publicação revisada e autorizada alimenta o mural.
8. Validar isolamento entre organizações, integração com a base real, barreiras de acesso no servidor e testes de privacidade antes de remover a identificação de demonstração. Nenhum novo direito real é concedido pela alternância de perfis.

Notificações e entrada da página inicial exibem somente pesquisas elegíveis e pendências do próprio profissional. O lembrete demonstrativo considera os últimos três dias de coleta; sua ativação é configurada por aplicação. Não há transportes externos, alteração de permissões reais ou migração nesta entrega.
