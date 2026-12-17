# PDI — planejamento individual

Experiência demonstrativa local, sem escritas em Supabase ou alteração de permissões reais. Pessoas, vínculos, supervisores e fotos usam o cadastro local central. Registros legados permanecem armazenados com suas versões e ciclos de origem, sem subaba de ciclos.

- Somente CLT e estágio ativos entram na cobertura. Não criar planos automaticamente: quem está sem aprovação vigente é uma pendência, com meta de cobertura de 100%.
- Liderança responsável cria e revisa; RH aprova ou devolve com parecer. Diretoria acompanha. Rascunhos não substituem o conteúdo publicado.
- Vigência é individual. Aprovação futura não torna o plano ativo antes do início. A aprovação bloqueia sobreposição com outros planos não encerrados. Um próximo plano pode ser preparado antecipadamente.
- Somente ações validadas pela liderança entram no progresso; envio de evidência não equivale a validação.
- Acompanhamento é mensal, incluindo competências anteriores pendentes. Alterações estruturais e datas passam novamente por aprovação; versões aprovadas permanecem consultáveis.
- Encerramento manual exige avaliação final, resultados e competências. Não altera carreira, salário ou cadastro profissional. Um intervalo sem cobertura volta a aparecer como pendência.
- Simulador usa o cenário fictício compartilhado de pessoas/supervisores, com projeção por perfil antes de exibir informações e operações autorizadas no domínio. Dados reais e simulados continuam em namespaces distintos.
- Avaliação e Academy reutilizam referências locais existentes. O campo de treinamento referencia o ID de conteúdo publicado no catálogo local. `integrations.ts` prepara feed autorizado para notificações; não envia notificações nem cria integração remota. Integração financeira/carreira automática não existe.

Validação: TypeScript e lint nos arquivos alterados; testes pontuais de aprovação, visibilidade por data, sobreposição, versões, evidências, exclusão de PJ e progresso validado; conferência de navegação por perfil e viewport desktop/celular com API sintética em loopback.
