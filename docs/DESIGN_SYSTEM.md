# Design System — YouCon People

Padrão global obrigatório para novas páginas e revisões, inclusive em novas sessões do Codex. Complementa o [AGENTS.md](../AGENTS.md), sem substituir regras de negócio, autorização, proteção do banco ou a metodologia de trabalho com escopo delimitado.

Este documento consolida princípios, componentes existentes e contratos para evolução. A aplicação às interfaces é progressiva, somente nos módulos solicitados; não redefine tokens, permissões ou infraestrutura nem afirma que todas as telas já atendem ao padrão.

## Estrutura e fontes de referência

| Camada | Fonte existente / responsabilidade |
| --- | --- |
| Marca | `src/components/brand.tsx`: manter a identidade existente |
| Tokens e estilos globais | `src/app/globals.css`: fonte executável de cores, tipografia, espaçamentos, superfícies e movimento |
| Componentes de base | `src/components/ui/`: controles, superfícies e elementos de apresentação reutilizáveis |
| Estrutura da plataforma | `src/components/layout/`: cabeçalho global, menu, localização e navegação responsiva |
| Composições dos módulos | `src/modules/`: padrões usados hoje, ainda associados a dados e regras de cada domínio |
| Catálogo e lacunas | [COMPONENTES.md](design-system/COMPONENTES.md): implementações reais, limites e contratos para consolidação gradual |
| Histórico | [HISTORICO_ETAPA_02.md](design-system/HISTORICO_ETAPA_02.md): preservação do documento anterior, sem força normativa atual |

Não criar uma segunda fonte de tokens ou duplicar componentes só para organizar pastas. Não mover implementações de módulos para a camada global sem separar regras de domínio e sem uma necessidade no escopo solicitado.

## Identidade visual

Minimalismo premium, moderno, dinâmico e intuitivo. Preferir hierarquia clara, superfícies discretas, proporções equilibradas e texto essencial. Aproveitar a largura disponível para conteúdo útil; evitar margens excessivas, banners vazios, cards gigantes ou reduzir excessivamente fontes para fazer conteúdo caber.

Reutilizar tokens semânticos (`bg-background`, `bg-card`, `text-foreground`, `bg-primary`, `border-border`, `ring-ring`), em vez de criar cores locais equivalentes. A cascata de `globals.css` é a fonte vigente; sua primeira declaração isolada pode ter sido refinada posteriormente.

Referências atuais, sem redefinir tokens:

| Papel | Referência vigente |
| --- | --- |
| Fundo | `--background`: `#F6F6F4` |
| Texto / superfície | `--foreground`: `#202020`; `--card`: `#FFFFFF` |
| Ação principal / foco | `--primary` e `--ring`: `#C94409` |
| Apoio | `--accent`: `#FFF0E7`; `--muted`: `#F1F1EE` |
| Texto secundário / borda | `--muted-foreground`: `#686864`; `--border`: `#E5E5E0` |
| Erro | `--destructive`: `#B42318` |
| Menu lateral | `--sidebar`: `#171918`; larguras atuais 248/76 px |
| Superfície / controles | `--radius-surface`: 14 px; `--radius`: 12 px; sombra semântica `--shadow-surface` |
| Tipografia | Fontes locais Segoe UI/Arial/Helvetica; `.page-title` fluido de 28–36 px; corpo de referência 14 px |
| Espaçamento / movimento | Escala existente de 4 px; `--space-page`; `--motion-fast` 160 ms e `--motion-layout` 200 ms |

Não alterar o código para fazê-lo coincidir com uma tabela desatualizada: consultar e manter a fonte executável e atualizar a documentação quando houver mudança aprovada.

Identidades especiais são permitidas. O Hall de Destaques utiliza preto `#151310`, grafite `#292521`, dourado `#C4A064`, laranja `#C54108` e fundo `#F7F5F1`, delimitados em seu módulo. Não espalhar esses valores para todas as páginas. Cores especiais não dispensam foco, contraste, rótulos ou regras comuns de interação.

## Composição e navegação

- Cabeçalho com título objetivo e ações relevantes na mesma faixa, quando houver espaço. Subtítulo, descrição, marcador institucional e banner só quando acrescentarem informação necessária.
- Subabas compactas, com nomes compreensíveis, seleção identificável e adaptação ao espaço por quebra de linha ou grade. Não depender de rolagem horizontal para alcançar abas principais.
- Diferenciar links que navegam para rotas de botões que alternam conteúdo local. Não declarar papéis ARIA de abas sem implementar suas relações e comportamento de teclado.
- Não repetir abaixo do banner os mesmos atalhos já presentes nas subabas. Acesso contextual tem função específica e destino real; não criar botão sem ação ou link para uma funcionalidade inexistente.
- Reunir competência/período, busca, filtros e ações contextuais em barra compacta. Campos adicionais ficam recolhidos por padrão, com estado de expansão identificável, filtros ativos perceptíveis e opção funcional de limpar.
- Distribuir conteúdo conforme a natureza da tarefa: cards para pessoas/conquistas, tabela compacta para comparação, ficha para detalhes. Evitar colocar toda informação em cards genéricos.
- Quem consulta apenas o próprio cadastro, avaliação ou conquista deve receber a ficha diretamente na página. Listas intermediárias fazem sentido para quem escolhe entre vários profissionais autorizados.

## Ações e configurações

Criação usa `Button` primário laranja com `Plus` e texto concreto: “Novo cadastro”, “Adicionar documento” ou a nomenclatura já aprovada do módulo. Evitar vários botões primários competindo pela mesma tarefa.

Editar, duplicar, consultar e demais ações secundárias usam variantes discretas (`outline`, `secondary`, `ghost`), consistentes dentro do contexto. Agrupar ações de item em menu contextual quando isso reduzir ruído sem esconder a ação principal. Configurações usam engrenagem `Settings`, com identificação clara; um ícone de filtros ou sliders não substitui a engrenagem.

Todo controle somente com ícone precisa de nome acessível e tooltip. O tooltip deve funcionar com hover e foco, sem conter a única informação essencial da ação. `aria-label` identifica o botão; `title` nativo pode ser apoio, mas sozinho não comprova tooltip acessível completo. Enquanto não houver solução compartilhada adequada, preferir rótulo visível a ícone ambíguo. Ícones decorativos devem ser ocultos da árvore de acessibilidade.

Ações sensíveis usam confirmação própria da plataforma com objeto, consequência e botões claros, preservando as regras do módulo. Não usar `window.alert`, `window.confirm` ou `window.prompt`. Isso não proíbe o elemento HTML `dialog`, já usado na plataforma. Validar associação, possibilidade de exclusão/desativação e preservação do histórico conforme as regras existentes; não inventar política global de exclusão por motivo visual.

Distinguir salvar rascunho, concluir, aprovar e publicar. Não transformar navegação, prévia, animação ou revelação em publicação ou alteração automática de dados. Durante processamento, evitar envio repetido e identificar o resultado real da ação.

## Formulários, filtros e períodos

- Usar os controles compartilhados e labels associados. Placeholder não substitui label. Apresentar somente os campos aplicáveis ao vínculo e ao fluxo.
- Alinhar campos por grupos e usar grade dinâmica: campos ocultos não reservam células vazias. Em telas pequenas, empilhar controles antes de comprimir seu conteúdo.
- Respeitar as alturas, padding e foco existentes. Reservar espaço interno para ícones de calendário, busca e seta de seleção; não sobrepor texto e ícone nem recortar o indicador nativo de data.
- Não corrigir cortes diminuindo fontes, aplicando `overflow-hidden` no conteúdo útil ou espalhando classes diferentes em cada página. Corrigir a base compartilhada quando a causa for geral, conferindo o consumidor afetado.
- Formulários editáveis devem validar campos aplicáveis, manter valores após erro e permitir correção. Obrigatoriedade vem do requisito do módulo, não de uma escolha estética.
- Datas visíveis em português brasileiro; competências como “Dezembro de 2026”. Reutilizar `PeriodSelect` e `periodLabel`. ISO pode permanecer no armazenamento e nos valores internos, sem virar rótulo bruto.
- Respeitar o significado de data sem horário e o fuso previsto na regra do módulo. Não deslocar uma data civil ao formatá-la, nem alterar prazos por convenção visual.

## Identificação, indicadores e gráficos

Fotos e identificação devem vir do cadastro central autorizado. Não criar um segundo campo de upload de foto em avaliação, Hall ou outro consumidor. Usar fallback neutro/iniciais quando não houver foto, sem associar retrato de outra pessoa. Preservar referências históricas sem reassociar registros automaticamente.

Combinar foto, nome e informações profissionais pertinentes ao vínculo, com proporções consistentes entre fichas relacionadas. Não mostrar campos vazios, cargos inaplicáveis ou informações confidenciais como preenchimento visual. Utilizar `personalName` para apresentação de conta/saudação quando aplicável, sem alterar o nome cadastral.

Indicadores devem ter título, valor, unidade e ação coerentes. “Zero”, “sem resultado”, “pendente” e “não observado” têm significados distintos; não converter ausência de avaliação em nota zero.

Gráficos precisam de valores e legendas legíveis, meses/períodos identificados, escala/unidade clara e dimensões proporcionais. Usar o espaço disponível sem exigir rolagem para ler um gráfico comum. Fornecer contexto textual acessível; não depender apenas de cor, hover ou animação. Reutilizar seletores e cálculos do domínio, evitando divergência entre resumo e detalhamento. Não comparar volumes de funções diferentes ou revelar uma nota individual por agregação: preservar as regras existentes de comparabilidade e confidencialidade.

## Históricos, anexos e detalhes

Históricos devem estar em ordem cronológica, normalmente do mais recente para o mais antigo, com agrupamento por mês/ano quando pertinente. Disponibilizar expansão/recolhimento com título, resumo e seta; iniciar recolhido, salvo necessidade expressa do fluxo. Diferenciar uma seção persistente de histórico de um menu que fecha ao clicar fora.

Anexos/evidências devem ter botão explícito de adicionar arquivo e mostrar nome, formato, tamanho, situação e ações autorizadas. Reutilizar as operações existentes de visualizar, baixar, substituir e remover/arquivar; não apagar versões ou obrigar texto adicional quando um anexo válido já satisfizer a regra de evidência. Não presumir que qualquer formato pode ser pré-visualizado. Respeitar limites, armazenamento e restrições do domínio; um componente visual não autoriza upload remoto ou notificação real.

Modais e painéis devem ter título acessível, botão de fechar identificado, largura adequada ao conteúdo e limites do viewport. Conter foco, permitir teclado/Escape quando aplicável e devolver foco ao acionador. Evitar formulário longo permanentemente aberto na página ou várias janelas empilhadas sem necessidade. Usar ficha na página quando a tarefa for consulta frequente ou exclusivamente pessoal. Não esconder erros ou controles de conclusão fora da área alcançável.

## Status, notificações e estados

Usar texto e sinal visual consistente para status, sem depender exclusivamente de cor. Preservar os estados e transições definidos no módulo; não renomear enumerações ou mudar regras para combinar com um badge.

Confirmações de sucesso são temporárias e não reservam espaço vazio permanente. Erros devem explicar o que aconteceu e como corrigir, permanecer acessíveis enquanto necessários e preservar os dados digitados. Usar `Alert`/`role=alert` para erro e `role=status` para resultado não urgente, sem anúncios repetitivos.

Diferenciar carregamento, coleção vazia, busca sem resultado, acesso indisponível e falha de carregamento. `Skeleton` não é dado real; estado vazio não deve inventar indicadores ou sugerir falta de cadastro quando o problema é de permissão. Toda ação sugerida no estado vazio deve funcionar e ser autorizada.

Reutilizar a central de notificações e seu catálogo de destinos. Respeitar destinatário, leitura, escopo e isolamento. Notificações demonstrativas continuam locais; a existência de um componente não autoriza envio externo.

## Perfis, vínculos e acessibilidade

Menus, páginas, subabas, filtros, indicadores, informações e ações devem refletir as permissões existentes. Quem acessa somente dados próprios não recebe seletores de outros profissionais nem resultados privados da equipe. Lideranças ficam no escopo autorizado; RH e Diretoria mantêm as visões permitidas. Não estabelecer novas permissões definitivas nem alterar Auth/RLS para adequar o visual. Ocultar controles não substitui proteção de rotas, dados e operações existentes.

Preservar diferenças CLT/Estágio/PJ. A experiência pessoal de PJ deve tratar qualidade dos serviços/entregas, sem avaliação cultural/comportamental, PDI ou plano de carreira. Não resolver diferenças apenas trocando títulos. Respeitar os acessos de gestão já definidos e a elegibilidade dos conteúdos. O simulador permanece restrito e isolado; não é autorização para consultar dados reais de outra pessoa.

Garantir leitura e uso em desktop e celular, foco visível, ordem de teclado coerente, controles identificados, contraste e ampliação sem corte. Histórico, filtro e menu precisam anunciar seu estado. Animações devem ser sutis e respeitar `prefers-reduced-motion`; reprodução automática precisa de pausa quando existir. Não copiar efeitos do Hall para interfaces administrativas sem necessidade.

## Processo obrigatório e adoção progressiva

1. Ler AGENTS.md, este guia e o catálogo antes da página solicitada; consultar só os componentes e domínios pertinentes.
2. Reutilizar o componente existente. Se houver uma lacuna, compor com as bases atuais antes de inventar uma variante.
3. Quando a causa de uma correção for compartilhada, corrigir na base apropriada e conferir seus consumidores diretamente afetados. Não fazer uma varredura de todos os módulos por rotina.
4. Conferir alinhamento, proporção, legibilidade, estados, responsividade, teclado e experiência dos perfis envolvidos, dentro do escopo alterado.
5. Executar somente verificações essenciais e testes pontuais indispensáveis. Verificação visual não significa suíte extensa de navegador por tarefa. Reservar validações abrangentes para etapas específicas autorizadas.
6. Ao concluir implementações, publicar pelo fluxo existente no domínio principal `https://rh.youconprojetos.com.br`, conforme a autorização permanente do AGENTS.md, salvo instrução específica em contrário. Evitar builds/deploys intermediários. Conferir a atualização e informar o link e o resultado real. Alterações somente de documentação não exigem build ou deploy.

A aplicação desses padrões não autoriza reconstruir páginas aprovadas, modificar regras de negócio, criar banco, migrar dados, mudar permissões, reconfigurar VPS/Supabase ou alterar a esteira. Lacunas do catálogo são contratos de evolução, não uma lista para implementar integralmente nesta etapa. Atualizar o catálogo junto da consolidação realmente realizada, mantendo nítida a diferença entre componente existente, referência de módulo e proposta.

## Complemento obrigatório — personalidade visual premium

Minimalismo não significa ausência de personalidade. Toda nova interface deve ser moderna, dinâmica, profissional e visualmente coerente com os módulos já aprovados, consultados como referência antes de desenvolver a página.

Cada módulo apresenta uma breve introdução que explique sua finalidade, sem redundância. Visões Gerais podem usar banners compactos com degradê, gráficos/ilustrações e ícones contextualizados, além de animação sutil com respeito a `prefers-reduced-motion`. Não recriar banners excessivos nem trocar informações úteis por decoração.

Diferenciar indicadores principais e secundários por composição, escala e superfícies. Evitar grades compostas exclusivamente de cards brancos idênticos. Combinar preto, laranja, neutros e degradês existentes de forma equilibrada. Indicadores circulares, barras e gráficos precisam agregar compreensão, apresentar valores legíveis e não depender somente de cor.

Manter componentes compactos, boa ocupação da largura e leitura a 100% de zoom em notebooks. A Visão Geral resume informações; não repete uma listagem completa já disponível em outra subaba. Usar indicadores e resumos clicáveis que direcionem ao contexto filtrado.

Aplicar progressivamente somente nos módulos solicitados. Exemplos visuais variados ficam no ambiente demonstrativo local, sem sobrescrever planos/cadastros manuais, sem escritas remotas e sem alterar regras ou permissões. Nesta etapa, o PDI aplica o complemento; outros módulos permanecem preservados.
