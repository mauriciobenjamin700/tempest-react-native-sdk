import type { Pokemon, PokemonListItem } from '@/shared/types';

const POKEAPI_BASE_URL = 'https://pokeapi.co/api/v2';

type PokeApiListResponse = {
  results: { name: string; url: string }[];
};

type PokeApiPokemonResponse = Omit<Pokemon, 'image'> & {
  sprites: Pokemon['image'];
};

export async function fetchPokemonList(limit = 50): Promise<PokemonListItem[]> {
  const response = await fetch(`${POKEAPI_BASE_URL}/pokemon/?limit=${limit}`);
  if (!response.ok) {
    throw new Error('Falha ao carregar lista de Pokémon');
  }

  const data = (await response.json()) as PokeApiListResponse;

  return Promise.all(
    data.results.map(async (entry) => {
      const res = await fetch(entry.url);
      if (!res.ok) {
        throw new Error(`Falha ao carregar ${entry.name}`);
      }
      const details = (await res.json()) as PokeApiPokemonResponse;
      return {
        id: details.id,
        name: entry.name,
        image: details.sprites,
        types: details.types,
      };
    })
  );
}

export async function fetchPokemonByName(name: string): Promise<Pokemon> {
  const response = await fetch(`${POKEAPI_BASE_URL}/pokemon/${name.toLowerCase()}`);
  if (!response.ok) {
    throw new Error('Pokémon não encontrado');
  }

  const details = (await response.json()) as PokeApiPokemonResponse;

  return {
    id: details.id,
    name: details.name,
    base_experience: details.base_experience,
    height: details.height,
    is_default: details.is_default,
    order: details.order,
    weight: details.weight,
    abilities: details.abilities ?? [],
    forms: details.forms ?? [],
    moves: details.moves ?? [],
    stats: details.stats ?? [],
    image: details.sprites,
    types: details.types ?? [],
  };
}
