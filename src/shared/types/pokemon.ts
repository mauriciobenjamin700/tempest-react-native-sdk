export const colorsByType = {
  normal: '#ABA77A',
  fire: '#EE8130',
  water: '#6390F0',
  electric: '#F7D02C',
  grass: '#7AC74C',
  ice: '#96D9D6',
  poison: '#B33EA1',
  ground: '#E2BF65',
  flying: '#A98FF3',
  bug: '#A6B91A',
  rock: '#B6A136',
  ghost: '#735797',
  steel: '#B7B7CE',
  psychic: '#F85888',
  dark: '#705848',
  dragon: '#6F35FC',
  fairy: '#EC8FE6',
  fighting: '#C22E1C',
} as const;

export type PokemonTypeName = keyof typeof colorsByType;

export interface NamedAPIResource {
  name: string;
  url: string;
}

export interface PokemonTypeSlot {
  type: NamedAPIResource;
  slot: number;
}

export interface PokemonSprites {
  front_default: string | null;
  back_default: string | null;
  front_shiny: string | null;
  back_shiny: string | null;
}

export interface PokemonAbility {
  ability: NamedAPIResource;
  is_hidden: boolean;
  slot: number;
}

export interface PokemonStat {
  base_stat: number;
  effort: number;
  stat: NamedAPIResource;
}

export interface PokemonMove {
  move: NamedAPIResource;
}

export interface PokemonListItem {
  id: number;
  name: string;
  image: PokemonSprites;
  types: PokemonTypeSlot[];
}

export interface Pokemon {
  id: number;
  name: string;
  base_experience: number;
  height: number;
  is_default: boolean;
  order: number;
  weight: number;
  abilities: PokemonAbility[];
  forms: NamedAPIResource[];
  moves: PokemonMove[];
  stats: PokemonStat[];
  image: PokemonSprites;
  types: PokemonTypeSlot[];
}
