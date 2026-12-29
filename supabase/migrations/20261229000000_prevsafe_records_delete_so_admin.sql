-- DELETE fisico em prevsafe_records: so ADMIN.
--
-- Por que: a politica prevsafe_records_delete (migracao 20261005120000)
-- delega a prevsafe_pode_gravar(..., 'DELETE'), que para qualquer papel de
-- equipe nao-cliente devolve true em quase toda colecao. Ou seja, GESTOR,
-- COMERCIAL, FINANCEIRO, TECNICO, SAUDE (e ate papel desconhecido) conseguiam
-- apagar fisicamente a organizacao inteira com um unico DELETE via REST --
-- era exatamente o que purgeOrganizationRecords fazia a partir do botao
-- "Limpar Base de Dados", alcancavel fora do papel ADMIN. A conta de cliente
-- ja estava barrada: prevsafe_portal_pode_gravar nao aceita DELETE em
-- nenhuma colecao.
--
-- O app nao usa DELETE fisico no fluxo normal: exclusao e logica
-- (deleted_at via UPDATE, lib/supabaseSync.ts pushRecords). O unico
-- .delete() do codigo era o purge. Restringir o DELETE fisico a ADMIN nao
-- muda nenhum fluxo de tela e fecha a exclusao em massa pela API.
--
-- Politica RESTRICTIVE: soma-se (AND) a prevsafe_records_delete existente,
-- no mesmo padrao de 20261223010000 (prevsafe_ambientes_admin_delete).
-- prevsafe_eh_admin ja existe daquela migracao.
--
-- ATENCAO: arquivo entregue na Fase 0, ainda NAO aplicado em producao.
-- Aplicar e decisao do administrador, depois de confirmar no banco quais
-- migracoes estao de fato aplicadas (repo nao prova banco).
--
-- Desfazer: drop policy prevsafe_records_delete_so_admin on public.prevsafe_records;

drop policy if exists prevsafe_records_delete_so_admin on public.prevsafe_records;
create policy prevsafe_records_delete_so_admin on public.prevsafe_records
  as restrictive for delete to authenticated
  using (public.prevsafe_eh_admin(organization_id));
