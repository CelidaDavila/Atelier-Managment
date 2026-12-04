import { FormEvent, ReactNode, useEffect, useId, useRef, useState } from 'react'
import { listCustomers, saveCustomer, type Customer } from './api/customers'
import { listSuppliers, saveSupplier, type Supplier } from './api/suppliers'
import { createSale, listSales, type Sale, type SaleItem } from './api/sales'
import { adjustStock, listProducts, saveProduct, type Product, type ProductInput, type Variant } from './api/products'

type Page = 'inicio' | 'productos' | 'inventario' | 'ventas' | 'clientes' | 'proveedores'

const money = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' })
const dateText = (iso: string) =>
  new Intl.DateTimeFormat('es-MX', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(iso))

const icons: Record<string, ReactNode> = {
  inicio: <><path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v10h13V10M9 20v-6h6v6"/></>,
  productos: <><path d="M8 4 4 6v14h16V6l-4-2"/><path d="M8 4c0 2.2 1.8 4 4 4s4-1.8 4-4M8 12h8"/></>,
  inventario: <><path d="m4 7 8-4 8 4-8 4-8-4Z"/><path d="m4 7 8 4 8-4v10l-8 4-8-4V7ZM12 11v10"/></>,
  ventas: <><path d="M5 4h14v16H5z"/><path d="M8 8h8M8 12h8M8 16h4"/></>,
  clientes: <><circle cx="12" cy="8" r="4"/><path d="M4.5 21c.8-4 3.3-6 7.5-6s6.7 2 7.5 6"/></>,
  proveedores: <><path d="M3 20h18M5 20V8h14v12M8 8V4h8v4M9 12h2M13 12h2M9 16h2M13 16h2"/></>,
  search: <><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></>,
  plus: <><path d="M12 5v14M5 12h14"/></>,
  arrow: <><path d="M5 12h14M14 7l5 5-5 5"/></>,
  close: <><path d="m6 6 12 12M18 6 6 18"/></>,
  edit: <><path d="m4 20 4.5-1 10-10-3.5-3.5-10 10L4 20Z"/><path d="m13.5 7 3.5 3.5"/></>,
  trash: <><path d="M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13M10 11v5M14 11v5"/></>,
  check: <><path d="m5 12 4 4L19 6"/></>,
}
function Icon({ name, size = 19 }: { name: string; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{icons[name]}</svg>
}

function Garment({ product }: { product: Product }) {
  const [failedPhoto, setFailedPhoto] = useState<string | null>(null)
  const dress = product.category === 'Vestidos' || product.category === 'Faldas'
  return <div className="garment" style={{ background: `${product.tone}18` }}>
    {product.photoUrl && product.photoUrl !== failedPhoto
      ? <img src={product.photoUrl} alt="" loading="lazy" onError={() => setFailedPhoto(product.photoUrl)}/>
      : <svg viewBox="0 0 90 108" aria-hidden="true">
      {dress
        ? <path d="M35 20c2 8 18 8 20 0l8 6-8 25 18 42H17l18-42-8-25 8-6Z" fill={product.tone} stroke="#1a1917" strokeWidth="1"/>
        : <path d="M32 19c3 8 23 8 26 0l15 12-10 17-7-5v50H34V43l-7 5-10-17 15-12Z" fill={product.tone} stroke="#1a1917" strokeWidth="1"/>}
      <path d="M39 22c1 5 11 5 12 0" fill="none" stroke="#fff" strokeOpacity=".55"/>
    </svg>}
  </div>
}

function Button({ children, onClick, variant = 'dark', type = 'button', disabled = false }: { children: ReactNode; onClick?: () => void; variant?: 'dark' | 'light' | 'text'; type?: 'button' | 'submit'; disabled?: boolean }) {
  return <button type={type} className={`button ${variant}`} onClick={onClick} disabled={disabled}>{children}</button>
}
function Search({ value, onChange, placeholder = 'Buscar...' }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  return <label className="search"><Icon name="search" size={18}/><input type="search" aria-label={placeholder} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder}/></label>
}
function Badge({ stock }: { stock: number }) {
  return <span className={`badge ${stock === 0 ? 'out' : stock <= 2 ? 'low' : 'ok'}`}>{stock === 0 ? 'Agotado' : stock <= 2 ? 'Stock bajo' : 'Disponible'}</span>
}
function Header({ eyebrow, title, description, action }: { eyebrow: string; title: string; description: string; action?: ReactNode }) {
  return <header className="page-header"><div><p className="eyebrow">{eyebrow}</p><h1>{title}</h1><p className="subtitle">{description}</p></div>{action}</header>
}
function Empty({ children }: { children: ReactNode }) { return <div className="empty">{children}</div> }
function Modal({ title, subtitle, children, onClose, wide = false }: { title: string; subtitle?: string; children: ReactNode; onClose: () => void; wide?: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    return () => element?.close()
  }, [])

  return <dialog ref={dialog} className={`modal ${wide ? 'wide' : ''}`} aria-labelledby={titleId}
    onCancel={event => { event.preventDefault(); onClose() }}
    onClick={event => {
      if (event.target !== event.currentTarget) return
      const bounds = event.currentTarget.getBoundingClientRect()
      if (event.clientX < bounds.left || event.clientX > bounds.right ||
          event.clientY < bounds.top || event.clientY > bounds.bottom) onClose()
    }}>
    <div className="modal-head"><div><p className="eyebrow">ATELIER NOIR</p><h2 id={titleId}>{title}</h2>{subtitle && <p>{subtitle}</p>}</div><button className="icon-button" onClick={onClose} aria-label="Cerrar"><Icon name="close"/></button></div>
    {children}
  </dialog>
}

function BrandLogo() {
  const storageKey = 'atelier-brand-logo'
  const [logo, setLogo] = useState(() => {
    try {
      return localStorage.getItem(storageKey)
    } catch {
      return null
    }
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const input = useRef<HTMLInputElement>(null)

  function selectLogo(file: File) {
    setError('')
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 2 * 1024 * 1024) {
      setError('Elige una imagen PNG, JPG o WebP de hasta 2 MB.')
      return
    }

    setLoading(true)
    const reader = new FileReader()
    reader.onerror = () => {
      setError('No se pudo leer la imagen.')
      setLoading(false)
    }
    reader.onload = async () => {
      try {
        if (typeof reader.result !== 'string') throw new Error()
        const image = new Image()
        image.src = reader.result
        await image.decode()
        localStorage.setItem(storageKey, image.src)
        setLogo(image.src)
      } catch {
        setError('No se pudo guardar la imagen. Prueba con otro archivo.')
      } finally {
        setLoading(false)
      }
    }
    reader.readAsDataURL(file)
  }

  return <div className="brand">
    <input ref={input} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={event => {
      const file = event.currentTarget.files?.[0]
      event.currentTarget.value = ''
      if (file) selectLogo(file)
    }}/>
    <button type="button" className="monogram" aria-label="Cambiar imagen del logo" title="Cambiar imagen del logo" disabled={loading} onClick={() => input.current?.click()}>
      {logo ? <img src={logo} alt=""/> : 'AN'}
    </button>
    <div><strong>ATELIER NOIR</strong><span>BOUTIQUE · MÉXICO</span></div>
    {error && <p className="brand-logo-error" role="alert">{error}</p>}
  </div>
}

function Notice({ text }: { text: string }) {
  return <div className="notice" role="status"><span><Icon name="check" size={16}/></span>{text}</div>
}

export default function App() {
  const [page, setPage] = useState<Page>('inicio')
  const [products, setProducts] = useState<Product[]>([])
  const [productStatus, setProductStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [customers, setCustomers] = useState<Customer[]>([])
  const [customerStatus, setCustomerStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [suppliers, setSuppliers] = useState<Supplier[]>([])
  const [supplierStatus, setSupplierStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [sales, setSales] = useState<Sale[]>([])
  const [salesStatus, setSalesStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [notice, setNotice] = useState('')
  const [modal, setModal] = useState<string | null>(null)
  const nav: { id: Page; label: string }[] = [
    { id: 'inicio', label: 'Inicio' }, { id: 'productos', label: 'Productos' }, { id: 'inventario', label: 'Inventario' },
    { id: 'ventas', label: 'Ventas' }, { id: 'clientes', label: 'Clientes' }, { id: 'proveedores', label: 'Proveedores' },
  ]
  const flash = (message: string) => { setNotice(message); window.setTimeout(() => setNotice(''), 2800) }
  const goSale = () => {
    setPage('ventas')
    if (salesStatus === 'ready' && productStatus === 'ready') setModal('new-sale')
  }

  function applyProducts(updated: Product[]) {
    setProducts(current => {
      const byId = new Map(current.map(product => [product.id, product]))
      for (const product of updated) {
        if ((byId.get(product.id)?.version ?? 0) <= product.version) byId.set(product.id, product)
      }
      return [...byId.values()]
    })
  }

  useEffect(() => {
    const controller = new AbortController()
    listProducts(controller.signal).then(records => {
      setProducts(records)
      setProductStatus('ready')
    }).catch(() => {
      if (!controller.signal.aborted) setProductStatus('error')
    })
    return () => controller.abort()
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    listSales(controller.signal).then(records => {
      setSales(records)
      setSalesStatus('ready')
    }).catch(() => {
      if (!controller.signal.aborted) setSalesStatus('error')
    })
    return () => controller.abort()
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    listCustomers(controller.signal).then(records => {
      setCustomers(records)
      setCustomerStatus('ready')
    }).catch(() => {
      if (!controller.signal.aborted) setCustomerStatus('error')
    })
    return () => controller.abort()
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    listSuppliers(controller.signal).then(records => {
      setSuppliers(records)
      setSupplierStatus('ready')
    }).catch(() => {
      if (!controller.signal.aborted) setSupplierStatus('error')
    })
    return () => controller.abort()
  }, [])

  return <div className="app-shell">
    <aside className="sidebar">
      <BrandLogo/>
      <nav aria-label="Menú principal">{nav.map(item => <button key={item.id} aria-current={page === item.id ? 'page' : undefined} className={page === item.id ? 'active' : ''} onClick={() => setPage(item.id)}><Icon name={item.id}/><span>{item.label}</span></button>)}</nav>
      <div className="store-status"><span className="status-dot"/><div><strong>Tienda abierta</strong><small>Sesión de Emilia</small></div></div>
    </aside>
    <main>
      <div className="topbar"><span>Sucursal Polanco</span><span>{new Intl.DateTimeFormat('es-MX', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date())}</span></div>
      <div className="content">
        {page === 'inicio' && <Dashboard products={products} sales={sales} customers={customers} onSale={goSale} onNavigate={setPage}/>}
        {page === 'productos' && <Products products={products} suppliers={suppliers} applyProducts={applyProducts} status={productStatus} flash={flash}/>}
        {page === 'inventario' && <Inventory products={products} applyProducts={applyProducts} status={productStatus} flash={flash}/>}
        {page === 'ventas' && <Sales sales={sales} status={salesStatus} productStatus={productStatus} customers={customers} products={products} onNew={() => setModal('new-sale')}/>}
        {page === 'clientes' && <Customers customers={customers} setCustomers={setCustomers} status={customerStatus} sales={sales} flash={flash}/>}
        {page === 'proveedores' && <Suppliers suppliers={suppliers} setSuppliers={setSuppliers} status={supplierStatus} products={products} flash={flash}/>}
      </div>
    </main>
    {modal === 'new-sale' && <NewSale products={products} customers={customers} onClose={() => setModal(null)} onConfirm={async (requestId, items, customerId) => {
      const { products: updatedProducts, ...saved } = await createSale(requestId, items, customerId)
      applyProducts(updatedProducts)
      setSales(current => [saved, ...current.filter(sale => sale.id !== saved.id)])
      setModal(null)
      flash('Venta registrada e inventario actualizado')
    }}/>}
    {notice && <Notice text={notice}/>}
  </div>
}

function Dashboard({ products, sales, customers, onSale, onNavigate }: { products: Product[]; sales: Sale[]; customers: Customer[]; onSale: () => void; onNavigate: (p: Page) => void }) {
  const totalToday = sales.filter(s => new Date(s.date).toDateString() === new Date().toDateString()).reduce((a, s) => a + s.total, 0)
  const alerts = products.flatMap(p => p.variants.map(v => ({ ...v, product: p }))).filter(v => v.stock <= 2)
  return <>
    <Header eyebrow="RESUMEN DIARIO" title="Buenos días, Emilia." description="Todo lo que necesita tu boutique, a primera vista." action={<Button onClick={onSale}><Icon name="plus" size={17}/>Nueva venta</Button>}/>
    <section className="metrics">
      <article><p>Ventas de hoy</p><strong>{money.format(totalToday)}</strong><span>en {sales.filter(s => new Date(s.date).toDateString() === new Date().toDateString()).length} operaciones</span></article>
      <article><p>Unidades vendidas</p><strong>{sales.filter(s => new Date(s.date).toDateString() === new Date().toDateString()).flatMap(s => s.items).reduce((a, i) => a + i.qty, 0)}</strong><span>durante el día</span></article>
      <article className="alert-metric"><p>Alertas de stock</p><strong>{alerts.length}</strong><span>variantes requieren atención</span></article>
    </section>
    <div className="dashboard-grid">
      <section className="panel">
        <div className="section-head"><div><p className="eyebrow">ACTIVIDAD</p><h2>Ventas recientes</h2></div><button className="text-link" onClick={() => onNavigate('ventas')}>Ver historial <Icon name="arrow" size={15}/></button></div>
        <div className="sale-list">{sales.slice(0, 4).map(s => <div className="sale-row" key={s.id}><div className="sale-mark"><Icon name="ventas"/></div><div><strong>{s.items.map(i => i.name).join(', ')}</strong><span>{customers.find(c => c.id === s.customerId)?.name || 'Venta de mostrador'} · {dateText(s.date)}</span></div><b>{money.format(s.total)}</b></div>)}</div>
      </section>
      <section className="panel">
        <div className="section-head"><div><p className="eyebrow">INVENTARIO</p><h2>Atención requerida</h2></div><button className="text-link" onClick={() => onNavigate('inventario')}>Ver todo <Icon name="arrow" size={15}/></button></div>
        <div className="alert-list">{alerts.slice(0, 4).map(v => <div key={`${v.product.id}-${v.size}-${v.color}`}><Garment product={v.product}/><div><strong>{v.product.name}</strong><span>{v.size} · {v.color}</span></div><Badge stock={v.stock}/></div>)}</div>
      </section>
    </div>
  </>
}

function Products({ products, suppliers, applyProducts, status, flash }: { products: Product[]; suppliers: Supplier[]; applyProducts: (products: Product[]) => void; status: 'loading' | 'ready' | 'error'; flash: (m: string) => void }) {
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('Todas')
  const [editing, setEditing] = useState<Product | null | undefined>(undefined)
  const categories = ['Todas', ...new Set(products.map(p => p.category))]
  const filtered = products.filter(p => (p.name + p.sku).toLowerCase().includes(search.toLowerCase()) && (category === 'Todas' || p.category === category))
  return <>
    <Header eyebrow="COLECCIÓN" title="Productos" description={`${products.length} prendas registradas en el catálogo.`} action={<Button onClick={() => setEditing(null)} disabled={status !== 'ready'}><Icon name="plus" size={17}/>Agregar prenda</Button>}/>
    {status === 'loading' && <p role="status">Cargando productos…</p>}
    {status === 'error' && <p role="alert">No se pudo cargar el catálogo. Verifica que Flask esté activo y recarga la página.</p>}
    <div className="toolbar"><Search value={search} onChange={setSearch} placeholder="Buscar por nombre o SKU"/><label className="select-wrap"><span>Categoría</span><select value={category} onChange={e => setCategory(e.target.value)}>{categories.map(c => <option key={c}>{c}</option>)}</select></label><span className="result-count">{filtered.length} resultados</span></div>
    <div className="table-card"><table><thead><tr><th>Producto</th><th>SKU</th><th>Categoría</th><th>Variantes</th><th>Precio</th><th></th></tr></thead><tbody>
      {filtered.map(p => <tr key={p.id}><td><div className="product-cell"><Garment product={p}/><strong>{p.name}</strong></div></td><td className="muted">{p.sku}</td><td>{p.category}</td><td>{p.variants.length} variantes</td><td><strong>{money.format(p.price)}</strong></td><td><button className="icon-button" aria-label="Editar" onClick={() => setEditing(p)}><Icon name="edit" size={17}/></button></td></tr>)}
    </tbody></table>{status === 'ready' && !filtered.length && <Empty>No encontramos prendas con esos criterios.</Empty>}</div>
    {editing !== undefined && <ProductForm product={editing} products={products} suppliers={suppliers} onClose={() => setEditing(undefined)} onSave={async fields => {
      const saved = await saveProduct(fields, editing)
      applyProducts([saved])
      setEditing(undefined)
      flash(editing ? 'Cambios guardados correctamente' : 'Prenda agregada al catálogo')
    }}/>}
  </>
}

function ProductForm({ product, products, suppliers, onClose, onSave }: { product: Product | null; products: Product[]; suppliers: Supplier[]; onClose: () => void; onSave: (p: ProductInput) => Promise<void> }) {
  const [name, setName] = useState(product?.name || '')
  const [sku, setSku] = useState(product?.sku || '')
  const [category, setCategory] = useState(product?.category || '')
  const [price, setPrice] = useState(product?.price.toString() || '')
  const [supplierId, setSupplier] = useState<number | null>(product ? product.supplierId : suppliers[0]?.id ?? null)
  const [photo, setPhoto] = useState<string | null>()
  const [readingPhoto, setReadingPhoto] = useState(false)
  const [photoError, setPhotoError] = useState('')
  const photoPreview = photo === undefined ? product?.photoUrl : photo
  const [variants, setVariants] = useState<Variant[]>(product?.variants || [{ size: '', color: '', stock: 0 }])
  const [tried, setTried] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const submitting = useRef(false)
  const cleanSku = sku.trim().toUpperCase()
  const duplicateSku = products.some(p => p.id !== product?.id && p.sku.toUpperCase() === cleanSku)
  const cleanVariants = variants.map(v => ({ ...v, size: v.size.trim(), color: v.color.trim() }))
  const duplicateVariants = new Set(cleanVariants.map(v => JSON.stringify([v.size.toLowerCase(), v.color.toLowerCase()]))).size !== variants.length
  async function selectPhoto(file: File) {
    setPhotoError('')
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 2 * 1024 * 1024) {
      setPhotoError('Elige una imagen PNG, JPG o WebP de hasta 2 MB.')
      return
    }
    setReadingPhoto(true)
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject()
        reader.onerror = () => reject(reader.error)
        reader.readAsDataURL(file)
      })
      const image = new Image()
      image.src = dataUrl
      await image.decode()
      setPhoto(dataUrl)
    } catch {
      setPhotoError('No se pudo leer la imagen.')
    } finally {
      setReadingPhoto(false)
    }
  }
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setTried(true)
    if (submitting.current || readingPhoto || !name.trim() || !sku.trim() || !category.trim() || !price || duplicateSku || duplicateVariants || cleanVariants.some(v => !v.size || !v.color)) return
    submitting.current = true
    setSaving(true)
    setError('')
    try {
      await onSave({ name: name.trim(), sku: cleanSku, category: category.trim(), price: Number(price), supplierId, tone: product?.tone || '#c8b7a4', variants: cleanVariants, photo })
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'No se pudo guardar la prenda.')
    } finally {
      submitting.current = false
      setSaving(false)
    }
  }
  return <Modal title={product ? 'Editar prenda' : 'Agregar prenda'} subtitle="Completa la información y sus variantes." onClose={() => { if (!submitting.current) onClose() }} wide>
    <form onSubmit={submit}><div className="form-grid">
      <Field label="Nombre de la prenda" error={tried && !name.trim() ? 'Escribe un nombre' : ''}><input value={name} onChange={e => setName(e.target.value)} placeholder="Ej. Abrigo Camille"/></Field>
      <Field label="SKU" error={tried && (!cleanSku ? 'Escribe un SKU' : duplicateSku ? 'Este SKU ya está registrado' : '')}><input value={sku} onChange={e => setSku(e.target.value)} placeholder="AT-AB-001"/></Field>
      <Field label="Categoría" error={tried && !category.trim() ? 'Indica la categoría' : ''}><input value={category} onChange={e => setCategory(e.target.value)} placeholder="Ej. Abrigos"/></Field>
      <Field label="Precio (MXN)" error={tried && !price ? 'Indica el precio' : ''}><input type="number" min="0" step="0.01" value={price} onChange={e => setPrice(e.target.value)} placeholder="0.00"/></Field>
      <Field label="Proveedor"><select value={supplierId ?? ''} onChange={e => setSupplier(e.target.value ? Number(e.target.value) : null)}><option value="">Sin proveedor</option>{supplierId !== null && !suppliers.some(s => s.id === supplierId) && <option value={supplierId}>Proveedor #{supplierId}</option>}{suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></Field>
    </div>
    <div className="product-photo">
      {photoPreview && <img src={photoPreview} alt="Vista previa de la prenda"/>}
      <Field label={photoPreview ? 'Cambiar foto de la prenda' : 'Foto de la prenda'}>
        <input type="file" accept="image/png,image/jpeg,image/webp" disabled={saving || readingPhoto} onChange={e => {
          const file = e.currentTarget.files?.[0]
          e.currentTarget.value = ''
          if (file) void selectPhoto(file)
        }}/>
      </Field>
      {photoPreview && <Button variant="text" disabled={saving || readingPhoto} onClick={() => { setPhoto(null); setPhotoError('') }}>Quitar foto</Button>}
    </div>
    {photoError && <p className="form-error" role="alert">{photoError}</p>}
    <div className="variants-head"><div><p className="eyebrow">INVENTARIO INICIAL</p><h3>Tallas y colores</h3></div><Button variant="light" onClick={() => setVariants([...variants, { size: '', color: '', stock: 0 }])}><Icon name="plus" size={15}/>Agregar variante</Button></div>
    <div className="variants">{variants.map((v, i) => <div className="variant-row" key={i}>
      <Field label="Talla" error={tried && !v.size.trim() ? 'Requerida' : ''}><input value={v.size} onChange={e => setVariants(variants.map((x, n) => n === i ? { ...x, size: e.target.value } : x))}/></Field>
      <Field label="Color" error={tried && !v.color.trim() ? 'Requerido' : ''}><input value={v.color} onChange={e => setVariants(variants.map((x, n) => n === i ? { ...x, color: e.target.value } : x))}/></Field>
      <Field label="Existencias"><input type="number" min="0" value={v.stock} onChange={e => setVariants(variants.map((x, n) => n === i ? { ...x, stock: Number(e.target.value) } : x))}/></Field>
      {variants.length > 1 && <button className="icon-button remove" type="button" aria-label="Eliminar variante" onClick={() => setVariants(variants.filter((_, n) => n !== i))}><Icon name="trash" size={17}/></button>}
    </div>)}</div>
    {tried && duplicateVariants && <p className="form-error" role="alert">Cada combinación de talla y color debe ser única.</p>}
    {error && <p className="form-error" role="alert">{error}</p>}
    <div className="form-actions"><Button variant="light" onClick={onClose} disabled={saving}>Cancelar</Button><Button type="submit" disabled={saving || readingPhoto}>{saving ? 'Guardando…' : 'Guardar prenda'}</Button></div></form>
  </Modal>
}

function Field({ label, error, children }: { label: string; error?: string | false; children: ReactNode }) {
  return <label className="field"><span>{label}</span>{children}{error && <small>{error}</small>}</label>
}

function Inventory({ products, applyProducts, status, flash }: { products: Product[]; applyProducts: (products: Product[]) => void; status: 'loading' | 'ready' | 'error'; flash: (m: string) => void }) {
  const [search, setSearch] = useState('')
  const [onlyAlerts, setOnlyAlerts] = useState(false)
  const [adjust, setAdjust] = useState<{ product: Product; variant: Variant } | null>(null)
  const [pickingVariant, setPickingVariant] = useState(false)
  const rows = products.flatMap(p => p.variants.map(v => ({ p, v }))).filter(({ p, v }) => (p.name + p.sku + v.color).toLowerCase().includes(search.toLowerCase()) && (!onlyAlerts || v.stock <= 2))
  return <>
    <Header eyebrow="CONTROL DE EXISTENCIAS" title="Inventario" description="Consulta existencias y registra cada movimiento." action={<Button onClick={() => setPickingVariant(true)} disabled={!products.length}><Icon name="plus" size={17}/>Registrar movimiento</Button>}/>
    {status === 'loading' && <p role="status">Cargando inventario…</p>}
    {status === 'error' && <p role="alert">No se pudo cargar el inventario. Verifica que Flask esté activo y recarga la página.</p>}
    <div className="toolbar"><Search value={search} onChange={setSearch} placeholder="Buscar prenda, SKU o color"/><label className="check-field"><input type="checkbox" checked={onlyAlerts} onChange={e => setOnlyAlerts(e.target.checked)}/><span>Solo alertas</span></label><span className="result-count">{rows.length} variantes</span></div>
    <div className="table-card"><table><thead><tr><th>Prenda</th><th>SKU</th><th>Talla</th><th>Color</th><th>Existencias</th><th>Estado</th><th></th></tr></thead><tbody>{rows.map(({ p, v }) => <tr key={`${p.id}${v.size}${v.color}`}><td><div className="product-cell compact"><Garment product={p}/><strong>{p.name}</strong></div></td><td className="muted">{p.sku}</td><td>{v.size}</td><td><span className="color-dot" style={{ background: p.tone }}/>{v.color}</td><td><b className="stock-number">{v.stock}</b></td><td><Badge stock={v.stock}/></td><td><button className="text-link" onClick={() => setAdjust({ product: p, variant: v })}>Ajustar</button></td></tr>)}</tbody></table></div>
    {status === 'ready' && !rows.length && <Empty>No se encontraron variantes.</Empty>}
    {pickingVariant && <Modal title="Registrar movimiento" subtitle="Elige la variante que quieres ajustar." onClose={() => setPickingVariant(false)}>
      <div className="variant-options">
        {products.flatMap(product => product.variants.map(variant =>
          <Button key={JSON.stringify([product.id, variant.size, variant.color])} variant="light" onClick={() => {
            setPickingVariant(false)
            setAdjust({ product, variant })
          }}>{product.name} · {variant.size} · {variant.color}</Button>
        ))}
      </div>
    </Modal>}
    {adjust && <StockForm current={adjust} onClose={() => setAdjust(null)} onSave={async (type, qty, reason) => {
      const saved = await adjustStock(adjust.product, adjust.variant, type, qty, reason)
      applyProducts([saved])
      setAdjust(null)
      flash('Movimiento registrado correctamente')
    }}/>}
  </>
}

function StockForm({ current, onClose, onSave }: { current: { product: Product; variant: Variant }; onClose: () => void; onSave: (type: string, qty: number, reason: string) => Promise<void> }) {
  const [type, setType] = useState('Entrada'); const [qty, setQty] = useState(''); const [reason, setReason] = useState('Recepción de proveedor'); const [tried, setTried] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const submitting = useRef(false)
  async function submit(event: FormEvent) {
    event.preventDefault()
    setTried(true)
    if (submitting.current || !Number.isSafeInteger(Number(qty)) || Number(qty) < 1 || !reason) return
    submitting.current = true
    setSaving(true)
    setError('')
    try {
      await onSave(type, Number(qty), reason)
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'No se pudo guardar el movimiento.')
    } finally {
      submitting.current = false
      setSaving(false)
    }
  }
  return <Modal title="Registrar movimiento" subtitle={`${current.product.name} · ${current.variant.size} · ${current.variant.color}`} onClose={() => { if (!submitting.current) onClose() }}>
    <form onSubmit={submit}>
      <div className="current-stock"><span>Existencias actuales</span><strong>{current.variant.stock} unidades</strong></div>
      <Field label="Tipo de movimiento"><select value={type} onChange={e => { setType(e.target.value); setReason(e.target.value === 'Entrada' ? 'Recepción de proveedor' : 'Merma o daño') }}><option>Entrada</option><option>Salida</option></select></Field>
      <Field label="Cantidad" error={tried && (!qty || Number(qty) < 1) ? 'Ingresa una cantidad válida' : ''}><input type="number" min="1" max={type === 'Salida' ? current.variant.stock : undefined} value={qty} onChange={e => setQty(e.target.value)} placeholder="0"/></Field>
      <Field label="Motivo" error={tried && !reason ? 'Selecciona un motivo' : ''}><select value={reason} onChange={e => setReason(e.target.value)}>{type === 'Entrada' ? <><option>Recepción de proveedor</option><option>Devolución de cliente</option><option>Corrección de inventario</option></> : <><option>Merma o daño</option><option>Devolución a proveedor</option><option>Uso interno</option><option>Corrección de inventario</option></>}</select></Field>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="form-actions"><Button variant="light" onClick={onClose} disabled={saving}>Cancelar</Button><Button type="submit" disabled={saving || (type === 'Salida' && current.variant.stock === 0)}>{saving ? 'Guardando…' : 'Guardar movimiento'}</Button></div>
    </form>
  </Modal>
}

function Sales({ sales, status, productStatus, customers, products, onNew }: { sales: Sale[]; status: 'loading' | 'ready' | 'error'; productStatus: 'loading' | 'ready' | 'error'; customers: Customer[]; products: Product[]; onNew: () => void }) {
  const [search, setSearch] = useState('')
  const filtered = sales.filter(s => (s.id + s.items.map(i => i.name).join(' ') + (customers.find(c => c.id === s.customerId)?.name || '')).toLowerCase().includes(search.toLowerCase()))
  return <>
    <Header eyebrow="PUNTO DE VENTA" title="Ventas" description="Historial de operaciones de la boutique." action={<Button onClick={onNew} disabled={status !== 'ready' || productStatus !== 'ready'}><Icon name="plus" size={17}/>Nueva venta</Button>}/>
    {status === 'loading' && <p role="status">Cargando ventas…</p>}
    {status === 'error' && <p role="alert">No se pudieron cargar las ventas. Verifica que Flask esté activo y recarga la página.</p>}
    {productStatus === 'error' && <p role="alert">No se pudo cargar el catálogo para registrar ventas.</p>}
    <div className="toolbar"><Search value={search} onChange={setSearch} placeholder="Buscar folio, prenda o cliente"/><span className="result-count">{filtered.length} operaciones</span></div>
    <div className="table-card"><table><thead><tr><th>Folio</th><th>Fecha</th><th>Cliente</th><th>Artículos</th><th>Total</th><th>Estado</th></tr></thead><tbody>{filtered.map(s => <tr key={s.id}><td><strong>{s.id}</strong></td><td className="muted">{dateText(s.date)}</td><td>{customers.find(c => c.id === s.customerId)?.name || 'Mostrador'}</td><td>{s.items.reduce((a, i) => a + i.qty, 0)} · {s.items[0]?.name}{s.items.length > 1 ? ` +${s.items.length - 1}` : ''}</td><td><strong>{money.format(s.total)}</strong></td><td><span className="badge paid">Completada</span></td></tr>)}</tbody></table></div>
    <div className="sales-summary"><div><span>Valor del inventario</span><strong>{money.format(products.reduce((sum, p) => sum + p.price * p.variants.reduce((a, v) => a + v.stock, 0), 0))}</strong></div><div><span>Ventas registradas</span><strong>{money.format(sales.reduce((a, s) => a + s.total, 0))}</strong></div></div>
  </>
}

function NewSale({ products, customers, onClose, onConfirm }: { products: Product[]; customers: Customer[]; onClose: () => void; onConfirm: (requestId: string, items: SaleItem[], customerId?: number) => Promise<void> }) {
  const [search, setSearch] = useState(''); const [items, setItems] = useState<SaleItem[]>([]); const [customer, setCustomer] = useState(''); const [error, setError] = useState('')
  const requestId = useRef<string | null>(null)
  const submitting = useRef(false)
  const [saving, setSaving] = useState(false)
  async function confirmSale() {
    if (submitting.current || items.length === 0) return
    submitting.current = true
    setSaving(true)
    setError('')
    try {
      requestId.current ??= crypto.randomUUID()
      await onConfirm(requestId.current, items, customer ? Number(customer) : undefined)
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'No se pudo confirmar la venta. Intenta de nuevo con el mismo ticket.')
    } finally {
      submitting.current = false
      setSaving(false)
    }
  }
  const available = products.filter(p => p.name.toLowerCase().includes(search.toLowerCase()) || p.sku.toLowerCase().includes(search.toLowerCase()))
  const add = (p: Product, v: Variant) => {
    const existing = items.find(i => i.productId === p.id && i.size === v.size && i.color === v.color)
    if (existing && existing.qty >= v.stock) return
    setItems(existing ? items.map(i => i === existing ? { ...i, qty: i.qty + 1 } : i) : [...items, { productId: p.id, name: p.name, size: v.size, color: v.color, qty: 1, price: p.price }])
    setError('')
  }
  const total = items.reduce((a, i) => a + i.price * i.qty, 0)
  return <Modal title="Nueva venta" subtitle="Selecciona las prendas y revisa el total." onClose={() => { if (!submitting.current) onClose() }} wide>
    <div className="sale-builder">
      <section className="sale-products"><Search value={search} onChange={setSearch} placeholder="Buscar prenda o SKU"/><div className="picker-list">{available.map(p => <div className="picker-product" key={p.id}><Garment product={p}/><div className="picker-info"><strong>{p.name}</strong><span>{p.sku} · {money.format(p.price)}</span><div className="variant-chips">{p.variants.map(v => <button key={v.size + v.color} disabled={v.stock === 0} onClick={() => add(p, v)}><b>{v.size}</b> · {v.color} <small>{v.stock}</small></button>)}</div></div></div>)}</div></section>
      <section className="sale-ticket"><p className="eyebrow">RESUMEN DE VENTA</p><h3>Ticket actual</h3>
        <Field label="Cliente (opcional)"><select value={customer} onChange={e => setCustomer(e.target.value)}><option value="">Venta de mostrador</option>{customers.map(c => <option value={c.id} key={c.id}>{c.name}</option>)}</select></Field>
        <div className="ticket-items">{items.length ? items.map((i, index) => <div key={`${i.productId}${i.size}${i.color}`}><div><strong>{i.name}</strong><span>{i.size} · {i.color}</span><div className="qty"><button onClick={() => setItems(items.map((x, n) => n === index ? { ...x, qty: Math.max(1, x.qty - 1) } : x))}>−</button><b>{i.qty}</b><button onClick={() => {
                    const stock = products.find(p => p.id === i.productId)?.variants.find(v => v.size === i.size && v.color === i.color)?.stock || 0
                    if (i.qty < stock) setItems(items.map((x, n) => n === index ? { ...x, qty: x.qty + 1 } : x))
                  }}>+</button></div></div><div className="item-total"><b>{money.format(i.price * i.qty)}</b><button onClick={() => setItems(items.filter((_, n) => n !== index))}>Eliminar</button></div></div>) : <Empty>Agrega una variante para comenzar.</Empty>}</div>
        <div className="ticket-total"><span>Total</span><strong>{money.format(total)}</strong></div>
        {error && <p className="form-error" role="alert">{error}</p>}
        <Button onClick={confirmSale} disabled={!items.length || saving}>{saving ? 'Registrando…' : 'Confirmar venta'}</Button>
      </section>
    </div>
  </Modal>
}

function Customers({ customers, setCustomers, status, sales, flash }: { customers: Customer[]; setCustomers: React.Dispatch<React.SetStateAction<Customer[]>>; status: 'loading' | 'ready' | 'error'; sales: Sale[]; flash: (m: string) => void }) {
  const [search, setSearch] = useState('')
  const [editing, setEditing] = useState<Customer | null | undefined>(undefined)
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const selected = customers.find(customer => customer.id === selectedId)
  const filtered = customers.filter(c => (c.name + c.email + c.phone).toLowerCase().includes(search.toLowerCase()))
  const closeForm = () => {
    if (saving) return
    setSaveError('')
    setEditing(undefined)
  }
  async function persistCustomer(value: Customer) {
    if (saving) return
    setSaving(true)
    setSaveError('')
    try {
      const saved = await saveCustomer(value, editing?.id)
      setCustomers(current => editing
        ? current.map(customer => customer.id === saved.id ? saved : customer)
        : [...current, saved])
      setEditing(undefined)
      flash('Cliente guardado correctamente')
    } catch {
      setSaveError('No se pudo guardar el cliente. Intenta de nuevo.')
    } finally {
      setSaving(false)
    }
  }
  return <>
    <Header eyebrow="RELACIONES" title="Clientes" description={`${customers.length} perfiles registrados.`} action={<Button disabled={status !== 'ready'} onClick={() => setEditing(null)}><Icon name="plus" size={17}/>Nuevo cliente</Button>}/>
    {status === 'loading' && <p role="status">Cargando clientes…</p>}
    {status === 'error' && <p role="alert">No se pudieron cargar los clientes. Verifica que Flask esté activo y recarga la página.</p>}
    <div className="toolbar"><Search value={search} onChange={setSearch} placeholder="Buscar nombre, correo o teléfono"/><span className="result-count">{filtered.length} clientes</span></div>
    <div className="table-card"><table><thead><tr><th>Cliente</th><th>Contacto</th><th>Compras</th><th>Total histórico</th><th></th></tr></thead><tbody>{filtered.map(c => {
      const history = sales.filter(s => s.customerId === c.id)
      return <tr key={c.id}><td><div className="person"><span>{c.name.split(' ').map(x => x[0]).slice(0, 2).join('')}</span><strong>{c.name}</strong></div></td><td><div className="contact"><span>{c.email}</span><small>{c.phone}</small></div></td><td>{history.length}</td><td><strong>{money.format(history.reduce((a, s) => a + s.total, 0))}</strong></td><td><button className="text-link" onClick={() => setSelectedId(c.id)}>Ver perfil</button><button className="icon-button" onClick={() => setEditing(c)} aria-label="Editar"><Icon name="edit" size={16}/></button></td></tr>
    })}</tbody></table></div>
    {editing !== undefined && <ContactForm type="cliente" value={editing} onClose={closeForm} onSave={persistCustomer} saving={saving} saveError={saveError}/>}
    {selected && <Modal title={selected.name} subtitle={`${selected.email} · ${selected.phone}`} onClose={() => setSelectedId(null)}><p className="eyebrow profile-label">HISTORIAL DE COMPRAS</p><div className="profile-history">{sales.filter(s => s.customerId === selected.id).map(s => <div key={s.id}><div><strong>{s.items.map(i => i.name).join(', ')}</strong><span>{dateText(s.date)} · {s.id}</span></div><b>{money.format(s.total)}</b></div>)}{!sales.some(s => s.customerId === selected.id) && <Empty>Sin compras registradas.</Empty>}</div></Modal>}
  </>
}

function Suppliers({ suppliers, setSuppliers, status, products, flash }: { suppliers: Supplier[]; setSuppliers: React.Dispatch<React.SetStateAction<Supplier[]>>; status: 'loading' | 'ready' | 'error'; products: Product[]; flash: (m: string) => void }) {
  const [search, setSearch] = useState(''); const [editing, setEditing] = useState<Supplier | null | undefined>(undefined)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const filtered = suppliers.filter(s => (s.name + s.contact + s.email).toLowerCase().includes(search.toLowerCase()))
  const closeForm = () => {
    if (saving) return
    setSaveError('')
    setEditing(undefined)
  }
  async function persistSupplier(value: Customer | Supplier) {
    if (!('contact' in value) || saving) return
    setSaving(true)
    setSaveError('')
    try {
      const saved = await saveSupplier(value, editing?.id)
      setSuppliers(current => editing
        ? current.map(supplier => supplier.id === saved.id ? saved : supplier)
        : [...current, saved])
      setEditing(undefined)
      flash('Proveedor guardado correctamente')
    } catch {
      setSaveError('No se pudo guardar el proveedor. Intenta de nuevo.')
    } finally {
      setSaving(false)
    }
  }
  return <>
    <Header eyebrow="ABASTECIMIENTO" title="Proveedores" description="Directorio de aliados y prendas asociadas." action={<Button disabled={status !== 'ready'} onClick={() => setEditing(null)}><Icon name="plus" size={17}/>Nuevo proveedor</Button>}/>
    {status === 'loading' && <p role="status">Cargando proveedores…</p>}
    {status === 'error' && <p role="alert">No se pudieron cargar los proveedores. Verifica que Flask esté activo y recarga la página.</p>}
    <div className="toolbar"><Search value={search} onChange={setSearch} placeholder="Buscar proveedor o contacto"/><span className="result-count">{filtered.length} proveedores</span></div>
    <div className="supplier-grid">{filtered.map(s => <article className="supplier-card" key={s.id}><div className="supplier-title"><span>{s.name.charAt(0)}</span><div><p className="eyebrow">PROVEEDOR</p><h3>{s.name}</h3></div><button className="icon-button" aria-label="Editar proveedor" onClick={() => setEditing(s)}><Icon name="edit" size={16}/></button></div><div className="supplier-contact"><div><span>Contacto</span><strong>{s.contact}</strong></div><div><span>Correo</span><strong>{s.email}</strong></div><div><span>Teléfono</span><strong>{s.phone}</strong></div></div><div className="associated"><span>Productos asociados</span><div>{products.filter(p => p.supplierId === s.id).map(p => <span key={p.id}>{p.name}</span>)}{!products.some(p => p.supplierId === s.id) && <small>Sin productos asociados</small>}</div></div></article>)}</div>
    {editing !== undefined && <ContactForm type="proveedor" value={editing} onClose={closeForm} onSave={persistSupplier} saving={saving} saveError={saveError}/>}
  </>
}

function ContactForm({ type, value, onClose, onSave, saving = false, saveError }: { type: 'cliente' | 'proveedor'; value: Customer | Supplier | null; onClose: () => void; onSave: (v: Customer | Supplier) => void; saving?: boolean; saveError?: string }) {
  const isSupplier = type === 'proveedor'
  const [name, setName] = useState(value?.name || ''); const [contact, setContact] = useState((value as Supplier)?.contact || ''); const [email, setEmail] = useState(value?.email || ''); const [phone, setPhone] = useState(value?.phone || ''); const [tried, setTried] = useState(false)
  return <Modal title={`${value ? 'Editar' : 'Nuevo'} ${type}`} subtitle="Información de contacto." onClose={onClose}>
    <form onSubmit={e => { e.preventDefault(); setTried(true); if (!name.trim() || !email.trim() || !phone.trim() || (isSupplier && !contact.trim())) return; onSave(isSupplier ? { id: value?.id || Date.now(), name, contact, email, phone } : { id: value?.id || Date.now(), name, email, phone }) }}>
      <Field label={isSupplier ? 'Nombre comercial' : 'Nombre completo'} error={tried && !name.trim() ? 'Este campo es obligatorio' : ''}><input value={name} onChange={e => setName(e.target.value)}/></Field>
      {isSupplier && <Field label="Persona de contacto" error={tried && !contact.trim() ? 'Este campo es obligatorio' : ''}><input value={contact} onChange={e => setContact(e.target.value)}/></Field>}
      <Field label="Correo electrónico" error={tried && !email.trim() ? 'Escribe un correo' : ''}><input type="email" value={email} onChange={e => setEmail(e.target.value)}/></Field>
      <Field label="Teléfono" error={tried && !phone.trim() ? 'Escribe un teléfono' : ''}><input value={phone} onChange={e => setPhone(e.target.value)}/></Field>
      {saveError && <p role="alert">{saveError}</p>}
      <div className="form-actions"><Button variant="light" onClick={onClose} disabled={saving}>Cancelar</Button><Button type="submit" disabled={saving}>{saving ? 'Guardando…' : `Guardar ${type}`}</Button></div>
    </form>
  </Modal>
}
