import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import Button from '@/components/common/Button'
import ConfirmDialog from '@/components/common/ConfirmDialog'
import LoadingState from '@/components/common/LoadingState'
import { getAllProjects, deleteProject, updateProject } from '@/services/projects'
import { getCategories } from '@/services/content'
import type { Project, Category } from '@/types'

export default function AdminProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedCategory, setSelectedCategory] = useState<string>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null)
  const [deleting, setDeleting] = useState(false)

  const loadData = async () => {
    try {
      setLoading(true)
      const [projs, cats] = await Promise.all([
        getAllProjects(),
        getCategories(),
      ])
      setProjects(projs)
      setCategories(cats)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const handleDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await deleteProject(deleteTarget.id)
      setProjects(projects.filter((p) => p.id !== deleteTarget.id))
      setDeleteTarget(null)
    } catch (err) {
      alert('Failed to delete artwork: ' + (err instanceof Error ? err.message : 'Unknown error'))
    } finally {
      setDeleting(false)
    }
  }

  const togglePublished = async (project: Project) => {
    try {
      const updated = await updateProject(project.id, { published: !project.published })
      setProjects(projects.map((p) => (p.id === project.id ? { ...p, published: updated.published } : p)))
    } catch (err) {
      alert('Failed to toggle status: ' + (err instanceof Error ? err.message : 'Unknown error'))
    }
  }

  const toggleFeatured = async (project: Project) => {
    try {
      const updated = await updateProject(project.id, { featured: !project.featured })
      setProjects(projects.map((p) => (p.id === project.id ? { ...p, featured: updated.featured } : p)))
    } catch (err) {
      alert('Failed to toggle featured: ' + (err instanceof Error ? err.message : 'Unknown error'))
    }
  }

  // Filter projects by category and search query
  const filteredProjects = projects.filter((p) => {
    const matchesCat =
      selectedCategory === 'all' ||
      p.category_id === selectedCategory ||
      p.category?.slug === selectedCategory

    const q = searchQuery.toLowerCase()
    const matchesSearch =
      !q ||
      p.title.toLowerCase().includes(q) ||
      (p.tag && p.tag.toLowerCase().includes(q)) ||
      (p.subtag && p.subtag.toLowerCase().includes(q))

    return matchesCat && matchesSearch
  })

  const publishedCount = projects.filter((p) => p.published).length
  const draftCount = projects.filter((p) => !p.published).length
  const featuredCount = projects.filter((p) => p.featured).length

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink">
            Portfolio Works & Artworks
          </h1>
          <p className="text-sm text-ink-muted mt-1">
            Add, edit, upload images, and organize items across your 6 portfolio sections.
          </p>
        </div>

        <Link to="/admin/projects/new">
          <Button variant="primary" size="md">
            + Add New Artwork
          </Button>
        </Link>
      </div>

      {/* Quick Stats Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-4 rounded-xl bg-white border border-ink/10 shadow-sm">
          <span className="text-[11px] font-mono uppercase text-ink-muted">Total Artworks</span>
          <p className="font-display text-2xl font-bold text-ink mt-1">{projects.length}</p>
        </div>
        <div className="p-4 rounded-xl bg-white border border-ink/10 shadow-sm">
          <span className="text-[11px] font-mono uppercase text-emerald-600 font-semibold">● Live on Site</span>
          <p className="font-display text-2xl font-bold text-ink mt-1">{publishedCount}</p>
        </div>
        <div className="p-4 rounded-xl bg-white border border-ink/10 shadow-sm">
          <span className="text-[11px] font-mono uppercase text-amber-600 font-semibold">○ Drafts</span>
          <p className="font-display text-2xl font-bold text-ink mt-1">{draftCount}</p>
        </div>
        <div className="p-4 rounded-xl bg-white border border-ink/10 shadow-sm">
          <span className="text-[11px] font-mono uppercase text-purple-600 font-semibold">★ Featured Home</span>
          <p className="font-display text-2xl font-bold text-ink mt-1">{featuredCount}</p>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-ink/10 shadow-sm">
        {/* Category Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 text-xs">
          <button
            onClick={() => setSelectedCategory('all')}
            className={`px-3 py-1.5 rounded-xl font-medium transition-colors shrink-0 ${
              selectedCategory === 'all'
                ? 'bg-ink text-white font-semibold'
                : 'text-ink-muted hover:text-ink hover:bg-ink/5'
            }`}
          >
            All Works ({projects.length})
          </button>
          {categories.map((c) => {
            const count = projects.filter((p) => p.category_id === c.id || p.category?.slug === c.slug).length
            return (
              <button
                key={c.id}
                onClick={() => setSelectedCategory(c.id)}
                className={`px-3 py-1.5 rounded-xl font-medium transition-colors shrink-0 ${
                  selectedCategory === c.id
                    ? 'bg-ink text-white font-semibold'
                    : 'text-ink-muted hover:text-ink hover:bg-ink/5'
                }`}
              >
                {c.name} ({count})
              </button>
            )
          })}
        </div>

        {/* Search Input */}
        <div className="relative min-w-[220px]">
          <input
            type="text"
            placeholder="Search by title or tag..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full text-xs px-3.5 py-2 rounded-xl bg-ink/5 border border-ink/10 focus:outline-none focus:ring-2 focus:ring-accent/40"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-ink-muted hover:text-ink"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {/* Works List / Table */}
      <div className="bg-white rounded-2xl border border-ink/10 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12">
            <LoadingState message="Loading portfolio artworks..." />
          </div>
        ) : filteredProjects.length === 0 ? (
          <div className="p-16 text-center text-ink-muted">
            <span className="text-4xl block mb-3">🎨</span>
            <p className="text-base font-semibold text-ink">
              {projects.length === 0 ? 'No portfolio artworks added yet' : 'No artworks match your filter'}
            </p>
            <p className="text-xs text-ink-muted mt-1 max-w-sm mx-auto">
              {projects.length === 0
                ? 'Upload and categorize your logos, brand boards, social posts, thumbnails, A+ content, or banners.'
                : 'Try selecting another category or clearing your search query.'}
            </p>
            <Link to="/admin/projects/new" className="inline-block mt-5">
              <Button variant="primary" size="sm">
                + Add Artwork
              </Button>
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-ink/5 text-ink-muted text-xs uppercase tracking-wider font-mono">
                <tr>
                  <th className="py-3 px-5">Artwork & Title</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Tag / Badge</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-center">Home Star</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/5">
                {filteredProjects.map((project) => (
                  <tr key={project.id} className="hover:bg-ink/[0.02] transition-colors">
                    {/* Artwork Image & Title */}
                    <td className="py-3.5 px-5">
                      <div className="flex items-center gap-3">
                        <div className="w-14 h-14 rounded-xl overflow-hidden bg-ink/5 shrink-0 border border-ink/10 shadow-sm">
                          {project.cover_image ? (
                            <img
                              src={project.cover_image}
                              alt={project.title}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center font-bold text-xs text-ink/30">
                              {project.title.charAt(0)}
                            </div>
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-ink leading-tight truncate max-w-xs sm:max-w-sm">
                            {project.title}
                          </p>
                          <span className="text-[11px] text-ink-muted font-mono block mt-0.5 truncate">
                            /{project.slug}
                          </span>
                        </div>
                      </div>
                    </td>

                    {/* Category */}
                    <td className="py-3.5 px-4 text-xs">
                      <span className="px-2.5 py-1 rounded-lg bg-ink/5 text-ink font-medium inline-block">
                        {project.category?.name || 'General'}
                      </span>
                    </td>

                    {/* Tag / Badge */}
                    <td className="py-3.5 px-4 text-xs font-mono">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {project.tag && (
                          <span className="px-2 py-0.5 rounded font-bold text-[10px] bg-amber-400 text-ink">
                            {project.tag}
                          </span>
                        )}
                        {project.subtag && (
                          <span className="text-[10px] text-ink-muted">
                            {project.subtag}
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Status Toggle */}
                    <td className="py-3.5 px-4 text-center">
                      <button
                        onClick={() => togglePublished(project)}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer transition-all ${
                          project.published
                            ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                            : 'bg-amber-100 text-amber-800 hover:bg-amber-200'
                        }`}
                      >
                        {project.published ? '● Live' : '○ Draft'}
                      </button>
                    </td>

                    {/* Featured Star */}
                    <td className="py-3.5 px-4 text-center">
                      <button
                        onClick={() => toggleFeatured(project)}
                        className={`text-base transition-transform hover:scale-125 ${
                          project.featured ? 'text-amber-400' : 'text-ink/20 hover:text-ink/40'
                        }`}
                        title={project.featured ? 'Featured on homepage' : 'Not featured on homepage'}
                      >
                        ★
                      </button>
                    </td>

                    {/* Actions */}
                    <td className="py-3.5 px-5 text-right space-x-2">
                      <Link
                        to={`/admin/projects/${project.id}/edit`}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold text-ink bg-ink/5 hover:bg-ink hover:text-white transition-all inline-block"
                      >
                        Edit
                      </Link>
                      <button
                        onClick={() => setDeleteTarget(project)}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold text-red-600 bg-red-50 hover:bg-red-600 hover:text-white transition-all inline-block"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Confirmation Dialog */}
      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete Artwork"
        message={`Are you sure you want to permanently delete "${deleteTarget?.title}"? This artwork will be removed from your portfolio catalogue.`}
        confirmLabel="Delete Permanently"
        variant="danger"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  )
}
