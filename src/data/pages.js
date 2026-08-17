import HomeView from '../views/HomeView.vue'
import AboutView from '../views/AboutView.vue'
import ExperienceView from '../views/ExperienceView.vue'
import SkillsView from '../views/SkillsView.vue'
import ProjectsView from '../views/ProjectsView.vue'

export const pages = [
  { id: 'home', file: 'index.html', title: 'Главная', icon: 'fa-house', nav: 'Главная' },
  { id: 'about', file: 'about.html', title: 'Обо мне', icon: 'fa-user', nav: 'Обо мне' },
  { id: 'experience', file: 'experience.html', title: 'Опыт работы', icon: 'fa-briefcase', nav: 'Опыт' },
  { id: 'skills', file: 'skills.html', title: 'Скиллы', icon: 'fa-code', nav: 'Скиллы' },
  { id: 'projects', file: 'projects.html', title: 'Проекты', icon: 'fa-diagram-project', nav: 'Проекты' },
]

export const pageById = Object.fromEntries(pages.map((p) => [p.id, p]))
export const pageByFile = Object.fromEntries(pages.map((p) => [p.file, p]))

export const views = {
  home: HomeView,
  about: AboutView,
  experience: ExperienceView,
  skills: SkillsView,
  projects: ProjectsView,
}

export function pageUrl(pageId) {
  const page = pageById[pageId]
  if (!page) return ''
  const base = import.meta.env.BASE_URL
  const slug = page.file === 'index.html' ? '' : page.file
  return location.origin + base + slug
}

export function resolveAddress(url) {
  url = url.trim().replace(/\/$/, '')

  if (pageByFile[url]) return pageByFile[url].id

  const segment = url.split('/').pop() || ''
  if (pageByFile[segment]) return pageByFile[segment].id

  const base = import.meta.env.BASE_URL.replace(/\/$/, '')
  const originBase = `${location.origin}${base}`

  if (url === originBase || segment === base.replace(/^\//, '') || segment === '') {
    return 'home'
  }

  for (const page of pages) {
    if (page.file !== 'index.html' && url.endsWith(page.file)) return page.id
  }

  return null
}
