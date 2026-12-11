import { Button } from '@shared/components/Button';

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  isLoading?: boolean;
  showPageSize?: boolean;
  pageSize?: number;
  onPageSizeChange?: (size: number) => void;
  totalItems?: number;
}

// CONCEPT: Pagination Component
// What it does: Renders pagination controls with page numbers and navigation.
// Why we use it: Reusable pagination across all list pages.
// Accessibility: Proper ARIA labels, semantic HTML, keyboard navigation.

export function Pagination({
  currentPage,
  totalPages,
  onPageChange,
  isLoading,
  showPageSize = false,
  pageSize = 10,
  onPageSizeChange,
  totalItems
}: PaginationProps) {
  // Don't render if only one page
  if (totalPages <= 1 && !showPageSize) return null;

  // Generate page numbers to display (with ellipsis for large page counts)
  const getPageNumbers = () => {
    const pages: (number | 'ellipsis')[] = [];
    const maxVisible = 5;

    if (totalPages <= maxVisible) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      pages.push(1);
      if (currentPage > 3) pages.push('ellipsis');
      
      const start = Math.max(2, currentPage - 1);
      const end = Math.min(totalPages - 1, currentPage + 1);
      for (let i = start; i <= end; i++) pages.push(i);
      
      if (currentPage < totalPages - 2) pages.push('ellipsis');
      pages.push(totalPages);
    }
    return pages;
  };

  const pageNumbers = getPageNumbers();

  return (
    <div className="pagination" role="navigation" aria-label="Pagination">
      <div className="pagination-info">
        {totalItems !== undefined && (
          <span>
            Showing {((currentPage - 1) * pageSize) + 1} to {Math.min(currentPage * pageSize, totalItems)} of {totalItems} entries
          </span>
        )}
        {showPageSize && onPageSizeChange && (
          <div className="page-size-selector">
            <label htmlFor="page-size" className="sr-only">Items per page</label>
            <select
              id="page-size"
              value={pageSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
              disabled={isLoading}
              className="page-size-select"
            >
              <option value={5}>5</option>
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
            </select>
          </div>
        )}
      </div>

      <div className="pagination-controls">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onPageChange(1)}
          disabled={currentPage === 1 || isLoading}
          aria-label="First page"
          aria-disabled={currentPage === 1}
        >
          ««
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage === 1 || isLoading}
          aria-label="Previous page"
          aria-disabled={currentPage === 1}
        >
          «
        </Button>

        <div className="page-numbers" role="group" aria-label="Page numbers">
          {pageNumbers.map((item, index) => (
            <span key={index}>
              {item === 'ellipsis' ? (
                <span className="ellipsis" aria-hidden="true">…</span>
              ) : (
                <Button
                  variant={currentPage === item ? 'primary' : 'ghost'}
                  size="sm"
                  onClick={() => onPageChange(item)}
                  disabled={isLoading}
                  aria-label={`Page ${item}`}
                  aria-current={currentPage === item ? 'page' : undefined}
                  className="page-btn"
                >
                  {item}
                </Button>
              )}
            </span>
          ))}
        </div>

        <Button
          variant="ghost"
          size="sm"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage === totalPages || isLoading}
          aria-label="Next page"
          aria-disabled={currentPage === totalPages}
        >
          »
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onPageChange(totalPages)}
          disabled={currentPage === totalPages || isLoading}
          aria-label="Last page"
          aria-disabled={currentPage === totalPages}
        >
          »»
        </Button>
      </div>
    </div>
  );
}