import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import { PublicLayout } from '@/components/PublicLayout'
import Home from '@/pages/public/Home'

const ChooseAi = lazy(() => import('@/pages/public/ChooseAi'))
const Browse = lazy(() => import('@/pages/public/Browse'))
const ItemDetail = lazy(() => import('@/pages/public/ItemDetail'))
const Search = lazy(() => import('@/pages/public/Search'))
const InstallGuide = lazy(() => import('@/pages/public/InstallGuide'))
const Credits = lazy(() => import('@/pages/public/Credits'))
const NotFound = lazy(() => import('@/pages/public/NotFound'))
const AdminLayout = lazy(() => import('@/components/admin/AdminLayout').then((m) => ({ default: m.AdminLayout })))
const Login = lazy(() => import('@/pages/admin/Login'))
const Overview = lazy(() => import('@/pages/admin/Overview'))
const AdminSkills = lazy(() => import('@/pages/admin/Skills'))
const ImportSkills = lazy(() => import('@/pages/admin/ImportSkills'))
const SkillEdit = lazy(() => import('@/pages/admin/SkillEdit'))
const AdminAis = lazy(() => import('@/pages/admin/Ais'))
const AdminCategories = lazy(() => import('@/pages/admin/Categories'))
const ComponentsPreview = import.meta.env.DEV ? lazy(() => import('@/pages/dev/ComponentsPreview')) : null

const Fallback = () => <div className="min-h-[60vh]" aria-busy="true" />

export default function App() {
  return (
    <Suspense fallback={<Fallback />}>
      <Routes>
        <Route path="admin/login" element={<Login />} />
        <Route path="admin" element={<AdminLayout />}>
          <Route index element={<Overview />} />
          <Route path="skills" element={<AdminSkills />} />
          <Route path="skills/new" element={<SkillEdit />} />
          <Route path="skills/import" element={<ImportSkills />} />
          <Route path="skills/:slug" element={<SkillEdit />} />
          <Route path="ais" element={<AdminAis />} />
          <Route path="categories" element={<AdminCategories />} />
        </Route>
        <Route element={<PublicLayout />}>
          <Route index element={<Home />} />
          <Route path="ai" element={<ChooseAi />} />
          <Route path="ai/:aiSlug" element={<Browse type="skill" />} />
          <Route path="ai/:aiSlug/plugins" element={<Browse type="plugin" />} />
          <Route path="skills/:slug" element={<ItemDetail type="skill" />} />
          <Route path="plugins/:slug" element={<ItemDetail type="plugin" />} />
          <Route path="search" element={<Search />} />
          <Route path="install" element={<InstallGuide />} />
          <Route path="credits" element={<Credits />} />
          {ComponentsPreview && <Route path="dev/components" element={<ComponentsPreview />} />}
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </Suspense>
  )
}
