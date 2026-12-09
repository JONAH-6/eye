const AdminPager = ({ total, start, end, page, totalPages, onPage }) => {
  if (!total) return null

  return (
    <div className="adm-pager">
      <span>
        Showing {start + 1}–{end} of {total}
      </span>
      <div className="adm-pager-buttons">
        <button
          type="button"
          onClick={() => onPage(page - 1)}
          disabled={page <= 1}
        >
          Prev
        </button>
        <span>
          {page} / {totalPages}
        </span>
        <button
          type="button"
          onClick={() => onPage(page + 1)}
          disabled={page >= totalPages}
        >
          Next
        </button>
      </div>
    </div>
  )
}

export default AdminPager
