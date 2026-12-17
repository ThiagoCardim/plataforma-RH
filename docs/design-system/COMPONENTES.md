# Catálogo de componentes e contratos de interface

Complemento do [Design System](../DESIGN_SYSTEM.md). Inventário obtido dos arquivos existentes, sem uma auditoria massiva de páginas. As lacunas abaixo **não foram implementadas nesta etapa**. Não confundir uma referência de módulo com um componente global já consolidado.

## Classificação e organização

- **Base compartilhada:** implementação em `src/components/ui/` ou `src/components/layout/`, reutilizável conforme seu contrato atual.
- **Referência de módulo:** solução funcional existente com dependências de domínio; estudar/reutilizar quando compatível, sem importar dados ou permissões de um módulo em outro só para obter seu visual.
- **A consolidar:** contrato desejado para adoção progressiva. Os nomes sugeridos não são exports existentes e não devem ser importados como se já estivessem disponíveis.

Organização de referência:

```text
src/app/globals.css                tokens e estilos executáveis existentes
src/components/brand.tsx           marca existente
src/components/ui/                 primitivas e futuras composições sem regras de domínio
src/components/layout/             estrutura global e navegação existente
src/lib/presentation/              helpers de apresentação existentes
src/modules/<domínio>/             dados, elegibilidade, permissões e adaptadores do módulo

docs/DESIGN_SYSTEM.md              guia normativo vigente
docs/design-system/COMPONENTES.md   catálogo, limites e contratos de consolidação
docs/design-system/HISTORICO_ETAPA_02.md  histórico preservado
```

Essa estrutura não autoriza mover código agora, gerar arquivos vazios, criar uma segunda biblioteca, instalar dependências ou migrar todos os consumidores. Um componente novo deve resolver uma necessidade concreta da página solicitada e reutilizar as primitivas atuais.

## Inventário real

Caminhos relativos à raiz do repositório.

| Necessidade | Implementação existente | Situação e limite atual |
| --- | --- | --- |
| Marca | `Brand`, `src/components/brand.tsx` | Base compartilhada. Preservar marca e variantes existentes. |
| Cabeçalho de página | `PageHeader`, `src/components/ui/page-header.tsx`; `.page-title` em `src/app/globals.css` | Base compartilhada. `description` ainda é obrigatória no contrato; não considerar que o componente já elimina descrições vazias. Consolidar a descrição opcional quando um uso exigir. |
| Subabas por rota | `LinkTabs`, `src/components/ui/link-tabs.tsx` | Base compartilhada com links e `aria-current`. Usa `overflow-x-auto` e `min-w-max`; ainda precisa de adequação ao novo padrão compacto sem rolagem das abas principais. Não migrar telas automaticamente para esse layout legado. |
| Subabas locais | `HallWorkspace`, `src/modules/performance/hall.tsx`; `MonthlyWorkspace`, `src/modules/performance/monthly-workspace.tsx` | Referências de grade responsiva e botões de seleção. Não existe uma primitiva global de abas locais no inventário atual. |
| Filtros recolhíveis | `src/modules/onboarding/workspace.tsx`; `src/modules/performance/monthly-workspace.tsx`; `src/modules/performance/hall-views.tsx` | Referências de busca, período e controles recolhidos; dependem dos filtros e seletores de cada domínio. Não há `FilterBar` global implementado. |
| Competência | `PeriodSelect` e `periodLabel`, `src/components/ui/period-select.tsx` | Base compartilhada, labels em pt-BR e ícone de calendário. O domínio valida competência permitida; a apresentação não autoriza períodos ou resultados. |
| Ações | `Button` e `buttonVariants`, `src/components/ui/button.tsx` | Base compartilhada: `default`, `secondary`, `outline`, `ghost`, `destructive`; tamanhos `default`, `sm`, `icon` e `asChild`. O consumidor fornece texto, ícone, tooltip, nome acessível, tipo de botão e ação real. |
| Configurações e ícones | `Button` + ícones Lucide já usados nos módulos | Composição atual. Utilizar `Settings` para engrenagem, `Plus` para criação. Não há wrapper global que exija tooltip/label nem um tooltip global completo inventariado. |
| Superfícies e cards | `Card`, `CardHeader`, `CardTitle`, `CardContent`, `src/components/ui/card.tsx` | Base compartilhada com tokens. O padding atual dos subcomponentes pode precisar de composição compacta; evitar copiar o mesmo ajuste em várias páginas. |
| Indicadores | `src/modules/home-office/workspace.tsx`; `src/modules/performance/monthly-workspace.tsx`; `AchievementTotals`, `src/modules/performance/hall-overview.tsx` | Referências de composição. Contagem, unidade, vínculo e autorização continuam no domínio. Não existe `MetricCard` global neste inventário. |
| Gráficos | `EvolutionChart`, `src/modules/performance/monthly-charts.tsx`; `SectorRanking`, `src/modules/performance/wall-components.tsx` | Referências funcionais com valores, legendas e períodos; conectadas a avaliações e seus cálculos. Não tratá-las como gráficos genéricos com dados de qualquer módulo. |
| Campos e formulários | `Input`, `src/components/ui/input.tsx`; `Select`, `Textarea`, `Checkbox`, `Radio`, `src/components/ui/fields.tsx` | Bases compartilhadas com estados de foco, desabilitado e `aria-invalid`. Labels, mensagens, agrupamento e regras de obrigatoriedade são responsabilidade da composição. Inputs de data já têm cuidados específicos de tamanho/ícone. |
| Sugestões | `Combobox`, `src/components/ui/combobox.tsx` | Base com `datalist` nativo, aceita texto livre. Não é validação de pertencimento ao catálogo nem um seletor completo de permissões. |
| Tabelas | `Table`, `src/components/ui/table.tsx` | Base compartilhada com região de rolagem e identificação. Preservar caption e semântica de cabeçalhos. A necessidade de rolagem de uma matriz não deve ser transportada para a navegação principal. |
| Anexos e documentos | `FileCard`, `src/modules/documents/file-card.tsx`; `Upload` e `FileControls`, `src/modules/people/components/document-file-controls.tsx` | Referências existentes de arquivo local, adicionar, visualizar e baixar. `Upload` já reutiliza implementação de Academy; não criar outra implementação independente por módulo. Não prometem Storage remoto ou preview universal. |
| Evidências | `WeeklyMatrix`, `src/modules/performance/weekly-matrix.tsx` | Referência de texto, anexos e observações de resultado, ligada a metas e validação. Extrair só a parte visual quando houver consumidor compatível. |
| Histórico recolhível | `ProfessionalDossier`, `src/modules/performance/wall-components.tsx`; histórico em `src/modules/performance/hall-views.tsx` | Referências de `details`/`summary`, competências e cards. Não existe `HistorySection` global no inventário atual. |
| Menu expansível | `Disclosure`, `src/components/ui/disclosure.tsx` | Base compartilhada: fecha com clique fora/Escape e devolve foco ao summary. É adequada para menus; esse fechamento automático não é o comportamento padrão de um histórico persistente. |
| Modal de detalhes/confirmação | `Modal`, `src/modules/onboarding/components.tsx` | Referência de diálogo nativo, título, fechamento e tamanhos normal/amplo. Continua em módulo de domínio; não é um `Dialog`/`ConfirmDialog` global consolidado. Conferir foco/retorno no uso concreto. |
| Painel lateral e notificações | `NotificationCenter`, `src/modules/notifications/center.tsx`; tipos em `src/modules/notifications/model.ts` | Centro reutilizável com dialog, filtros, contagem e leitura. Recebe feeds e destinos com escopo; não envia notificações reais. Não é um drawer genérico de qualquer ficha. |
| Status | `Badge`, `src/components/ui/badge.tsx`; `StatusBadge`, `src/modules/people/components/person-ui.tsx` | Base de apresentação e referência de Colaboradores. Não existe catálogo global de estados de negócio: preservar enumerações e transições por domínio. |
| Resultado e erro | `Alert`, `src/components/ui/alert.tsx` | Base compartilhada com variantes `info`, `error`, `success` e anúncios `status`/`alert`. Mensagens temporárias ainda aparecem em implementações locais dos módulos; não há serviço global de toast consolidado. |
| Vazio e carregamento | `EmptyState`, `src/components/ui/empty-state.tsx`; `Skeleton`, `src/components/ui/skeleton.tsx` | Bases compartilhadas. `EmptyState` ainda exige descrição e tem label padrão “Em breve”; não usar esse texto em uma funcionalidade existente sem resultados. Skeleton é decorativo; o contêiner precisa identificar carregamento. |
| Fotos e identificação | `Portrait`, `src/modules/performance/ceremony.tsx`; `WallPhoto`, `src/modules/performance/wall-components.tsx`; `PersonAvatar`, `src/modules/people/components/person-ui.tsx` | Referências: `Portrait` renderiza imagem/fixtures locais; `WallPhoto` compõe dados de avaliação; `PersonAvatar` oferece apenas iniciais, sem foto. Não há `PersonIdentity` global integrado à Base Central. Não recadastrar fotos para contornar essa lacuna. |
| Nome de apresentação | `personalName`, `src/lib/presentation/display-name.ts` | Helper compartilhado que trata ausência/fallback de nome. Não altera cadastro ou identidade de acesso. |
| Navegação e estrutura | `Shell`, `Navigation`, `SidebarFrame`, `Breadcrumbs`, `src/components/layout/` | Bases existentes com menu responsivo e contexto de perfil. Respeitar rotas, proteções e diferenciação de vínculo; não reorganizar módulos por uma revisão estética. |

## Contratos a consolidar progressivamente

Os nomes abaixo são **propostas de composição**, não componentes já entregues. Escolher a extração conforme a próxima necessidade autorizada, sem criar todos antecipadamente.

| Composição proposta | Base a reutilizar | Contrato esperado |
| --- | --- | --- |
| Cabeçalho compacto | `PageHeader` | Título; descrição realmente opcional; ações que quebram linha sem cortar; sem espaço reservado a conteúdo ausente. Evoluir o componente existente em vez de criar outro cabeçalho equivalente. |
| Abas compactas por rota / locais | `LinkTabs`, `Button` e navegação local existente | Rotas continuam links; estado local usa botões com seleção identificável. Adaptar grade/quebra ao viewport. Sem links fictícios ou semântica de tabpanel incompleta. |
| `FilterBar` | `Input`, `Select`, `PeriodSelect`, `Button` | Busca/período e acionador de filtros numa faixa; controles adicionais fechados por padrão, estado expandido anunciado, filtros ativos e limpeza funcional. Receber callbacks do domínio, sem buscar dados por conta própria. |
| `CreateAction` / `IconAction` | `Button`, `Plus`, ícones existentes | Criar: primário laranja com texto. Ícone isolado: label obrigatório, tooltip em hover/foco e ação acessível. Edição/duplicação/remoção continuam handlers reais do consumidor. |
| `MetricCard` / `ChartFrame` | `Card` e composições atuais | Título, valor, unidade, legendas e estado vazio/carregamento. Não recalcular indicadores ou inferir permissão no componente visual. |
| `FormField` | Controles atuais | Label e descrição necessária, IDs e erro associados, indicador de obrigatoriedade quando aplicável; comportamento consistente sem reservar campos ocultos. |
| `AttachmentField` | `Upload`, `FileControls`, `FileCard` | Adicionar arquivo explícito, lista e ações autorizadas, limites/erro e alternativa textual conforme o requisito. Arquivo, armazenamento e versões permanecem no domínio. |
| `HistorySection` | `details`/`summary` e cards atuais | Resumo/título e seta explícita, expansão por teclado, fechado inicialmente; conteúdo cronológico. Não reutilizar automaticamente o dismiss de menus para histórico. |
| `Dialog` / `DetailPanel` / `ConfirmDialog` | `Modal`, dialog de `SidebarFrame` e padrões do centro de notificações | Nome acessível, foco/retorno, Escape, largura/altura responsivas, processamento, confirmação e erro. Conteúdo e operação fornecidos pelo consumidor; não efetivar ação só ao fechar. |
| `StatusBadge` compartilhado / mensagens temporárias | `Badge`, `Alert` e mensagens existentes | Apresentação semântica por mapeamento do domínio; texto sempre presente, sem criar novos estados de negócio. Toast temporário não pode cobrir controles ou revelar conteúdo confidencial de uma cerimônia. |
| `PersonIdentity` | Renderização de foto existente e fallback por iniciais | Receber ID/dados autorizados da Base Central e apresentar foto/nome/contexto, com alt e tamanhos consistentes. Não criar cadastro, conta ou upload paralelo. |

## Limites e verificação de adoção

Antes de extrair uma composição, identificar o consumidor concreto, a base existente e quais diferenças são visuais ou de negócio. Preferir alteração compatível a troca de API de todos os módulos. Não deslocar cálculos de desempenho, elegibilidade, publicação, aprovação ou contratos para um componente genérico.

Ao aplicar em uma página solicitada, conferir apenas os estados e perfis envolvidos: largura e quebra, textos/ícones íntegros, foco, semântica, fonte dos dados, ações autorizadas, carregamento, vazio, erro e sucesso. Para gráficos, conferir legenda, valores e período. Para anexos, conferir acesso e ação real. Para histórico, conferir ordem, expansão e preservação dos registros. Se houver identidade própria, verificar também contraste e movimento reduzido.

Não executar uma suíte visual global para marcar o catálogo como concluído. Uma correção no componente compartilhado deve receber somente a verificação essencial e regressão pontual dos consumidores diretamente afetados. Publicação e validação abrangente continuam dependendo da etapa expressamente solicitada.
