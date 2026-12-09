import { useEffect, useState } from 'react';

import { fetchPokemonByName } from '@/shared/services';
import type { Pokemon } from '@/shared/types';

export function usePokemon(name: string | undefined) {
  const [pokemon, setPokemon] = useState<Pokemon | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!name) return;

    let active = true;

    async function load() {
      try {
        setLoading(true);
        setError(null);
        const details = await fetchPokemonByName(name!);
        if (active) {
          setPokemon(details);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Pokémon não encontrado');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    load();

    return () => {
      active = false;
    };
  }, [name]);

  return { pokemon, loading, error };
}
