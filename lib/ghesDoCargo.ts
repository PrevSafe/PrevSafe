/**
 * Grupos de exposicao: de quais faz parte um cargo, e de quais um trabalhador.
 *
 * O inventario do PGR se monta de duas formas, que convivem no mesmo cliente:
 *
 *   - POR GHE: varios cargos com a mesma exposicao; o risco e do grupo.
 *   - POR CARGO: o cargo tem riscos so dele, mesmo dividindo o setor com
 *     outros. E um grupo de um cargo so (kind 'CARGO').
 *
 * As duas gravam no mesmo lugar (ghe_id do risco e do exame), e por isso PGR,
 * PCMSO, ordem de servico e S-2240 leem uma base unica.
 *
 * Um cargo PODE estar em mais de um grupo: o Soldador no GHE da Producao
 * (ruido, comum a todos) e no inventario proprio (fumos, so dele). O
 * trabalhador soma a exposicao de todos os grupos em que esta.
 *
 * O que nao existe aqui e adivinhacao: partilhar setor, ou ter nome parecido,
 * nao poe cargo em grupo nenhum.
 */

type Grupo = any;
type Trabalhador = any;

const lista = <T = any>(v: any): T[] => (Array.isArray(v) ? v : []);
const texto = (v: any) => String(v ?? '').trim();

/** Inventario proprio de um cargo. Grupo antigo, sem `kind`, e GHE. */
export function ehGrupoDeCargo(grupo: Grupo): boolean {
  return grupo?.kind === 'CARGO';
}

/** Grupos do cliente que listam o cargo. */
export function gruposDoCargo(ghes: Grupo[], clientId: string, jobId: string): Grupo[] {
  if (!jobId) return [];
  return lista(ghes).filter((g) => g?.client_id === clientId && lista(g?.job_ids).includes(jobId));
}

/** Ids dos grupos do trabalhador. Cadastro antigo so tem `ghe_id`. */
export function gruposDoTrabalhador(trabalhador: Trabalhador): string[] {
  const ids = Array.isArray(trabalhador?.ghe_ids) ? trabalhador.ghe_ids : [trabalhador?.ghe_id];
  return [...new Set<string>(ids.map(texto).filter(Boolean))];
}

export function trabalhadorNoGrupo(trabalhador: Trabalhador, gheId: string): boolean {
  return !!gheId && gruposDoTrabalhador(trabalhador).includes(gheId);
}

/** Nomes dos grupos do trabalhador; vazio quando nao ha nenhum. */
export function nomesDosGrupos(trabalhador: Trabalhador, ghes: Grupo[]): string {
  return gruposDoTrabalhador(trabalhador)
    .map((id) => texto(lista(ghes).find((g) => g?.id === id)?.name))
    .filter(Boolean)
    .join('; ');
}

/** Os tres campos de grupo do trabalhador, sempre gravados juntos. */
export function camposDeGrupo(ids: string[], ghes: Grupo[]): {
  ghe_id: string | undefined; ghe_ids: string[]; ghe_name: string | undefined;
} {
  const ghe_ids = gruposDoTrabalhador({ ghe_ids: ids });
  return { ghe_ids, ghe_id: ghe_ids[0], ghe_name: nomesDosGrupos({ ghe_ids }, ghes) || undefined };
}

/**
 * Leva aos trabalhadores a mudanca na lista de cargos de um grupo: quem ocupa
 * cargo que ENTROU ganha o grupo, quem ocupa cargo que SAIU o perde.
 *
 * So a diferenca se propaga: o trabalhador tirado a mao de um grupo nao volta
 * para ele porque o grupo foi editado por outro motivo. `depois` nulo e grupo
 * excluido.
 */
export function propagarCargosDoGrupo<T>(
  trabalhadores: T[],
  antes: Grupo | null,
  depois: Grupo | null,
  ghes: Grupo[]
): T[] {
  const grupo = depois || antes;
  if (!grupo?.id) return trabalhadores;
  const de = lista<string>(antes?.job_ids);
  const para = lista<string>(depois?.job_ids);

  return trabalhadores.map((t: any) => {
    if (t?.client_id !== grupo.client_id) return t;
    const atuais = gruposDoTrabalhador(t);
    const esta = atuais.includes(grupo.id);
    const entrou = para.includes(t.job_id) && !de.includes(t.job_id);
    const saiu = !depois || (de.includes(t.job_id) && !para.includes(t.job_id));

    if (esta && saiu) return { ...t, ...camposDeGrupo(atuais.filter((id) => id !== grupo.id), ghes) };
    if (!esta && entrou && t.status !== 'DISMISSED') return { ...t, ...camposDeGrupo([...atuais, grupo.id], ghes) };
    if (esta && antes?.name !== depois?.name) return { ...t, ...camposDeGrupo(atuais, ghes) };
    return t;
  });
}

/** Proximo codigo livre do cliente para o prefixo: GHE-03, CG-01. */
export function proximoCodigo(ghes: Grupo[], clientId: string, prefixo: string): string {
  const usados = lista(ghes)
    .filter((g) => g?.client_id === clientId)
    .map((g) => texto(g?.code).toUpperCase().match(new RegExp(`^${prefixo}-(\\d+)$`)))
    .map((m) => (m ? Number(m[1]) : 0));
  return `${prefixo}-${String(Math.max(0, ...usados) + 1).padStart(2, '0')}`;
}

/** "Producao / Soldador". Sem setor cadastrado, so o cargo. */
export function nomeDoGrupoDeCargo(cargo: any, setores: any[]): string {
  const setor = texto(lista(setores).find((s) => s?.id === cargo?.sector_id)?.name);
  return [setor, texto(cargo?.name)].filter(Boolean).join(' / ');
}

export interface InventariosDosCargos {
  /** Grupos proprios dos cargos pedidos, os que ja existiam e os novos. */
  gheIds: string[];
  /** Os que ainda nao existem: quem chama grava. */
  novos: Array<{
    kind: 'CARGO'; client_id: string; client_unit_id: string; code: string; name: string;
    description: string; sector_ids: string[]; job_ids: string[];
    work_schedule_description: string; environment_description: string;
    total_exposed_workers: number; id: string;
  }>;
}

/**
 * O inventario proprio de cada cargo, montando o que faltar.
 *
 * "Aplicar ao cargo" e aplicar SO a ele. Antes o risco ia para o GHE que
 * listava o cargo e atingia todos os outros cargos do grupo. Cargo de outro
 * cliente e ignorado.
 */
export function inventariosDosCargos(
  ghes: Grupo[],
  cargos: any[],
  setores: any[],
  clientId: string,
  jobIds: string[],
  novoId: () => string
): InventariosDosCargos {
  const gheIds: string[] = [];
  const novos: InventariosDosCargos['novos'] = [];

  for (const jobId of new Set(lista<string>(jobIds))) {
    const cargo = lista(cargos).find((c) => c?.id === jobId && c?.client_id === clientId);
    if (!cargo) continue;
    const proprio = gruposDoCargo(ghes, clientId, jobId).find(ehGrupoDeCargo);
    if (proprio) {
      gheIds.push(proprio.id);
      continue;
    }
    const novo = {
      id: novoId(),
      kind: 'CARGO' as const,
      client_id: clientId,
      client_unit_id: texto(cargo.client_unit_id),
      code: proximoCodigo([...lista(ghes), ...novos], clientId, 'CG'),
      name: nomeDoGrupoDeCargo(cargo, setores),
      description: texto(cargo.activities_description),
      sector_ids: cargo.sector_id ? [cargo.sector_id] : [],
      job_ids: [jobId],
      // Jornada e ambiente so quem foi ao local descreve.
      work_schedule_description: '',
      environment_description: '',
      total_exposed_workers: 0
    };
    novos.push(novo);
    gheIds.push(novo.id);
  }
  return { gheIds, novos };
}

export interface GruposDosSetores {
  gheIds: string[];
  /** Cargos dos setores que nao estao em grupo nenhum, pelo nome. */
  cargosSemGrupo: string[];
}

/** Grupos que listam o setor, ou algum cargo dele. */
export function gruposDosSetores(
  ghes: Grupo[], cargos: any[], clientId: string, sectorIds: string[]
): GruposDosSetores {
  const setores = lista<string>(sectorIds);
  const cargosDoSetor = lista(cargos).filter(
    (c) => c?.client_id === clientId && c?.status !== 'INACTIVE' && setores.includes(c?.sector_id)
  );
  const idsDeCargo = cargosDoSetor.map((c) => c.id);
  const gheIds = lista(ghes)
    .filter((g) => g?.client_id === clientId
      && (lista(g?.sector_ids).some((s) => setores.includes(s))
        || lista(g?.job_ids).some((j) => idsDeCargo.includes(j))))
    .map((g) => g.id);
  const cargosSemGrupo = cargosDoSetor
    .filter((c) => gruposDoCargo(ghes, clientId, c.id).length === 0)
    .map((c) => texto(c.name) || `cargo ${c.id}`);
  return { gheIds, cargosSemGrupo };
}

/** O aviso de que um cargo ficou de fora. Aplicacao parcial nao se cala. */
export function avisoDeCargosSemGrupo(nomes: string[]): string {
  if (nomes.length === 0) return '';
  return nomes.length === 1
    ? `O cargo ${nomes[0]} não está em nenhum grupo de exposição e ficou de fora: vincule-o a um GHE ou aplique por cargo.`
    : `Os cargos ${nomes.join(', ')} não estão em nenhum grupo de exposição e ficaram de fora: vincule-os a um GHE ou aplique por cargo.`;
}
