# Ajustes de envio e visualização

- Contato: removidos o aviso de sucesso do CEP e a célula reservada na grade. Consulta/falha aparecem apenas quando necessário, abaixo dos campos, sem lacuna.
- Banco: somente Banco, Agência, Conta e Tipo de conta no cadastro/edição e ficha; os valores antigos dos demais campos permanecem internos.
- Documento: seleção do tipo, seleção do arquivo e botão explícito Adicionar arquivo. Nome padrão vem do tipo/arquivo; não exige digitação adicional. Um envio de tipo já solicitado atualiza esse registro, sem deixar outra solicitação do mesmo tipo pendente.
- Linhas com arquivo, status Enviado separado de conferência, olho para abrir PDF/imagem, download, substituir e remover. Documentos exigidos ainda não enviados continuam pendentes. Histórico e conferência permanecem recolhidos fora do fluxo simples.
- Remover retira da lista ativa com confirmação e conserva versões/auditoria; profissionais só removem envio próprio ainda não aprovado, no escopo local existente. Documentos aprovados só podem ser removidos pela gestão. Sem mudanças de permissões reais.
- PDF/imagem abrem em janela de visualização. Formatos sem visualizador têm download. O PDF público fictício é carregado como Blob local para respeitar a proteção contra enquadramento da aplicação, sem relaxar cabeçalhos.

Validação: lint/tipos/build e conferência pontual em navegador com Auth/Data API exclusivamente sintéticos locais. Seleção/envio de PDF, associação correta, status Enviado/Em análise, janela pelo olho, persistência após recarregar, remoção e quatro campos bancários conferidos. Evidências em `work/document-file-controls`, sem testes permanentes novos ou suíte extensa. Supabase, Auth/RLS, produção e outros módulos preservados.
