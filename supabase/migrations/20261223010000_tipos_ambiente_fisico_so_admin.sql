-- Tipos de Ambiente Fisico: so ADMIN cadastra, edita e exclui.
--
-- Os registros ficam em prevsafe_records, colecao physicalEnvironmentTypes:
--   data->>'client_id' nulo       -> cadastro padrao da empresa principal
--   data->>'client_id' preenchido -> cadastro daquela empresa cliente
--
-- Politicas RESTRICTIVE: somam-se (AND) as que ja existem e so alcancam esta
-- colecao. Nenhuma politica ou funcao atual e alterada. A leitura continua
-- com a equipe da consultoria, como as demais colecoes.
--
-- Espelho no app: modoDeGravacao, em lib/acessoPorPapel.ts.
--
-- Desfazer: remover as tres politicas e a funcao abaixo.

create or replace function public.prevsafe_eh_admin(org text)
returns boolean
language sql
stable
security invoker
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.prevsafe_members m
    where m.auth_user_id = auth.uid()
      and m.organization_id = org
      and upper(btrim(coalesce(m.role, ''))) = 'ADMIN'
  );
$$;

revoke all on function public.prevsafe_eh_admin(text) from public, anon;
grant execute on function public.prevsafe_eh_admin(text) to authenticated, service_role;

drop policy if exists prevsafe_ambientes_admin_insert on public.prevsafe_records;
create policy prevsafe_ambientes_admin_insert on public.prevsafe_records
  as restrictive for insert to authenticated
  with check (collection <> 'physicalEnvironmentTypes' or public.prevsafe_eh_admin(organization_id));

drop policy if exists prevsafe_ambientes_admin_update on public.prevsafe_records;
create policy prevsafe_ambientes_admin_update on public.prevsafe_records
  as restrictive for update to authenticated
  using (collection <> 'physicalEnvironmentTypes' or public.prevsafe_eh_admin(organization_id))
  with check (collection <> 'physicalEnvironmentTypes' or public.prevsafe_eh_admin(organization_id));

drop policy if exists prevsafe_ambientes_admin_delete on public.prevsafe_records;
create policy prevsafe_ambientes_admin_delete on public.prevsafe_records
  as restrictive for delete to authenticated
  using (collection <> 'physicalEnvironmentTypes' or public.prevsafe_eh_admin(organization_id));
