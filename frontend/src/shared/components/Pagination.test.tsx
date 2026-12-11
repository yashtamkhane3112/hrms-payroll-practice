import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Pagination } from './Pagination';

describe('Pagination', () => {
  it('renders the visible range and disables back navigation on page 1', () => {
    render(
      <Pagination
        currentPage={1}
        totalPages={5}
        totalItems={50}
        onPageChange={vi.fn()}
      />
    );

    expect(screen.getByText(/Showing 1 to 10 of 50 entries/)).toBeInTheDocument();
    expect(screen.getByLabelText('Previous page')).toBeDisabled();
    expect(screen.getByLabelText('First page')).toBeDisabled();
    expect(screen.getByLabelText('Next page')).toBeEnabled();
  });

  it('calls onPageChange with the clicked page number', () => {
    const onPageChange = vi.fn();
    render(
      <Pagination
        currentPage={1}
        totalPages={5}
        totalItems={50}
        onPageChange={onPageChange}
      />
    );

    fireEvent.click(screen.getByLabelText('Page 3'));
    expect(onPageChange).toHaveBeenCalledWith(3);
  });

  it('marks the active page with aria-current', () => {
    render(
      <Pagination
        currentPage={2}
        totalPages={5}
        totalItems={50}
        onPageChange={vi.fn()}
      />
    );

    expect(screen.getByLabelText('Page 2')).toHaveAttribute('aria-current', 'page');
    expect(screen.getByLabelText('Page 3')).not.toHaveAttribute('aria-current');
  });

  it('shows the page-size selector only when requested', () => {
    const onPageSizeChange = vi.fn();
    render(
      <Pagination
        currentPage={1}
        totalPages={5}
        totalItems={50}
        onPageChange={vi.fn()}
        showPageSize
        pageSize={10}
        onPageSizeChange={onPageSizeChange}
      />
    );

    fireEvent.change(screen.getByLabelText('Items per page'), { target: { value: '25' } });
    expect(onPageSizeChange).toHaveBeenCalledWith(25);
  });
});
