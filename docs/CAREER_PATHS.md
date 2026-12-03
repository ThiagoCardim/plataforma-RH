# Plano de Carreira — trajetórias e evoluções locais

A interface usa três abas gerenciais: Visão Geral, Trilhas de Carreira e Evoluções e Reajustes. As faixas salariais são gerenciadas dentro do modal de cada nível, exclusivamente por RH/Diretoria; a identidade da faixa (setor, cargo, nível, trilha e jornada de estágio) permanece preservada. Os guardas reais de servidor e o isolamento do simulador foram preservados. Profissionais CLT/Estágio têm apenas as duas abas públicas; PJ permanece fora do módulo. O pipeline confidencial é exclusivo da Diretoria; movimentação, validação independente e efetivação são ações distintas.

## Fontes e compatibilidade

- Setores, cargos e colaboradores vêm do registro local de Colaboradores, no namespace autenticado/simulado já existente. Não há nova lista de pessoas, associação de contas ou alteração de Auth.
- `Aprovação` integra apenas a configuração inicial de demonstração da Base Central. Configurações já salvas, inclusive desativações, prevalecem; um setor ausente abre uma indicação para seu cadastro na fonte.
- Níveis são estruturas de desenvolvimento independentes dos cargos: técnica por setor e liderança transversal. Os exemplos publicados não estabelecem regras definitivas. Não há vínculo obrigatório entre estágio 4h/6h nem entre técnica/liderança.
- A configuração nova usa `career-paths-v3:<admin|public>:<scope.key>`. O armazenamento anterior `career-v1:...` e os modelos usados por outros módulos permanecem preservados. Não se inferem automaticamente correspondências entre antigas posições/ciclos e novos níveis/faixas. Não há migração ou publicação de regras institucionais.
- Os perfis demonstrativos têm namespaces isolados. Não há sincronização entre perfis, contas ou dispositivos. Exemplos identificados de análise/aprovação permitem conferir decisões e efetivação em cada perfil autorizado. Eles não concedem um papel adicional ao usuário.

## Integridade da efetivação

`updateLocalDemoPair` lê a configuração mais recente e o registro de Colaboradores e grava ambos em uma única transação IndexedDB. A mutação síncrona preserva os Blobs/documentos existentes. Não acessa Supabase ou outras APIs.

A efetivação revalida organização, colaborador ativo não PJ, aprovação independente, data, setor e cargo ativos e nível publicado e o retrato cadastral utilizado na análise. Uma alteração no contrato anterior à efetivação exige revisão e nova aprovação. O estado Efetivado impede reaplicação. Falha em qualquer passo aborta as duas gravações.

Uma evolução comum atualiza posição, nível e remuneração (`terms.amount`, em reais) e preserva um snapshot e evento no cadastro. A efetivação de estágio encerra o período anterior no dia precedente e cria um contrato CLT local, sem prorrogar estágio ou alterar acessos. Não há folha, aviso externo, encargos, provisões, reservas ou execução agendada. A diferença mensal é a diferença nominal em reais/percentual; base zero apresenta percentual indisponível.

Aprovação não altera o cadastro. A Diretoria pode revisar a proposta; salvar alterações retira a validação anterior e registra o acontecimento. Histórico e valores propostos são snapshots e não são reescritos por renomeações de níveis. Níveis usados por faixas, análises em aberto ou colaboradores exigem preservar suas associações antes da exclusão.

## Validação proporcional

Lint dos arquivos alterados, TypeScript e compilação. Verificações pontuais, com dados sintéticos locais: independência das aprovações, vínculo CLT na efetivação de estágio, preservação do histórico, bloqueio de repetição/organização indevida, valores nominais, edição/ordenação/exclusão de nível, faixas independentes, persistência conjunta no cadastro, abas públicas sem finanças e tela pequena. Nenhuma suíte ampla ou teste com serviço remoto foi necessário.

As trilhas e o banner têm refinamentos visuais com movimento reduzido via CSS. “Você está aqui” usa somente o enquadramento do próprio cadastro no contexto pessoal; não se presume associação com o primeiro registro administrativo.

## Pipeline estratégico — Diretoria (03/12/2026)

Evoluções e Reajustes agora é exclusivo da Diretoria, inclusive nos helpers de leitura/chave/mutação. O workspace do RH não monta o componente privado nem carrega sua chave. Os dados do novo pipeline usam `career-director-pipeline-v1:<scope.key>` e não são gravados no plano público ou no registro de Colaboradores durante acompanhamento. Análises antigas do namespace autorizado são importadas uma vez como snapshots, sem apagar os armazenamentos anteriores. O RH continua gerenciando níveis e faixas; benefícios são conteúdos editáveis de cada nível.

Há Acompanhamento com fases personalizáveis e Histórico, com filtros por nome, setor, período e tipo. Indicações aceitam nível, valor e data ainda indefinidos. Movimentar para uma fase, inclusive Aprovados, não valida nem efetiva uma proposta. A validação independente e a efetivação explícita são ações separadas da Diretoria; nenhuma indicação é notificada. Arquivamento preserva registros, e efetivação preserva os snapshots de antes/depois no cadastro local. Mudanças na proposta retiram a validação anterior. Revisões preservam também os snapshots cadastrais anteriores da análise.

Esta restrição controla a experiência e a leitura/gravação da demonstração local. IndexedDB não fornece segurança autoritativa contra alguém que controla o próprio navegador. Não houve alteração de Auth, grants ou RLS remotos; a proteção de dados em servidor precisará da implementação autorizada de persistência real. Não apresentar o isolamento local como garantia de sigilo de banco.
