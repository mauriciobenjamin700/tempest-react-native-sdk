import { useCallback, useEffect, useState } from 'react';

import { fetchPokemonList } from '@/shared/services';
import type { PokemonListItem } from '@/shared/types';

export function usePokemonList(limit = 50) {
  const [pokemons, setPokemons] = useState<PokemonListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadPokemons = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await fetchPokemonList(limit);
      setPokemons(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar Pokémon');
    } finally {
      setLoading(false);
    }
  }, [limit]);

  useEffect(() => {
    loadPokemons();
  }, [loadPokemons]);

  return { pokemons, loading, error, refetch: loadPokemons };
}
