import React from 'react';

function Pagination({ currentPage, onPageChange, hasData }) {
  return (
    <div className="pagination">
      <button
        className="pagination-btn"
        onClick={() => onPageChange(currentPage - 1)}
        disabled={currentPage <= 1}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16">
          <polyline points="15,18 9,12 15,6" />
        </svg>
        <span>Previous</span>
      </button>
      <div className="pagination-info">
        <span className="pagination-page">Page {currentPage}</span>
      </div>
      <button
        className="pagination-btn"
        onClick={() => onPageChange(currentPage + 1)}
        disabled={!hasData}
      >
        <span>Next</span>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16">
          <polyline points="9,6 15,12 9,18" />
        </svg>
      </button>
    </div>
  );
}

export default Pagination;
