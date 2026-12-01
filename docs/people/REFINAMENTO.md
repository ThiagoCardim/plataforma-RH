# Colaboradores — protótipo local

## Entrega

- Colaboradores, Organograma e Configurações; indicadores acionáveis, lista/cards com fotos, busca e filtros (ativos por padrão).
- Cadastro em etapas com dados pessoais, contato e contrato específico para CLT, Estágio ou PJ. Informações opcionais podem ser complementadas depois.
- Ficha com resumo, dados pessoais, contratos, documentos, dados bancários, histórico e acessos.
- Documentos com arquivos locais de até 10 MB, recebidos/pendentes por vínculo, visualização de PDF/imagem, download e substituição com versões anteriores, autor e data. Formatos sem visualizador são baixados.
- Configurações editáveis, ordenáveis e desativáveis; campos personalizados por vínculo/seção. Valores anteriores e versões das configurações são preservados. Renomear setor/cargo/unidade atualiza os contratos ativos e registra os nomes anteriores; contratos encerrados mantêm os nomes históricos.
- Organograma derivado dos mesmos cadastros. Impedimento de autorreferência/ciclos, CPF duplicado preenchido e contratos com períodos inclusivos sobrepostos, inclusive futuros. Reingresso usa novo contrato após encerramento do anterior.

## Limites e separação

IndexedDB pelo mecanismo local existente, com chave própria `people-registry-v1`, separada por organização/usuário/papéis e namespace próprio da simulação (incluindo perfil, vínculo e setor). Não lê cadastros de outros módulos nem sincroniza contas/dispositivos. A leitura aguarda o armazenamento antes de habilitar edições. Falhas de armazenamento são exibidas.

As 14 identidades e os históricos demonstrativos anteriores são reutilizados. Fotos são do conjunto demonstrativo já existente; nenhuma nova imagem foi gerada. Hierarquia fictícia inicial sem ciclos. Salários e valores são apenas exemplos.

A guarda existente `people.management.view` é preservada com restrição de interface a RH/Diretoria; a simulação mantém a verificação gerencial no renderer protegido e dados separados. Nenhuma alteração de Auth, política de permissão, Supabase ou API. Dados bancários e documentos existem apenas no protótipo, sem promessa de segurança equivalente à persistência de servidor: usar exclusivamente dados fictícios.

O identificador `source.professionalId` é estável e separado de conta de acesso, com espaço para referências futuras `admissionId` e `onboardingId`. Não há integração ativa, criação de conta, desligamento, revogação ou publicação remota de dados. A futura integração deve resolver o cadastro existente por identificador da origem/CPF autorizado antes de criar outra pessoa, além de impor autorização e unicidade no servidor.

## Verificação desta entrega

- Tipos TypeScript, lint dos arquivos afetados e compilação Next.js.
- Verificação pontual efêmera das 14 fichas, sobreposição, limite inclusivo, reingresso, autorreferência, ciclo, organização e CPF duplicado, sem nova suíte ou arquivo de teste de rotina.
- Revisão das guardas, chaves de persistência e escopo do diff. Modelo legado e testes existentes preservados.
- Validação funcional/visual e persistência de arquivos após recarregar: manual pelo usuário na homologação, conforme AGENTS.md; não executada suíte de navegador.
- Publicação condicionada a deployment Preview READY, SHA/branch/projeto/equipe corretos, proteção preservada e produção inalterada. Evidências operacionais na pasta ignorada `work/people-refinement`.

## Roteiro manual

1. Abrir com RH/Diretoria real ou simulado; alternar indicadores, filtros e lista/cards.
2. Criar cadastro de cada vínculo; complementar dados, alterar cargo/valor e consultar histórico anterior.
3. Encerrar a vigência e adicionar novo contrato sem sobrepor datas.
4. Enviar PDF/imagem/Word, substituir e abrir/baixar ambas as versões; recarregar a página.
5. Alterar dados bancários; criar campo obrigatório, selecionar vínculos/seção e preencher na edição.
6. Renomear/ordenar/desativar configurações, conferir o organograma e consultar versões anteriores.
7. Alternar perfil simulado e retornar ao real: dados independentes; demais perfis não abrem o módulo.
