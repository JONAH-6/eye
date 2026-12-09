import { useEffect, useMemo, useState } from 'react'

import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore'

import AdminPager from '../../components/AdminPager'
import { useAuth } from '../../context/authcontext'
import { db } from '../../firebase'
import { formatMoney, pageSlice, sortByCreatedDesc } from '../../lib/admin'

const PAGE_SIZE = 20

const emptyForm = {
  title: '',
  price: '',
  description: '',
  videoUrl: '',
  published: true,
  isTrending: false,
}

const emptyImages = ['', '', '']

const filters = [
  { key: 'all', label: 'All' },
  { key: 'live', label: 'Live' },
  { key: 'draft', label: 'Draft' },
  { key: 'trending', label: 'Trending' },
]

const Products = () => {
  const { user } = useAuth()
  const [courses, setCourses] = useState([])
  const [loading, setLoading] = useState(true)
  const [form, setForm] = useState(emptyForm)
  const [imageFields, setImageFields] = useState(emptyImages)
  const [saving, setSaving] = useState(false)
  const [note, setNote] = useState('')
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')
  const [page, setPage] = useState(1)
  const [showForm, setShowForm] = useState(false)

  useEffect(() => {
    const unsub = onSnapshot(
      collection(db, 'courses'),
      (snap) => {
        setCourses(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
        setLoading(false)
      },
      (error) => {
        console.error('Failed to load products:', error)
        setLoading(false)
      }
    )
    return () => unsub()
  }, [])

  useEffect(() => {
    setPage(1)
  }, [search, filter])

  const flash = (message) => {
    setNote(message)
    window.setTimeout(() => setNote(''), 3200)
  }

  const setField = (field) => (event) => {
    const value =
      event.target.type === 'checkbox'
        ? event.target.checked
        : event.target.value
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  const setImageField = (index, value) =>
    setImageFields((prev) =>
      prev.map((url, i) => (i === index ? value : url))
    )

  const addImageField = () =>
    setImageFields((prev) => (prev.length >= 8 ? prev : [...prev, '']))

  const removeImageField = (index) =>
    setImageFields((prev) =>
      prev.length <= 1 ? prev : prev.filter((_, i) => i !== index)
    )

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase()
    return sortByCreatedDesc(courses).filter((course) => {
      if (filter === 'live' && course.published === false) return false
      if (filter === 'draft' && course.published !== false) return false
      if (filter === 'trending' && course.isTrending !== true) return false
      if (!term) return true
      return (
        (course.title || '').toLowerCase().includes(term) ||
        (course.description || '').toLowerCase().includes(term)
      )
    })
  }, [courses, search, filter])

  const paged = useMemo(
    () => pageSlice(filtered, page, PAGE_SIZE),
    [filtered, page]
  )

  const handleAddCourse = async (event) => {
    event.preventDefault()
    if (saving) return
    setSaving(true)
    try {
      const images = imageFields.map((url) => url.trim()).filter(Boolean)
      await addDoc(collection(db, 'courses'), {
        title: form.title.trim(),
        price: Number(form.price) || 0,
        description: form.description.trim(),
        images,
        imageUrl: images[0] || '',
        videoUrl: form.videoUrl.trim(),
        published: form.published,
        isTrending: form.isTrending,
        createdAt: serverTimestamp(),
        createdBy: user?.email || '',
      })
      setForm(emptyForm)
      setImageFields(emptyImages)
      flash('Product published. You can add another right away.')
    } catch (error) {
      console.error(error)
      flash('Could not add product: ' + error.message)
    } finally {
      setSaving(false)
    }
  }

  const togglePublished = async (course) => {
    try {
      await updateDoc(doc(db, 'courses', course.id), {
        published: course.published === false,
      })
    } catch (error) {
      flash('Could not update product: ' + error.message)
    }
  }

  const toggleTrending = async (course) => {
    try {
      await updateDoc(doc(db, 'courses', course.id), {
        isTrending: course.isTrending !== true,
      })
    } catch (error) {
      flash('Could not update product: ' + error.message)
    }
  }

  const removeCourse = async (course) => {
    if (!window.confirm(`Delete "${course.title}"? This cannot be undone.`)) {
      return
    }
    try {
      await deleteDoc(doc(db, 'courses', course.id))
      flash('Product deleted.')
    } catch (error) {
      flash('Could not delete product: ' + error.message)
    }
  }

  return (
    <>
      <div className="adm-page-head">
        <div>
          <h1>Products</h1>
          <p>Add, search and manage every course in your catalog.</p>
        </div>
        <div className="adm-page-actions">
          <button
            type="button"
            className="adm-btn"
            onClick={() => setShowForm(true)}
          >
            + Add product
          </button>
        </div>
      </div>

      {note && <div className="adm-note">{note}</div>}

      {showForm && (
        <div
          className="modal-backdrop"
          onClick={() => setShowForm(false)}
        >
          <div
            className="modal admin-product-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="adm-card-head">
              <h2>Add product</h2>
              <button
                type="button"
                className="mini-btn"
                onClick={() => setShowForm(false)}
              >
                Close
              </button>
            </div>

            {note && <div className="adm-note">{note}</div>}

            <form className="course-form" onSubmit={handleAddCourse}>
            <label>Course title</label>
            <input
              type="text"
              value={form.title}
              onChange={setField('title')}
              placeholder="e.g. Mastering React"
              required
            />

            <label>Price (₦)</label>
            <input
              type="number"
              min="0"
              value={form.price}
              onChange={setField('price')}
              placeholder="e.g. 5000"
              required
            />

            <label>Description</label>
            <textarea
              value={form.description}
              onChange={setField('description')}
              placeholder="What will students learn?"
              rows="4"
            />

            <label>Product images</label>
            <p className="field-hint">
              Add 3–4 image links so buyers can see the full product. The
              first image is used as the cover.
            </p>
            <div className="image-fields">
              {imageFields.map((url, index) => (
                <div key={index} className="image-field">
                  <input
                    type="url"
                    value={url}
                    onChange={(event) =>
                      setImageField(index, event.target.value)
                    }
                    placeholder={`Image ${index + 1} URL`}
                  />
                  {imageFields.length > 1 && (
                    <button
                      type="button"
                      className="image-remove"
                      onClick={() => removeImageField(index)}
                      aria-label={`Remove image ${index + 1}`}
                    >
                      <svg
                        width="14"
                        height="14"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        aria-hidden="true"
                      >
                        <path d="M18 6 6 18" />
                        <path d="m6 6 12 12" />
                      </svg>
                    </button>
                  )}
                </div>
              ))}
            </div>
            <button
              type="button"
              className="image-add"
              onClick={addImageField}
              disabled={imageFields.length >= 8}
            >
              + Add another image
            </button>

            <label>Course video / content URL (optional)</label>
            <input
              type="url"
              value={form.videoUrl}
              onChange={setField('videoUrl')}
              placeholder="https://…/lesson.mp4"
            />

            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={form.published}
                onChange={setField('published')}
              />
              Publish immediately
            </label>

            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={form.isTrending}
                onChange={setField('isTrending')}
              />
              Mark as trending
            </label>

            <button type="submit" className="add-btn" disabled={saving}>
              {saving ? 'Publishing…' : 'Publish product'}
            </button>
          </form>
          </div>
        </div>
      )}

      <section className="adm-card adm-catalog-card">
          <div className="adm-card-head">
            <h2>Catalog</h2>
            <span className="adm-muted">{filtered.length} found</span>
          </div>

          <div className="adm-toolbar">
            <label className="adm-search">
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search products by name or description"
              />
            </label>
          </div>

          <div className="adm-chip-row">
            {filters.map((item) => (
              <button
                key={item.key}
                type="button"
                className={`adm-chip${filter === item.key ? ' active' : ''}`}
                onClick={() => setFilter(item.key)}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="adm-list" style={{ marginTop: 14 }}>
            {loading ? (
              <p className="adm-empty">Loading products…</p>
            ) : paged.total === 0 ? (
              <p className="adm-empty">No products match this view.</p>
            ) : (
              paged.items.map((course) => (
                <div key={course.id} className="adm-row">
                  <div className="adm-row-main">
                    <span className="adm-row-title">
                      {course.title || 'Untitled course'}
                    </span>
                    <span className="adm-row-meta">
                      <strong>{formatMoney(course.price)}</strong>
                      <span
                        className={`adm-badge ${
                          course.published === false ? 'draft' : 'live'
                        }`}
                      >
                        {course.published === false ? 'Draft' : 'Live'}
                      </span>
                      {course.isTrending && (
                        <span className="adm-badge pending">Trending</span>
                      )}
                    </span>
                  </div>
                  <div className="adm-row-actions">
                    <button
                      className="mini-btn"
                      onClick={() => toggleTrending(course)}
                    >
                      {course.isTrending ? 'Untrend' : 'Trend'}
                    </button>
                    <button
                      className="mini-btn"
                      onClick={() => togglePublished(course)}
                    >
                      {course.published === false ? 'Publish' : 'Unpublish'}
                    </button>
                    <button
                      className="mini-btn danger"
                      onClick={() => removeCourse(course)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          <AdminPager
            total={paged.total}
            start={paged.start}
            end={paged.end}
            page={paged.page}
            totalPages={paged.totalPages}
            onPage={setPage}
          />
      </section>

      <button
        type="button"
        className="adm-fab"
        onClick={() => setShowForm(true)}
        aria-label="Add product"
      >
        + Add product
      </button>
    </>
  )
}

export default Products
