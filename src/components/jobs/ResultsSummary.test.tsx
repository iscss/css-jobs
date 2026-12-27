import { describe, it, expect, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import ResultsSummary, { type ActiveFilters } from './ResultsSummary';

const none: ActiveFilters = { search: '', types: [], remote: false, featured: false, region: 'all', country: 'all' };

function show(filters: Partial<ActiveFilters>, shown = 13, total = 46) {
  const onChange = vi.fn();
  const onClearSearch = vi.fn();
  const onClearAll = vi.fn();
  render(
    <ResultsSummary
      shown={shown}
      total={total}
      filters={{ ...none, ...filters }}
      onChange={onChange}
      onClearSearch={onClearSearch}
      onClearAll={onClearAll}
    />,
  );
  return { onChange, onClearSearch, onClearAll };
}

describe('ResultsSummary', () => {
  it('shows only the count when nothing is filtered', () => {
    show({}, 46);
    expect(screen.getByText('46 open positions')).toBeInTheDocument();
    expect(screen.queryByText(/Filtered by/)).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('names the filter and says the total is the whole board', () => {
    show({ types: ['Faculty'] });
    expect(screen.getByText('13 matching positions')).toBeInTheDocument();
    expect(screen.getByText('Faculty')).toBeInTheDocument();
    expect(screen.getByText(/The full board has 46 jobs/)).toBeInTheDocument();
  });

  it('uses the singular for one job, and still explains itself at zero', () => {
    show({ types: ['PhD'] }, 1, 1);
    expect(screen.getByText('1 matching position')).toBeInTheDocument();
    expect(screen.getByText(/The full board has 1 job\./)).toBeInTheDocument();
    show({ remote: true }, 0);
    expect(screen.getByText('0 matching positions')).toBeInTheDocument();
  });

  it('shows every kind of filter by its readable name', () => {
    show({ search: 'networks', types: ['PhD', 'Postdoc'], remote: true, featured: true, region: 'europe', country: 'de' });
    for (const name of ['Search: “networks”', 'PhD', 'Postdoc', 'Remote', 'Europe', 'Germany', 'Featured']) {
      expect(screen.getByRole('button', { name: `Remove filter: ${name}` })).toBeInTheDocument();
    }
  });

  it('removes one filter and keeps the others', () => {
    const { onChange, onClearSearch } = show({ search: 'networks', types: ['PhD', 'Postdoc'], region: 'europe', country: 'de' });
    fireEvent.click(screen.getByRole('button', { name: 'Remove filter: PhD' }));
    expect(onChange).toHaveBeenLastCalledWith({ types: ['Postdoc'] });
    fireEvent.click(screen.getByRole('button', { name: 'Remove filter: Europe' }));
    expect(onChange).toHaveBeenLastCalledWith({ region: 'all', country: 'all' });
    fireEvent.click(screen.getByRole('button', { name: /Remove filter: Search/ }));
    expect(onClearSearch).toHaveBeenCalledOnce();
  });

  it('clears everything', () => {
    const { onClearAll } = show({ types: ['Faculty'] });
    fireEvent.click(screen.getByRole('button', { name: 'Clear filters and show all' }));
    expect(onClearAll).toHaveBeenCalledOnce();
  });
});
