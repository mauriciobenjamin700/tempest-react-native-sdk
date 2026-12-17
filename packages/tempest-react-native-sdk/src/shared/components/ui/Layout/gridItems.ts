import { Children, Fragment, isValidElement, type ReactElement, type ReactNode } from 'react';

import { For, type ForProps } from '../For';

/**
 * Items that become `Grid` cells. React Native has no CSS grid, so `Grid`
 * only sees the children it receives: arrays and `Fragment`s are unwrapped
 * and a `For` is expanded into one item per entry (or its `fallback`), so
 * `<Grid><For each={xs}>…</For></Grid>` fills the columns as on the web. Any
 * other component that returns several elements still fills a single cell;
 * map the list inline (`xs.map(...)`) in that case.
 *
 * @param children - The `Grid` children.
 * @returns One node per cell.
 */
export function gridItems(children: ReactNode): ReactNode[] {
  return Children.toArray(children).flatMap((child): ReactNode[] => {
    if (!isValidElement(child)) return [child];
    if (child.type === Fragment) {
      return gridItems((child as ReactElement<{ children?: ReactNode }>).props.children);
    }
    if (child.type === For) {
      const { each, children: render, fallback = null } = (
        child as ReactElement<ForProps<unknown>>
      ).props;
      return each.length === 0 ? gridItems(fallback) : gridItems(each.map(render));
    }
    return [child];
  });
}
