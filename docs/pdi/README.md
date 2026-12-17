# PDI — planejamento individual

Experiência demonstrativa local, sem escritas em Supabase ou alteração de permissões reais. Pessoas, vínculos, supervisores e fotos usam o cadastro local central. Registros legados permanecem armazenados com suas versões e ciclos de origem, sem subaba de ciclos.

- Somente CLT e estágio ativos entram na cobertura. Não criar planos automaticamente: quem está sem aprovação vigente é uma pendência, com meta de cobertura de 100%.
- RH e Diretoria criam, editam e acompanham todos os profissionais elegíveis; liderança atua na própria equipe. RH mantém aprovação formal ou devolve com parecer. Rascunhos não substituem o conteúdo publicado.
- Vigência é individual. Aprovação futura não torna o plano ativo antes do início. A aprovação bloqueia sobreposição com outros planos não encerrados. Um próximo plano pode ser preparado antecipadamente.
- Somente ações validadas pela liderança entram no progresso; envio de evidência não equivale a validação.
- Acompanhamento é mensal, incluindo competências anteriores pendentes. Alterações estruturais e datas passam novamente por aprovação; versões aprovadas permanecem consultáveis.
- Encerramento manual exige avaliação final, resultados e competências. Não altera carreira, salário ou cadastro profissional. Um intervalo sem cobertura volta a aparecer como pendência.
- Simulador usa o cenário fictício compartilhado de pessoas/supervisores, com projeção por perfil antes de exibir informações e operações autorizadas no domínio. Dados reais e simulados continuam em namespaces distintos.
- Avaliação e Academy reutilizam referências locais existentes. O campo de treinamento referencia o ID de conteúdo publicado no catálogo local. `integrations.ts` prepara feed autorizado para notificações; não envia notificações nem cria integração remota. Integração financeira/carreira automática não existe.

Validação: TypeScript e lint nos arquivos alterados; testes pontuais de aprovação, visibilidade por data, sobreposição, versões, evidências, exclusão de PJ e progresso validado; conferência de navegação por perfil e viewport desktop/celular com API sintética em loopback.

## Composição visual e trajetória

Visão Geral com escada gráfica, cobertura circular e prioridades agrupadas. Setores sem PDI ativo não são apresentados como progresso de 0%. Cards de profissionais abrem a ficha existente e mostram objetivo, período e ações validadas, com até quatro colunas conforme a área disponível. O histórico agrupa somente planos com situação `Concluído` por profissional; vigência expirada, rascunho ou aprovação pendente não equivale a encerramento. Essa seleção de apresentação não remove nem encerra registros automaticamente.

## Painel individual

A consulta ocorre na página, com retorno à lista e seções Resumo, Plano de ação, Acompanhamentos e Encerramento. Detalhes de atividades ficam recolhidos; referências de avaliação e Academy ficam nas respectivas seções. Versões e registros são uma ação secundária da gestão/liderança responsável. RH e Diretoria dispõem de Novo PDI, Criar PDI e lápis de edição para todos os elegíveis; a liderança dispõe dessas ações para sua equipe; revisão estrutural continua sujeita ao RH, mantendo a publicação anterior até nova aprovação. O encerramento e a preparação do próximo plano permanecem explícitos, sem mudanças automáticas.

O painel individual usa jornada horizontal no Resumo, etapas verticais no Plano de ação, agenda e linha do tempo nos Acompanhamentos e balanço visual no Encerramento. A autonomia administrativa não publica rascunhos automaticamente: a aprovação permanece explícita pelo RH, preservando conteúdo e evidências da versão anterior.
