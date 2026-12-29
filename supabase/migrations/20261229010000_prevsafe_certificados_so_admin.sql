-- Certificados digitais guardados (colecao digitalCertificates, tela 630):
-- leitura e gravacao somente do ADMIN do tenant.
--
-- Por que: a colecao guarda o arquivo .pfx CRIPTOGRAFADO (AES-GCM, chave
-- derivada da senha do certificado no navegador; a senha nunca chega ao
-- servidor) + metadados publicos. Mesmo cifrado, nao e dado para a equipe
-- inteira: quem tiver o texto cifrado pode tentar senhas fora do sistema.
-- Sem esta migration, a regra vigente (20261005120000) libera colecao nova
-- para qualquer papel de equipe via REST.
--
-- Politicas RESTRICTIVE no padrao de 20261223010000
-- (prevsafe_ambientes_admin_*), mas incluindo SELECT: somam-se (AND) as
-- politicas permissivas existentes. prevsafe_eh_admin ja existe daquela
-- migracao e foi conferida no banco em 29/12/2026 (trava de DELETE).
--
-- ATENCAO: entregue no PR do cofre, ainda NAO aplicada em producao.
-- Aplicar e decisao do administrador, ANTES de cadastrar o primeiro
-- certificado. Ate la, a tela 630 e o espelho do app (COLECOES_SO_DO_ADMIN
-- em lib/acessoPorPapel.ts) restringem a interface e a gravacao, mas a
-- leitura via REST continua aberta a equipe.
--
-- Desfazer: drop das quatro politicas prevsafe_certificados_admin_*.

drop policy if exists prevsafe_certificados_admin_select on public.prevsafe_records;
create policy prevsafe_certificados_admin_select on public.prevsafe_records
  as restrictive for select to authenticated
  using (collection <> 'digitalCertificates' or public.prevsafe_eh_admin(organization_id));

drop policy if exists prevsafe_certificados_admin_insert on public.prevsafe_records;
create policy prevsafe_certificados_admin_insert on public.prevsafe_records
  as restrictive for insert to authenticated
  with check (collection <> 'digitalCertificates' or public.prevsafe_eh_admin(organization_id));

drop policy if exists prevsafe_certificados_admin_update on public.prevsafe_records;
create policy prevsafe_certificados_admin_update on public.prevsafe_records
  as restrictive for update to authenticated
  using (collection <> 'digitalCertificates' or public.prevsafe_eh_admin(organization_id))
  with check (collection <> 'digitalCertificates' or public.prevsafe_eh_admin(organization_id));

drop policy if exists prevsafe_certificados_admin_delete on public.prevsafe_records;
create policy prevsafe_certificados_admin_delete on public.prevsafe_records
  as restrictive for delete to authenticated
  using (collection <> 'digitalCertificates' or public.prevsafe_eh_admin(organization_id));
