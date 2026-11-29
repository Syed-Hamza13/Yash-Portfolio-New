import { useState, useEffect, type FormEvent } from 'react'
import { useNavigate, useParams, Link } from 'react-router-dom'
import Input from '@/components/common/Input'
import Select from '@/components/common/Select'
import Toggle from '@/components/common/Toggle'
import Button from '@/components/common/Button'
import ImageUpload from '@/components/common/ImageUpload'
import LoadingState from '@/components/common/LoadingState'
import { getProjectById, createProject, updateProject } from '@/services/projects'
import { getCategories } from '@/services/content'
import { slugify } from '@/lib/utils'
import type { Category, Project } from '@/types'

// Default preset categories matching Portfolio sections exactly
const PRESET_CATEGORIES = [
  { value: 'logos', label: '01 Logo Design (Square Marks)' },
  { value: 'branding', label: '02 Brand Boards (Mockups & Systems)' },
  { value: 'social', label: '03 Social Media Creatives (Feed & Reels)' },
  { value: 'thumbnails', label: '04 Thumbnails (16:9 Video Covers)' },
  { value: 'aplus', label: '05 A+ Content (Amazon Listing Modules)' },
  { value: 'banners', label: '06 Banners (Website & Ad Banners)' },
]

// Common badge tags for easy 1-click selection
const SUGGESTED_TAGS = [
  'MARK',
  'SYSTEM',
  'POST',
  'CAROUSEL',
  'PRODUCT',
  'AD',
  '16:9',
  'A+ MODULE',
  'BANNER',
]

export default function AdminProjectFormPage() {
  const { id } = useParams<{ id: string }>()
  const isEditing = Boolean(id)
  const navigate = useNavigate()

  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(isEditing)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [form, setForm] = useState<Partial<Project>>({
    title: '',
    slug: '',
    category_id: '',
    cover_image: '',
    tag: 'MARK',
    subtag: '',
    aspect_ratio: '',
    likes: '',
    handle: '',
    featured: false,
    published: true,
    display_order: 0,
  })

  useEffect(() => {
    async function init() {
      try {
        try {
          const cats = await getCategories()
          if (cats && cats.length > 0) {
            setCategories(cats)
            if (!isEditing) {
              setForm((prev) => ({ ...prev, category_id: prev.category_id || cats[0].id }))
            }
          } else if (!isEditing) {
            setForm((prev) => ({ ...prev, category_id: prev.category_id || PRESET_CATEGORIES[0].value }))
          }
        } catch (catErr) {
          console.warn('Could not load categories from Supabase, using presets:', catErr)
          if (!isEditing) {
            setForm((prev) => ({ ...prev, category_id: prev.category_id || PRESET_CATEGORIES[0].value }))
          }
        }

        if (isEditing && id) {
          const proj = await getProjectById(id)
          if (proj) {
            setForm({
              ...proj,
              tag: proj.tag || 'MARK',
              subtag: proj.subtag || '',
              likes: proj.likes || '',
              handle: proj.handle || '',
              aspect_ratio: proj.aspect_ratio || '',
            })
          } else {
            setError('Artwork not found')
          }
        }
      } catch (err) {
        console.error(err)
        if (isEditing) {
          setError('Failed to load artwork details')
        }
      } finally {
        setLoading(false)
      }
    }
    init()
  }, [id, isEditing])

  const handleTitleChange = (val: string) => {
    setForm((prev) => ({
      ...prev,
      title: val,
      slug: isEditing ? prev.slug : slugify(val),
    }))
  }

  // Auto-suggest tag based on selected category
  const handleCategoryChange = (catId: string) => {
    const selectedCat = categories.find((c) => c.id === catId)
    const slug = selectedCat ? selectedCat.slug.toLowerCase() : catId.toLowerCase()
    let defaultTag = form.tag || 'MARK'

    if (slug.includes('logo')) defaultTag = 'MARK'
    else if (slug.includes('brand')) defaultTag = 'SYSTEM'
    else if (slug.includes('social')) defaultTag = 'POST'
    else if (slug.includes('thumb')) defaultTag = '16:9'
    else if (slug.includes('aplus') || slug.includes('a-plus')) defaultTag = 'A+ MODULE'
    else if (slug.includes('banner')) defaultTag = 'BANNER'

    setForm((prev) => ({
      ...prev,
      category_id: catId,
      tag: defaultTag,
    }))
  }

  const isSocialCategory = () => {
    const selectedCat = categories.find((c) => c.id === form.category_id)
    const slug = selectedCat ? selectedCat.slug.toLowerCase() : (form.category_id || '').toLowerCase()
    return slug.includes('social')
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!form.title || !form.slug) {
      setError('Artwork Title and URL slug are mandatory.')
      return
    }

    if (!form.cover_image) {
      setError('Please upload an artwork image or provide an image URL.')
      return
    }

    setSaving(true)
    setError(null)

    try {
      if (isEditing && id) {
        await updateProject(id, form)
      } else {
        await createProject(form)
      }
      navigate('/admin/projects')
    } catch (err) {
      console.error(err)
      setError(err instanceof Error ? err.message : 'Failed to save artwork.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <LoadingState message="Loading editor..." />
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b border-ink/10">
        <div>
          <Link
            to="/admin/projects"
            className="text-xs font-mono font-semibold text-ink-muted hover:text-ink uppercase tracking-wider mb-1 block"
          >
            ← Back to Artworks
          </Link>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink">
            {isEditing ? `Edit: ${form.title}` : 'Add New Portfolio Artwork'}
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <Link to="/admin/projects">
            <Button variant="ghost" size="sm">
              Cancel
            </Button>
          </Link>
          <Button
            variant="primary"
            size="sm"
            onClick={handleSubmit}
            loading={saving}
          >
            {isEditing ? 'Save Changes' : 'Publish Artwork'}
          </Button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-error text-xs font-medium">
          {error}
        </div>
      )}

      {/* Main Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Category & Title */}
        <div className="bg-white rounded-2xl p-6 sm:p-7 border border-ink/10 shadow-sm space-y-5">
          <h2 className="font-display font-bold text-base text-ink pb-2 border-b border-ink/5">
            1. Category & Title
          </h2>

          <div className="space-y-4">
            <Select
              label="Portfolio Category (Which section will display this?)"
              value={form.category_id || ''}
              onChange={(e) => handleCategoryChange(e.target.value)}
              options={
                categories.length > 0
                  ? categories.map((c) => ({ value: c.id, label: c.name }))
                  : PRESET_CATEGORIES
              }
            />

            <div className="grid sm:grid-cols-2 gap-4">
              <Input
                label="Artwork Title *"
                placeholder="e.g. Creative Studio Logo / Skyline Brand Board"
                value={form.title || ''}
                onChange={(e) => handleTitleChange(e.target.value)}
                required
              />

              <Input
                label="URL Slug *"
                placeholder="e.g. creative-studio-logo"
                value={form.slug || ''}
                onChange={(e) => setForm({ ...form, slug: slugify(e.target.value) })}
                required
              />
            </div>
          </div>
        </div>

        {/* Artwork Image Upload */}
        <div className="bg-white rounded-2xl p-6 sm:p-7 border border-ink/10 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-ink/5">
            <h2 className="font-display font-bold text-base text-ink">
              2. Artwork Image
            </h2>
            <span className="text-xs font-mono text-ink-muted">High-res PNG, JPG, or WebP</span>
          </div>

          <ImageUpload
            label="Upload Image File (Supabase Storage)"
            currentImage={form.cover_image || undefined}
            folder="portfolio-uploads"
            onUpload={(result) => setForm({ ...form, cover_image: result.url })}
            onError={(msg) => setError(msg)}
          />

          <div>
            <Input
              label="Or Direct Image Path / URL"
              placeholder="https://... or /image.png"
              value={form.cover_image || ''}
              onChange={(e) => setForm({ ...form, cover_image: e.target.value })}
              helperText="Paste direct public image URL or use Supabase upload above."
            />
          </div>

          {form.cover_image && (
            <div className="p-3.5 rounded-xl bg-ink/5 border border-ink/10 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 overflow-hidden">
                <div className="w-14 h-14 rounded-lg overflow-hidden bg-white shrink-0 border border-ink/10">
                  <img src={form.cover_image} alt="Preview" className="w-full h-full object-cover" />
                </div>
                <div className="text-xs truncate">
                  <p className="font-semibold text-ink">Active Artwork Preview</p>
                  <p className="text-ink-muted truncate max-w-sm font-mono mt-0.5">{form.cover_image}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setForm({ ...form, cover_image: '' })}
                className="text-xs text-red-600 hover:text-red-700 font-semibold px-2.5 py-1 rounded-md hover:bg-red-50 transition-colors shrink-0"
              >
                Clear Image
              </button>
            </div>
          )}
        </div>

        {/* Tags, Badges & Labels */}
        <div className="bg-white rounded-2xl p-6 sm:p-7 border border-ink/10 shadow-sm space-y-4">
          <h2 className="font-display font-bold text-base text-ink pb-2 border-b border-ink/5">
            3. Badge Tag & Labels (Shown in Lightbox & Grid)
          </h2>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <Input
                label="Primary Badge Tag"
                placeholder="e.g. MARK, SYSTEM, POST, 16:9, BANNER"
                value={form.tag || ''}
                onChange={(e) => setForm({ ...form, tag: e.target.value.toUpperCase() })}
              />

              {/* Quick suggestion chips */}
              <div className="flex flex-wrap gap-1.5 mt-2">
                {SUGGESTED_TAGS.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setForm({ ...form, tag: t })}
                    className={`text-[10px] font-mono font-semibold px-2 py-0.5 rounded-md transition-all ${
                      form.tag === t
                        ? 'bg-amber-400 text-ink shadow-sm'
                        : 'bg-ink/5 text-ink-muted hover:bg-ink/10 hover:text-ink'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <Input
              label="Secondary Subtag (Optional)"
              placeholder="e.g. LOGO 01, BOARD 01, THUMBNAIL 01"
              value={form.subtag || ''}
              onChange={(e) => setForm({ ...form, subtag: e.target.value })}
              helperText="Optional subtitle or numbering shown in Lightbox."
            />
          </div>

          {/* Social fields if social category */}
          {isSocialCategory() && (
            <div className="p-4 rounded-xl bg-purple-50/60 border border-purple-200/60 space-y-3 mt-3">
              <p className="text-xs font-semibold text-purple-900 flex items-center gap-1.5">
                <span>📱</span> Social Media Metadata (Optional)
              </p>
              <div className="grid sm:grid-cols-2 gap-3">
                <Input
                  label="Handle Name"
                  placeholder="@yourbrand"
                  value={form.handle || ''}
                  onChange={(e) => setForm({ ...form, handle: e.target.value })}
                />
                <Input
                  label="Likes Count"
                  placeholder="e.g. 1,248"
                  value={form.likes || ''}
                  onChange={(e) => setForm({ ...form, likes: e.target.value })}
                />
              </div>
            </div>
          )}
        </div>

        {/* Publication & Order */}
        <div className="bg-white rounded-2xl p-6 sm:p-7 border border-ink/10 shadow-sm space-y-4">
          <h2 className="font-display font-bold text-base text-ink pb-2 border-b border-ink/5">
            4. Publication & Display Settings
          </h2>

          <div className="grid sm:grid-cols-2 gap-6 pt-1">
            <Toggle
              label="Publish to Portfolio"
              description="Make this artwork publicly visible in its category."
              checked={form.published ?? true}
              onChange={(checked) => setForm({ ...form, published: checked })}
            />

            <Toggle
              label="Feature on Homepage"
              description="Display this artwork in the curated showcase on the home page."
              checked={form.featured ?? false}
              onChange={(checked) => setForm({ ...form, featured: checked })}
            />
          </div>

          <div className="pt-3 max-w-xs">
            <Input
              label="Display Order"
              type="number"
              value={form.display_order ?? 0}
              onChange={(e) => setForm({ ...form, display_order: parseInt(e.target.value) || 0 })}
              helperText="Lower numbers appear first within the category."
            />
          </div>
        </div>

        {/* Bottom Actions */}
        <div className="flex justify-end gap-3 pt-2 pb-8">
          <Link to="/admin/projects">
            <Button variant="ghost">Cancel</Button>
          </Link>
          <Button type="submit" variant="primary" size="lg" loading={saving}>
            {isEditing ? 'Save Changes' : 'Publish Artwork'}
          </Button>
        </div>
      </form>
    </div>
  )
}
